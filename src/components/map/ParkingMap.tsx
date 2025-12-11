import { useCallback, useState, useMemo } from 'react';
import { GoogleMap, useJsApiLoader, Marker, InfoWindow } from '@react-google-maps/api';
import { useNavigate } from 'react-router-dom';
import { MapPin, Car, Shield, Navigation } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface Listing {
  id: string;
  title: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  base_price_per_hour: number;
  available_slots: number;
  total_slots: number;
  photos: string[];
  verified_badge: boolean;
  vehicle_types_supported: string;
  is_24_hours: boolean;
}

interface ParkingMapProps {
  listings: Listing[];
  apiKey: string;
  userLocation?: { lat: number; lng: number } | null;
  onLocationRequest?: () => void;
}

const mapContainerStyle = {
  width: '100%',
  height: '100%',
};

const defaultCenter = {
  lat: 19.076,
  lng: 72.8777, // Mumbai
};

const mapOptions = {
  disableDefaultUI: true,
  zoomControl: true,
  mapTypeControl: false,
  streetViewControl: false,
  fullscreenControl: false,
  styles: [
    {
      featureType: 'poi',
      elementType: 'labels',
      stylers: [{ visibility: 'off' }],
    },
    {
      featureType: 'transit',
      elementType: 'labels',
      stylers: [{ visibility: 'off' }],
    },
  ],
};

export function ParkingMap({ listings, apiKey, userLocation, onLocationRequest }: ParkingMapProps) {
  const navigate = useNavigate();
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);

  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: apiKey,
  });

  const center = useMemo(() => {
    if (userLocation) return userLocation;
    if (listings.length > 0) {
      return { lat: listings[0].latitude, lng: listings[0].longitude };
    }
    return defaultCenter;
  }, [userLocation, listings]);

  const onLoad = useCallback((map: google.maps.Map) => {
    setMap(map);
    
    if (listings.length > 0) {
      const bounds = new google.maps.LatLngBounds();
      listings.forEach((listing) => {
        bounds.extend({ lat: listing.latitude, lng: listing.longitude });
      });
      if (userLocation) {
        bounds.extend(userLocation);
      }
      map.fitBounds(bounds, 50);
    }
  }, [listings, userLocation]);

  const onUnmount = useCallback(() => {
    setMap(null);
  }, []);

  const calculateSurge = (available: number, total: number) => {
    const occupancy = 1 - (available / total);
    return Math.min(1 + (occupancy * 0.5), 1.5);
  };

  if (loadError) {
    return (
      <div className="h-full flex items-center justify-center bg-muted rounded-2xl">
        <div className="text-center space-y-2">
          <MapPin className="w-12 h-12 text-destructive mx-auto" />
          <p className="text-muted-foreground">Failed to load map</p>
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="h-full flex items-center justify-center bg-muted rounded-2xl">
        <div className="text-center space-y-2">
          <MapPin className="w-12 h-12 text-muted-foreground mx-auto animate-pulse" />
          <p className="text-muted-foreground">Loading map...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full relative rounded-2xl overflow-hidden">
      <GoogleMap
        mapContainerStyle={mapContainerStyle}
        center={center}
        zoom={13}
        onLoad={onLoad}
        onUnmount={onUnmount}
        options={mapOptions}
      >
        {/* User location marker */}
        {userLocation && (
          <Marker
            position={userLocation}
            icon={{
              path: google.maps.SymbolPath.CIRCLE,
              scale: 10,
              fillColor: '#2B9B82',
              fillOpacity: 1,
              strokeColor: '#fff',
              strokeWeight: 3,
            }}
          />
        )}

        {/* Parking spot markers */}
        {listings.map((listing) => {
          const surge = calculateSurge(listing.available_slots, listing.total_slots);
          const price = Math.round(listing.base_price_per_hour * surge);
          
          return (
            <Marker
              key={listing.id}
              position={{ lat: listing.latitude, lng: listing.longitude }}
              onClick={() => setSelectedListing(listing)}
              icon={{
                url: `data:image/svg+xml,${encodeURIComponent(`
                  <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">
                    <rect x="4" y="8" width="40" height="28" rx="6" fill="${listing.available_slots > 0 ? '#2B9B82' : '#ef4444'}" />
                    <text x="24" y="26" text-anchor="middle" fill="white" font-size="14" font-weight="bold" font-family="system-ui">₹${price}</text>
                    <polygon points="24,40 18,32 30,32" fill="${listing.available_slots > 0 ? '#2B9B82' : '#ef4444'}"/>
                  </svg>
                `)}`,
                scaledSize: new google.maps.Size(48, 48),
                anchor: new google.maps.Point(24, 40),
              }}
            />
          );
        })}

        {/* Info window for selected listing */}
        {selectedListing && (
          <InfoWindow
            position={{ lat: selectedListing.latitude, lng: selectedListing.longitude }}
            onCloseClick={() => setSelectedListing(null)}
            options={{ pixelOffset: new google.maps.Size(0, -40) }}
          >
            <div className="p-1 min-w-[200px]">
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 className="font-semibold text-sm line-clamp-1">{selectedListing.title}</h3>
                {selectedListing.verified_badge && (
                  <Badge variant="secondary" className="shrink-0 text-xs">
                    <Shield className="w-3 h-3 mr-0.5" />
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mb-2 line-clamp-1">
                {selectedListing.address}
              </p>
              <div className="flex items-center justify-between mb-3">
                <span className="font-bold text-primary">
                  ₹{Math.round(selectedListing.base_price_per_hour * calculateSurge(selectedListing.available_slots, selectedListing.total_slots))}/hr
                </span>
                <span className={`text-xs ${selectedListing.available_slots > 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {selectedListing.available_slots} slots available
                </span>
              </div>
              <Button 
                size="sm" 
                className="w-full"
                onClick={() => navigate(`/listing/${selectedListing.id}`)}
              >
                View Details
              </Button>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>

      {/* Location button */}
      {onLocationRequest && (
        <Button
          variant="secondary"
          size="icon"
          className="absolute bottom-4 right-4 rounded-full shadow-lg bg-card"
          onClick={onLocationRequest}
        >
          <Navigation className="w-5 h-5" />
        </Button>
      )}
    </div>
  );
}
