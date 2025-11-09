import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  AlertCircle,
  Car,
  Shield,
  CloudRain,
  MapPin,
  Users,
  Activity,
  BarChart3,
  LogOut,
  User,
  Download,
  RefreshCw
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type EmergencyCategory = 'accident' | 'crime' | 'disaster';
type SosStatus = 'pending' | 'active' | 'resolved' | 'cancelled';
type ResponderStatus = 'online' | 'busy' | 'offline';

interface SosEvent {
  id: string;
  category: EmergencyCategory;
  status: SosStatus;
  latitude: number;
  longitude: number;
  created_at: string;
  updated_at: string;
  qr_code: string | null;
  ai_confidence: number | null;
  ai_detected_keywords: string[] | null;
  user_id: string;
}

interface Responder {
  id: string;
  status: ResponderStatus;
  user_id: string;
}

interface AILog {
  id: string;
  model_used: string;
  detected_category: EmergencyCategory;
  confidence_score: number;
  keywords_detected: string[];
  false_alarm: boolean;
  created_at: string;
}

const AdminDashboard = () => {
  const { user, signOut, isAdmin } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const [sosEvents, setSosEvents] = useState<SosEvent[]>([]);
  const [responders, setResponders] = useState<Responder[]>([]);
  const [aiLogs, setAILogs] = useState<AILog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<EmergencyCategory | null>(null);

  useEffect(() => {
    checkAdminAccess();
  }, [user]);

  useEffect(() => {
    loadData();
    subscribeToEvents();
  }, []);

  const checkAdminAccess = async () => {
    if (!user) {
      navigate("/auth");
      return;
    }

    const isAdminUser = await isAdmin();
    if (!isAdminUser) {
      toast({
        title: "Access Denied",
        description: "You don't have admin privileges",
        variant: "destructive",
      });
      navigate("/user");
    }
  };

  const loadData = async () => {
    setLoading(true);
    await Promise.all([
      loadSOSEvents(),
      loadResponders(),
      loadAILogs()
    ]);
    setLoading(false);
  };

  const loadSOSEvents = async () => {
    const { data, error } = await supabase
      .from("sos_events")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading SOS events:", error);
      return;
    }

    setSosEvents(data || []);
  };

  const loadResponders = async () => {
    const { data, error } = await supabase
      .from("responders")
      .select("*");

    if (error) {
      console.error("Error loading responders:", error);
      return;
    }

    setResponders(data || []);
  };

  const loadAILogs = async () => {
    const { data, error } = await supabase
      .from("ai_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      console.error("Error loading AI logs:", error);
      return;
    }

    setAILogs(data || []);
  };

  const subscribeToEvents = () => {
    const channel = supabase
      .channel('admin_events')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'sos_events'
        },
        () => {
          loadSOSEvents();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const updateEventStatus = async (eventId: string, status: SosStatus) => {
    const { error } = await supabase
      .from("sos_events")
      .update({ status })
      .eq("id", eventId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to update event status",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Success",
      description: "Event status updated",
    });
    loadSOSEvents();
  };

  const exportAnalytics = () => {
    const stats = getAnalytics();
    const csvContent = `
Category,Active,Resolved,Total
Accident,${stats.accident.active},${stats.accident.resolved},${stats.accident.total}
Crime,${stats.crime.active},${stats.crime.resolved},${stats.crime.total}
Disaster,${stats.disaster.active},${stats.disaster.resolved},${stats.disaster.total}
Total,${stats.total.active},${stats.total.resolved},${stats.total.total}
    `.trim();

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sosphere-analytics-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();

    toast({
      title: "Export Complete",
      description: "Analytics exported successfully",
    });
  };

  const getAnalytics = () => {
    const filterEvents = (category?: EmergencyCategory) => {
      return category 
        ? sosEvents.filter(e => e.category === category)
        : sosEvents;
    };

    const getStats = (events: SosEvent[]) => ({
      total: events.length,
      active: events.filter(e => e.status === 'active' || e.status === 'pending').length,
      resolved: events.filter(e => e.status === 'resolved').length,
      avgConfidence: events.reduce((acc, e) => acc + (e.ai_confidence || 0), 0) / (events.length || 1),
    });

    return {
      accident: getStats(filterEvents('accident')),
      crime: getStats(filterEvents('crime')),
      disaster: getStats(filterEvents('disaster')),
      total: getStats(sosEvents),
    };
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
        return 'bg-status-pending text-foreground';
      case 'active':
        return 'bg-status-active text-foreground';
      case 'resolved':
        return 'bg-status-resolved text-foreground';
      case 'cancelled':
        return 'bg-status-cancelled text-foreground';
    }
  };

  const getResponderStatusColor = (status: ResponderStatus) => {
    switch (status) {
      case 'online':
        return 'bg-responder-online';
      case 'busy':
        return 'bg-responder-busy';
      case 'offline':
        return 'bg-responder-offline';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Loading Admin Dashboard...</div>
      </div>
    );
  }

  const analytics = getAnalytics();
  const filteredEvents = selectedCategory 
    ? sosEvents.filter(e => e.category === selectedCategory)
    : sosEvents;

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">SOSphere Admin Dashboard</h1>
            <p className="text-muted-foreground">Emergency Control Center</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={loadData}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button variant="outline" size="sm" onClick={exportAnalytics}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <Button variant="outline" size="sm">
              <User className="h-4 w-4 mr-2" />
              Admin
            </Button>
            <Button variant="outline" size="sm" onClick={signOut}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>

        {/* Analytics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                Total Events
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics.total.total}</div>
              <p className="text-xs text-muted-foreground">
                {analytics.total.active} active
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Car className="h-4 w-4 text-emergency-accident" />
                Accidents
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics.accident.total}</div>
              <p className="text-xs text-muted-foreground">
                {analytics.accident.active} active
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Shield className="h-4 w-4 text-emergency-crime" />
                Crime
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics.crime.total}</div>
              <p className="text-xs text-muted-foreground">
                {analytics.crime.active} active
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <CloudRain className="h-4 w-4 text-emergency-disaster" />
                Disasters
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics.disaster.total}</div>
              <p className="text-xs text-muted-foreground">
                {analytics.disaster.active} active
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="events" className="space-y-4">
          <TabsList>
            <TabsTrigger value="events">SOS Events</TabsTrigger>
            <TabsTrigger value="responders">Responders</TabsTrigger>
            <TabsTrigger value="ai-logs">AI Logs</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          {/* SOS Events Tab */}
          <TabsContent value="events" className="space-y-4">
            <div className="flex gap-2">
              <Button
                variant={selectedCategory === null ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(null)}
              >
                All
              </Button>
              <Button
                variant={selectedCategory === 'accident' ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory('accident')}
                className={selectedCategory === 'accident' ? getCategoryColor('accident') : ''}
              >
                <Car className="h-4 w-4 mr-2" />
                Accidents
              </Button>
              <Button
                variant={selectedCategory === 'crime' ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory('crime')}
                className={selectedCategory === 'crime' ? getCategoryColor('crime') : ''}
              >
                <Shield className="h-4 w-4 mr-2" />
                Crime
              </Button>
              <Button
                variant={selectedCategory === 'disaster' ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory('disaster')}
                className={selectedCategory === 'disaster' ? getCategoryColor('disaster') : ''}
              >
                <CloudRain className="h-4 w-4 mr-2" />
                Disasters
              </Button>
            </div>

            <div className="grid gap-4">
              {filteredEvents.map((event) => (
                <Card key={event.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4 flex-1">
                        <div className={`p-3 rounded-lg ${getCategoryColor(event.category)}`}>
                          {getCategoryIcon(event.category)}
                        </div>
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold capitalize">{event.category} Event</h3>
                            <Badge className={getStatusColor(event.status)}>
                              {event.status}
                            </Badge>
                          </div>
                          <div className="text-sm text-muted-foreground space-y-1">
                            <p><span className="font-semibold">Event ID:</span> {event.id.slice(0, 8)}</p>
                            <p className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {event.latitude.toFixed(6)}, {event.longitude.toFixed(6)}
                            </p>
                            <p><span className="font-semibold">Time:</span> {new Date(event.created_at).toLocaleString()}</p>
                            {event.ai_confidence && (
                              <p><span className="font-semibold">AI Confidence:</span> {(event.ai_confidence * 100).toFixed(0)}%</p>
                            )}
                            {event.ai_detected_keywords && event.ai_detected_keywords.length > 0 && (
                              <p><span className="font-semibold">Keywords:</span> {event.ai_detected_keywords.join(', ')}</p>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {event.status !== 'resolved' && (
                          <Button
                            size="sm"
                            onClick={() => updateEventStatus(event.id, 'resolved')}
                          >
                            Resolve
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Responders Tab */}
          <TabsContent value="responders" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Responder Management
                </CardTitle>
                <CardDescription>
                  {responders.length} responders registered
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {responders.map((responder) => (
                    <div key={responder.id} className="flex items-center justify-between p-3 rounded-lg border">
                      <div>
                        <p className="font-semibold">Responder {responder.id.slice(0, 8)}</p>
                        <p className="text-sm text-muted-foreground">{responder.user_id.slice(0, 8)}</p>
                      </div>
                      <Badge className={getResponderStatusColor(responder.status)}>
                        {responder.status}
                      </Badge>
                    </div>
                  ))}
                  {responders.length === 0 && (
                    <p className="text-center text-muted-foreground py-4">No responders registered</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* AI Logs Tab */}
          <TabsContent value="ai-logs" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  AI Performance Monitor
                </CardTitle>
                <CardDescription>
                  Latest AI detection logs and accuracy metrics
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {aiLogs.map((log) => (
                    <div key={log.id} className="flex items-center justify-between p-3 rounded-lg border">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${getCategoryColor(log.detected_category)}`}>
                          {getCategoryIcon(log.detected_category)}
                        </div>
                        <div>
                          <p className="font-semibold capitalize">{log.detected_category}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(log.created_at).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">
                          {(log.confidence_score * 100).toFixed(0)}% confidence
                        </Badge>
                        {log.false_alarm && (
                          <Badge variant="destructive">False Alarm</Badge>
                        )}
                      </div>
                    </div>
                  ))}
                  {aiLogs.length === 0 && (
                    <p className="text-center text-muted-foreground py-4">No AI logs yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    Category Distribution
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm">Accidents</span>
                      <span className="text-sm font-semibold">{analytics.accident.total}</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-emergency-accident"
                        style={{ width: `${(analytics.accident.total / analytics.total.total) * 100}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm">Crime</span>
                      <span className="text-sm font-semibold">{analytics.crime.total}</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-emergency-crime"
                        style={{ width: `${(analytics.crime.total / analytics.total.total) * 100}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm">Disasters</span>
                      <span className="text-sm font-semibold">{analytics.disaster.total}</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-emergency-disaster"
                        style={{ width: `${(analytics.disaster.total / analytics.total.total) * 100}%` }}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>System Statistics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Total Events</span>
                    <span className="font-semibold">{analytics.total.total}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Active Cases</span>
                    <span className="font-semibold text-status-active">{analytics.total.active}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Resolved Cases</span>
                    <span className="font-semibold text-status-resolved">{analytics.total.resolved}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Avg AI Confidence</span>
                    <span className="font-semibold">{(analytics.total.avgConfidence * 100).toFixed(0)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Registered Responders</span>
                    <span className="font-semibold">{responders.length}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminDashboard;