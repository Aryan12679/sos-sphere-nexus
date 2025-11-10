import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "@/hooks/useLocation";
import { useReverseGeocode } from "@/hooks/useReverseGeocode";
import { supabase } from "@/integrations/supabase/client";
import { 
  AlertCircle, 
  Car, 
  Shield, 
  CloudRain, 
  MapPin, 
  Phone,
  QrCode,
  History,
  Mic,
  LogOut,
  User,
  RefreshCw,
  Hospital,
  Radio
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { generateQRCode } from "@/utils/qrcode";
import Map from "@/components/Map";
import NearbyServices from "@/components/NearbyServices";
import { 
  findNearbyHospitals, 
  findNearbyPoliceStations, 
  findDisasterReliefCenters,
  PlaceResult 
} from "@/services/placesApi";

type EmergencyCategory = 'accident' | 'crime' | 'disaster';
type SosStatus = 'pending' | 'active' | 'resolved' | 'cancelled';

interface SosEvent {
  id: string;
  category: EmergencyCategory;
  status: SosStatus;
  latitude: number;
  longitude: number;
  created_at: string;
  qr_code: string | null;
}

const UserDashboard = () => {
  const { user, signOut, loading: authLoading } = useAuth();
  const { location, loading: locationLoading, refetch: refetchLocation } = useLocation(true); // Enable real-time tracking
  const { address, loading: addressLoading } = useReverseGeocode(
    location?.latitude || null,
    location?.longitude || null
  );
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const [sosEvents, setSosEvents] = useState<SosEvent[]>([]);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<EmergencyCategory | null>(null);
  const [lastAddress, setLastAddress] = useState<string>("");
  
  // Nearby services state
  const [nearbyHospitals, setNearbyHospitals] = useState<PlaceResult[]>([]);
  const [nearbyPolice, setNearbyPolice] = useState<PlaceResult[]>([]);
  const [nearbyDisasterRelief, setNearbyDisasterRelief] = useState<PlaceResult[]>([]);
  const [loadingHospitals, setLoadingHospitals] = useState(false);
  const [loadingPolice, setLoadingPolice] = useState(false);
  const [loadingDisasterRelief, setLoadingDisasterRelief] = useState(false);
  const [hospitalRadius, setHospitalRadius] = useState(10000);
  const [policeRadius, setPoliceRadius] = useState(10000);
  const [disasterRadius, setDisasterRadius] = useState(15000);

  // Show toast when address updates
  useEffect(() => {
    if (address?.formattedAddress && address.formattedAddress !== lastAddress && lastAddress !== "") {
      toast({
        title: "📍 Location Updated",
        description: `You are now at: ${address.area || address.locality || address.city}`,
      });
    }
    if (address?.formattedAddress) {
      setLastAddress(address.formattedAddress);
    }
  }, [address?.formattedAddress]);

  // Load nearby services when location changes
  useEffect(() => {
    if (location) {
      // Wait for Google Maps Places library to be loaded
      const checkAndLoad = () => {
        if (window.google && window.google.maps && window.google.maps.places) {
          console.log('Google Maps Places library is ready');
          loadNearbyServices();
        } else {
          console.log('Waiting for Google Maps Places library...');
          setTimeout(checkAndLoad, 1000);
        }
      };
      
      const timer = setTimeout(checkAndLoad, 1000);
      return () => clearTimeout(timer);
    }
  }, [location?.latitude, location?.longitude]);

  const loadNearbyServices = async () => {
    if (!location) return;
    
    // Double check that Google Maps Places is loaded
    if (!window.google || !window.google.maps || !window.google.maps.places) {
      console.error('Google Maps Places library not loaded yet');
      return;
    }

    console.log('Loading nearby services for location:', location);

    // Load hospitals
    setLoadingHospitals(true);
    try {
      const hospitals = await findNearbyHospitals(location.latitude, location.longitude, hospitalRadius);
      setNearbyHospitals(hospitals);
    } catch (error) {
      console.error('Error loading hospitals:', error);
    } finally {
      setLoadingHospitals(false);
    }

    // Load police stations
    setLoadingPolice(true);
    try {
      const police = await findNearbyPoliceStations(location.latitude, location.longitude, policeRadius);
      setNearbyPolice(police);
    } catch (error) {
      console.error('Error loading police stations:', error);
    } finally {
      setLoadingPolice(false);
    }

    // Load disaster relief centers
    setLoadingDisasterRelief(true);
    try {
      const relief = await findDisasterReliefCenters(location.latitude, location.longitude, disasterRadius);
      setNearbyDisasterRelief(relief);
    } catch (error) {
      console.error('Error loading disaster relief centers:', error);
    } finally {
      setLoadingDisasterRelief(false);
    }
  };

  // Reload hospitals when radius changes
  useEffect(() => {
    if (location && window.google?.maps?.places) {
      setLoadingHospitals(true);
      findNearbyHospitals(location.latitude, location.longitude, hospitalRadius)
        .then(setNearbyHospitals)
        .catch((err) => console.error('Error loading hospitals:', err))
        .finally(() => setLoadingHospitals(false));
    }
  }, [hospitalRadius]);

  // Reload police when radius changes
  useEffect(() => {
    if (location && window.google?.maps?.places) {
      setLoadingPolice(true);
      findNearbyPoliceStations(location.latitude, location.longitude, policeRadius)
        .then(setNearbyPolice)
        .catch((err) => console.error('Error loading police:', err))
        .finally(() => setLoadingPolice(false));
    }
  }, [policeRadius]);

  // Reload disaster relief when radius changes
  useEffect(() => {
    if (location && window.google?.maps?.places) {
      setLoadingDisasterRelief(true);
      findDisasterReliefCenters(location.latitude, location.longitude, disasterRadius)
        .then(setNearbyDisasterRelief)
        .catch((err) => console.error('Error loading disaster relief:', err))
        .finally(() => setLoadingDisasterRelief(false));
    }
  }, [disasterRadius]);

  useEffect(() => {
    if (!user) {
      navigate("/auth");
    }
  }, [user, navigate]);

  // Show loading state while checking auth
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full mx-auto"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Redirect if no user (will also trigger useEffect navigation)
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <p className="text-muted-foreground">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  useEffect(() => {
    loadSosEvents();
    subscribeToEvents();
  }, [user]);

  const loadSosEvents = async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from("sos_events")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10);

    if (error) {
      console.error("Error loading SOS events:", error);
      return;
    }

    setSosEvents(data || []);
  };

  const subscribeToEvents = () => {
    if (!user) return;

    const channel = supabase
      .channel('sos_events_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'sos_events',
          filter: `user_id=eq.${user.id}`
        },
        () => {
          loadSosEvents();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const triggerSOS = async (category: EmergencyCategory, autoTimer: boolean = false) => {
    if (!location) {
      toast({
        title: "Location Required",
        description: "Please enable location services to send SOS",
        variant: "destructive",
      });
      return;
    }

    if (autoTimer) {
      setSelectedCategory(category);
      setCountdown(10);
      return;
    }

    await createSOSEvent(category);
  };

  useEffect(() => {
    if (countdown === null) return;
    
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0 && selectedCategory) {
      createSOSEvent(selectedCategory);
      setCountdown(null);
      setSelectedCategory(null);
    }
  }, [countdown]);

  const cancelCountdown = () => {
    setCountdown(null);
    setSelectedCategory(null);
    toast({
      title: "SOS Cancelled",
      description: "Auto-trigger cancelled",
    });
  };

  const createSOSEvent = async (category: EmergencyCategory) => {
    if (!user || !location) return;

    try {
      const qrCode = generateQRCode(`SOS-${user.id}-${Date.now()}`);
      
      const { data, error } = await supabase
        .from("sos_events")
        .insert({
          user_id: user.id,
          category,
          latitude: location.latitude,
          longitude: location.longitude,
          qr_code: qrCode,
          status: 'pending'
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "SOS Triggered!",
        description: `${category.toUpperCase()} emergency reported. Help is on the way.`,
      });

      loadSosEvents();
    } catch (error) {
      console.error("Error creating SOS event:", error);
      toast({
        title: "Error",
        description: "Failed to send SOS. Please try again.",
        variant: "destructive",
      });
    }
  };

  const startVoiceDetection = () => {
    setIsListening(true);
    
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast({
        title: "Not Supported",
        description: "Voice recognition not supported in this browser",
        variant: "destructive",
      });
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.continuous = false;
    recognition.interimResults = false;
    
    recognition.onresult = async (event: any) => {
      const transcript = event.results[0][0].transcript.toLowerCase();
      console.log("Voice input:", transcript);
      
      const emergencyKeywords = ['help', 'accident', 'crime', 'attack', 'disaster', 'earthquake', 'fire'];
      const hasEmergencyKeyword = emergencyKeywords.some(keyword => transcript.includes(keyword));
      
      if (hasEmergencyKeyword) {
        let category: EmergencyCategory = 'accident';
        if (transcript.includes('crime') || transcript.includes('attack')) category = 'crime';
        if (transcript.includes('disaster') || transcript.includes('earthquake') || transcript.includes('fire')) category = 'disaster';
        
        await triggerSOS(category);
        
        if ('speechSynthesis' in window) {
          const utterance = new SpeechSynthesisUtterance(`Emergency detected. Sending ${category} alert.`);
          window.speechSynthesis.speak(utterance);
        }
      }
      
      setIsListening(false);
    };
    
    recognition.onerror = () => {
      setIsListening(false);
      toast({
        title: "Error",
        description: "Voice recognition failed",
        variant: "destructive",
      });
    };
    
    recognition.start();
  };

  const getCategoryIcon = (category: EmergencyCategory) => {
    switch (category) {
      case 'accident':
        return <Car className="h-5 w-5" />;
      case 'crime':
        return <Shield className="h-5 w-5" />;
      case 'disaster':
        return <CloudRain className="h-5 w-5" />;
    }
  };

  const getCategoryColor = (category: EmergencyCategory) => {
    switch (category) {
      case 'accident':
        return 'bg-emergency-accident text-emergency-accident-foreground';
      case 'crime':
        return 'bg-emergency-crime text-emergency-crime-foreground';
      case 'disaster':
        return 'bg-emergency-disaster text-emergency-disaster-foreground';
    }
  };

  const getStatusColor = (status: SosStatus) => {
    switch (status) {
      case 'pending':
        return 'bg-status-pending';
      case 'active':
        return 'bg-status-active';
      case 'resolved':
        return 'bg-status-resolved';
      case 'cancelled':
        return 'bg-status-cancelled';
    }
  };

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">SOSphere User Dashboard</h1>
            <p className="text-muted-foreground">Emergency Response Portal</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              <User className="h-4 w-4 mr-2" />
              {user.email}
            </Button>
            <Button variant="outline" size="sm" onClick={signOut}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>

        {/* Auto-timer Countdown */}
        {countdown !== null && (
          <Card className="border-destructive">
            <CardContent className="pt-6">
              <div className="text-center space-y-4">
                <AlertCircle className="h-16 w-16 text-destructive mx-auto animate-pulse" />
                <div>
                  <h3 className="text-2xl font-bold">SOS Auto-Trigger</h3>
                  <p className="text-muted-foreground">Sending in {countdown} seconds...</p>
                </div>
                <Progress value={(10 - countdown) * 10} className="h-2" />
                <Button variant="outline" onClick={cancelCountdown}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Emergency Triggers */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card 
            className="cursor-pointer hover-lift transition-all border-emergency-accident bg-yellow-50/50"
            onClick={() => triggerSOS('accident')}
          >
            <CardHeader>
              <div className="flex items-center justify-between">
                <Car className="h-8 w-8 text-emergency-accident transition-transform duration-300 hover:scale-110" />
                <Badge className={getCategoryColor('accident')}>Accident</Badge>
              </div>
              <CardTitle className="text-lg">Vehicle Accident</CardTitle>
              <CardDescription>Report traffic accidents or injuries</CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                className="w-full sos-button bg-emergency-accident hover:bg-emergency-accident/90 text-emergency-accident-foreground hover-brighten button-press"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerSOS('accident', true);
                }}
              >
                Auto-Timer SOS
              </Button>
            </CardContent>
          </Card>

          <Card 
            className="cursor-pointer hover-lift transition-all border-emergency-crime bg-red-50/50"
            onClick={() => triggerSOS('crime')}
          >
            <CardHeader>
              <div className="flex items-center justify-between">
                <Shield className="h-8 w-8 text-emergency-crime transition-transform duration-300 hover:scale-110" />
                <Badge className={getCategoryColor('crime')}>Crime</Badge>
              </div>
              <CardTitle className="text-lg">Crime / Suspect</CardTitle>
              <CardDescription>Report criminal activity or threats</CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                className="w-full sos-button sos-button-crime bg-emergency-crime hover:bg-emergency-crime/90 text-emergency-crime-foreground hover-brighten button-press"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerSOS('crime', true);
                }}
              >
                Auto-Timer SOS
              </Button>
            </CardContent>
          </Card>

          <Card 
            className="cursor-pointer hover-lift transition-all border-emergency-disaster bg-blue-50/50"
            onClick={() => triggerSOS('disaster')}
          >
            <CardHeader>
              <div className="flex items-center justify-between">
                <CloudRain className="h-8 w-8 text-emergency-disaster transition-transform duration-300 hover:scale-110" />
                <Badge className={getCategoryColor('disaster')}>Disaster</Badge>
              </div>
              <CardTitle className="text-lg">Natural Disaster</CardTitle>
              <CardDescription>Report natural disasters or emergencies</CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                className="w-full sos-button bg-emergency-disaster hover:bg-emergency-disaster/90 text-emergency-disaster-foreground hover-brighten button-press"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerSOS('disaster', true);
                }}
              >
                Auto-Timer SOS
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Voice Assistant */}
        <Card className="bg-slate-900 text-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <Mic className="h-5 w-5" />
              Voice Assistant
            </CardTitle>
            <CardDescription className="text-slate-300">
              Say keywords like "help", "accident", "crime", or "disaster"
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={startVoiceDetection}
              disabled={isListening}
              variant={isListening ? "destructive" : "default"}
              className={`w-full transition-all duration-300 ${isListening ? 'animate-pulse-subtle' : 'hover-brighten'}`}
            >
              {isListening ? (
                <>
                  <Mic className="h-4 w-4 mr-2 animate-pulse-subtle" />
                  Listening...
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4 mr-2" />
                  Start Voice Detection
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Location Status with Map */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Current Location
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={(e) => {
                  const target = e.currentTarget;
                  const icon = target.querySelector('svg');
                  if (icon) {
                    icon.classList.add('animate-spin-360');
                    setTimeout(() => icon.classList.remove('animate-spin-360'), 600);
                  }
                  refetchLocation();
                  toast({
                    title: "Refreshing Location",
                    description: "Fetching latest GPS coordinates...",
                  });
                }}
                disabled={locationLoading}
              >
                <RefreshCw className={`h-4 w-4 ${locationLoading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {locationLoading ? (
              <p className="text-muted-foreground">Loading location...</p>
            ) : location ? (
              <div className="space-y-4">
                {/* Address Information */}
                {addressLoading ? (
                  <div className="p-4 bg-muted/50 rounded-lg">
                    <p className="text-sm text-muted-foreground animate-pulse">Fetching address...</p>
                  </div>
                ) : address ? (
                  <div className="p-4 bg-primary/5 rounded-lg border border-primary/20 space-y-2">
                    <div className="flex items-start gap-2">
                      <MapPin className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                      <div className="flex-1 space-y-1">
                        <p className="font-semibold text-lg">{address.formattedAddress}</p>
                        {address.area && (
                          <p className="text-sm text-muted-foreground">
                            <span className="font-semibold">Area:</span> {address.area}
                          </p>
                        )}
                        {address.locality && address.locality !== address.area && (
                          <p className="text-sm text-muted-foreground">
                            <span className="font-semibold">Locality:</span> {address.locality}
                          </p>
                        )}
                        {address.city && (
                          <p className="text-sm text-muted-foreground">
                            <span className="font-semibold">City:</span> {address.city}
                          </p>
                        )}
                        {address.state && (
                          <p className="text-sm text-muted-foreground">
                            <span className="font-semibold">State:</span> {address.state}
                          </p>
                        )}
                        {address.postalCode && (
                          <p className="text-sm">
                            <span className="font-semibold">Pincode:</span>{" "}
                            <span className="text-primary font-bold text-base">{address.postalCode}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ) : null}

                {/* Coordinates */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Latitude</p>
                    <p className="text-sm font-mono font-semibold">{location.latitude.toFixed(6)}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Longitude</p>
                    <p className="text-sm font-mono font-semibold">{location.longitude.toFixed(6)}</p>
                  </div>
                </div>

                {location.accuracy && (
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">
                      <span className="font-semibold">Accuracy:</span> ±{location.accuracy.toFixed(0)}m
                    </p>
                    <div className="flex items-center gap-2">
                      <div className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                      </div>
                      <Badge variant="outline" className="bg-responder-online">
                        Live Tracking
                      </Badge>
                    </div>
                  </div>
                )}
                
                {/* Google Map */}
                <div className="rounded-lg overflow-hidden border">
                  <Map
                    latitude={location.latitude}
                    longitude={location.longitude}
                    zoom={16}
                    height="400px"
                    showAccuracyCircle={true}
                    accuracy={location.accuracy}
                    address={address?.formattedAddress}
                    markers={sosEvents.slice(0, 5).map(event => ({
                      lat: event.latitude,
                      lng: event.longitude,
                      title: `${event.category.toUpperCase()} - ${event.status}`,
                      category: event.category,
                    }))}
                  />
                </div>
              </div>
            ) : (
              <p className="text-destructive">Location not available</p>
            )}
          </CardContent>
        </Card>

        {/* Nearby Emergency Services */}
        {location && (
          <>
            <NearbyServices
              places={nearbyHospitals}
              title="Nearby Hospitals"
              description="Find the nearest medical facilities for accidents and emergencies"
              loading={loadingHospitals}
              icon={<Hospital className="h-5 w-5 text-red-500" />}
              color="border-red-200 bg-red-50/50"
              currentRadius={hospitalRadius}
              onRadiusChange={setHospitalRadius}
            />

            <NearbyServices
              places={nearbyPolice}
              title="Nearby Police Stations"
              description="Find the nearest police stations to report crimes or seek help"
              loading={loadingPolice}
              icon={<Shield className="h-5 w-5 text-blue-500" />}
              color="border-blue-200 bg-blue-50/50"
              currentRadius={policeRadius}
              onRadiusChange={setPoliceRadius}
            />

            <NearbyServices
              places={nearbyDisasterRelief}
              title="Disaster Relief Centers"
              description="Find disaster relief organizations and emergency services"
              loading={loadingDisasterRelief}
              icon={<Radio className="h-5 w-5 text-purple-500" />}
              color="border-purple-200 bg-purple-50/50"
              currentRadius={disasterRadius}
              onRadiusChange={setDisasterRadius}
            />

            {/* Official Emergency Resources */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-orange-500" />
                  Official Emergency Resources
                </CardTitle>
                <CardDescription>
                  Direct links to government emergency services
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3">
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => window.open('https://ndma.gov.in/', '_blank')}
                  >
                    <AlertCircle className="h-4 w-4 mr-2" />
                    National Disaster Management Authority (NDMA)
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => window.location.href = 'tel:112'}
                  >
                    <Phone className="h-4 w-4 mr-2" />
                    Call 112 - National Emergency Number
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => window.location.href = 'tel:100'}
                  >
                    <Shield className="h-4 w-4 mr-2" />
                    Call 100 - Police
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => window.location.href = 'tel:102'}
                  >
                    <Hospital className="h-4 w-4 mr-2" />
                    Call 102 - Ambulance
                  </Button>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {/* SOS History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              Recent SOS Events
            </CardTitle>
            <CardDescription>Your emergency event history</CardDescription>
          </CardHeader>
          <CardContent>
            {sosEvents.length === 0 ? (
              <p className="text-muted-foreground text-center py-4">No SOS events yet</p>
            ) : (
              <div className="space-y-3">
                {sosEvents.map((event) => (
                  <div 
                    key={event.id} 
                    className="flex items-center justify-between p-3 rounded-lg border"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${getCategoryColor(event.category)}`}>
                        {getCategoryIcon(event.category)}
                      </div>
                      <div>
                        <p className="font-semibold capitalize">{event.category}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(event.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getStatusColor(event.status)}>
                        {event.status}
                      </Badge>
                      {event.qr_code && (
                        <QrCode className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default UserDashboard;