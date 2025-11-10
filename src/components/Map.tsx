import { useEffect, useState, useMemo } from "react";
import { GoogleMap, LoadScript, Marker, Circle, InfoWindow } from "@react-google-maps/api";

interface MapMarker {
  lat: number;
  lng: number;
  title?: string;
  icon?: string;
  category?: 'accident' | 'crime' | 'disaster';
}

interface MapProps {
  latitude: number;
  longitude: number;
  zoom?: number;
  height?: string;
  showAccuracyCircle?: boolean;
  accuracy?: number;
  markers?: MapMarker[];
  address?: string;
}

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "AIzaSyAcd-wXxmls75QX9izBCRWwdGviRpRlsyQ";

// Memoize libraries array to prevent re-renders
const libraries: ("places")[] = ["places"];

const containerStyle = {
  width: "100%",
  height: "400px",
};

const Map = ({
  latitude,
  longitude,
  zoom = 15,
  height = "400px",
  showAccuracyCircle = false,
  accuracy = 0,
  markers = [],
  address,
}: MapProps) => {
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [selectedMarker, setSelectedMarker] = useState<MapMarker | null>(null);
  const [showCurrentLocationInfo, setShowCurrentLocationInfo] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [center, setCenter] = useState({
    lat: latitude,
    lng: longitude,
  });

  useEffect(() => {
    setCenter({
      lat: latitude,
      lng: longitude,
    });
  }, [latitude, longitude]);

  const onLoad = (map: google.maps.Map) => {
    setMap(map);
    setIsLoaded(true);
  };

  const onUnmount = () => {
    setMap(null);
  };

  const customContainerStyle = {
    ...containerStyle,
    height: height,
  };

  const getMarkerColor = (category?: 'accident' | 'crime' | 'disaster') => {
    switch (category) {
      case 'accident':
        return "#FF9800"; // Orange
      case 'crime':
        return "#F44336"; // Red
      case 'disaster':
        return "#9C27B0"; // Purple
      default:
        return "#EA4335"; // Default red
    }
  };

  // Create marker icons only after Google Maps is loaded
  const createMarkerIcon = (color: string, scale: number = 10) => {
    if (typeof google === 'undefined') return undefined;
    
    return {
      path: google.maps.SymbolPath.CIRCLE,
      scale: scale,
      fillColor: color,
      fillOpacity: 1,
      strokeColor: "#ffffff",
      strokeWeight: 2,
    };
  };

  return (
    <LoadScript 
      googleMapsApiKey={GOOGLE_MAPS_API_KEY}
      libraries={libraries}
    >
      <GoogleMap
        mapContainerStyle={customContainerStyle}
        center={center}
        zoom={zoom}
        onLoad={onLoad}
        onUnmount={onUnmount}
        options={{
          zoomControl: true,
          streetViewControl: true,
          mapTypeControl: true,
          fullscreenControl: true,
        }}
      >
        {isLoaded && (
          <>
            {/* Current Location Marker */}
            <Marker
              position={center}
              title="Your Current Location"
              onClick={() => setShowCurrentLocationInfo(true)}
              icon={createMarkerIcon("#4285F4", 10)}
            />

            {/* Current Location Info Window */}
            {showCurrentLocationInfo && (
              <InfoWindow
                position={center}
                onCloseClick={() => setShowCurrentLocationInfo(false)}
              >
                <div className="p-2 max-w-xs">
                  <h3 className="font-semibold text-base mb-1">📍 Your Current Location</h3>
                  {address && (
                    <p className="text-sm text-gray-700 mb-2">{address}</p>
                  )}
                  <p className="text-xs text-gray-500">
                    {latitude.toFixed(6)}, {longitude.toFixed(6)}
                  </p>
                  {accuracy && (
                    <p className="text-xs text-gray-500 mt-1">
                      Accuracy: ±{accuracy.toFixed(0)}m
                    </p>
                  )}
                </div>
              </InfoWindow>
            )}

            {/* Accuracy Circle */}
            {showAccuracyCircle && accuracy > 0 && (
              <Circle
                center={center}
                radius={accuracy}
                options={{
                  fillColor: "#4285F4",
                  fillOpacity: 0.1,
                  strokeColor: "#4285F4",
                  strokeOpacity: 0.3,
                  strokeWeight: 1,
                }}
              />
            )}

            {/* Additional Markers */}
            {markers.map((marker, index) => (
              <Marker
                key={index}
                position={{ lat: marker.lat, lng: marker.lng }}
                title={marker.title || `Marker ${index + 1}`}
                onClick={() => setSelectedMarker(marker)}
                icon={marker.icon || createMarkerIcon(getMarkerColor(marker.category), 8)}
              />
            ))}

            {/* Info Window for selected marker */}
            {selectedMarker && (
              <InfoWindow
                position={{ lat: selectedMarker.lat, lng: selectedMarker.lng }}
                onCloseClick={() => setSelectedMarker(null)}
              >
                <div className="p-2">
                  <h3 className="font-semibold">{selectedMarker.title}</h3>
                  {selectedMarker.category && (
                    <p className="text-sm capitalize">{selectedMarker.category}</p>
                  )}
                </div>
              </InfoWindow>
            )}
          </>
        )}
      </GoogleMap>
    </LoadScript>
  );
};

export default Map;