import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { RootState } from "../store";
import { useToast } from "../components/AccessibleToast";
import { Plus, MapPin, Phone, ArrowLeft, Loader2, Pencil, Trash2, Check, Navigation } from "lucide-react";
import { toApiUrl } from "../config/runtime";
import {
  useGetAddressesQuery,
  useAddAddressMutation,
  useUpdateAddressMutation,
  useDeleteAddressMutation,
  useSetDefaultAddressMutation,
} from "../store/api";
import { getValidAddressCoordinates } from "../utils/addressCoordinates";
import { getAddressId } from "../utils/addressSelection";
import { getCurrentLocation } from "../utils/geolocation";

interface Address {
  id: string;
  name: string;
  address: string;
  city: string;
  postal_district?: string;
  admin_district?: string;
  state: string;
  pincode: string;
  phone: string;
  label: string;
  isDefault: boolean;
  lat?: number;
  lng?: number;
}

const AddressesPage: React.FC = () => {
  const navigate = useNavigate();
  const { error: showError, success: showSuccess } = useToast();
  const auth = useSelector((state: RootState) => state.auth);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!auth.isAuthenticated) {
      showError("Please log in to manage your addresses");
      navigate("/login", { replace: true });
    }
  }, [auth.isAuthenticated, navigate, showError]);

  // API hooks
  const {
    data: apiAddresses,
    isLoading: isLoadingAddresses,
    error: addressesError,
    refetch: refetchAddresses,
  } = useGetAddressesQuery(undefined, {
    skip: !auth.isAuthenticated,
  });

  const [addAddressMutation, { isLoading: isAddingAddress }] = useAddAddressMutation();
  const [updateAddressMutation, { isLoading: isUpdatingAddress }] = useUpdateAddressMutation();
  const [deleteAddressMutation, { isLoading: isDeletingAddress }] = useDeleteAddressMutation();
  const [setDefaultAddressMutation, { isLoading: isSettingDefaultAddress }] = useSetDefaultAddressMutation();

  // Addresses are now loaded from backend API only

  // Load addresses from MongoDB backend API only
  const [addresses, setAddresses] = useState<Address[]>([]);

  // Update addresses when API data changes
  useEffect(() => {
    if (auth.isAuthenticated) {
      // API now returns { addresses: [...], defaultAddressId: "xxx" }
      const addressArray = apiAddresses?.addresses || [];
      
      if (addressArray.length > 0) {
        // Convert API addresses to local format
        const convertedAddresses = addressArray.map((addr: any) => ({
          id: getAddressId(addr) || "",
          name: addr.name || "User",
          address: addr.addressLine,
          city: addr.city,
          state: addr.state,
          pincode: addr.pincode,
          phone: addr.phone || "",
          label: addr.label,
          isDefault: addr.isDefault,
          ...getValidAddressCoordinates(addr.lat, addr.lng),
        }));
        setAddresses(convertedAddresses);
      } else {
        // If authenticated but no API data, show empty state
        setAddresses([]);
      }
    }
  }, [apiAddresses, auth.isAuthenticated]);

  // Listen for address updates - refetch from backend
  useEffect(() => {
    const handleAddressesUpdated = () => {
      refetchAddresses();
    };

    window.addEventListener("addressesUpdated", handleAddressesUpdated);

    return () => {
      window.removeEventListener("addressesUpdated", handleAddressesUpdated);
    };
  }, [refetchAddresses]);

  const [showAddForm, setShowAddForm] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [autoFillData, setAutoFillData] = useState<Partial<Address> | null>(null);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [locationError, setLocationError] = useState("");

  // Check for autofill data from location detection
  useEffect(() => {
    const autofillData = localStorage.getItem("autofillAddress");
    if (autofillData) {
      try {
        const locationData = JSON.parse(autofillData);
        setAutoFillData({
          address: locationData.addressLine || "",
          city: locationData.city || "",
          state: locationData.state || "",
          pincode: locationData.pincode || "",
          ...getValidAddressCoordinates(locationData.lat, locationData.lng),
        });
        setShowAddForm(true); // Auto-open form with pre-filled data
        localStorage.removeItem("autofillAddress"); // Clear after use
      } catch (error) {
        console.error("Failed to parse autofill data:", error);
      }
    }
  }, []);

  // MongoDB is now the single source of truth - no localStorage saving needed

  const handleSetDefault = async (addressId: string) => {
    try {
      // Use backend API to set default address
      await setDefaultAddressMutation(addressId).unwrap();
      await refetchAddresses(); // Refresh addresses from MongoDB

      // Dispatch custom event to notify other components
      window.dispatchEvent(new CustomEvent("addressesUpdated"));
      
      showSuccess("Default address updated successfully!");
    } catch (error) {
      showError("Failed to set default address");
    }
  };

  const handleEditAddress = (address: Address) => {
    setEditingAddress(address);
    setShowAddForm(true);
  };

  const handleDeleteAddress = async (addressId: string) => {
    try {
      // Use backend API to delete address
      const result = await deleteAddressMutation(addressId).unwrap();
      
      // Refresh addresses from MongoDB
      await refetchAddresses();

      // Dispatch custom event to notify other components
      window.dispatchEvent(new CustomEvent("addressesUpdated"));
      
      // Show appropriate success message
      if (result.defaultUpdated) {
        showSuccess("Address removed successfully. Default address updated.");
      } else {
        showSuccess("Address removed successfully!");
      }
    } catch (error) {
      showError("Failed to delete address");
    }
  };

  const handleAddAddress = () => {
    setEditingAddress(null);
    setAutoFillData(null);
    setShowAddForm(true);
  };

  const handleLocationDetected = (locationData: Partial<Address>) => {
    setAutoFillData(locationData);
    setEditingAddress(null);
    setShowAddForm(true);
  };

  const handleUseCurrentLocation = async () => {
    setIsDetectingLocation(true);
    setLocationError("");
    try {
      const position = await getCurrentLocation();
      const { latitude, longitude } = position.coords;
      const response = await fetch(
        toApiUrl(`/location/reverse-geocode?lat=${latitude}&lng=${longitude}`)
      );
      const data = await response.json();

      if (!response.ok || !data.success || !data.data) {
        throw new Error("Could not determine your address from your location.");
      }

      const detectedState = data.data.state || "";
      const detectedPincode = data.data.pincode || "";
      const pincodeCheck = detectedPincode
        ? await fetch(toApiUrl(`/pincode/check/${detectedPincode}`), { credentials: "include" })
        : null;
      const pincodeResult = pincodeCheck?.ok ? await pincodeCheck.json() : null;
      const isPincodeServiceable = Boolean(
        pincodeResult?.deliverable && pincodeResult?.state && pincodeResult?.postal_district
      );

      if (!isPincodeServiceable) {
        throw new Error(`Delivery is not available for ${detectedState || "your location"}. Enter a serviceable address manually.`);
      }

      handleLocationDetected({
        name: "",
        address: data.data.address || "",
        city: data.data.city || "",
        state: detectedState,
        pincode: detectedPincode,
        lat: latitude,
        lng: longitude,
        phone: "",
        label: "Home",
      });
      showSuccess("Location detected successfully!");
    } catch (error) {
      const code = (error as GeolocationPositionError)?.code;
      const message = code === 1
        ? "Allow location access for this site, then try again. You can also enter your address manually."
        : code === 3
          ? "Your browser did not return a location in time. Try again or enter your address manually."
          : error instanceof Error
            ? `${error.message} You can also enter your address manually.`
            : "Could not access your location. Enter your address manually.";
      setLocationError(message);
      console.warn("[geolocation] address-page attempt failed", {
        code: typeof code === "number" ? code : "unknown",
      });
    } finally {
      setIsDetectingLocation(false);
    }
  };

  // Improved filtering logic as per requirements
  const allAddresses = addresses || [];
  const hasNoAddresses = allAddresses.length === 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header with back button */}
        <div className="flex items-center space-x-4 mb-6">
          <button
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Go back"
          >
            <ArrowLeft className="h-5 w-5 text-gray-600" />
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Addresses</h1>
        </div>
        <div className="flex gap-8">
          {/* Left Sidebar - Account Menu */}
          <div className="w-64 bg-white rounded-lg shadow-sm p-6 h-fit">
            <h2 className="text-lg font-semibold text-gray-900 mb-6">
              Account
            </h2>

            <div className="space-y-1">
              <div className="text-sm text-gray-600 mb-4">Overview</div>

              <div className="text-sm text-gray-600 mb-2">ORDERS</div>
              <div className="ml-4 space-y-1">
                <div className="text-sm text-gray-700 hover:text-blue-600 cursor-pointer py-1">
                  Orders & Returns
                </div>
              </div>

              <div className="text-sm text-gray-600 mb-2 mt-4">CREDITS</div>
              <div className="ml-4 space-y-1">
                <div className="text-sm text-gray-700 hover:text-blue-600 cursor-pointer py-1">
                  Coupons
                </div>
                <div className="text-sm text-gray-700 hover:text-blue-600 cursor-pointer py-1">
                  Vyapara Setu Credit
                </div>
                <div className="text-sm text-gray-700 hover:text-blue-600 cursor-pointer py-1">
                  Vyapara Setu Cash
                </div>
              </div>

              <div className="text-sm text-gray-600 mb-2 mt-4">ACCOUNT</div>
              <div className="ml-4 space-y-1">
                <div className="text-sm text-gray-700 hover:text-blue-600 cursor-pointer py-1">
                  Profile
                </div>
                <div className="text-sm text-gray-700 hover:text-blue-600 cursor-pointer py-1">
                  Saved Cards
                </div>
                <div className="text-sm text-gray-700 hover:text-blue-600 cursor-pointer py-1">
                  Saved UPI
                </div>
                <div className="text-sm text-gray-700 hover:text-blue-600 cursor-pointer py-1">
                  Saved Wallets/BNPL
                </div>
                <div className="text-sm text-blue-600 font-medium py-1">
                  Addresses
                </div>
                <div className="text-sm text-gray-700 hover:text-blue-600 cursor-pointer py-1">
                  Vyapara Setu Insider
                </div>
                <div className="text-sm text-gray-700 hover:text-blue-600 cursor-pointer py-1">
                  Delete Account
                </div>
              </div>

              <div className="text-sm text-gray-600 mb-2 mt-4">LEGAL</div>
              <div className="ml-4 space-y-1">
                <div className="text-sm text-gray-700 hover:text-blue-600 cursor-pointer py-1">
                  Terms of Use
                </div>
                <div className="text-sm text-gray-700 hover:text-blue-600 cursor-pointer py-1">
                  Privacy Center
                </div>
              </div>
            </div>
          </div>

          {/* Right Main Content */}
          <div className="flex-1 min-w-0">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              {/* Header */}
              <div className="mb-7 flex flex-col gap-5 border-b border-slate-100 pb-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="mb-1 flex items-center gap-2 text-sm font-medium text-blue-700">
                    <MapPin className="h-4 w-4" /> Delivery preferences
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                    Saved addresses
                  </h1>
                  <p className="mt-1 text-sm text-slate-500">Manage where your Vyapara Setu orders arrive.</p>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    onClick={handleUseCurrentLocation}
                    disabled={isDetectingLocation}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 disabled:cursor-wait disabled:opacity-60"
                  >
                    {isDetectingLocation ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
                    {isDetectingLocation ? "Finding location…" : "Use current location"}
                  </button>
                  <button
                    onClick={handleAddAddress}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  >
                    <Plus className="h-4 w-4" /> Add new address
                  </button>
                </div>
              </div>
              {locationError && (
                <div role="alert" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                  {locationError}
                </div>
              )}

              {hasNoAddresses && !isLoadingAddresses && !addressesError && !showAddForm && (
                <div className="relative mb-2 overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-6 sm:p-8">
                  <div className="absolute -right-8 -top-10 h-40 w-40 rounded-full bg-blue-100/60 blur-2xl" />
                  <div className="relative max-w-2xl">
                    <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-sm ring-1 ring-blue-100">
                      <Navigation className="h-5 w-5" />
                    </div>
                    <div className="text-xl font-bold tracking-tight text-slate-900">Your next delivery starts here</div>
                    <div className="mt-2 text-sm leading-6 text-slate-600">
                      Save a delivery address to see what’s available near you. Use your current location for a quicker start, or enter the details yourself.
                    </div>
                  </div>
                  <div className="relative mt-6 flex flex-col gap-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={handleUseCurrentLocation}
                      disabled={isDetectingLocation}
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60"
                    >
                      {isDetectingLocation ? <Loader2 className="w-5 h-5 animate-spin" /> : <MapPin className="w-5 h-5" />}
                      {isDetectingLocation ? "Finding your location…" : "Use My Current Location"}
                    </button>
                    <button
                      type="button"
                      onClick={handleAddAddress}
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-200 hover:bg-blue-50"
                    >
                      <Plus className="w-5 h-5" />
                      Enter Address Manually
                    </button>
                  </div>
                </div>
              )}

              {/* Loading State */}
              {isLoadingAddresses && (
                <div className="text-center py-8">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  <p className="mt-2 text-gray-600">Loading addresses...</p>
                </div>
              )}

              {/* Error State */}
              {addressesError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                  <p className="text-red-800">Failed to load addresses. Please try again.</p>
                  <button type="button" onClick={() => void refetchAddresses()} className="mt-2 text-sm font-medium text-red-800 underline">
                    Retry
                  </button>
                </div>
              )}

              {/* Saved address cards */}
              {allAddresses.length > 0 && (
                <section aria-label="Your saved addresses" className="mt-7">
                  <div className="mb-4 flex items-end justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">Your places</h2>
                      <p className="mt-1 text-sm text-slate-500">{allAddresses.length} saved {allAddresses.length === 1 ? "address" : "addresses"}</p>
                    </div>
                    <span className="hidden items-center gap-1.5 text-xs font-medium text-slate-500 sm:inline-flex"><Check className="h-4 w-4 text-emerald-600" /> Securely saved to your account</span>
                  </div>
                  <div className="grid gap-4 lg:grid-cols-2">
                    {allAddresses.map((address) => (
                      <article key={address.id} className={`relative flex min-w-0 flex-col rounded-2xl border p-5 transition hover:-translate-y-0.5 hover:shadow-md ${address.isDefault ? "border-blue-200 bg-gradient-to-br from-blue-50/80 to-white shadow-sm" : "border-slate-200 bg-white hover:border-slate-300"}`}>
                        <div className="mb-5 flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${address.isDefault ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-600"}`}><MapPin className="h-5 w-5" /></div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="truncate font-semibold text-slate-900">{address.name || "Delivery address"}</h3>
                                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-600">{address.label || "Home"}</span>
                              </div>
                              {address.isDefault && <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-blue-700"><Check className="h-3.5 w-3.5" /> Default delivery address</span>}
                            </div>
                          </div>
                        </div>
                        <div className="flex-1 space-y-3 text-sm">
                          <div className="flex items-start gap-2.5 text-slate-700"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /><p className="leading-6">{address.address}<br />{address.city} – {address.pincode}, {address.state}</p></div>
                          <div className="flex items-center gap-2.5 text-slate-600"><Phone className="h-4 w-4 shrink-0 text-slate-400" /><span>{address.phone}</span></div>
                        </div>
                        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                          {!address.isDefault && <button onClick={() => handleSetDefault(address.id)} disabled={isSettingDefaultAddress || isDeletingAddress} className="mr-auto rounded-lg px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-50 disabled:opacity-50">Set as default</button>}
                          {address.isDefault && <span className="mr-auto text-xs font-medium text-slate-400">Ready for checkout</span>}
                          <button onClick={() => handleEditAddress(address)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                          <button onClick={() => handleDeleteAddress(address.id)} disabled={isDeletingAddress || isSettingDefaultAddress} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" /> Remove</button>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {/* Add/Edit Form Modal */}
              {showAddForm && (
                <AddressForm
                  address={editingAddress}
                  autoFillData={autoFillData}
                  onClose={() => {
                    setShowAddForm(false);
                    setEditingAddress(null);
                    setAutoFillData(null);
                  }}
                  onSave={async (newAddress) => {
                    try {
                      // Prepare address data for backend API
                      const addressData = {
                        name: newAddress.name,
                        label: newAddress.label,
                        pincode: newAddress.pincode,
                        city: newAddress.city,
                        state: newAddress.state,
                        postal_district: newAddress.postal_district,
                        admin_district: newAddress.admin_district,
                        addressLine: newAddress.address,
                        phone: newAddress.phone,
                        isDefault: editingAddress?.isDefault ?? (addresses.length === 0),
                        ...getValidAddressCoordinates(newAddress.lat, newAddress.lng),
                      };

                      if (editingAddress) {
                        // Update existing address via backend API
                        await updateAddressMutation({
                          addressId: editingAddress.id,
                          ...addressData,
                        }).unwrap();
                      } else {
                        // Add new address via backend API
                        await addAddressMutation(addressData).unwrap();
                      }

                      // Refresh addresses from MongoDB
                      await refetchAddresses();

                      // Dispatch custom event to notify other components
                      window.dispatchEvent(new CustomEvent("addressesUpdated"));
                      setShowAddForm(false);
                      setEditingAddress(null);
                      showSuccess(
                        editingAddress
                          ? "Address updated successfully!"
                          : "Address added successfully!"
                      );
                    } catch (error: any) {
                      showError(
                        error?.data?.message || 
                        error?.message || 
                        "Failed to save address. Please try again."
                      );
                    }
                  }}
                  isSaving={isAddingAddress || isUpdatingAddress}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Address Form Component
interface AddressFormProps {
  address?: Address | null;
  autoFillData?: Partial<Address> | null;
  onClose: () => void;
  onSave: (address: Omit<Address, "id" | "isDefault"> & { postal_district?: string; admin_district?: string }) => void;
  isSaving?: boolean;
}

const AddressForm: React.FC<AddressFormProps> = ({
  address,
  autoFillData,
  onClose,
  onSave,
  isSaving = false,
}) => {
  // Priority: address (for editing) > autoFillData (from location) > empty
  const [formData, setFormData] = useState({
    name: address?.name || autoFillData?.name || "",
    address: address?.address || autoFillData?.address || "",
    city: address?.city || autoFillData?.city || "",
    state: address?.state || autoFillData?.state || "",
    postal_district: address?.postal_district || "",
    admin_district: address?.admin_district || "",
    pincode: address?.pincode || autoFillData?.pincode || "",
    phone: address?.phone || autoFillData?.phone || "",
    label: address?.label || "HOME",
    ...getValidAddressCoordinates(
      address?.lat ?? autoFillData?.lat,
      address?.lng ?? autoFillData?.lng
    ),
  });

  const [availableCities, setAvailableCities] = useState<string[]>([]);
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [pincodeStatus, setPincodeStatus] = useState<{
    message: string;
    isChecking: boolean;
    isResolved: boolean;
    isDeliverable: boolean;
  }>({
    message: "",
    isChecking: false,
    isResolved: false,
    isDeliverable: false,
  });

  const resolvePincode = async (pincode: string) => {
    setPincodeStatus({
      message: "Checking pincode...",
      isChecking: true,
      isResolved: false,
      isDeliverable: false,
    });
    setAvailableCities([]);
    setShowCityDropdown(false);

    try {
      const response = await fetch(toApiUrl(`/pincode/check/${pincode}`), {
        credentials: "include",
      });
      const data = await response.json();

      if (response.ok && data?.deliverable && data?.state) {
        const resolvedState = data.state || "";
        const postalDistrict = data.postal_district || "";
        const adminDistrict = data.admin_district || postalDistrict;
        const cities = data.cities || [];

        if (!resolvedState || !postalDistrict) {
          setFormData((prev) => ({
            ...prev,
            state: "",
            postal_district: "",
            admin_district: "",
          }));
          setPincodeStatus({
            message: "Enter a valid pincode to continue",
            isChecking: false,
            isResolved: false,
            isDeliverable: false,
          });
          return;
        }

        // Authoritative from pincode: state + districts only.
        // City/Village is always user-entered and NOT validated against dataset.
        setFormData((prev) => ({
          ...prev,
          state: resolvedState,
          postal_district: postalDistrict,
          admin_district: adminDistrict,
        }));

        setAvailableCities(Array.isArray(cities) ? cities : []);
        setShowCityDropdown(Array.isArray(cities) && cities.length > 0);

        setPincodeStatus({
          message: "State & District auto-filled. Enter City / Village.",
          isChecking: false,
          isResolved: true,
          isDeliverable: true,
        });
        return;
      }

      setFormData((prev) => ({
        ...prev,
        state: "",
        postal_district: "",
        admin_district: "",
      }));
      setPincodeStatus({
        message: "Enter a valid pincode to continue",
        isChecking: false,
        isResolved: false,
        isDeliverable: false,
      });
    } catch (error) {
      console.error("Error validating pincode:", error);
      setFormData((prev) => ({
        ...prev,
        state: "",
        postal_district: "",
        admin_district: "",
      }));
      setPincodeStatus({
        message: "Enter a valid pincode to continue",
        isChecking: false,
        isResolved: false,
        isDeliverable: false,
      });
    }
  };

  useEffect(() => {
    const cleanedPincode = (formData.pincode || "").replace(/\D/g, "");
    if (cleanedPincode.length === 6) {
      void resolvePincode(cleanedPincode);
    } else {
      setPincodeStatus({
        message: "",
        isChecking: false,
        isResolved: false,
        isDeliverable: false,
      });
      setFormData((prev) => ({
        ...prev,
        state: "",
        postal_district: "",
        admin_district: "",
      }));
    }
  }, []);

  const handlePincodeChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormError(null);
    const raw = e.target.value;
    const cleanedPincode = raw.replace(/\D/g, "").slice(0, 6);

    setFormData((prev) => ({
      ...prev,
      pincode: cleanedPincode,
      lat: undefined,
      lng: undefined,
    }));

    setPincodeStatus({
      message: "",
      isChecking: false,
      isResolved: false,
      isDeliverable: false,
    });
    setFormData((prev) => ({
      ...prev,
      state: "",
      postal_district: "",
      admin_district: "",
    }));
    setAvailableCities([]);
    setShowCityDropdown(false);

    if (cleanedPincode.length === 6) {
      await resolvePincode(cleanedPincode);
    }
  };

  const handleCitySelection = (city: string) => {
    setFormError(null);
    setFormData((prev) => ({ ...prev, city, lat: undefined, lng: undefined }));
    setShowCityDropdown(false);
  };

  const cleanCityDisplayLabel = (city: string): string => {
    if (!city) return city;
    
    const suffixes = [" B O", " S O", " H O"];
    const cityUpper = city.toUpperCase();
    
    for (const suffix of suffixes) {
      if (cityUpper.endsWith(suffix)) {
        return city.slice(0, -suffix.length);
      }
    }
    
    return city;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Validate pincode format
    if (!formData.pincode || formData.pincode.length !== 6 || !/^\d{6}$/.test(formData.pincode)) {
      setFormError("Enter a valid six-digit pincode.");
      return;
    }

    // Validate required fields
    if (!formData.city || formData.city.trim() === "") {
      setFormError("Enter a city or village.");
      return;
    }

    if (!formData.address || formData.address.trim() === "") {
      setFormError("Enter your delivery address.");
      return;
    }

    if (!formData.state || formData.state.trim() === "") {
      setFormError("Select a valid pincode so the state can be resolved.");
      return;
    }

    // Check if pincode is deliverable before submitting
    if (!pincodeStatus.isResolved || pincodeStatus.isChecking || !pincodeStatus.isDeliverable) {
      setFormError("Confirm that delivery is available for this pincode.");
      return; // Don't submit if not deliverable
    }

    onSave(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              {address ? "Edit Address" : "Add New Address"}
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Pincode <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.pincode}
                onChange={handlePincodeChange}
                maxLength={6}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  pincodeStatus.isResolved && pincodeStatus.isDeliverable
                    ? "border-green-500"
                    : pincodeStatus.isResolved && !pincodeStatus.isDeliverable
                    ? "border-red-500"
                    : "border-gray-300"
                }`}
                required
              />
              {pincodeStatus.message && (
                <p
                  className={`text-sm mt-1 ${
                    pincodeStatus.isResolved && pincodeStatus.isDeliverable
                      ? "text-green-600"
                      : pincodeStatus.isResolved && !pincodeStatus.isDeliverable
                      ? "text-red-600"
                      : "text-gray-600"
                  }`}
                >
                  {pincodeStatus.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                City / Village <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={cleanCityDisplayLabel(formData.city)}
                onChange={(e) => {
                  setFormError(null);
                  setFormData((prev) => ({ ...prev, city: e.target.value, lat: undefined, lng: undefined }))
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />

              {showCityDropdown && availableCities.length > 0 && (
                <select
                  value={""}
                  onChange={(e) => {
                    if (e.target.value) {
                      handleCitySelection(e.target.value);
                    }
                  }}
                  className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Suggested localities (optional)</option>
                  {availableCities.map((city) => (
                    <option key={city} value={city}>
                      {cleanCityDisplayLabel(city)}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  District <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.admin_district || ""}
                  readOnly
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  State <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.state}
                  readOnly
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Address <span className="text-red-500">*</span>
              </label>
              <textarea
                value={formData.address}
                onChange={(e) => {
                  setFormError(null);
                  setFormData((prev) => ({ ...prev, address: e.target.value, lat: undefined, lng: undefined }))
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                rows={3}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                value={formData.phone}
                inputMode="numeric"
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 10);
                  setFormData({ ...formData, phone: digitsOnly });
                }}
                maxLength={10}
                minLength={10}
                pattern="[6-9][0-9]{9}"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Label <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.label}
                onChange={(e) =>
                  setFormData({ ...formData, label: e.target.value })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              >
                <option value="HOME">Home</option>
                <option value="OFFICE">Office</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  isSaving ||
                  pincodeStatus.isChecking ||
                  !pincodeStatus.isResolved ||
                  !pincodeStatus.isDeliverable ||
                  !formData.city ||
                  !formData.city.trim()
                }
                className={`flex-1 px-4 py-2 rounded-lg transition-colors ${
                  isSaving ||
                  pincodeStatus.isChecking ||
                  !pincodeStatus.isResolved ||
                  !pincodeStatus.isDeliverable ||
                  !formData.city ||
                  !formData.city.trim()
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : "bg-blue-600 text-white hover:bg-blue-700"
                }`}
              >
                {isSaving ? "Saving…" : address ? "Update Address" : "Add Address"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AddressesPage;
