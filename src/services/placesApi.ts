// Google Places API Service for finding nearby emergency services
// Using Google Maps JavaScript API Places Service (client-side compatible)

export interface PlaceResult {
  place_id?: string;
  name?: string;
  vicinity?: string;
  formatted_address?: string;
  geometry?: google.maps.places.PlaceGeometry;
  rating?: number;
  user_ratings_total?: number;
  opening_hours?: google.maps.places.PlaceOpeningHours;
  distance?: number;
}

export type EmergencyServiceType = 'hospital' | 'police' | 'disaster_relief';

const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return d;
};

const deg2rad = (deg: number): number => {
  return deg * (Math.PI / 180);
};

// Helper to search places using Google Maps Places Service
const searchNearbyPlaces = (
  location: { lat: number; lng: number },
  radius: number,
  type?: string,
  keyword?: string
): Promise<PlaceResult[]> => {
  return new Promise((resolve, reject) => {
    if (!window.google || !window.google.maps) {
      console.error('Google Maps API not loaded yet. Please wait for the map to load.');
      resolve([]);
      return;
    }

    if (!window.google.maps.places) {
      console.error('Google Maps Places library not loaded. Make sure libraries=["places"] is set in LoadScript.');
      resolve([]);
      return;
    }

    console.log(`Searching for ${type || keyword} within ${radius}m of ${location.lat},${location.lng}`);

    try {
      // Create a temporary div for the PlacesService
      const mapDiv = document.createElement('div');
      const map = new google.maps.Map(mapDiv);
      const service = new google.maps.places.PlacesService(map);

      const request: google.maps.places.PlaceSearchRequest = {
        location: new google.maps.LatLng(location.lat, location.lng),
        radius,
      };

      if (type) {
        request.type = type;
      }
      if (keyword) {
        request.keyword = keyword;
      }

      service.nearbySearch(request, (results, status) => {
        console.log(`Search status: ${status}, Results: ${results?.length || 0}`);
        if (results && results.length > 0) {
          console.log('Sample result:', results[0]);
        }
        
        if (status === google.maps.places.PlacesServiceStatus.OK && results) {
          const placesWithDistance = results.map((place) => {
            const lat = place.geometry?.location?.lat();
            const lng = place.geometry?.location?.lng();
            const distance = lat && lng ? calculateDistance(location.lat, location.lng, lat, lng) : 999;
            
            return {
              place_id: place.place_id,
              name: place.name,
              vicinity: place.vicinity,
              formatted_address: place.formatted_address,
              geometry: place.geometry,
              rating: place.rating,
              user_ratings_total: place.user_ratings_total,
              opening_hours: place.opening_hours,
              distance,
            };
          });

          resolve(placesWithDistance.sort((a, b) => (a.distance || 0) - (b.distance || 0)));
        } else {
          console.log(`Places search failed with status: ${status}`);
          resolve([]);
        }
      });
    } catch (error) {
      console.error('Error in searchNearbyPlaces:', error);
      resolve([]);
    }
  });
};

export const findNearbyHospitals = async (
  latitude: number,
  longitude: number,
  radius: number = 10000 // Default 10km
): Promise<PlaceResult[]> => {
  console.log(`🏥 Finding hospitals at ${latitude},${longitude} within ${radius}m`);
  try {
    const results = await searchNearbyPlaces(
      { lat: latitude, lng: longitude },
      radius,
      'hospital'
    );

    console.log(`✅ Found ${results.length} hospitals`);
    if (results.length > 0) {
      return results;
    }

    console.log('🔄 Trying fallback search for emergency medical services...');
    // Fallback: search for emergency medical services
    const fallbackResults = await searchNearbyPlaces(
      { lat: latitude, lng: longitude },
      radius,
      undefined,
      'emergency medical'
    );
    console.log(`✅ Fallback found ${fallbackResults.length} results`);
    return fallbackResults;
  } catch (error) {
    console.error('❌ Error fetching hospitals:', error);
    return [];
  }
};

export const findNearbyPoliceStations = async (
  latitude: number,
  longitude: number,
  radius: number = 10000 // Default 10km
): Promise<PlaceResult[]> => {
  console.log(`🚓 Finding police stations at ${latitude},${longitude} within ${radius}m`);
  try {
    const results = await searchNearbyPlaces(
      { lat: latitude, lng: longitude },
      radius,
      'police'
    );
    console.log(`✅ Found ${results.length} police stations`);
    return results;
  } catch (error) {
    console.error('❌ Error fetching police stations:', error);
    return [];
  }
};

export const findDisasterReliefCenters = async (
  latitude: number,
  longitude: number,
  radius: number = 15000 // Default 15km
): Promise<PlaceResult[]> => {
  console.log(`🆘 Finding disaster relief centers at ${latitude},${longitude} within ${radius}m`);
  try {
    // Search for fire stations as they often coordinate disaster relief
    const fireStations = await searchNearbyPlaces(
      { lat: latitude, lng: longitude },
      radius,
      'fire_station'
    );

    // Search for government offices which may include disaster management
    const govOffices = await searchNearbyPlaces(
      { lat: latitude, lng: longitude },
      radius,
      'local_government_office'
    );

    // Combine and deduplicate
    const allPlaces = [...fireStations, ...govOffices];
    const uniquePlaces = allPlaces.filter(
      (place, index, self) =>
        index === self.findIndex((p) => p.place_id === place.place_id)
    );

    console.log(`✅ Found ${uniquePlaces.length} disaster relief centers (${fireStations.length} fire stations + ${govOffices.length} gov offices)`);
    return uniquePlaces.sort((a, b) => (a.distance || 0) - (b.distance || 0));
  } catch (error) {
    console.error('❌ Error fetching disaster relief centers:', error);
    return [];
  }
};

export const getDirectionsUrl = (
  destinationLat: number,
  destinationLng: number,
  destinationName?: string
): string => {
  return `https://www.google.com/maps/dir/?api=1&destination=${destinationLat},${destinationLng}&destination_place_id=${destinationName || ''}`;
};
