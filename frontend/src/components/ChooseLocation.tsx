import React, { useState } from "react";
import { MapPin, Check, X, Navigation, Loader2, AlertCircle, MapPinOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useGeolocation } from "../hooks/useGeolocation";
import { useLanguage } from "../contexts/LanguageContext";
import { getAddressId } from "../utils/addressSelection";
import { toApiUrl } from "../config/runtime";

interface Address {
  id?: string;
  _id?: string;
  label: string;
  city: string;
  state: string;
  pincode: string;
  addressLine: string;
  isDefault?: boolean;
}

interface ChooseLocationProps {
  isOpen: boolean;
  onClose: () => void;
  onAddressSelect: (addressId: string) => void | Promise<void>;
  addresses: Address[];
  defaultAddressId?: string | null;
}

function getLocationSettingsHintKey(): string {
  const userAgent = navigator.userAgent;
  if (/Safari/i.test(userAgent) && !/(Chrome|Chromium|CriOS|Edg|OPR)/i.test(userAgent)) {
    return "location.safariSettingsPath";
  }
  if (/Firefox/i.test(userAgent)) return "location.firefoxSettingsPath";
  if (/(Chrome|Chromium|CriOS|Edg|OPR)/i.test(userAgent)) return "location.chromiumSettingsPath";
  return "location.genericSettingsPath";
}

const ChooseLocation: React.FC<ChooseLocationProps> = ({
  isOpen,
  onClose,
  onAddressSelect,
  addresses,
  defaultAddressId,
}) => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const locationSettingsHintKey = getLocationSettingsHintKey();
  
  const [isDeliverableError, setIsDeliverableError] = useState<string>("");
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const {
    loading: isDetectingLocation,
    error: geoError,
    permissionState,
    requestPosition,
  } = useGeolocation();

  const handleAddressClick = async (addressId: string) => {
    setSelectionError(null);
    try {
      await onAddressSelect(addressId);
      onClose();
    } catch {
      setSelectionError("Could not select this address. Please try again.");
    }
  };

  const handleUseCurrentLocation = async () => {
    setIsDeliverableError("");

    const position = await requestPosition();

    if (!position) {
      return;
    }

    const { latitude, longitude } = position.coords;

    try {
      const response = await fetch(
        toApiUrl(`/location/reverse-geocode?lat=${latitude}&lng=${longitude}`),
        { credentials: "include" }
      );
      const data = await response.json();

      if (data.success && data.data && data.data.pincode) {
        const detectedPincode = data.data.pincode;
        const serviceabilityResponse = await fetch(
          toApiUrl(`/pincode/check/${detectedPincode}`),
          { credentials: "include" }
        );
        const serviceability = serviceabilityResponse.ok
          ? await serviceabilityResponse.json()
          : null;
        const isDeliverable = Boolean(
          serviceability?.deliverable && serviceability?.state && serviceability?.postal_district
        );

        if (!isDeliverable) {
          setIsDeliverableError(
            t("location.deliveryNotAvailable", { pincode: detectedPincode })
          );
          return;
        }

        const locationData = {
          addressLine: data.data.address || "",
          city: data.data.city || "",
          state: data.data.state || "",
          pincode: detectedPincode,
          lat: latitude,
          lng: longitude,
        };

        localStorage.setItem("autofillAddress", JSON.stringify(locationData));
        onClose();
        navigate("/addresses");
      } else {
        setIsDeliverableError("Could not determine your address. Try again or enter it manually.");
      }
    } catch {
      setIsDeliverableError("Could not determine your address. Try again or enter it manually.");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-800">
              {t("location.chooseLocation")}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {(selectionError || isDeliverableError) && (
            <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {selectionError || isDeliverableError}
            </div>
          )}

          {/* Saved Addresses */}
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-gray-700">
              {t("location.savedAddresses")}
            </h4>
            {addresses.length > 0 ? (
              <div className="space-y-2">
                {addresses.map((addr) => {
                  const addressId = getAddressId(addr);
                  const isDefault = Boolean(addressId && defaultAddressId && addressId === String(defaultAddressId));
                  return (
                  <button
                    type="button"
                    key={addressId || `${addr.label}-${addr.pincode}`}
                    disabled={!addressId}
                    onClick={() => addressId && void handleAddressClick(addressId)}
                    className={`w-full text-left p-4 border rounded-lg cursor-pointer transition-all hover:shadow-md ${
                      isDefault
                        ? "border-blue-200 bg-blue-50"
                        : "border-gray-200 bg-white hover:border-gray-300"
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <MapPin
                        className={`h-5 w-5 flex-shrink-0 ${
                          isDefault
                            ? "text-blue-600"
                            : "text-gray-400"
                        }`}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {addr.label}
                        </p>
                        <p className="text-xs text-gray-600 truncate">
                          {addr.city}, {addr.state} - {addr.pincode}
                        </p>
                      </div>
                      {isDefault && (
                        <Check className="h-5 w-5 text-blue-600" />
                      )}
                    </div>
                  </button>
                );})}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <MapPin className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <p className="text-sm">{t("location.noSavedAddresses")}</p>
                <p className="text-xs text-gray-400 mt-1">
                  {t("location.addNewToStart")}
                </p>
              </div>
            )}
          </div>

          {/* Use My Current Location Button */}
          <div className="pt-4 border-t border-gray-200 space-y-3">
            <button
              onClick={handleUseCurrentLocation}
              disabled={isDetectingLocation}
              className="w-full p-4 bg-white border-2 border-gray-300 hover:border-blue-500 hover:bg-blue-50 text-gray-700 hover:text-blue-700 rounded-lg font-medium transition-colors flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isDetectingLocation ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>{t("location.detectingLocation")}</span>
                </>
              ) : (
                <>
                  <Navigation className="w-5 h-5" />
                  <span>{t("location.useCurrentLocation")}</span>
                </>
              )}
            </button>

            {/* Permission Denied - Special UI */}
            {permissionState === "denied" && !isDetectingLocation && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="flex items-start gap-3">
                  <MapPinOff className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-amber-800">
                      📍 {t("location.accessDisabled")}
                    </p>
                    <p className="text-xs text-amber-700 mt-1">
                      {t("location.enableInSettings")}
                    </p>
                    <p className="text-xs text-amber-600 mt-1">
                      {t(locationSettingsHintKey)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Geolocation Error - Soft Warning */}
            {geoError && geoError.type !== "permission_denied" && !isDetectingLocation && (
              <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-gray-500 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-gray-700">
                    {geoError.type === "timeout"
                      ? "We couldn't get a current location. Try again or add your address manually below."
                      : geoError.message}
                  </p>
                </div>
              </div>
            )}

            {/* Deliverability Error */}
            {isDeliverableError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-800">{isDeliverableError}</p>
              </div>
            )}

            {/* Add New Address Button */}
            <button
              onClick={() => {
                onClose();
                navigate("/addresses");
              }}
              className="w-full p-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center space-x-2"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                />
              </svg>
              <span>{t("location.addNewAddress")}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChooseLocation;
