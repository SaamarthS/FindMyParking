import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  ArrowLeft, 
  MapPin, 
  Clock, 
  Car, 
  CreditCard,
  Calendar,
  Shield,
  CheckCircle2
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

interface Listing {
  id: string;
  title: string;
  address: string;
  city: string;
  base_price_per_hour: number;
  available_slots: number;
  total_slots: number;
  availability_type: string;
  available_days: number[] | null;
  available_dates: string[] | null;
  opening_time: string | null;
  closing_time: string | null;
  is_24_hours: boolean | null;
  vehicle_types_supported: 'car' | 'two_wheeler' | 'both';
}

interface Vehicle {
  id: string;
  registration_number: string;
  vehicle_type: 'car' | 'two_wheeler' | 'both';
}

export default function Booking() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();

  // Get date/time from URL params if coming from "Book Later" mode
  const urlDate = searchParams.get('date');
  const urlStart = searchParams.get('start');
  const urlEnd = searchParams.get('end');

  // Initialize times from URL params or defaults
  const getInitialStartTime = () => {
    if (urlDate && urlStart) {
      return `${urlDate}T${urlStart}`;
    }
    // Add 10 minutes buffer to give user time to complete the form
    return format(new Date(Date.now() + 10 * 60 * 1000), "yyyy-MM-dd'T'HH:mm");
  };

  const getInitialEndTime = () => {
    if (urlDate && urlEnd) {
      return `${urlDate}T${urlEnd}`;
    }
    return format(new Date(Date.now() + 2 * 60 * 60 * 1000), "yyyy-MM-dd'T'HH:mm");
  };

  const [listing, setListing] = useState<Listing | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<string>('');
  const [startTime, setStartTime] = useState(getInitialStartTime);
  const [endTime, setEndTime] = useState(getInitialEndTime);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);

  // Calculate duration in hours from start and end time (minimum 30 mins)
  const durationMs = new Date(endTime).getTime() - new Date(startTime).getTime();
  const durationHours = durationMs / (1000 * 60 * 60);
  const duration = Math.max(0.5, Math.ceil(durationHours * 2) / 2); // Round to nearest 0.5 hour
  const isValidDuration = durationMs >= 30 * 60 * 1000; // At least 30 minutes

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    fetchData();
  }, [id, user]);

  const fetchData = async () => {
    const [listingRes, vehiclesRes] = await Promise.all([
      supabase.from('listings').select('*').eq('id', id).maybeSingle(),
      supabase.from('vehicles').select('*').eq('user_id', user!.id),
    ]);

    if (listingRes.data) setListing(listingRes.data as Listing);
    if (vehiclesRes.data) setVehicles(vehiclesRes.data as Vehicle[]);
    setLoading(false);
  };

  // Filter vehicles based on listing's vehicle_types_supported
  const compatibleVehicles = vehicles.filter((vehicle) => {
    if (!listing) return false;
    if (listing.vehicle_types_supported === 'both') return true;
    if (listing.vehicle_types_supported === 'car') return vehicle.vehicle_type === 'car';
    if (listing.vehicle_types_supported === 'two_wheeler') return vehicle.vehicle_type === 'two_wheeler';
    return false;
  });

  const hasNoVehicles = vehicles.length === 0;
  const hasNoCompatibleVehicles = vehicles.length > 0 && compatibleVehicles.length === 0;
  const canSelectVehicle = compatibleVehicles.length > 0;

  const calculateSurge = () => {
    if (!listing) return 1;
    const occupancy = 1 - (listing.available_slots / listing.total_slots);
    return Math.min(1 + (occupancy * 0.5), 1.5);
  };

  const surge = calculateSurge();
  const pricePerHour = listing ? Math.round(listing.base_price_per_hour * surge) : 0;
  const totalPrice = pricePerHour * duration;

  // Validate availability based on listing settings
  const validateAvailability = (): { valid: boolean; error: string | null } => {
    if (!listing) return { valid: false, error: 'Listing not found' };

    const selectedStart = new Date(startTime);
    const selectedEnd = new Date(endTime);
    const dayOfWeek = selectedStart.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const dateStr = selectedStart.toISOString().split('T')[0];

    // Validate day-of-week
    switch (listing.availability_type) {
      case 'weekdays_only':
        if (isWeekend) return { valid: false, error: 'This parking spot is only available on weekdays' };
        break;
      case 'weekends_only':
        if (!isWeekend) return { valid: false, error: 'This parking spot is only available on weekends' };
        break;
      case 'custom_days':
        if (listing.available_days && !listing.available_days.includes(dayOfWeek)) {
          return { valid: false, error: 'This parking spot is not available on the selected day' };
        }
        break;
      case 'specific_dates':
        if (listing.available_dates && !listing.available_dates.includes(dateStr)) {
          return { valid: false, error: 'This parking spot is not available on the selected date' };
        }
        break;
    }

    // Validate operating hours
    if (!listing.is_24_hours && listing.opening_time && listing.closing_time) {
      const startMinutes = selectedStart.getHours() * 60 + selectedStart.getMinutes();
      const endMinutes = selectedEnd.getHours() * 60 + selectedEnd.getMinutes();
      const [openHour, openMin] = listing.opening_time.split(':').map(Number);
      const [closeHour, closeMin] = listing.closing_time.split(':').map(Number);
      const openMinutes = openHour * 60 + openMin;
      const closeMinutes = closeHour * 60 + closeMin;

      if (startMinutes < openMinutes || endMinutes > closeMinutes) {
        return { valid: false, error: `Operating hours: ${listing.opening_time} - ${listing.closing_time}` };
      }
    }

    return { valid: true, error: null };
  };

  const availabilityCheck = validateAvailability();
  const isAvailable = availabilityCheck.valid;

  // Get availability description for display
  const getAvailabilityDescription = () => {
    if (!listing) return '';
    switch (listing.availability_type) {
      case 'weekdays_only': return 'Weekdays Only';
      case 'weekends_only': return 'Weekends Only';
      case 'custom_days': return 'Selected Days Only';
      case 'specific_dates': return 'Specific Dates Only';
      default: return 'All Days';
    }
  };

  const handleBooking = async () => {
    if (!listing || !user) return;

    setBooking(true);

    try {
      // Call server-side edge function for secure booking creation
      // Prices are calculated server-side to prevent manipulation
      const startLocal = new Date(startTime);
      const endLocal = new Date(endTime);
      const startISO = startLocal.toISOString();
      const endISO = endLocal.toISOString();

      const { data, error } = await supabase.functions.invoke('create-booking', {
        body: {
          listing_id: listing.id,
          vehicle_id: selectedVehicle || undefined,
          start_time: startISO,
          end_time: endISO,
          // Send local time components for operating hours validation
          local_start_hour: startLocal.getHours(),
          local_start_minute: startLocal.getMinutes(),
          local_end_hour: endLocal.getHours(),
          local_end_minute: endLocal.getMinutes(),
        },
      });

      setBooking(false);

      if (error) {
        console.error('Booking error:', error);
        toast({ title: 'Booking failed', description: error.message, variant: 'destructive' });
        return;
      }

      if (data.error) {
        toast({ title: 'Booking failed', description: data.error, variant: 'destructive' });
        return;
      }

      toast({ title: 'Booking confirmed!', description: 'Your parking spot has been reserved.' });
      navigate(`/booking-confirmation/${data.booking.id}`);
    } catch (err) {
      setBooking(false);
      console.error('Unexpected booking error:', err);
      toast({ title: 'Booking failed', description: 'An unexpected error occurred', variant: 'destructive' });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!listing) return null;

  return (
    <AppLayout hideNav>
      <div className="py-4 space-y-4 page-transition">
        {/* Header */}
        <div className="flex items-center gap-3 animate-fade-up opacity-0" style={{ animationDelay: '0.1s', animationFillMode: 'forwards' }}>
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="transition-transform duration-200 hover:scale-110">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-xl font-display font-bold">Book Parking</h1>
        </div>

        {/* Listing Summary */}
        <Card className="card-hover animate-fade-up opacity-0" style={{ animationDelay: '0.2s', animationFillMode: 'forwards' }}>
          <CardContent className="p-4 flex gap-4">
            <div className="w-16 h-16 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Car className="w-8 h-8 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold truncate">{listing.title}</h3>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {listing.address}, {listing.city}
              </p>
              <p className="text-sm text-primary font-medium mt-1">
                ₹{pricePerHour}/hr
                {surge > 1 && <span className="text-secondary ml-2">+{((surge - 1) * 100).toFixed(0)}% surge</span>}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Booking Details */}
        <Card className="animate-fade-up opacity-0" style={{ animationDelay: '0.3s', animationFillMode: 'forwards' }}>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              Select Time
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Start Time</Label>
              <Input
                type="datetime-local"
                value={startTime}
                onChange={(e) => {
                  setStartTime(e.target.value);
                  // Auto-adjust end time if it's before new start time
                  if (new Date(e.target.value) >= new Date(endTime)) {
                    setEndTime(format(new Date(new Date(e.target.value).getTime() + 60 * 60 * 1000), "yyyy-MM-dd'T'HH:mm"));
                  }
                }}
                min={format(new Date(), "yyyy-MM-dd'T'HH:mm")}
              />
            </div>

            <div className="space-y-2">
              <Label>End Time</Label>
              <Input
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              min={startTime}
              />
              {!isValidDuration && (
                <p className="text-xs text-destructive">
                  Minimum booking duration is 30 minutes
                </p>
              )}
              {isValidDuration && !isAvailable && (
                <p className="text-xs text-destructive">
                  {availabilityCheck.error}
                </p>
              )}
              {isValidDuration && isAvailable && (
                <p className="text-xs text-muted-foreground">
                  Duration: {duration} hour{duration !== 1 ? 's' : ''}
                </p>
              )}
            </div>

            {/* Availability Info */}
            <div className="p-3 rounded-lg bg-muted/50 space-y-1">
              <div className="flex items-center gap-2 text-sm">
                <Clock className="w-4 h-4 text-primary" />
                <span className="font-medium">Availability</span>
              </div>
              <p className="text-xs text-muted-foreground">
                {getAvailabilityDescription()}
                {!listing?.is_24_hours && listing?.opening_time && listing?.closing_time && (
                  <span> • {listing.opening_time} - {listing.closing_time}</span>
                )}
                {listing?.is_24_hours && <span> • 24 Hours</span>}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Vehicle Selection */}
        <Card className="animate-fade-up opacity-0" style={{ animationDelay: '0.4s', animationFillMode: 'forwards' }}>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Car className="w-5 h-5 text-primary" />
              Select Vehicle
              <span className="text-xs font-normal text-destructive ml-1">*Required</span>
            </CardTitle>
            {listing && (
              <p className="text-xs text-muted-foreground">
                Accepts: {listing.vehicle_types_supported === 'both' ? 'Cars & Two Wheelers' : listing.vehicle_types_supported === 'car' ? 'Cars only' : 'Two Wheelers only'}
              </p>
            )}
          </CardHeader>
          <CardContent>
            {hasNoVehicles && (
              <div className="text-center py-4 space-y-2">
                <p className="text-sm text-muted-foreground">You don't have any vehicles added.</p>
                <Button variant="outline" size="sm" onClick={() => navigate('/vehicles')}>
                  Add a Vehicle
                </Button>
              </div>
            )}
            {hasNoCompatibleVehicles && (
              <div className="text-center py-4 space-y-2">
                <p className="text-sm text-destructive">
                  None of your vehicles are compatible with this parking spot.
                </p>
                <p className="text-xs text-muted-foreground">
                  This spot only accepts {listing?.vehicle_types_supported === 'car' ? 'cars' : 'two wheelers'}.
                </p>
                <Button variant="outline" size="sm" onClick={() => navigate('/vehicles')}>
                  Add Compatible Vehicle
                </Button>
              </div>
            )}
            {canSelectVehicle && (
              <Select value={selectedVehicle} onValueChange={setSelectedVehicle}>
                <SelectTrigger>
                  <SelectValue placeholder="Select your vehicle" />
                </SelectTrigger>
                <SelectContent>
                  {compatibleVehicles.map((vehicle) => (
                    <SelectItem key={vehicle.id} value={vehicle.id}>
                      {vehicle.registration_number} ({vehicle.vehicle_type === 'two_wheeler' ? 'Two Wheeler' : 'Car'})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {canSelectVehicle && !selectedVehicle && (
              <p className="text-xs text-destructive mt-2">Please select a vehicle to continue</p>
            )}
          </CardContent>
        </Card>

        {/* Price Summary */}
        <Card className="animate-fade-up opacity-0" style={{ animationDelay: '0.5s', animationFillMode: 'forwards' }}>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary" />
              Payment Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Base rate</span>
              <span>₹{listing.base_price_per_hour}/hr</span>
            </div>
            {surge > 1 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Surge pricing ({((surge - 1) * 100).toFixed(0)}%)</span>
                <span className="text-secondary">+₹{Math.round((pricePerHour - listing.base_price_per_hour) * duration)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Duration</span>
              <span>{duration} hour(s)</span>
            </div>
            <Separator />
            <div className="flex justify-between font-semibold text-lg">
              <span>Total</span>
              <span className="text-primary">₹{totalPrice}</span>
            </div>
          </CardContent>
        </Card>

        {/* Security Note */}
        <div className="flex items-start gap-3 p-4 rounded-xl bg-primary/5 border border-primary/20 animate-fade-up opacity-0" style={{ animationDelay: '0.6s', animationFillMode: 'forwards' }}>
          <Shield className="w-5 h-5 text-primary mt-0.5 animate-pulse-soft" />
          <div className="text-sm">
            <p className="font-medium">Secure Booking</p>
            <p className="text-muted-foreground">Your booking is protected. You'll receive a check-in code after confirmation.</p>
          </div>
        </div>

        {/* Book Button */}
        <Button 
          size="lg" 
          className="w-full btn-glow animate-fade-up opacity-0" 
          style={{ animationDelay: '0.7s', animationFillMode: 'forwards' }}
          onClick={handleBooking}
          disabled={booking || !isValidDuration || !isAvailable || !selectedVehicle}
        >
          {booking ? (
            <span className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
              Processing...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5" />
              Confirm Booking - ₹{totalPrice}
            </span>
          )}
        </Button>
      </div>
    </AppLayout>
  );
}
