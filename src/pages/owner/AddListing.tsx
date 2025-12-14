import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { 
  ArrowLeft, 
  MapPin,
  Car,
  Bike,
  Clock,
  IndianRupee,
  CalendarDays,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { LeafletLocationPicker } from '@/components/map/LeafletLocationPicker';
import { LocationSearchInput } from '@/components/map/LocationSearchInput';

type AvailabilityType = 'all_days' | 'weekdays_only' | 'weekends_only' | 'custom_days' | 'specific_dates';

const DAYS_OF_WEEK = [
  { value: 0, label: 'Sun' },
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
];

export default function AddListing() {
  const { user, isOwner } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    address: '',
    city: '',
    latitude: 0,
    longitude: 0,
    totalSlots: 5,
    vehicleType: 'both',
    basePricePerHour: 30,
    is24Hours: false,
    openingTime: '06:00',
    closingTime: '22:00',
    amenities: [] as string[],
    rules: '',
    availabilityType: 'all_days' as AvailabilityType,
    availableDays: [0, 1, 2, 3, 4, 5, 6] as number[],
    availableDates: [] as Date[],
  });

  const amenityOptions = ['CCTV', 'Covered', 'Security Guard', 'EV Charging', 'Washroom', 'Well Lit'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    // Client-side validation for immediate feedback
    if (formData.title.trim().length < 5) {
      toast({ title: 'Error', description: 'Title must be at least 5 characters', variant: 'destructive' });
      return;
    }

    if (formData.address.trim().length < 5) {
      toast({ title: 'Error', description: 'Address must be at least 5 characters', variant: 'destructive' });
      return;
    }

    if (formData.city.trim().length < 2) {
      toast({ title: 'Error', description: 'City must be at least 2 characters', variant: 'destructive' });
      return;
    }

    if (formData.basePricePerHour < 5 || formData.basePricePerHour > 10000) {
      toast({ title: 'Error', description: 'Price must be between ₹5 and ₹10,000 per hour', variant: 'destructive' });
      return;
    }

    if (!formData.latitude || !formData.longitude) {
      toast({ title: 'Error', description: 'Please select a location on the map', variant: 'destructive' });
      return;
    }

    setLoading(true);

    try {
      // Get the session for the auth header
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;

      if (!accessToken) {
        toast({ title: 'Error', description: 'Please log in again', variant: 'destructive' });
        setLoading(false);
        return;
      }

      // Call the secure edge function for listing creation
      const { data, error } = await supabase.functions.invoke('create-listing', {
        body: {
          title: formData.title,
          description: formData.description || undefined,
          address: formData.address,
          city: formData.city,
          latitude: formData.latitude || 12.9716,
          longitude: formData.longitude || 77.5946,
          totalSlots: formData.totalSlots,
          vehicleType: formData.vehicleType,
          basePricePerHour: formData.basePricePerHour,
          is24Hours: formData.is24Hours,
          openingTime: formData.openingTime,
          closingTime: formData.closingTime,
          amenities: formData.amenities.length > 0 ? formData.amenities : undefined,
          rules: formData.rules || undefined,
          availabilityType: formData.availabilityType,
          availableDays: formData.availableDays,
          availableDates: formData.availableDates.map(d => format(d, 'yyyy-MM-dd')),
        },
      });

      setLoading(false);

      if (error) {
        toast({ title: 'Error', description: error.message, variant: 'destructive' });
        return;
      }

      if (data?.error) {
        toast({ title: 'Validation Error', description: data.error, variant: 'destructive' });
        return;
      }

      toast({ title: 'Listing created!', description: 'Your parking space is now live.' });
      navigate('/owner/listings');
    } catch (err) {
      setLoading(false);
      toast({ title: 'Error', description: 'Failed to create listing', variant: 'destructive' });
    }
  };

  if (!user || !isOwner) {
    navigate('/become-owner');
    return null;
  }

  return (
    <AppLayout hideNav>
      <div className="py-4 space-y-4">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-xl font-display font-bold">Add Parking Space</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Basic Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Listing Title</Label>
                <Input
                  id="title"
                  placeholder="e.g., Secure Parking Near Metro Station"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Describe your parking space..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>

          {/* Location */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <MapPin className="w-5 h-5 text-primary" />
                Location
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Search Location */}
              <div className="space-y-2">
                <Label>Search Location</Label>
                <LocationSearchInput
                  placeholder="Search by area, landmark, address..."
                  onPlaceSelect={(result) => {
                    setFormData({ 
                      ...formData, 
                      latitude: result.lat, 
                      longitude: result.lng,
                      address: result.address,
                      city: result.city || formData.city
                    });
                  }}
                />
              </div>
              
              {/* Map Picker */}
              <div className="space-y-2">
                <Label>Pin Location on Map</Label>
                <LeafletLocationPicker
                  value={{ lat: formData.latitude, lng: formData.longitude }}
                  onChange={(location) => {
                    setFormData({ 
                      ...formData, 
                      latitude: location.lat, 
                      longitude: location.lng,
                      address: location.address || formData.address
                    });
                  }}
                  className="h-64"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  placeholder="Full address (auto-filled from map)"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  placeholder="City name"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="latitude">Latitude</Label>
                  <Input
                    id="latitude"
                    type="number"
                    step="any"
                    placeholder="12.9716"
                    value={formData.latitude || ''}
                    onChange={(e) => setFormData({ ...formData, latitude: parseFloat(e.target.value) || 0 })}
                    readOnly
                    className="bg-muted"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="longitude">Longitude</Label>
                  <Input
                    id="longitude"
                    type="number"
                    step="any"
                    placeholder="77.5946"
                    value={formData.longitude || ''}
                    onChange={(e) => setFormData({ ...formData, longitude: parseFloat(e.target.value) || 0 })}
                    readOnly
                    className="bg-muted"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Capacity & Vehicle Type */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Car className="w-5 h-5 text-primary" />
                Capacity
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="totalSlots">Total Parking Slots</Label>
                <Input
                  id="totalSlots"
                  type="number"
                  min="1"
                  value={formData.totalSlots}
                  onChange={(e) => setFormData({ ...formData, totalSlots: parseInt(e.target.value) || 1 })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Vehicle Types Supported</Label>
                <div className="flex gap-2">
                  {[
                    { value: 'car', label: 'Cars Only', icon: Car },
                    { value: 'two_wheeler', label: '2-Wheeler Only', icon: Bike },
                    { value: 'both', label: 'Both', icon: Car },
                  ].map(({ value, label, icon: Icon }) => (
                    <Button
                      key={value}
                      type="button"
                      variant={formData.vehicleType === value ? 'default' : 'outline'}
                      onClick={() => setFormData({ ...formData, vehicleType: value })}
                      className="flex-1"
                    >
                      <Icon className="w-4 h-4 mr-1" />
                      {label}
                    </Button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pricing */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <IndianRupee className="w-5 h-5 text-primary" />
                Pricing
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="price">Base Price (₹/hour)</Label>
                <Input
                  id="price"
                  type="number"
                  min="10"
                  value={formData.basePricePerHour}
                  onChange={(e) => setFormData({ ...formData, basePricePerHour: parseInt(e.target.value) || 10 })}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Surge pricing will be applied automatically based on demand
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Operating Hours */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary" />
                Operating Hours
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="is24Hours">Open 24 Hours</Label>
                <Switch
                  id="is24Hours"
                  checked={formData.is24Hours}
                  onCheckedChange={(checked) => setFormData({ ...formData, is24Hours: checked })}
                />
              </div>

              {!formData.is24Hours && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="openingTime">Opening Time</Label>
                    <Input
                      id="openingTime"
                      type="time"
                      value={formData.openingTime}
                      onChange={(e) => setFormData({ ...formData, openingTime: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="closingTime">Closing Time</Label>
                    <Input
                      id="closingTime"
                      type="time"
                      value={formData.closingTime}
                      onChange={(e) => setFormData({ ...formData, closingTime: e.target.value })}
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Availability Schedule */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-primary" />
                Availability Schedule
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>When is your parking available?</Label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: 'all_days', label: 'All Days' },
                    { value: 'weekdays_only', label: 'Weekdays Only' },
                    { value: 'weekends_only', label: 'Weekends Only' },
                    { value: 'custom_days', label: 'Custom Days' },
                  ].map(({ value, label }) => (
                    <Button
                      key={value}
                      type="button"
                      variant={formData.availabilityType === value ? 'default' : 'outline'}
                      onClick={() => {
                        let newDays = formData.availableDays;
                        if (value === 'all_days') newDays = [0, 1, 2, 3, 4, 5, 6];
                        else if (value === 'weekdays_only') newDays = [1, 2, 3, 4, 5];
                        else if (value === 'weekends_only') newDays = [0, 6];
                        setFormData({ 
                          ...formData, 
                          availabilityType: value as AvailabilityType,
                          availableDays: newDays,
                          availableDates: value === 'specific_dates' ? formData.availableDates : []
                        });
                      }}
                      className="text-sm"
                    >
                      {label}
                    </Button>
                  ))}
                </div>
                <Button
                  type="button"
                  variant={formData.availabilityType === 'specific_dates' ? 'default' : 'outline'}
                  onClick={() => setFormData({ 
                    ...formData, 
                    availabilityType: 'specific_dates',
                    availableDays: []
                  })}
                  className="w-full text-sm"
                >
                  Specific Dates Only
                </Button>
              </div>

              {formData.availabilityType === 'custom_days' && (
                <div className="space-y-2">
                  <Label>Select available days</Label>
                  <div className="flex flex-wrap gap-2">
                    {DAYS_OF_WEEK.map(({ value, label }) => (
                      <Button
                        key={value}
                        type="button"
                        variant={formData.availableDays.includes(value) ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => {
                          const newDays = formData.availableDays.includes(value)
                            ? formData.availableDays.filter(d => d !== value)
                            : [...formData.availableDays, value].sort();
                          setFormData({ ...formData, availableDays: newDays });
                        }}
                      >
                        {label}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {formData.availabilityType === 'specific_dates' && (
                <div className="space-y-2">
                  <Label>Select available dates</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !formData.availableDates.length && "text-muted-foreground"
                        )}
                      >
                        <CalendarDays className="mr-2 h-4 w-4" />
                        {formData.availableDates.length > 0
                          ? `${formData.availableDates.length} date(s) selected`
                          : "Pick dates"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="multiple"
                        selected={formData.availableDates}
                        onSelect={(dates) => setFormData({ ...formData, availableDates: dates || [] })}
                        disabled={(date) => date < new Date()}
                        initialFocus
                        className={cn("p-3 pointer-events-auto")}
                      />
                    </PopoverContent>
                  </Popover>
                  {formData.availableDates.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {formData.availableDates.slice(0, 5).map((date, i) => (
                        <span key={i} className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">
                          {format(date, 'MMM d')}
                        </span>
                      ))}
                      {formData.availableDates.length > 5 && (
                        <span className="text-xs text-muted-foreground px-2 py-1">
                          +{formData.availableDates.length - 5} more
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Amenities */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Amenities</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {amenityOptions.map((amenity) => (
                  <Button
                    key={amenity}
                    type="button"
                    variant={formData.amenities.includes(amenity) ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => {
                      const newAmenities = formData.amenities.includes(amenity)
                        ? formData.amenities.filter(a => a !== amenity)
                        : [...formData.amenities, amenity];
                      setFormData({ ...formData, amenities: newAmenities });
                    }}
                  >
                    {amenity}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Rules */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Parking Rules</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="Any specific rules for your parking space..."
                value={formData.rules}
                onChange={(e) => setFormData({ ...formData, rules: e.target.value })}
                rows={3}
              />
            </CardContent>
          </Card>

          <Button type="submit" size="lg" className="w-full shadow-glow" disabled={loading}>
            {loading ? 'Creating...' : 'Create Listing'}
          </Button>
        </form>
      </div>
    </AppLayout>
  );
}
