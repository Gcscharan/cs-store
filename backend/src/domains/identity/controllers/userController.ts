import { logger } from '../../../utils/logger';
import { Request, Response } from "express";
import { UserProfileService } from "../../user/services/UserProfileService";
import { UserAddressService } from "../../user/services/UserAddressService";
import { UserAccountService } from "../../user/services/UserAccountService";
import mongoose from "mongoose";
import { User, IAddress } from "../../../models/User";
import { deleteAccountAcrossStores } from "../services/accountDeletionService";
import { getServices } from "../../../services/serviceRegistry";
import { resolvePincodeForAddressSave } from "../../../utils/pincodeResolver";
import { publish } from "../../events/eventBus";
import { stableEventId } from "../../events/eventId";
import { createAccountProfileUpdatedEvent } from "../../events/account.events";
import { safeDoc } from "../../../utils/safeDoc";
import { IdentityRepository } from "../../../postgres/identityRepository";

type AddressCoordinateInput =
  | { provided: false }
  | { provided: true; valid: true; lat: number; lng: number }
  | { provided: true; valid: false };

type AddressMutation =
  | { type: "add"; addressId: string }
  | { type: "update"; addressId: string }
  | { type: "delete"; addressId: string }
  | { type: "default"; addressId: string };

class AddressIdentitySyncError extends Error {
  constructor(readonly mongoAlreadyChanged: boolean) {
    super("Address identity synchronization is pending");
    this.name = "AddressIdentitySyncError";
  }
}

function addressIdOf(address: any): string {
  return String(address?._id ?? address?.id ?? "");
}

function plainAddress(address: any): Record<string, unknown> {
  const value = typeof address?.toObject === "function" ? address.toObject() : address;
  return { ...value, _id: addressIdOf(address) };
}

function normalizeAddressRecords(addresses: Record<string, unknown>[], preferredId?: string): void {
  if (!addresses.length) return;
  const selected = (preferredId && addresses.find((address) => addressIdOf(address) === preferredId))
    || addresses.find((address) => address.isDefault === true)
    || addresses[0];
  const selectedId = addressIdOf(selected);
  for (const address of addresses) address.isDefault = addressIdOf(address) === selectedId;
}

/**
 * PostgreSQL owns the authenticated profile; Mongo keeps the business-address
 * copy consumed by checkout. Start each edit from the union, preferring the PG
 * record on matching IDs, so legacy one-store addresses aren't silently lost.
 */
async function loadAddressMutationBase(userId: string, mongoUser: any): Promise<void> {
  let identity;
  try {
    identity = await new IdentityRepository().findById(userId);
  } catch {
    throw new AddressIdentitySyncError(false);
  }
  if (!identity) throw new AddressIdentitySyncError(false);

  const merged = new Map<string, Record<string, unknown>>();
  for (const address of identity.addresses || []) merged.set(addressIdOf(address), plainAddress(address));
  for (const address of mongoUser.addresses || []) {
    const id = addressIdOf(address);
    if (id && !merged.has(id)) merged.set(id, plainAddress(address));
  }
  mongoUser.addresses = [...merged.values()];
  normalizeAddressRecords(mongoUser.addresses);
}

/**
 * Apply a row-locked PostgreSQL delta after the Mongo business record was saved.
 * If PG is unavailable, return an explicit retryable partial-sync result rather
 * than reporting success. Reapplying an add with the same generated address ID
 * cannot create a second PG row.
 */
async function syncAddressMutation(userId: string, mongoUser: any, mutation: AddressMutation): Promise<void> {
  try {
    const result = await new IdentityRepository().mutateAddresses(userId, (current) => {
      const addresses = current.map((address) => ({ ...address }));
      const byId = (id: string) => addresses.findIndex((address) => addressIdOf(address) === id);

      // Carry Mongo-only legacy addresses forward, except an address explicitly
      // being deleted. Existing PG rows stay canonical unless this operation edits it.
      for (const mongoAddress of mongoUser.addresses || []) {
        const id = addressIdOf(mongoAddress);
        if (!id || id === mutation.addressId && mutation.type === "delete" || byId(id) >= 0) continue;
        addresses.push(plainAddress(mongoAddress));
      }

      const index = byId(mutation.addressId);
      if (mutation.type === "add") {
        if (index < 0) {
          const added = (mongoUser.addresses || []).find((address: any) => addressIdOf(address) === mutation.addressId);
          if (!added) throw new Error("Address to add is missing from Mongo profile");
          addresses.push(plainAddress(added));
        }
      } else if (mutation.type === "update") {
        const updated = (mongoUser.addresses || []).find((address: any) => addressIdOf(address) === mutation.addressId);
        if (index < 0 || !updated) throw new Error("Address identity was not found for update");
        addresses[index] = plainAddress(updated);
      } else if (mutation.type === "delete") {
        if (index >= 0) addresses.splice(index, 1);
      } else {
        if (index < 0) throw new Error("Address identity was not found for default selection");
      }

      const mongoDefaultId = (mongoUser.addresses || []).find((address: any) => address.isDefault === true)
        ? addressIdOf((mongoUser.addresses || []).find((address: any) => address.isDefault === true))
        : undefined;
      normalizeAddressRecords(
        addresses,
        mutation.type === "default" ? mutation.addressId : mongoDefaultId,
      );
      return addresses;
    });
    if (!result) throw new Error("Profile identity was not found");

    // Bring the Mongo checkout copy to the committed PG profile, including any
    // concurrent PG address edits observed under the identity row lock.
    mongoUser.addresses = result.addresses.map((address) => plainAddress(address));
    await mongoUser.save();
  } catch {
    throw new AddressIdentitySyncError(true);
  }
}

function respondAddressSyncError(res: Response, error: unknown): boolean {
  if (!(error instanceof AddressIdentitySyncError)) return false;
  res.status(503).json({
    success: false,
    code: error.mongoAlreadyChanged ? "ADDRESS_SYNC_PENDING" : "ADDRESS_IDENTITY_UNAVAILABLE",
    retryable: true,
    message: error.mongoAlreadyChanged
      ? "The address changed in the business store but profile synchronization is pending. Refresh your addresses before retrying."
      : "The profile address service is unavailable. No address change was saved; try again shortly.",
  });
  return true;
}

/** Accept a complete, finite coordinate pair inside India's supported bounds. */
function parseAddressCoordinates(body: Record<string, unknown>): AddressCoordinateInput {
  const hasLat = Object.prototype.hasOwnProperty.call(body, "lat");
  const hasLng = Object.prototype.hasOwnProperty.call(body, "lng");
  if (!hasLat && !hasLng) return { provided: false };
  if (!hasLat || !hasLng) return { provided: true, valid: false };

  const parse = (value: unknown): number => {
    if (typeof value === "number") return value;
    if (typeof value === "string" && value.trim() !== "") return Number(value);
    return Number.NaN;
  };
  const lat = parse(body.lat);
  const lng = parse(body.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < 6 || lat > 37 || lng < 68 || lng > 98) {
    return { provided: true, valid: false };
  }
  return { provided: true, valid: true, lat, lng };
}

/** Keep one default whenever a customer has saved addresses. */
function normalizeDefaultAddress(addresses: IAddress[], preferredId?: string): void {
  if (addresses.length === 0) return;
  const preferred = preferredId
    ? addresses.find((address) => address._id.toString() === preferredId)
    : undefined;
  const selected = preferred || addresses.find((address) => address.isDefault) || addresses[0];
  for (const address of addresses) {
    address.isDefault = address._id.toString() === selected._id.toString();
  }
}

// Get user profile
export const getUserProfile = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const userId = (req as any).userId || (req as any).user?._id;

    if (!userId) {
      res.status(401).json({ error: "User not authenticated" });
      return;
    }

    const userProfileService = new UserProfileService();
    const result = await userProfileService.getUserProfile(userId);

    if (!result) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    res.json(result);
  } catch (error) {
    logger.error("Error fetching user profile:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Mark mobile as verified with OTP
export const markMobileAsVerified = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const userId = (req as any).userId || (req as any).user?._id;
    const { otp, phone, pendingUserId } = req.body;

    if (!otp) {
      res.status(400).json({ error: "OTP is required" });
      return;
    }

    const userAccountService = new UserAccountService();
    const result = await userAccountService.verifyMobile(userId, { otp, phone, pendingUserId });

    res.status(userId ? 200 : 201).json(result);
  } catch (error) {
    logger.error("Error verifying mobile:", error);
    res.status(500).json({ error: "Failed to verify mobile number" });
  }
};

// Update user profile
export const updateUserProfile = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const userId = (req as any).userId || (req as any).user?._id;

    if (!userId) {
      res.status(401).json({ error: "User not authenticated" });
      return;
    }

    const { name, phone, email } = req.body;
    
    const userProfileService = new UserProfileService();
    const result = await userProfileService.updateUserProfile(userId, { name, phone, email });

    if (!result) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    
    try {
      await publish(
        createAccountProfileUpdatedEvent({
          source: "identity",
          actor: { type: "user", id: String(userId) },
          eventId: stableEventId(
            `account:${String(userId)}:profileUpdated:${String(name || "")}::${String(phone || "")}::${String(email || "")}`
          ),
          userId: String(userId),
        })
      );
    } catch (e) {
      logger.error("[userController] failed to publish ACCOUNT_PROFILE_UPDATED", e);
    }

    res.json(result);
  } catch (error) {
    logger.error("❌ Error updating user profile:", error);
    res.status(500).json({ error: "Failed to update profile" });
  }
};

// Get user addresses
export const getUserAddresses = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const userId = (req as any).userId || (req as any).user?._id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
      return;
    }

    const userAddressService = new UserAddressService();
    const result = await userAddressService.getUserAddresses(userId);

    res.status(200).json(result);
  } catch (error) {
    logger.error("Error fetching user addresses", {
      errorType: error instanceof Error ? error.name : "UnknownError",
    });
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Add user address
export const addUserAddress = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    logger.info("[addUserAddress] Request received");

    const userId = (req as any).userId || (req as any).user?._id;
    const services = getServices(); // Declare once at the top

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
      return;
    }

    const {
      name,
      label,
      pincode,
      city,
      state,
      addressLine: addressLineFromBody,
      address_line: addressLineSnake,
      phone,
      isDefault,
      validationSource,
      gpsAccuracy,
    } = req.body;

    if (isDefault !== undefined && typeof isDefault !== "boolean") {
      res.status(400).json({ success: false, message: "isDefault must be a boolean" });
      return;
    }

    const addressLine = addressLineFromBody || addressLineSnake;
    const coordinateInput = parseAddressCoordinates(req.body || {});
    if (coordinateInput.provided && !coordinateInput.valid) {
      res.status(400).json({
        success: false,
        message: "Latitude and longitude must be supplied together as valid coordinates within India",
      });
      return;
    }

    // Validate GPS accuracy if provided
    if (gpsAccuracy !== undefined) {
      const accuracy = Number(gpsAccuracy);
      if (isNaN(accuracy) || accuracy < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid GPS accuracy value",
        });
      }
      
      // Reject very low accuracy (>100m)
      if (accuracy > 100) {
        return res.status(400).json({
          success: false,
          message: "GPS accuracy too low. Please try again with better signal.",
        });
      }
    }

    if (!pincode || typeof pincode !== "string" || pincode.length !== 6 || !/^\d{6}$/.test(pincode)) {
      logger.warn("[addUserAddress] Rejected address: invalid pincode format");
      res.status(400).json({
        success: false,
        message: "Invalid pincode",
      });
      return;
    }

    if (!city || typeof city !== "string" || !city.trim()) {
      logger.warn("[addUserAddress] Rejected address: city is required");
      res.status(400).json({
        success: false,
        message: "City is required",
      });
      return;
    }

    if (!name || typeof name !== "string" || !name.trim()) {
      logger.warn("[addUserAddress] Rejected address: recipient name is required");
      res.status(400).json({
        success: false,
        message: "Name is required",
      });
      return;
    }

    const cleanedPhone = typeof phone === "string" ? phone.trim() : "";
    if (!cleanedPhone || !/^[6-9]\d{9}$/.test(cleanedPhone)) {
      logger.warn("[addUserAddress] Rejected address: valid phone is required");
      res.status(400).json({
        success: false,
        message: "Phone is required",
      });
      return;
    }

    if (!addressLine || typeof addressLine !== "string" || !addressLine.trim()) {
      logger.warn("[addUserAddress] Rejected address: address line is required");
      res.status(400).json({
        success: false,
        message: "Address line is required",
      });
      return;
    }

    // Validate required fields
    if (!label) {
      res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
      return;
    }

    // Validate pincode with India Post API
    const pincodeResult = await services.pincode.validatePincode(pincode);
    if (!pincodeResult.valid) {
      logger.warn("[addUserAddress] Address pincode validation failed");
      res.status(400).json({
        success: false,
        message: "Invalid pincode",
        details: {
          reason: "This pincode does not exist in India Post database",
          pincode,
        },
      });
      return;
    }

    // Check for city/state mismatch and attach hints
    let cityHint: string | undefined;
    let stateHint: string | undefined;
    if (pincodeResult.suggestedCity) {
      const userCityLower = city.trim().toLowerCase();
      const suggestedCityLower = pincodeResult.suggestedCity.toLowerCase();
      
      if (userCityLower !== suggestedCityLower) {
        // Warn but don't block — user might use local name
        logger.info("[addUserAddress] Address city differs from postal suggestion");
        cityHint = pincodeResult.suggestedCity;
        stateHint = pincodeResult.suggestedState;
      }
    }

    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
      return;
    }

    await loadAddressMutationBase(String(userId), user);

    // Backfill existing addresses that might be missing required district fields.
    // Without this, user.save() can fail validation even if the NEW address is valid.
    for (const addr of user.addresses || []) {
      const needsBackfill = !addr.postal_district || !addr.admin_district;
      if (!needsBackfill) continue;

      const addrPincode = (addr.pincode || "").toString();
      if (!/^\d{6}$/.test(addrPincode)) {
        logger.error("[addUserAddress] Existing address pincode is invalid; cannot backfill postal districts");
        res.status(400).json({
          success: false,
          message: "Invalid address payload",
          details: {
            reason: "Existing address has invalid pincode; cannot backfill districts",
            addressId: addr._id?.toString?.(),
            pincode: addrPincode,
          },
        });
        return;
      }

      const backfill = await services.pincode.resolvePincodeAuthoritatively(addrPincode);
      if (!backfill) {
        logger.error("[addUserAddress] Failed to resolve postal districts for an existing address");
        res.status(400).json({
          success: false,
          message: "Invalid address payload",
          details: {
            reason: "Failed to resolve pincode for existing address; cannot backfill districts",
            addressId: addr._id?.toString?.(),
            pincode: addrPincode,
          },
        });
        return;
      }

      addr.state = backfill.state;
      addr.postal_district = backfill.postal_district;
      addr.admin_district = backfill.admin_district;
    }

    // Prefer a validated map/GPS pair from the client; otherwise geocode as before.
    let savedLat: number;
    let savedLng: number;
    let coordsSource: IAddress["coordsSource"] = "manual";
    if (coordinateInput.provided && coordinateInput.valid) {
      savedLat = coordinateInput.lat;
      savedLng = coordinateInput.lng;
    } else {
      logger.info("[addUserAddress] Geocoding submitted address");
      let geocodeResult = await services.geocoding.smartGeocode(addressLine, city, state, pincode);
      coordsSource = "geocoded";

      if (!geocodeResult) {
        logger.warn("[addUserAddress] Full address geocoding failed; trying pincode fallback");
        geocodeResult = await services.geocoding.geocodeByPincode(pincode);
        if (geocodeResult) {
          logger.info("[addUserAddress] Pincode fallback geocoding succeeded");
          logger.warn("[addUserAddress] Using pincode-centroid coordinates");
          coordsSource = "pincode";
        } else {
          logger.error("[addUserAddress] Address and pincode geocoding failed");
          res.status(400).json({
            success: false,
            message: "Unable to locate this address or pincode. Please check:\n• Address has specific details (street name, landmark)\n• Pincode is correct\n• City and state are correct",
          });
          return;
        }
      } else {
        logger.info("[addUserAddress] Full address geocoding succeeded");
      }
      savedLat = geocodeResult.lat;
      savedLng = geocodeResult.lng;
    }

    const resolved = await services.pincode.resolvePincodeAuthoritatively(pincode);
    logger.info("[addUserAddress] Postal address metadata resolved");

    if (!resolved) {
      res.status(400).json({
        success: false,
        message: "Invalid pincode",
        details: { reason: "Pincode not supported" },
      });
      return;
    }

    const resolvedState = resolved.state;
    const postalDistrict = resolved.postal_district;
    const adminDistrict = resolved.admin_district;

    const newAddress: IAddress = {
      _id: new mongoose.Types.ObjectId(),
      name: name.trim(),
      label,
      pincode,
      city: city.trim(),
      state: resolvedState,
      postal_district: postalDistrict || "",
      admin_district: adminDistrict || "",
      addressLine,
      phone: cleanedPhone,
      lat: savedLat,
      lng: savedLng,
      isDefault: isDefault === true,
      isGeocoded: coordsSource === "geocoded" || coordsSource === "pincode",
      coordsSource,
      validationSource: validationSource || 'manual',  // Track how pincode was validated
      ...(gpsAccuracy !== undefined && { gpsAccuracy: Number(gpsAccuracy) }), // Store GPS accuracy if provided
    };

    user.addresses.push(newAddress);
    normalizeDefaultAddress(
      user.addresses,
      isDefault === true || !user.addresses.some((addr) => addr.isDefault)
        ? newAddress._id.toString()
        : undefined
    );
    try {
      await user.save();
    } catch (dbErr) {
      logger.error("[addUserAddress] Address persistence failed");
      throw dbErr;
    }
    await syncAddressMutation(String(userId), user, { type: "add", addressId: newAddress._id.toString() });

    // Get the saved address from the user document
    const savedAddress: any = user.addresses.find((addr: any) => addr._id.toString() === newAddress._id.toString());

    // Convert Mongoose subdocument to plain object to prevent leaking internal properties
    const cleanAddress = safeDoc(savedAddress);
    (cleanAddress as any).id = savedAddress._id.toString();

    // Check for GPS accuracy warnings
    const warnings: string[] = [];
    if (gpsAccuracy !== undefined) {
      const accuracy = Number(gpsAccuracy);
      if (accuracy >= 50 && accuracy <= 100) {
        warnings.push('low_gps_accuracy');
      }
    }

    res.status(201).json({
      success: true,
      message: "Address added successfully",
      address: cleanAddress,
      ...(warnings.length > 0 && { warnings }),
      // Include city/state hints if there was a mismatch
      ...(cityHint && {
        suggestions: {
          city: cityHint,
          state: stateHint,
          message: `Did you mean: ${cityHint}, ${stateHint}?`,
        },
      }),
    });
  } catch (error: any) {
    logger.error("[addUserAddress] Address request failed", {
      errorType: error?.name || "UnknownError",
    });

    if (respondAddressSyncError(res, error)) return;

    if (error?.name === "ValidationError") {
      res.status(400).json({
        success: false,
        message: "Invalid address payload",
        details: error?.errors || error,
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Address save crashed",
      error: error?.message,
    });
  }
};

// Update user address
export const updateUserAddress = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const userId = (req as any).userId || (req as any).user?._id;
    const { addressId } = req.params;
    const services = getServices(); // Declare once at the top

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
      return;
    }

    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
      return;
    }

    await loadAddressMutationBase(String(userId), user);

    const address = user.addresses.find(
      (addr: any) => addr._id.toString() === addressId
    );

    if (!address) {
      res.status(404).json({
        success: false,
        message: "Address not found",
      });
      return;
    }

    const { name, label, pincode, city, state, addressLine, phone, isDefault, validationSource } = req.body;
    if (isDefault !== undefined && typeof isDefault !== "boolean") {
      res.status(400).json({ success: false, message: "isDefault must be a boolean" });
      return;
    }
    const coordinateInput = parseAddressCoordinates(req.body || {});
    if (coordinateInput.provided && !coordinateInput.valid) {
      res.status(400).json({
        success: false,
        message: "Latitude and longitude must be supplied together as valid coordinates within India",
      });
      return;
    }

    if (pincode !== undefined) {
      const p = String(pincode);
      if (p.length !== 6 || !/^\d{6}$/.test(p)) {
        res.status(400).json({
          success: false,
          message: "Invalid pincode",
        });
        return;
      }
    }

    // Check if address components changed (requires re-geocoding)
    const addressChanged = 
      (addressLine && addressLine !== address.addressLine) ||
      (city && city !== address.city) ||
      (state && state !== address.state) ||
      (pincode && pincode !== address.pincode);

    if (coordinateInput.provided && coordinateInput.valid) {
      address.lat = coordinateInput.lat;
      address.lng = coordinateInput.lng;
      address.isGeocoded = false;
      address.coordsSource = "manual";
    } else if (addressChanged) {
      // If address changed without supplied coordinates, re-geocode with fallback.
      const finalAddressLine = addressLine || address.addressLine;
      const finalCity = city || address.city;
      const finalState = state || address.state;
      const finalPincode = pincode || address.pincode;
      
      logger.info("[updateUserAddress] Address changed; geocoding updated address");
      let geocodeResult = await services.geocoding.smartGeocode(finalAddressLine, finalCity, finalState, finalPincode);
      let coordsSource: 'geocoded' | 'pincode' = 'geocoded';
      
      if (!geocodeResult) {
        // Full geocoding failed, try pincode fallback
        logger.warn("[updateUserAddress] Full address geocoding failed; trying pincode fallback");
        geocodeResult = await services.geocoding.geocodeByPincode(finalPincode);
        
        if (geocodeResult) {
          logger.info("[updateUserAddress] Pincode fallback geocoding succeeded");
          logger.warn("[updateUserAddress] Using pincode-centroid coordinates");
          coordsSource = 'pincode';
        } else {
          // Both attempts failed
          logger.error("[updateUserAddress] Address and pincode geocoding failed");
          res.status(400).json({
            success: false,
            message: "Unable to locate this address or pincode. Please check your address details.",
          });
          return;
        }
      } else {
        logger.info("[updateUserAddress] Full address geocoding succeeded");
      }
      
      address.lat = geocodeResult.lat;
      address.lng = geocodeResult.lng;
      address.isGeocoded = true;
      address.coordsSource = coordsSource;
    }

    // Update other address fields
    if (name !== undefined) address.name = name || "";
    if (label) address.label = label;
    if (pincode) address.pincode = pincode;
    if (city) address.city = String(city).trim();
    if (state) address.state = state;
    if (addressLine) address.addressLine = addressLine;
    if (phone !== undefined) address.phone = phone || "";
    if (validationSource !== undefined) address.validationSource = validationSource;
    const preferredDefaultId = isDefault === true
      ? addressId
      : isDefault === false && address.isDefault
        ? user.addresses.find((addr: any) => addr._id.toString() !== addressId)?._id.toString() || addressId
        : undefined;
    if (isDefault !== undefined) address.isDefault = isDefault;

    const finalPincode = (pincode || address.pincode || "").toString();
    const finalCity = (city || address.city || "").toString();
    const resolved = await resolvePincodeForAddressSave(finalPincode);
    if (!resolved) {
      res.status(400).json({
        success: false,
        message: "Invalid pincode",
      });
      return;
    }

    if (!finalCity || !finalCity.trim()) {
      res.status(400).json({
        success: false,
        message: "City is required",
      });
      return;
    }

    const finalName = (name !== undefined ? String(name) : String(address.name || "")).trim();
    if (!finalName) {
      res.status(400).json({
        success: false,
        message: "Name is required",
      });
      return;
    }

    const finalPhone = (phone !== undefined ? String(phone) : String(address.phone || "")).trim();
    if (!finalPhone || !/^[6-9]\d{9}$/.test(finalPhone)) {
      res.status(400).json({
        success: false,
        message: "Phone is required",
      });
      return;
    }

    address.name = finalName;
    address.phone = finalPhone;
    address.city = finalCity.trim();
    address.state = resolved.state;
    address.postal_district = resolved.postal_district;
    address.admin_district = resolved.admin_district;

    normalizeDefaultAddress(user.addresses, preferredDefaultId);
    await user.save();
    await syncAddressMutation(String(userId), user, { type: "update", addressId: String(addressId) });

    // Convert Mongoose subdocument to plain object to prevent leaking internal properties
    const cleanAddress = safeDoc(address);
    (cleanAddress as any).id = address._id.toString();

    res.status(200).json({
      success: true,
      message: "Address updated successfully",
      address: cleanAddress,
    });
  } catch (error) {
    logger.error("[updateUserAddress] Address update failed", {
      errorType: error instanceof Error ? error.name : "UnknownError",
    });
    if (respondAddressSyncError(res, error)) return;
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Delete user address
export const deleteUserAddress = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const userId = (req as any).userId || (req as any).user?._id;
    const { addressId } = req.params;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
      return;
    }

    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
      return;
    }

    await loadAddressMutationBase(String(userId), user);

    const address = user.addresses.find(
      (addr: any) => addr._id.toString() === addressId
    );

    if (!address) {
      res.status(404).json({
        success: false,
        message: "Address not found",
      });
      return;
    }

    // Check if the address being deleted is the default
    const wasDefault = address.isDefault;

    // Remove the address
    user.addresses = user.addresses.filter(
      (addr: any) => addr._id.toString() !== addressId
    );

    normalizeDefaultAddress(user.addresses);

    await user.save();
    await syncAddressMutation(String(userId), user, { type: "delete", addressId: String(addressId) });

    res.status(200).json({
      success: true,
      message: "Address deleted successfully",
      defaultUpdated: wasDefault && user.addresses.length > 0,
    });
  } catch (error) {
    logger.error("[deleteUserAddress] Address deletion failed", {
      errorType: error instanceof Error ? error.name : "UnknownError",
    });
    if (respondAddressSyncError(res, error)) return;
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Set an address as default
export const setDefaultAddress = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = (req as any).userId || (req as any).user?._id;
    const { addressId } = req.params;

    if (!userId) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    await loadAddressMutationBase(String(userId), user);

    const address = user.addresses.find(
      (addr: any) => addr._id.toString() === addressId
    );

    if (!address) {
      res.status(404).json({ success: false, message: "Address not found" });
      return;
    }

    normalizeDefaultAddress(user.addresses, addressId);

    await user.save();
    await syncAddressMutation(String(userId), user, { type: "default", addressId: String(addressId) });

    // Convert Mongoose subdocument to plain object to prevent leaking internal properties
    const cleanAddress = safeDoc(address);
    (cleanAddress as any).id = address._id.toString();

    res.status(200).json({
      success: true,
      message: "Default address updated successfully",
      address: cleanAddress,
    });
  } catch (error) {
    logger.error("[setDefaultAddress] Default address update failed", {
      errorType: error instanceof Error ? error.name : "UnknownError",
    });
    if (respondAddressSyncError(res, error)) return;
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Update user push token
export const updatePushToken = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = (req as any).userId || (req as any).user?._id;

    if (!userId) {
      res.status(401).json({ error: "User not authenticated" });
      return;
    }

    const { pushToken, platform } = req.body;

    if (!pushToken) {
      res.status(400).json({ error: "Push token is required" });
      return;
    }

    const userProfileService = new UserProfileService();
    await userProfileService.updatePushToken(userId, pushToken, platform);

    res.status(200).json({ success: true, message: "Push token updated successfully" });
  } catch (error) {
    logger.error("Error updating push token:", error);
    res.status(500).json({ error: "Failed to update push token" });
  }
};

// Remove a user push token (e.g. on logout, so a shared device stops receiving
// this user's notifications). If no token is supplied, all of the user's tokens
// are removed.
export const removePushToken = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = (req as any).userId || (req as any).user?._id;

    if (!userId) {
      res.status(401).json({ error: "User not authenticated" });
      return;
    }

    const { pushToken } = req.body || {};

    const userProfileService = new UserProfileService();
    await userProfileService.removePushToken(userId, pushToken);

    res.status(200).json({ success: true, message: "Push token removed successfully" });
  } catch (error) {
    logger.error("Error removing push token:", error);
    res.status(500).json({ error: "Failed to remove push token" });
  }
};

// Get user referral code
export const getUserReferral = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = (req as any).userId || (req as any).user?._id;

    if (!userId) {
      res.status(401).json({ error: "User not authenticated" });
      return;
    }

    const user = await User.findById(userId).select("referralCode");

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    // Stable, collision-resistant code for sharing only. Referral attribution
    // and reward processing are not configured, so this code does not promise
    // a discount, wallet credit, or reward.
    let code = user.referralCode;
    if (!code) {
      code = `VS${userId.toString().replace(/[^a-fA-F0-9]/g, "").toUpperCase()}`;
      user.referralCode = code;
      await user.save();
    }

    res.json({
      code,
      rewardsStatus: "not_configured",
    });
  } catch (error) {
    logger.error("Error fetching user referral code:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Get user referral stats
export const getUserReferralStats = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = (req as any).userId || (req as any).user?._id;

    if (!userId) {
      res.status(401).json({ error: "User not authenticated" });
      return;
    }

    // There is no configured attribution/reward ledger. Do not infer earned,
    // pending, or completed rewards from a raw referredBy count.
    res.json({ rewardsStatus: "not_configured" });
  } catch (error) {
    logger.error("Error fetching user referral stats:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Delete user account with comprehensive cascading deletion
export const deleteAccount = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = (req as any).userId || (req as any).user?._id;
    if (!userId) {
      res.status(401).json({ success: false, error: "User not authenticated" });
      return;
    }
    const result = await deleteAccountAcrossStores(String(userId), {
      accessToken: req.headers.authorization?.replace(/^Bearer\s+/i, ""),
      refreshToken: (req.body as any)?.refreshToken,
    });
    res.status(200).json({ success: true, message: "Account deactivated successfully", ...result });
  } catch (error) {
    const failure = error as { code?: string; message?: string; partial?: boolean };
    logger.error("Account deletion failed", { errorCode: failure?.code || "ACCOUNT_DELETION_FAILED" });
    const status = failure?.code === "ACCOUNT_NOT_FOUND" ? 404 : failure?.partial ? 503 : 500;
    res.status(status).json({ success: false, error: failure?.code || "ACCOUNT_DELETION_FAILED", message: failure?.message || "Failed to delete account" });
  }
};

// Get user notification preferences (granular Flipkart-style)
export const getNotificationPreferences = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = (req as any).userId || (req as any).user?._id;

    if (!userId) {
      res.status(401).json({ error: "User not authenticated" });
      return;
    }

    const user = await User.findById(userId).select("notificationPreferences");

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    // Granular default preferences matching CS Store structure
    const defaultPreferences = {
      whatsapp: {
        enabled: true,
        categories: {
          myOrders: true,
          reminders: {
            enabled: true,
            subcategories: {
              reminders_cart: true,
              reminders_payment: true,
              reminders_restock: true,
            },
          },
          silentPay: true,
          recommendations: true,
          newOffers: true,
          community: false,
          feedback: true,
          newProductAlerts: true,
        },
      },
      email: {
        enabled: true,
        categories: {
          myOrders: true,
          reminders: {
            enabled: true,
            subcategories: {
              reminders_cart: true,
              reminders_payment: true,
              reminders_restock: true,
            },
          },
          silentPay: true,
          recommendations: true,
          newOffers: true,
          community: true,
          feedback: true,
          newProductAlerts: true,
        },
      },
      sms: {
        enabled: true,
        categories: {
          myOrders: true,
          reminders: {
            enabled: false,
            subcategories: {
              reminders_cart: false,
              reminders_payment: false,
              reminders_restock: false,
            },
          },
          silentPay: false,
          recommendations: false,
          newOffers: false,
          community: false,
          feedback: false,
          newProductAlerts: false,
        },
      },
      push: {
        enabled: true,
        categories: {
          myOrders: true,
          reminders: {
            enabled: true,
            subcategories: {
              reminders_cart: true,
              reminders_payment: true,
              reminders_restock: true,
            },
          },
          silentPay: true,
          recommendations: true,
          newOffers: true,
          community: false,
          feedback: true,
          newProductAlerts: true,
        },
      },
      desktop: {
        enabled: true,
        categories: {
          myOrders: true,
          reminders: {
            enabled: true,
            subcategories: {
              reminders_cart: true,
              reminders_payment: true,
              reminders_restock: true,
            },
          },
          silentPay: true,
          recommendations: true,
          newOffers: true,
          community: false,
          feedback: true,
          newProductAlerts: true,
        },
      },
      inapp: {
        enabled: true,
        categories: {
          myOrders: true,
          reminders: {
            enabled: true,
            subcategories: {
              reminders_cart: true,
              reminders_payment: true,
              reminders_restock: true,
            },
          },
          silentPay: true,
          recommendations: true,
          newOffers: true,
          community: true,
          feedback: true,
          newProductAlerts: true,
        },
      },
    };

    const stored = (user as any).notificationPreferences;
    const hasStored = stored && typeof stored === "object" && Object.keys(stored).length > 0;

    res.json(hasStored ? stored : defaultPreferences);
  } catch (error) {
    logger.error("Error fetching notification preferences:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Update user notification preferences (granular support)
export const updateNotificationPreferences = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = (req as any).userId || (req as any).user?._id;
    const { preferences, channelId, categoryKey, subcategoryKey, enabled } = req.body;

    if (!userId) {
      res.status(401).json({ error: "User not authenticated" });
      return;
    }

    // Full-object update path
    if (preferences && typeof preferences === "object") {
      const updatedUser = await User.findByIdAndUpdate(
        userId,
        { notificationPreferences: preferences },
        { new: true }
      ).select("notificationPreferences");

      if (!updatedUser) {
        res.status(404).json({ error: "User not found" });
        return;
      }

      res.json({
        success: true,
        message: "Notification preferences updated successfully",
        preferences: (updatedUser as any).notificationPreferences,
      });
      return;
    }

    // Granular toggle update path
    // Type check channelId
    if (typeof channelId !== "string" || !["whatsapp", "email", "sms", "push", "desktop", "inapp"].includes(channelId)) {
      res.status(400).json({ error: "Invalid channel ID" });
      return;
    }

    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    // Initialize notificationPreferences if it doesn't exist
    if (!user.notificationPreferences) {
      user.notificationPreferences = {} as any;
    }

    const prefs: any = user.notificationPreferences;

    if (enabled !== undefined && !categoryKey) {
      if (!prefs[channelId]) {
        prefs[channelId] = { enabled: true, categories: {} };
      }
      prefs[channelId].enabled = enabled;
    } else if (channelId && categoryKey) {
      if (!prefs[channelId]) {
        prefs[channelId] = { enabled: true, categories: {} };
      }
      if (!prefs[channelId].categories) {
        prefs[channelId].categories = {};
      }

      if (subcategoryKey) {
        if (categoryKey === "reminders") {
          if (!prefs[channelId].categories[categoryKey]) {
            prefs[channelId].categories[categoryKey] = { enabled: true, subcategories: {} };
          }
          if (!prefs[channelId].categories[categoryKey].subcategories) {
            prefs[channelId].categories[categoryKey].subcategories = {};
          }
          prefs[channelId].categories[categoryKey].subcategories[subcategoryKey] = enabled;
        }
      } else {
        if (categoryKey === "reminders") {
          if (!prefs[channelId].categories[categoryKey]) {
            prefs[channelId].categories[categoryKey] = { enabled: enabled, subcategories: {} };
          } else {
            prefs[channelId].categories[categoryKey].enabled = enabled;
          }
        } else {
          prefs[channelId].categories[categoryKey] = enabled;
        }
      }
    }

    await user.save();

    res.json({
      success: true,
      message: "Notification preferences updated successfully",
      preferences: user.notificationPreferences,
    });
  } catch (error) {
    logger.error("❌ Error updating notification preferences:", error);
    res.status(500).json({ error: "Failed to update notification preferences" });
  }
};
