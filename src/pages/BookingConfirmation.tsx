import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { 
  CheckCircle2, 
  MapPin, 
  Clock, 
  Navigation, 
  Copy,
  Calendar,
  Car,
  XCircle
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { format, isFuture } from 'date-fns';

interface BookingDetail {
  id: string;
  start_time: string;
  end_time: string;
  total_price: number;
  check_in_code: string;
  status: string;
  listing: {
    title: string;
    address: string;
    city: string;
    latitude: number;
    longitude: number;
  };
}

export default function BookingConfirmation() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    fetchBooking();
  }, [id]);

  const fetchBooking = async () => {
    const { data } = await supabase
      .from('bookings')
      .select(`
        *,
        listing:listings(title, address, city, latitude, longitude)
      `)
      .eq('id', id)
      .maybeSingle();
    
    if (data) {
      setBooking(data as unknown as BookingDetail);
    }
    setLoading(false);
  };

  const copyCode = () => {
    if (booking?.check_in_code) {
      navigator.clipboard.writeText(booking.check_in_code);
      toast({ title: 'Code copied!' });
    }
  };

  const cancelBooking = async () => {
    if (!booking) return;
    
    setCancelling(true);
    try {
      const { data, error } = await supabase.functions.invoke('cancel-booking', {
        body: { booking_id: booking.id }
      });

      if (error) throw error;

      toast({ title: 'Booking cancelled', description: 'Your booking has been cancelled successfully.' });
      setBooking({ ...booking, status: 'cancelled' });
    } catch (error: any) {
      console.error('Cancel error:', error);
      toast({ 
        title: 'Failed to cancel', 
        description: error.message || 'Something went wrong',
        variant: 'destructive'
      });
    } finally {
      setCancelling(false);
    }
  };

  const canCancel = booking && 
    ['pending', 'confirmed'].includes(booking.status) && 
    isFuture(new Date(booking.start_time));

  const mapsSearchUrl = booking
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${booking.listing.address}, ${booking.listing.city}`)}`
    : undefined;


  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!booking) return null;

  return (
    <div className="min-h-screen gradient-hero flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6 animate-slide-up">
        {/* Success Icon */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-success/20 animate-scale-in">
            <CheckCircle2 className="w-10 h-10 text-success" />
          </div>
          <h1 className="text-2xl font-display font-bold">Booking Confirmed!</h1>
          <p className="text-muted-foreground">Your parking spot has been reserved successfully</p>
        </div>

        {/* Check-in Code */}
        <Card className="glass-card">
          <CardContent className="p-6 text-center space-y-3">
            <p className="text-sm text-muted-foreground">Your Check-in Code</p>
            <div className="flex items-center justify-center gap-3">
              <span className="text-4xl font-mono font-bold tracking-widest text-primary">
                {booking.check_in_code}
              </span>
              <Button variant="ghost" size="icon" onClick={copyCode}>
                <Copy className="w-5 h-5" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Show this code when you arrive</p>
          </CardContent>
        </Card>

        {/* Booking Details */}
        <Card className="glass-card">
          <CardContent className="p-4 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Car className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-semibold">{booking.listing?.title}</p>
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {booking.listing?.address}, {booking.listing?.city}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 rounded-xl bg-muted/50">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <Calendar className="w-4 h-4" />
                  <span className="text-xs">Start</span>
                </div>
                <p className="font-medium text-sm">
                  {format(new Date(booking.start_time), 'MMM d, h:mm a')}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-muted/50">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <Clock className="w-4 h-4" />
                  <span className="text-xs">End</span>
                </div>
                <p className="font-medium text-sm">
                  {format(new Date(booking.end_time), 'MMM d, h:mm a')}
                </p>
              </div>
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-border">
              <span className="text-muted-foreground">Total Paid</span>
              <span className="text-xl font-bold text-primary">₹{booking.total_price}</span>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="space-y-3">
          <a
            href={mapsSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full block"
          >
            <Button 
              className="w-full gap-2" 
              size="lg"
            >
              <Navigation className="w-5 h-5" />
              Get Directions
            </Button>
          </a>
          <Link to="/bookings">
            <Button variant="outline" className="w-full" size="lg">
              View My Bookings
            </Button>
          </Link>
          {canCancel && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="w-full gap-2" size="lg" disabled={cancelling}>
                  <XCircle className="w-5 h-5" />
                  {cancelling ? 'Cancelling...' : 'Cancel Booking'}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. Your parking slot will be released and made available for others.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep Booking</AlertDialogCancel>
                  <AlertDialogAction onClick={cancelBooking} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                    Yes, Cancel
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
          <Link to="/">
            <Button variant="ghost" className="w-full" size="lg">
              Back to Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
