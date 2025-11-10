import { useState, useEffect } from "react";

export interface AddressData {
  formattedAddress: string;
  street?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  area?: string;
  locality?: string;
}

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "AIzaSyAcd-wXxmls75QX9izBCRWwdGviRpRlsyQ";

export const useReverseGeocode = (latitude: number | null, longitude: number | null) => {
  const [address, setAddress] = useState<AddressData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!latitude || !longitude) {
      setAddress(null);
      return;
    }

    const fetchAddress = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(
          `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${GOOGLE_MAPS_API_KEY}`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch address");
        }

        const data = await response.json();

        if (data.status === "OK" && data.results && data.results.length > 0) {
          const result = data.results[0];
          const addressComponents = result.address_components;

          // Extract address components
          const getComponent = (types: string[]) => {
            const component = addressComponents.find((comp: any) =>
              types.some((type) => comp.types.includes(type))
            );
            return component?.long_name || "";
          };

          const addressData: AddressData = {
            formattedAddress: result.formatted_address,
            street: getComponent(["route"]) || getComponent(["street_address"]),
            area: getComponent(["sublocality_level_1", "sublocality_level_2", "sublocality"]) || 
                  getComponent(["neighborhood"]),
            locality: getComponent(["locality"]),
            city: getComponent(["locality", "administrative_area_level_2"]),
            state: getComponent(["administrative_area_level_1"]),
            country: getComponent(["country"]),
            postalCode: getComponent(["postal_code"]),
          };

          setAddress(addressData);
        } else {
          throw new Error(data.error_message || "No results found");
        }
      } catch (err) {
        console.error("Geocoding error:", err);
        setError(err instanceof Error ? err.message : "Failed to get address");
      } finally {
        setLoading(false);
      }
    };

    fetchAddress();
  }, [latitude, longitude]);

  return { address, loading, error };
};
