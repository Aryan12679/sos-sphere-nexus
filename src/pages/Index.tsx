import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Shield, AlertTriangle, MapPin, Zap } from "lucide-react";

const Index = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    console.log("✅ Index page mounted");
  }, []);

  useEffect(() => {
    if (!loading && user) {
      console.log("🔄 User detected, redirecting to dashboard...");
      navigate("/dashboard");
    }
  }, [user, loading, navigate]);

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Initializing...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/10">
      <div className="container mx-auto px-4 py-16">
        {/* Hero Section */}
        <div className="text-center space-y-6 mb-16">
          <div className="flex justify-center mb-6">
            <Shield className="h-24 w-24 text-primary animate-pulse" />
          </div>
          <h1 className="text-5xl md:text-7xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            SOSphere 3.0
          </h1>
          <p className="text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto">
            Multi-Scenario Smart Emergency Response Ecosystem
          </p>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Advanced AI-powered emergency detection and response system with real-time tracking, 
            voice assistance, and instant responder coordination.
          </p>
          <div className="flex gap-4 justify-center mt-8">
            <Button size="lg" onClick={() => navigate("/auth")} className="text-lg px-8">
              Get Started
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate("/auth")}>
              Login
            </Button>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto mb-16">
          <div className="bg-card p-6 rounded-lg border border-border hover:border-primary transition-all">
            <div className="bg-emergency-accident/20 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <AlertTriangle className="h-6 w-6 text-emergency-accident" />
            </div>
            <h3 className="text-xl font-semibold mb-2">AI Detection</h3>
            <p className="text-muted-foreground">
              Advanced AI analyzes voice tone, keywords, and context to automatically detect 
              and categorize emergencies (Accident, Crime, Disaster).
            </p>
          </div>

          <div className="bg-card p-6 rounded-lg border border-border hover:border-primary transition-all">
            <div className="bg-emergency-crime/20 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <MapPin className="h-6 w-6 text-emergency-crime" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Live Tracking</h3>
            <p className="text-muted-foreground">
              Real-time GPS tracking with integrated maps showing your location and nearest 
              responders. Offline-capable with automatic sync.
            </p>
          </div>

          <div className="bg-card p-6 rounded-lg border border-border hover:border-primary transition-all">
            <div className="bg-emergency-disaster/20 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <Zap className="h-6 w-6 text-emergency-disaster" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Instant Response</h3>
            <p className="text-muted-foreground">
              One-click SOS triggers with auto-timer option. QR verification system ensures 
              responders reach the right location quickly.
            </p>
          </div>
        </div>

        {/* Dashboard Types */}
        <div className="max-w-4xl mx-auto space-y-6">
          <h2 className="text-3xl font-bold text-center mb-8">Two Powerful Dashboards</h2>
          
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-card p-8 rounded-lg border-2 border-primary/50">
              <h3 className="text-2xl font-bold mb-4 flex items-center gap-2">
                <Shield className="h-6 w-6" />
                User Dashboard
              </h3>
              <ul className="space-y-3 text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>Manual & Auto-timer SOS triggers</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>Voice assistant with keyword detection</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>Live location tracking & responder finder</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>QR code verification system</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>SOS event history & offline support</span>
                </li>
              </ul>
            </div>

            <div className="bg-card p-8 rounded-lg border-2 border-destructive/50">
              <h3 className="text-2xl font-bold mb-4 flex items-center gap-2">
                <AlertTriangle className="h-6 w-6" />
                Admin Dashboard
              </h3>
              <ul className="space-y-3 text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-destructive mt-1">•</span>
                  <span>Live map with all active SOS events</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-destructive mt-1">•</span>
                  <span>Real-time analytics & insights</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-destructive mt-1">•</span>
                  <span>User & responder management</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-destructive mt-1">•</span>
                  <span>AI performance monitoring</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-destructive mt-1">•</span>
                  <span>Report generation & export</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Demo Credentials */}
        <div className="max-w-2xl mx-auto mt-16 bg-muted/50 p-6 rounded-lg border">
          <h3 className="text-xl font-semibold mb-4 text-center">Demo Credentials</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="text-center space-y-2">
              <p className="font-semibold">User Account</p>
              <p className="text-sm text-muted-foreground">user@sosphere.com</p>
              <p className="text-sm text-muted-foreground">user123</p>
            </div>
            <div className="text-center space-y-2">
              <p className="font-semibold">Admin Account</p>
              <p className="text-sm text-muted-foreground">admin@sosphere.com</p>
              <p className="text-sm text-muted-foreground">admin123</p>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="text-center mt-16">
          <Button size="lg" onClick={() => navigate("/auth")} className="text-lg px-12">
            Launch SOSphere
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Index;
