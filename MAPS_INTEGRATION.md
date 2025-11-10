# Google Maps Integration - SOSphere Nexus

## Overview
This document describes the Google Maps integration for real-time location tracking and emergency visualization in the SOSphere Nexus application.

## Features Implemented

### 1. **Real-Time Location Tracking**
- Uses browser's Geolocation API with `watchPosition` for continuous location updates
- Displays current latitude, longitude, and accuracy
- Shows location status badge

### 2. **Interactive Google Maps**
- Embedded Google Maps using `@react-google-maps/api`
- Shows user's current location with a blue marker
- Displays accuracy circle around current position
- Zoom, street view, and map type controls enabled

### 3. **Emergency Event Markers**
- Recent SOS events (up to 5) displayed on the map
- Color-coded markers based on emergency category:
  - 🟠 **Orange**: Accident
  - 🔴 **Red**: Crime
  - 🟣 **Purple**: Disaster
- Click markers to see event details in info window

### 4. **Environment Configuration**
- API key stored in `.env` file as `VITE_GOOGLE_MAPS_API_KEY`
- Fallback to hardcoded key if environment variable is not set

## Components Created/Modified

### New Components
1. **`src/components/Map.tsx`**
   - Reusable Google Maps component
   - Props: latitude, longitude, zoom, height, markers, accuracy
   - Features: Info windows, custom markers, accuracy circles

### Modified Components
1. **`src/pages/UserDashboard.tsx`**
   - Added Map import and integration
   - Displays map in location status card
   - Shows recent SOS events on map

2. **`src/hooks/useLocation.ts`**
   - Enhanced with `watchPosition` parameter
   - Enables real-time location tracking
   - Returns location, error, loading states, and refetch function

3. **`.env`**
   - Added `VITE_GOOGLE_MAPS_API_KEY`

## API Key Details
**Google Maps API Key:** `AIzaSyAcd-wXxmls75QX9izBCRWwdGviRpRlsyQ`

### APIs Enabled
Ensure the following APIs are enabled in Google Cloud Console:
- Maps JavaScript API
- Geocoding API (for future address lookup)
- Places API (for future location search)

## Current Location Data
The application is configured to use the location:
- **Latitude:** 30.764609
- **Longitude:** 76.575242
- **Location:** Chandigarh, India (approximate)

## Usage

### In UserDashboard
```tsx
import Map from "@/components/Map";

// Enable real-time tracking
const { location, loading: locationLoading } = useLocation(true);

// Display map with current location
<Map
  latitude={location.latitude}
  longitude={location.longitude}
  zoom={16}
  height="400px"
  showAccuracyCircle={true}
  accuracy={location.accuracy}
  markers={sosEvents.map(event => ({
    lat: event.latitude,
    lng: event.longitude,
    title: `${event.category.toUpperCase()} - ${event.status}`,
    category: event.category,
  }))}
/>
```

## Future Enhancements

1. **Geofencing**
   - Alert when user enters/exits specific areas
   - Define safe zones

2. **Route Planning**
   - Show route to nearest emergency responder
   - Calculate ETA for help arrival

3. **Heatmap**
   - Visualize emergency density in different areas
   - Historical data visualization

4. **Address Lookup**
   - Reverse geocoding to show street address
   - Search for locations by address

5. **Nearby Services**
   - Show nearby hospitals, police stations, fire stations
   - Integration with Places API

6. **Live Tracking**
   - Share live location with emergency contacts
   - Track responder location in real-time

## Testing

To test the integration:
1. Navigate to User Dashboard
2. Allow location permissions when prompted
3. Verify your location appears on the map
4. Create a test SOS event
5. Verify the event marker appears on the map
6. Click on markers to see event details

## Troubleshooting

### Location Not Working
- Ensure browser has location permissions
- Check if HTTPS is enabled (required for geolocation)
- Verify browser supports Geolocation API

### Map Not Loading
- Verify API key is valid and has Maps JavaScript API enabled
- Check browser console for API errors
- Ensure billing is enabled in Google Cloud Console

### Markers Not Showing
- Verify SOS events have valid latitude/longitude
- Check that events array is not empty
- Inspect browser console for errors

## Security Notes

⚠️ **Important:** The API key is exposed in the client-side code. For production:
1. Enable API key restrictions in Google Cloud Console
2. Restrict to specific domains/URLs
3. Set usage quotas to prevent abuse
4. Consider using a backend proxy for sensitive API calls
5. Monitor API usage regularly

## Resources

- [Google Maps JavaScript API Documentation](https://developers.google.com/maps/documentation/javascript)
- [React Google Maps API Documentation](https://react-google-maps-api-docs.netlify.app/)
- [Geolocation API Documentation](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation_API)
