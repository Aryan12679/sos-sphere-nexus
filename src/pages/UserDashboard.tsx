import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "@/hooks/useLocation";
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
  User
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { generateQRCode } from "@/utils/qrcode";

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
  const { user, signOut } = useAuth();
  const { location, loading: locationLoading } = useLocation();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const [sosEvents, setSosEvents] = useState<SosEvent[]>([]);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<EmergencyCategory | null>(null);

  useEffect(() => {
    if (!user) {
      navigate("/auth");
    }
  }, [user, navigate]);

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

  if (!user) return null;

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
            className="cursor-pointer hover:shadow-lg transition-all border-emergency-accident"
            onClick={() => triggerSOS('accident')}
          >
            <CardHeader>
              <div className="flex items-center justify-between">
                <Car className="h-8 w-8 text-emergency-accident" />
                <Badge className={getCategoryColor('accident')}>Accident</Badge>
              </div>
              <CardTitle className="text-lg">Vehicle Accident</CardTitle>
              <CardDescription>Report traffic accidents or injuries</CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                className="w-full bg-emergency-accident hover:bg-emergency-accident/90 text-emergency-accident-foreground"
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
            className="cursor-pointer hover:shadow-lg transition-all border-emergency-crime"
            onClick={() => triggerSOS('crime')}
          >
            <CardHeader>
              <div className="flex items-center justify-between">
                <Shield className="h-8 w-8 text-emergency-crime" />
                <Badge className={getCategoryColor('crime')}>Crime</Badge>
              </div>
              <CardTitle className="text-lg">Crime / Suspect</CardTitle>
              <CardDescription>Report criminal activity or threats</CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                className="w-full bg-emergency-crime hover:bg-emergency-crime/90 text-emergency-crime-foreground"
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
            className="cursor-pointer hover:shadow-lg transition-all border-emergency-disaster"
            onClick={() => triggerSOS('disaster')}
          >
            <CardHeader>
              <div className="flex items-center justify-between">
                <CloudRain className="h-8 w-8 text-emergency-disaster" />
                <Badge className={getCategoryColor('disaster')}>Disaster</Badge>
              </div>
              <CardTitle className="text-lg">Natural Disaster</CardTitle>
              <CardDescription>Report natural disasters or emergencies</CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                className="w-full bg-emergency-disaster hover:bg-emergency-disaster/90 text-emergency-disaster-foreground"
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
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mic className="h-5 w-5" />
              Voice Assistant
            </CardTitle>
            <CardDescription>
              Say keywords like "help", "accident", "crime", or "disaster"
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={startVoiceDetection}
              disabled={isListening}
              variant={isListening ? "destructive" : "default"}
              className="w-full"
            >
              {isListening ? (
                <>
                  <Mic className="h-4 w-4 mr-2 animate-pulse" />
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

        {/* Location Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Current Location
            </CardTitle>
          </CardHeader>
          <CardContent>
            {locationLoading ? (
              <p className="text-muted-foreground">Loading location...</p>
            ) : location ? (
              <div className="space-y-2">
                <p className="text-sm">
                  <span className="font-semibold">Latitude:</span> {location.latitude.toFixed(6)}
                </p>
                <p className="text-sm">
                  <span className="font-semibold">Longitude:</span> {location.longitude.toFixed(6)}
                </p>
                <Badge variant="outline" className="bg-responder-online">
                  Location Active
                </Badge>
              </div>
            ) : (
              <p className="text-destructive">Location not available</p>
            )}
          </CardContent>
        </Card>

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