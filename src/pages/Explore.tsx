import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { 
  MapPin, 
  Car, 
  Bike, 
  SlidersHorizontal, 
  Map,
  List,
  Shield,
  Clock,
  Navigation,
  CalendarIcon,
  Zap
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { LeafletMap } from '@/components/map/LeafletMap';
import { LocationSearchInput } from '@/components/map/LocationSearchInput';
import { useUserLocation } from '@/hooks/useUserLocation';
import { format, parseISO, isWithinInterval, isSameDay, getDay } from 'date-fns';
import { cn } from '@/lib/utils';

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
  availability_type: string;
  available_days: number[];
  available_dates: string[];
}

interface Booking {
  id: string;
  listing_id: string;
  start_time: string;
  end_time: string;
  status: string;
}

export default function Explore() {
  const [searchQuery, setSearchQuery] = useState('');
  const [listings, setListings] = useState<Listing[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [bookingMode, setBookingMode] = useState<'now' | 'later'>('now');
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedStartTime, setSelectedStartTime] = useState('');
  const [selectedEndTime, setSelectedEndTime] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [searchLocation, setSearchLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [filters, setFilters] = useState({
    maxPrice: 200,
    vehicleType: 'all',
    verified: false,
    available: false,
  });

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

  // Auto-request location on page load
  useEffect(() => {
    requestLocation();
  }, []);

  useEffect(() => {
    fetchListings();
    fetchBookings();
  }, [filters, bookingMode, selectedDate, selectedStartTime, selectedEndTime]);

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

  const fetchBookings = async () => {
    // Fetch active bookings for "Book Later" mode availability check
    const { data } = await supabase
      .from('bookings')
      .select('id, listing_id, start_time, end_time, status')
      .in('status', ['pending', 'confirmed', 'active']);
    
    if (data) {
      setBookings(data as Booking[]);
    }
  };

  // Calculate currently available slots based on active bookings overlapping with a time range
  const getAvailableSlotsAtTime = (listing: Listing, startTime: Date, endTime: Date): number => {
    const activeBookingsAtTime = bookings.filter(booking => {
      if (booking.listing_id !== listing.id) return false;
      if (booking.status === 'cancelled' || booking.status === 'completed') return false;
      
      const bookingStart = parseISO(booking.start_time);
      const bookingEnd = parseISO(booking.end_time);

      // Check if the time range overlaps with this booking
      return (
        (startTime >= bookingStart && startTime < bookingEnd) ||
        (endTime > bookingStart && endTime <= bookingEnd) ||
        (startTime <= bookingStart && endTime >= bookingEnd)
      );
    });

    return listing.total_slots - activeBookingsAtTime.length;
  };

  // Check if a listing is available at the selected time slot
  const isListingAvailableAtTime = (listing: Listing): boolean => {
    const now = new Date();
    const currentDayOfWeek = getDay(now);
    const currentTime = format(now, 'HH:mm');
    const todayStr = format(now, 'yyyy-MM-dd');

    if (bookingMode === 'now') {
      // Calculate slots available RIGHT NOW based on active bookings
      const availableNow = getAvailableSlotsAtTime(listing, now, new Date(now.getTime() + 60 * 60 * 1000));
      if (availableNow <= 0) return false;

      // Check availability type for today
      if (listing.availability_type === 'weekdays_only') {
        if (currentDayOfWeek === 0 || currentDayOfWeek === 6) return false;
      } else if (listing.availability_type === 'weekends_only') {
        if (currentDayOfWeek !== 0 && currentDayOfWeek !== 6) return false;
      } else if (listing.availability_type === 'custom_days') {
        const availableDays = listing.available_days || [];
        if (!availableDays.includes(currentDayOfWeek)) return false;
      } else if (listing.availability_type === 'specific_dates') {
        const availableDates = listing.available_dates || [];
        if (!availableDates.some(d => d === todayStr)) return false;
      }

      // Check if currently within operating hours
      if (!listing.is_24_hours && listing.opening_time && listing.closing_time) {
        const opening = listing.opening_time.slice(0, 5);
        const closing = listing.closing_time.slice(0, 5);
        
        if (currentTime < opening || currentTime >= closing) {
          return false;
        }
      }

      return true;
    }

    // For "Book Later" mode
    if (!selectedDate || !selectedStartTime || !selectedEndTime) {
      return true; // Show all if time not selected yet
    }

    const selectedDayOfWeek = getDay(selectedDate);
    const dateStr = format(selectedDate, 'yyyy-MM-dd');

    // Check availability type
    if (listing.availability_type === 'weekdays_only') {
      if (selectedDayOfWeek === 0 || selectedDayOfWeek === 6) return false;
    } else if (listing.availability_type === 'weekends_only') {
      if (selectedDayOfWeek !== 0 && selectedDayOfWeek !== 6) return false;
    } else if (listing.availability_type === 'custom_days') {
      const availableDays = listing.available_days || [];
      if (!availableDays.includes(selectedDayOfWeek)) return false;
    } else if (listing.availability_type === 'specific_dates') {
      const availableDates = listing.available_dates || [];
      if (!availableDates.some(d => d === dateStr)) return false;
    }

    // Check opening hours (if not 24 hours)
    if (!listing.is_24_hours && listing.opening_time && listing.closing_time) {
      const opening = listing.opening_time.slice(0, 5);
      const closing = listing.closing_time.slice(0, 5);
      
      if (selectedStartTime < opening || selectedEndTime > closing) {
        return false;
      }
    }

    // Check existing bookings for conflicts at the selected time
    const requestedStart = new Date(`${dateStr}T${selectedStartTime}:00`);
    const requestedEnd = new Date(`${dateStr}T${selectedEndTime}:00`);

    const availableAtSelectedTime = getAvailableSlotsAtTime(listing, requestedStart, requestedEnd);
    return availableAtSelectedTime > 0;
  };

  // Get reference location: searched location takes priority, then user location
  const referenceLocation = searchLocation || userLocation;

  // Filter listings based on availability at selected time, then sort by distance
  const availableListings = listings.filter(isListingAvailableAtTime);

  const filteredListings = referenceLocation
    ? [...availableListings]
        .map(listing => ({
          ...listing,
          distance: calculateDistance(referenceLocation.lat, referenceLocation.lng, listing.latitude, listing.longitude)
        }))
        .sort((a, b) => a.distance - b.distance)
    : availableListings.map(listing => ({ ...listing, distance: null as number | null }));

  const handlePlaceSelect = (result: { lat: number; lng: number; address: string; city?: string }) => {
    setSearchLocation({ lat: result.lat, lng: result.lng });
    setSelectedLocation({ lat: result.lat, lng: result.lng });
    setSearchQuery(result.address);
    setViewMode('map');
  };

  const calculateSurge = (available: number, total: number) => {
    const occupancy = 1 - (available / total);
    const surge = 1 + (occupancy * 0.5);
    return Math.min(surge, 1.5);
  };

  return (
    <AppLayout>
      <div className="space-y-4 pt-4 page-transition">
        {/* Booking Mode Toggle */}
        <div className="flex gap-2 animate-fade-up opacity-0" style={{ animationDelay: '0.1s', animationFillMode: 'forwards' }}>
          <Button
            variant={bookingMode === 'now' ? 'default' : 'outline'}
            onClick={() => {
              setBookingMode('now');
              setSelectedDate(undefined);
              setSelectedStartTime('');
              setSelectedEndTime('');
            }}
            className="flex-1 transition-all duration-300 hover:scale-[1.02]"
          >
            <Zap className="w-4 h-4 mr-2" />
            Book Now
          </Button>
          <Button
            variant={bookingMode === 'later' ? 'default' : 'outline'}
            onClick={() => setBookingMode('later')}
            className="flex-1 transition-all duration-300 hover:scale-[1.02]"
          >
            <CalendarIcon className="w-4 h-4 mr-2" />
            Book Later
          </Button>
        </div>

        {/* Date & Time Selection for Book Later */}
        {bookingMode === 'later' && (
          <Card className="p-4 animate-scale-in">
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <Label className="mb-2 block">Select Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !selectedDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={setSelectedDate}
                        disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="flex-1">
                  <Label className="mb-2 block">Start Time</Label>
                  <Input
                    type="time"
                    value={selectedStartTime}
                    onChange={(e) => setSelectedStartTime(e.target.value)}
                    className="h-10"
                  />
                </div>
                <div className="flex-1">
                  <Label className="mb-2 block">End Time</Label>
                  <Input
                    type="time"
                    value={selectedEndTime}
                    onChange={(e) => setSelectedEndTime(e.target.value)}
                    className="h-10"
                  />
                </div>
              </div>
              {selectedDate && selectedStartTime && selectedEndTime && (
                <p className="text-sm text-muted-foreground">
                  Showing parking available on {format(selectedDate, "EEE, MMM d")} from {selectedStartTime} to {selectedEndTime}
                </p>
              )}
            </div>
          </Card>
        )}

        {/* Search & Filters */}
        <div className="flex gap-2">
          <LocationSearchInput 
            onPlaceSelect={handlePlaceSelect}
            placeholder="Search by area, landmark..."
            className="flex-1"
          />
        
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
            {searchLocation && ` near "${searchQuery.split(',')[0]}"`}
            {!searchLocation && referenceLocation && ' (sorted by distance)'}
          </p>
          <div className="flex gap-2">
            {searchLocation && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => {
                  setSearchLocation(null);
                  setSelectedLocation(null);
                  setSearchQuery('');
                }}
              >
                Clear search
              </Button>
            )}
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
                const distance = listing.distance;
                
                // Build link URL based on booking mode
                const linkUrl = bookingMode === 'later' && selectedDate && selectedStartTime && selectedEndTime
                  ? `/booking/${listing.id}?date=${format(selectedDate, 'yyyy-MM-dd')}&start=${selectedStartTime}&end=${selectedEndTime}`
                  : `/listing/${listing.id}`;
                
                return (
                  <Link key={listing.id} to={linkUrl}>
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
            <LeafletMap 
              listings={filteredListings} 
              userLocation={userLocation}
              onLocationRequest={requestLocation}
              selectedLocation={selectedLocation}
            />
          </div>
        )}
      </div>
    </AppLayout>
  );
}
