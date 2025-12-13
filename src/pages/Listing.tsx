import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { 
  ArrowLeft, 
  MapPin, 
  Clock, 
  Car, 
  Bike, 
  Shield, 
  Star,
  Share2,
  Heart,
  Navigation,
  ChevronRight,
  Zap
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface ListingDetail {
  id: string;
  title: string;
  description: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  photos: string[];
  total_slots: number;
  available_slots: number;
  vehicle_types_supported: string;
  base_price_per_hour: number;
  opening_time: string;
  closing_time: string;
  is_24_hours: boolean;
  amenities: string[];
  rules: string;
  verified_badge: boolean;
  owner_id: string;
}

export default function Listing() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    if (id) fetchListing();
  }, [id]);

  // Real-time subscription for live availability updates
  useEffect(() => {
    if (!id) return;

    const channel = supabase
      .channel(`listing-${id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'listings',
          filter: `id=eq.${id}`
        },
        (payload) => {
          console.log('Listing updated in real-time:', payload);
          setListing(prev => prev ? { ...prev, ...payload.new } as ListingDetail : null);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  const fetchListing = async () => {
    const { data, error } = await supabase
      .from('listings')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    
    if (data) {
      setListing(data as ListingDetail);
    } else if (error || !data) {
      toast({ title: 'Listing not found', variant: 'destructive' });
      navigate('/explore');
    }
    setLoading(false);
  };

  const calculateSurge = () => {
    if (!listing) return 1;
    const occupancy = 1 - (listing.available_slots / listing.total_slots);
    return Math.min(1 + (occupancy * 0.5), 1.5);
  };

  const surge = calculateSurge();
  const currentPrice = listing ? Math.round(listing.base_price_per_hour * surge) : 0;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!listing) return null;

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header Image */}
      <div className="relative h-72 bg-muted">
        {listing.photos?.[0] ? (
          <img src={listing.photos[0]} alt={listing.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-secondary/10">
            <Car className="w-20 h-20 text-muted-foreground" />
          </div>
        )}
        
        {/* Top Actions */}
        <div className="absolute top-4 left-4 right-4 flex justify-between">
          <Button
            variant="secondary"
            size="icon"
            className="rounded-full glass"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="icon"
              className="rounded-full glass"
              onClick={() => setLiked(!liked)}
            >
              <Heart className={`w-5 h-5 ${liked ? 'fill-destructive text-destructive' : ''}`} />
            </Button>
            <Button
              variant="secondary"
              size="icon"
              className="rounded-full glass"
            >
              <Share2 className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Surge Badge */}
        {surge > 1 && (
          <div className="absolute bottom-4 left-4">
            <Badge className="bg-secondary text-secondary-foreground gap-1">
              <Zap className="w-3 h-3" />
              {((surge - 1) * 100).toFixed(0)}% demand surge
            </Badge>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="px-4 -mt-6 relative">
        <Card className="glass-card">
          <CardContent className="p-4 space-y-4">
            {/* Title & Badge */}
            <div className="flex items-start justify-between gap-2">
              <div>
                <h1 className="text-xl font-display font-bold">{listing.title}</h1>
                <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                  <MapPin className="w-4 h-4" />
                  {listing.address}, {listing.city}
                </p>
              </div>
              {listing.verified_badge && (
                <Badge className="verified-badge">
                  <Shield className="w-3 h-3" />
                  Verified
                </Badge>
              )}
            </div>

            {/* Quick Stats */}
            <div className="flex gap-3">
              <div className="flex-1 p-3 rounded-xl bg-muted/50 text-center">
                <p className="text-2xl font-bold text-primary">₹{currentPrice}</p>
                <p className="text-xs text-muted-foreground">/hour</p>
              </div>
              <div className="flex-1 p-3 rounded-xl bg-muted/50 text-center">
                <p className={`text-2xl font-bold ${listing.available_slots > 0 ? 'text-success' : 'text-destructive'}`}>
                  {listing.available_slots}
                </p>
                <p className="text-xs text-muted-foreground">Available</p>
              </div>
              <div className="flex-1 p-3 rounded-xl bg-muted/50 text-center">
                <p className="text-2xl font-bold">{listing.total_slots}</p>
                <p className="text-xs text-muted-foreground">Total Slots</p>
              </div>
            </div>

            <Separator />

            {/* Details */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium">Operating Hours</p>
                  <p className="text-sm text-muted-foreground">
                    {listing.is_24_hours ? 'Open 24 hours' : `${listing.opening_time?.slice(0, 5)} - ${listing.closing_time?.slice(0, 5)}`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-secondary/10 flex items-center justify-center">
                  {listing.vehicle_types_supported === 'car' ? (
                    <Car className="w-5 h-5 text-secondary" />
                  ) : listing.vehicle_types_supported === 'two_wheeler' ? (
                    <Bike className="w-5 h-5 text-secondary" />
                  ) : (
                    <Car className="w-5 h-5 text-secondary" />
                  )}
                </div>
                <div>
                  <p className="font-medium">Vehicle Types</p>
                  <p className="text-sm text-muted-foreground capitalize">
                    {listing.vehicle_types_supported === 'both' ? 'Cars & Two-wheelers' : listing.vehicle_types_supported.replace('_', ' ')}
                  </p>
                </div>
              </div>
            </div>

            {/* Description */}
            {listing.description && (
              <>
                <Separator />
                <div>
                  <h3 className="font-semibold mb-2">About</h3>
                  <p className="text-sm text-muted-foreground">{listing.description}</p>
                </div>
              </>
            )}

            {/* Amenities */}
            {listing.amenities && listing.amenities.length > 0 && (
              <>
                <Separator />
                <div>
                  <h3 className="font-semibold mb-2">Amenities</h3>
                  <div className="flex flex-wrap gap-2">
                    {listing.amenities.map((amenity) => (
                      <Badge key={amenity} variant="outline">{amenity}</Badge>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Rules */}
            {listing.rules && (
              <>
                <Separator />
                <div>
                  <h3 className="font-semibold mb-2">Parking Rules</h3>
                  <p className="text-sm text-muted-foreground">{listing.rules}</p>
                </div>
              </>
            )}

            {/* Directions */}
            <a 
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${listing.address}, ${listing.city}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full block"
            >
              <Button 
                variant="outline" 
                className="w-full gap-2"
              >
                <Navigation className="w-4 h-4" />
                Get Directions
                <ChevronRight className="w-4 h-4 ml-auto" />
              </Button>
            </a>
          </CardContent>
        </Card>
      </div>

      {/* Fixed Bottom CTA */}
      <div className="fixed bottom-0 left-0 right-0 p-4 glass border-t border-border/50 safe-area-inset-bottom">
        <div className="flex items-center justify-between max-w-lg mx-auto">
          <div>
            <p className="text-lg font-bold">₹{currentPrice}<span className="text-sm font-normal text-muted-foreground">/hr</span></p>
            {surge > 1 && (
              <p className="text-xs text-secondary">+{((surge - 1) * 100).toFixed(0)}% surge pricing</p>
            )}
          </div>
          <Button 
            size="lg" 
            className="gap-2 shadow-glow"
            onClick={() => user ? navigate(`/booking/${listing.id}`) : navigate('/auth')}
            disabled={listing.available_slots === 0}
          >
            {listing.available_slots === 0 ? 'No Slots Available' : 'Book Now'}
          </Button>
        </div>
      </div>
    </div>
  );
}
