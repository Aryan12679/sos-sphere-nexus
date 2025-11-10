import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';

const DiagnosticPage = () => {
  const [googleMapsLoaded, setGoogleMapsLoaded] = useState(false);
  const [placesLibraryLoaded, setPlacesLibraryLoaded] = useState(false);
  const [testLocation] = useState({ lat: 30.764715, lng: 76.575150 });
  const [testResults, setTestResults] = useState<any[]>([]);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const checkInterval = setInterval(() => {
      setGoogleMapsLoaded(!!window.google?.maps);
      setPlacesLibraryLoaded(!!window.google?.maps?.places);
    }, 500);

    return () => clearInterval(checkInterval);
  }, []);

  const runPlacesTest = async () => {
    setTesting(true);
    setError(null);
    setTestResults([]);

    try {
      if (!window.google?.maps?.places) {
        throw new Error('Google Maps Places library not loaded');
      }

      const mapDiv = document.createElement('div');
      const map = new google.maps.Map(mapDiv);
      const service = new google.maps.places.PlacesService(map);

      const request: google.maps.places.PlaceSearchRequest = {
        location: new google.maps.LatLng(testLocation.lat, testLocation.lng),
        radius: 10000,
        type: 'hospital',
      };

      service.nearbySearch(request, (results, status) => {
        console.log('Test search status:', status);
        console.log('Test search results:', results);

        if (status === google.maps.places.PlacesServiceStatus.OK && results) {
          setTestResults(results.slice(0, 5));
        } else {
          setError(`Search failed with status: ${status}`);
        }
        setTesting(false);
      });
    } catch (err: any) {
      setError(err.message);
      setTesting(false);
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">Google Places API Diagnostics</h1>

      <Card>
        <CardHeader>
          <CardTitle>Library Status</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            {googleMapsLoaded ? (
              <CheckCircle2 className="text-green-500" />
            ) : (
              <XCircle className="text-red-500" />
            )}
            <span>Google Maps API: {googleMapsLoaded ? 'Loaded' : 'Not Loaded'}</span>
          </div>
          <div className="flex items-center gap-2">
            {placesLibraryLoaded ? (
              <CheckCircle2 className="text-green-500" />
            ) : (
              <XCircle className="text-red-500" />
            )}
            <span>Places Library: {placesLibraryLoaded ? 'Loaded' : 'Not Loaded'}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Test Location Search</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Test location: {testLocation.lat}, {testLocation.lng} (Chandigarh area)
          </p>
          <Button 
            onClick={runPlacesTest} 
            disabled={!placesLibraryLoaded || testing}
          >
            {testing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Run Hospital Search Test
          </Button>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {testResults.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-semibold">Found {testResults.length} hospitals:</h3>
              {testResults.map((place, index) => (
                <div key={index} className="p-3 border rounded">
                  <p className="font-medium">{place.name}</p>
                  <p className="text-sm text-muted-foreground">{place.vicinity}</p>
                  {place.rating && (
                    <p className="text-sm">Rating: {place.rating} ⭐</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Console Output</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Check your browser's developer console (F12) for detailed logs
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default DiagnosticPage;
