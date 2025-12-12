import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { LoadScript } from '@react-google-maps/api';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { 
  MapPin, 
  Car, 
  Bike, 
  SlidersHorizontal, 
  Map,
  List,
  Shield,
  Clock,
  Navigation
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { ParkingMap } from '@/components/map/ParkingMap';
import { PlacesAutocomplete } from '@/components/map/PlacesAutocomplete';
import { useGoogleMapsKey } from '@/hooks/useGoogleMapsKey';
import { useUserLocation } from '@/hooks/useUserLocation';

const LIBRARIES: ("places")[] = ["places"];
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
  opening_time: string;
  closing_time: string;
}

export default function Explore() {
  const [searchQuery, setSearchQuery] = useState('');
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [filters, setFilters] = useState({
    maxPrice: 200,
    vehicleType: 'all',
    verified: false,
    available: false,
  });

  const { apiKey, loading: apiKeyLoading } = useGoogleMapsKey();
  const { location: userLocation, requestLocation } = useUserLocation();

  useEffect(() => {
    fetchListings();
  }, [filters]);

  const fetchListings = async () => {
    setLoading(true);
    let query = supabase
      .from('listings')
      .select('*')
      .eq('is_active', true)
      .lte('base_price_per_hour', filters.maxPrice);

    if (filters.vehicleType !== 'all') {
      query = query.or(`vehicle_types_supported.eq.${filters.vehicleType},vehicle_types_supported.eq.both`);
    }

    if (filters.verified) {
      query = query.eq('verified_badge', true);
    }

    if (filters.available) {
      query = query.gt('available_slots', 0);
    }

    const { data } = await query;
    
    if (data) {
      setListings(data as Listing[]);
    }
    setLoading(false);
  };

  const handlePlaceSelect = useCallback((location: { lat: number; lng: number; address: string }) => {
    setSelectedLocation({ lat: location.lat, lng: location.lng });
    setSearchQuery(location.address);
    setViewMode('map'); // Switch to map view when location is selected
  }, []);

  const filteredListings = listings.filter(listing =>
    listing.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    listing.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
    listing.city.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const calculateSurge = (available: number, total: number) => {
    const occupancy = 1 - (available / total);
    const surge = 1 + (occupancy * 0.5);
    return Math.min(surge, 1.5);
  };

  // Determine map center based on selected location or user location
  const mapCenter = selectedLocation || userLocation;

  // Show loading state while API key is being fetched
  if (apiKeyLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-[60vh]">
          <div className="text-center space-y-2">
            <MapPin className="w-12 h-12 text-muted-foreground mx-auto animate-pulse" />
            <p className="text-muted-foreground">Loading...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <LoadScript googleMapsApiKey={apiKey || ''} libraries={LIBRARIES}>
        <div className="space-y-4 pt-4">
          {/* Search & Filters */}
          <div className="flex gap-2">
            {apiKey ? (
              <PlacesAutocomplete
                apiKey={apiKey}
                onPlaceSelect={handlePlaceSelect}
                className="flex-1"
              />
            ) : (
              <div className="flex-1 h-12 bg-muted rounded-xl flex items-center justify-center text-muted-foreground text-sm">
                Search unavailable
              </div>
            )}
          
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="h-12 w-12 rounded-xl">
                <SlidersHorizontal className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-3xl">
              <SheetHeader>
                <SheetTitle>Filters</SheetTitle>
              </SheetHeader>
              <div className="space-y-6 py-6">
                <div className="space-y-3">
                  <Label>Max Price (₹{filters.maxPrice}/hr)</Label>
                  <Slider
                    value={[filters.maxPrice]}
                    onValueChange={([value]) => setFilters({ ...filters, maxPrice: value })}
                    max={500}
                    min={10}
                    step={10}
                  />
                </div>

                <div className="space-y-3">
                  <Label>Vehicle Type</Label>
                  <div className="flex gap-2">
                    {[
                      { value: 'all', label: 'All', icon: null },
                      { value: 'car', label: 'Car', icon: Car },
                      { value: 'two_wheeler', label: '2-Wheeler', icon: Bike },
                    ].map(({ value, label, icon: Icon }) => (
                      <Button
                        key={value}
                        variant={filters.vehicleType === value ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setFilters({ ...filters, vehicleType: value })}
                        className="flex-1"
                      >
                        {Icon && <Icon className="w-4 h-4 mr-1" />}
                        {label}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    variant={filters.verified ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setFilters({ ...filters, verified: !filters.verified })}
                    className="flex-1"
                  >
                    <Shield className="w-4 h-4 mr-1" />
                    Verified Only
                  </Button>
                  <Button
                    variant={filters.available ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setFilters({ ...filters, available: !filters.available })}
                    className="flex-1"
                  >
                    <Clock className="w-4 h-4 mr-1" />
                    Available Now
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>

          <div className="flex rounded-xl border border-border overflow-hidden">
            <Button
              variant={viewMode === 'list' ? 'default' : 'ghost'}
              size="icon"
              className="h-12 w-12 rounded-none"
              onClick={() => setViewMode('list')}
            >
              <List className="w-5 h-5" />
            </Button>
            <Button
              variant={viewMode === 'map' ? 'default' : 'ghost'}
              size="icon"
              className="h-12 w-12 rounded-none"
              onClick={() => setViewMode('map')}
            >
              <Map className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Results Count */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {filteredListings.length} parking spots found
          </p>
          <Button variant="ghost" size="sm" className="text-primary" onClick={requestLocation}>
            <Navigation className="w-4 h-4 mr-1" />
            Near me
          </Button>
        </div>

        {/* Listings */}
        {viewMode === 'list' ? (
          <div className="space-y-3">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-28 bg-muted rounded-xl animate-pulse" />
              ))
            ) : filteredListings.length > 0 ? (
              filteredListings.map((listing) => {
                const surge = calculateSurge(listing.available_slots, listing.total_slots);
                return (
                  <Link key={listing.id} to={`/listing/${listing.id}`}>
                    <Card className="overflow-hidden hover:shadow-md transition-all hover:-translate-y-0.5">
                      <CardContent className="p-0 flex">
                        <div className="w-28 h-28 bg-muted flex-shrink-0 overflow-hidden">
                          {listing.photos?.[0] ? (
                            <img src={listing.photos[0]} alt={listing.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Car className="w-10 h-10 text-muted-foreground" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 p-3 flex flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-semibold line-clamp-1">{listing.title}</h3>
                              {listing.verified_badge && (
                                <Badge variant="secondary" className="shrink-0 text-xs">
                                  <Shield className="w-3 h-3 mr-0.5" />
                                  Verified
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground line-clamp-1 flex items-center gap-1 mt-1">
                              <MapPin className="w-3 h-3 flex-shrink-0" />
                              {listing.address}, {listing.city}
                            </p>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-primary">
                                ₹{Math.round(listing.base_price_per_hour * surge)}/hr
                              </span>
                              {surge > 1 && (
                                <Badge variant="outline" className="text-xs text-accent border-accent">
                                  +{((surge - 1) * 100).toFixed(0)}%
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-xs">
                              <span className={listing.available_slots > 0 ? 'text-success' : 'text-destructive'}>
                                {listing.available_slots} slots
                              </span>
                              <span className="text-muted-foreground">
                                {listing.is_24_hours ? '24/7' : `${listing.opening_time?.slice(0, 5)} - ${listing.closing_time?.slice(0, 5)}`}
                              </span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })
            ) : (
              <div className="text-center py-12">
                <Car className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold mb-2">No parking spots found</h3>
                <p className="text-muted-foreground text-sm">
                  Try adjusting your filters or search in a different area
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="h-[60vh] rounded-2xl overflow-hidden">
            {apiKey ? (
              <ParkingMap 
                listings={filteredListings} 
                apiKey={apiKey}
                userLocation={mapCenter}
                onLocationRequest={requestLocation}
              />
            ) : (
              <div className="h-full bg-muted flex items-center justify-center">
                <div className="text-center space-y-2">
                  <MapPin className="w-12 h-12 text-destructive mx-auto" />
                  <p className="text-muted-foreground">Map unavailable</p>
                </div>
              </div>
            )}
          </div>
        )}
        </div>
      </LoadScript>
    </AppLayout>
  );
}
