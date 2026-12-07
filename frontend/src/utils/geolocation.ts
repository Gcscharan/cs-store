// Geolocation utilities for current location detection and reverse geocoding

export interface LocationData {
  pincode: string;
  city: string;
  state: string;
  address: string;
  lat: number;
  lng: number;
}

// Get current location using browser geolocation API
export const getCurrentLocation = (): Promise<GeolocationPosition> => {
  if (!navigator.geolocation) {
    return Promise.reject(new Error("Geolocation is not supported by this browser"));
  }

  const requestPosition = (options: PositionOptions) => {
    let watchdog: ReturnType<typeof setTimeout>;
    const nativeRequest = new Promise<GeolocationPosition>((resolve, reject) => {
      try {
        navigator.geolocation.getCurrentPosition(resolve, reject, options);
      } catch (error) {
        reject(error);
      }
    });
    const hardTimeout = new Promise<never>((_, reject) => {
      // Browser permission prompts can suspend getCurrentPosition beyond its
      // native timeout. Bound the UI wait independently of that callback.
      watchdog = setTimeout(() => {
        reject(Object.assign(new Error("Location request timed out"), { code: 3 }));
      }, (options.timeout ?? 10000) + 1500);
    });

    return Promise.race([nativeRequest, hardTimeout]).finally(() => clearTimeout(watchdog));
  };

  // A GPS-only fix can time out indoors or on desktop browsers. Retry with
  // network/cached location so the address form can still be prefilled.
  return requestPosition({
    enableHighAccuracy: true,
    timeout: 8000,
    maximumAge: 30000,
  }).catch((firstError: GeolocationPositionError) => {
    console.warn("[geolocation] high-accuracy attempt failed", {
      code: typeof firstError?.code === "number" ? firstError.code : "unknown",
    });
    if (firstError?.code === 1) throw firstError; // Permission denied is final.

    return requestPosition({
      enableHighAccuracy: false,
      timeout: 12000,
      maximumAge: 300000,
    }).catch((fallbackError) => {
      console.warn("[geolocation] coarse fallback failed", {
        code: typeof (fallbackError as GeolocationPositionError)?.code === "number"
          ? (fallbackError as GeolocationPositionError).code
          : "unknown",
      });
      throw fallbackError;
    });
  });
};

// Reverse geocode coordinates to get address information using backend API
export const reverseGeocode = async (
  lat: number,
  lng: number
): Promise<LocationData | null> => {
  try {
    const response = await fetch(
      `/api/location/reverse-geocode?lat=${lat}&lng=${lng}`
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || "Failed to fetch location data");
    }

    const data = await response.json();

    if (!data.success || !data.data) {
      throw new Error(data.message || "No address data found");
    }

    return data.data;
  } catch (error) {
    console.error("Reverse geocoding error:", error);
    return null;
  }
};

// Get current location with reverse geocoding
export const getCurrentLocationWithAddress =
  async (): Promise<LocationData | null> => {
    try {
      const position = await getCurrentLocation();
      const locationData = await reverseGeocode(
        position.coords.latitude,
        position.coords.longitude
      );

      return locationData;
    } catch (error) {
      console.error("Error getting current location with address:", error);
      return null;
    }
  };
