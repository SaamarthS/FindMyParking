import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Button } from '@/components/ui/button';
import { Navigation, Car, Shield } from 'lucide-react';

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
  verified_badge: boolean;
  vehicle_types_supported: string;
}

interface LeafletMapProps {
  listings: Listing[];
  userLocation?: { lat: number; lng: number } | null;
  onLocationRequest?: () => void;
  selectedLocation?: { lat: number; lng: number } | null;
}

export function LeafletMap({ listings, userLocation, onLocationRequest, selectedLocation }: LeafletMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const navigate = useNavigate();
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);

  const calculateSurge = (available: number, total: number) => {
    const occupancy = 1 - (available / total);
    return Math.min(1 + (occupancy * 0.5), 1.5);
  };

  // Initialize map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const defaultCenter: [number, number] = [12.9716, 77.5946]; // Bangalore
    
    mapInstanceRef.current = L.map(mapRef.current).setView(defaultCenter, 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(mapInstanceRef.current);

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update markers when listings change
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];

    // Add listing markers
    listings.forEach(listing => {
      const surge = calculateSurge(listing.available_slots, listing.total_slots);
      const price = Math.round(listing.base_price_per_hour * surge);

      // Custom icon with price
      const markerHtml = `
        <div style="
          background: ${listing.available_slots > 0 ? 'hsl(var(--primary))' : 'hsl(var(--muted))'};
          color: ${listing.available_slots > 0 ? 'hsl(var(--primary-foreground))' : 'hsl(var(--muted-foreground))'};
          padding: 4px 8px;
          border-radius: 20px;
          font-weight: bold;
          font-size: 12px;
          white-space: nowrap;
          box-shadow: 0 2px 6px rgba(0,0,0,0.3);
          border: 2px solid white;
        ">₹${price}</div>
      `;

      const icon = L.divIcon({
        html: markerHtml,
        className: 'custom-price-marker',
        iconSize: [60, 30],
        iconAnchor: [30, 15],
      });

      const marker = L.marker([listing.latitude, listing.longitude], { icon })
        .addTo(mapInstanceRef.current!);

      marker.on('click', () => {
        setSelectedListing(listing);
      });

      markersRef.current.push(marker);
    });

    // Fit bounds to show all markers
    if (listings.length > 0) {
      const bounds = L.latLngBounds(listings.map(l => [l.latitude, l.longitude]));
      if (userLocation) {
        bounds.extend([userLocation.lat, userLocation.lng]);
      }
      mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [listings]);

  // Update user location marker
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }

    if (userLocation) {
      const userIcon = L.divIcon({
        html: `
          <div style="
            width: 16px;
            height: 16px;
            background: hsl(var(--primary));
            border: 3px solid white;
            border-radius: 50%;
            box-shadow: 0 0 10px hsl(var(--primary));
          "></div>
        `,
        className: 'user-location-marker',
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      });

      userMarkerRef.current = L.marker([userLocation.lat, userLocation.lng], { icon: userIcon })
        .addTo(mapInstanceRef.current);
    }
  }, [userLocation]);

  // Pan to selected location
  useEffect(() => {
    if (mapInstanceRef.current && selectedLocation) {
      mapInstanceRef.current.setView([selectedLocation.lat, selectedLocation.lng], 15);
    }
  }, [selectedLocation]);

  const handleBookNow = () => {
    if (selectedListing) {
      navigate(`/booking/${selectedListing.id}`);
    }
  };

  return (
    <div className="relative w-full h-full">
      <div ref={mapRef} className="w-full h-full rounded-2xl" />
      
      {/* Location request button */}
      {onLocationRequest && (
        <Button
          variant="secondary"
          size="sm"
          className="absolute top-3 right-3 z-[1000] shadow-md"
          onClick={onLocationRequest}
        >
          <Navigation className="w-4 h-4 mr-1" />
          Near me
        </Button>
      )}

      {/* Selected listing popup */}
      {selectedListing && (
        <div className="absolute bottom-4 left-4 right-4 z-[1000] bg-card border rounded-xl p-4 shadow-lg">
          <button
            className="absolute top-2 right-2 text-muted-foreground hover:text-foreground"
            onClick={() => setSelectedListing(null)}
          >
            ×
          </button>
          <div className="flex items-start gap-3">
            <div className="w-16 h-16 bg-muted rounded-lg flex items-center justify-center flex-shrink-0">
              <Car className="w-8 h-8 text-muted-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold truncate">{selectedListing.title}</h3>
                {selectedListing.verified_badge && (
                  <Shield className="w-4 h-4 text-primary flex-shrink-0" />
                )}
              </div>
              <p className="text-sm text-muted-foreground truncate">{selectedListing.address}</p>
              <div className="flex items-center justify-between mt-2">
                <span className="font-bold text-primary">
                  ₹{Math.round(selectedListing.base_price_per_hour * calculateSurge(selectedListing.available_slots, selectedListing.total_slots))}/hr
                </span>
                <span className={`text-sm ${selectedListing.available_slots > 0 ? 'text-green-600' : 'text-destructive'}`}>
                  {selectedListing.available_slots} slots
                </span>
              </div>
            </div>
          </div>
          <Button 
            className="w-full mt-3" 
            onClick={handleBookNow}
            disabled={selectedListing.available_slots === 0}
          >
            {selectedListing.available_slots > 0 ? 'Book Now' : 'No Slots Available'}
          </Button>
        </div>
      )}
    </div>
  );
}
