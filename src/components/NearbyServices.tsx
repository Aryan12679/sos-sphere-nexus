import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Phone, Navigation, Star, ExternalLink, AlertCircle, RefreshCw } from "lucide-react";
import { PlaceResult } from "@/services/placesApi";
import { getDirectionsUrl } from "@/services/placesApi";

interface NearbyServicesProps {
  places: PlaceResult[];
  title: string;
  description: string;
  loading: boolean;
  icon: React.ReactNode;
  color: string;
  onRadiusChange?: (radius: number) => void;
  currentRadius?: number;
}

const RADIUS_OPTIONS = [
  { label: '5 km', value: 5000 },
  { label: '10 km', value: 10000 },
  { label: '25 km', value: 25000 },
];

const NearbyServices = ({ 
  places, 
  title, 
  description, 
  loading, 
  icon, 
  color,
  onRadiusChange,
  currentRadius = 10000
}: NearbyServicesProps) => {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {icon}
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (places.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {icon}
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center space-y-4">
            <AlertCircle className="h-12 w-12 text-muted-foreground mb-2" />
            <div>
              <p className="text-muted-foreground font-semibold">No services found nearby</p>
              <p className="text-sm text-muted-foreground mt-2">Try increasing the search radius</p>
            </div>
            
            {/* Radius Controls */}
            {onRadiusChange && (
              <div className="space-y-2 w-full max-w-xs">
                <p className="text-xs text-muted-foreground">Search Radius:</p>
                <div className="flex gap-2 justify-center">
                  {RADIUS_OPTIONS.map((option) => (
                    <Button
                      key={option.value}
                      size="sm"
                      variant={currentRadius === option.value ? "default" : "outline"}
                      onClick={() => onRadiusChange(option.value)}
                      disabled={loading}
                    >
                      {option.label}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <CardTitle className="flex items-center gap-2">
              {icon}
              {title}
            </CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          
          {/* Radius Controls */}
          {onRadiusChange && (
            <div className="flex gap-1">
              {RADIUS_OPTIONS.map((option) => (
                <Button
                  key={option.value}
                  size="sm"
                  variant={currentRadius === option.value ? "default" : "outline"}
                  onClick={() => onRadiusChange(option.value)}
                  disabled={loading}
                  className="text-xs px-2"
                >
                  {option.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {places.slice(0, 5).map((place) => (
            <div
              key={place.place_id}
              className={`p-4 rounded-lg border ${color} hover:shadow-md transition-all`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <h3 className="font-semibold text-base mb-1">{place.name}</h3>
                  <p className="text-sm text-muted-foreground mb-2">{place.vicinity}</p>
                  
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    {place.distance && (
                      <Badge variant="outline" className="text-xs">
                        <MapPin className="h-3 w-3 mr-1" />
                        {place.distance.toFixed(2)} km
                      </Badge>
                    )}
                    {place.rating && (
                      <Badge variant="outline" className="text-xs">
                        <Star className="h-3 w-3 mr-1 fill-yellow-400 text-yellow-400" />
                        {place.rating} ({place.user_ratings_total || 0})
                      </Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      onClick={() => {
                        if (!place.geometry?.location) return;
                        
                        const latFn = place.geometry.location.lat;
                        const lngFn = place.geometry.location.lng;
                        const lat = typeof latFn === 'function' ? latFn() : latFn;
                        const lng = typeof lngFn === 'function' ? lngFn() : lngFn;
                        
                        const url = getDirectionsUrl(lat, lng, place.name);
                        window.open(url, '_blank');
                      }}
                      className="flex items-center gap-1"
                    >
                      <Navigation className="h-3 w-3" />
                      Get Directions
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default NearbyServices;
