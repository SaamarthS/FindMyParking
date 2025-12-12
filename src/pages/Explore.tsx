import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { 
  Search, 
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
import { LoadScript } from '@react-google-maps/api';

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

const libraries: ("places")[] = ['places'];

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
  const { location: userLocation, loading: locationLoading, requestLocation } = useUserLocation();

  // Calculate distance between two coordinates (Haversine formula)
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  useEffect(() => {
    fetchListings();
  }, [filters]);

  // When user location is obtained, switch to map view
  useEffect(() => {
    if (userLocation) {
      setViewMode('map');
    }
  }, [userLocation]);

  // Subscribe to real-time updates for listings
  useEffect(() => {
    const channel = supabase
      .channel('listings-realtime')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'listings'
        },
        (payload) => {
          console.log('Listing updated:', payload);
          setListings((prev) =>
            prev.map((listing) =>
              listing.id === payload.new.id
                ? { ...listing, ...payload.new as Listing }
                : listing
            )
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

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

  // Filter listings by search query
  const searchFilteredListings = listings.filter(listing =>
    listing.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    listing.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
    listing.city.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Sort by distance if user location is available
  const filteredListings = userLocation
    ? [...searchFilteredListings].sort((a, b) => {
        const distA = calculateDistance(userLocation.lat, userLocation.lng, a.latitude, a.longitude);
        const distB = calculateDistance(userLocation.lat, userLocation.lng, b.latitude, b.longitude);
        return distA - distB;
      })
    : searchFilteredListings;

  const handlePlaceSelect = (place: google.maps.places.PlaceResult) => {
    if (place.geometry?.location) {
      const lat = place.geometry.location.lat();
      const lng = place.geometry.location.lng();
      setSelectedLocation({ lat, lng });
      setSearchQuery(place.formatted_address || place.name || '');
      setViewMode('map');
    }
  };

  const calculateSurge = (available: number, total: number) => {
    const occupancy = 1 - (available / total);
    const surge = 1 + (occupancy * 0.5);
    return Math.min(surge, 1.5);
  };

  return (
    <AppLayout>
      <LoadScript googleMapsApiKey={apiKey || ''} libraries={libraries}>
        <div className="space-y-4 pt-4">
          {/* Search & Filters */}
          <div className="flex gap-2">
            {apiKey ? (
              <PlacesAutocomplete 
                onPlaceSelect={handlePlaceSelect}
                className="flex-1"
              />
            ) : (
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  placeholder="Search by area, landmark..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-12 rounded-xl"
                />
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
            {userLocation && ' (sorted by distance)'}
          </p>
          <Button 
            variant={userLocation ? 'default' : 'ghost'} 
            size="sm" 
            className={userLocation ? '' : 'text-primary'} 
            onClick={requestLocation}
            disabled={locationLoading}
          >
            <Navigation className={`w-4 h-4 mr-1 ${locationLoading ? 'animate-pulse' : ''}`} />
            {locationLoading ? 'Locating...' : userLocation ? 'Located' : 'Near me'}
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
                const distance = userLocation 
                  ? calculateDistance(userLocation.lat, userLocation.lng, listing.latitude, listing.longitude)
                  : null;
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
                              {distance !== null && (
                                <span className="text-primary font-medium">{distance < 1 ? `${Math.round(distance * 1000)}m` : `${distance.toFixed(1)}km`}</span>
                              )}
                              {distance !== null && <span>•</span>}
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
            {apiKeyLoading ? (
              <div className="h-full bg-muted flex items-center justify-center">
                <div className="text-center space-y-2">
                  <MapPin className="w-12 h-12 text-muted-foreground mx-auto animate-pulse" />
                  <p className="text-muted-foreground">Loading map...</p>
                </div>
              </div>
            ) : apiKey ? (
              <ParkingMap 
                listings={filteredListings} 
                apiKey={apiKey}
                userLocation={userLocation}
                onLocationRequest={requestLocation}
                selectedLocation={selectedLocation}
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
