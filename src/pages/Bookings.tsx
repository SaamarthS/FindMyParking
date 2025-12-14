import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Clock, 
  MapPin, 
  Calendar, 
  Car,
  Navigation,
  ChevronRight
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { format, isPast, isFuture } from 'date-fns';

interface Booking {
  id: string;
  start_time: string;
  end_time: string;
  total_price: number;
  status: string;
  check_in_code: string;
  listing: {
    title: string;
    address: string;
    city: string;
    photos: string[];
  };
}

export default function Bookings() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    fetchBookings();
  }, [user]);

  const fetchBookings = async () => {
    const { data } = await supabase
      .from('bookings')
      .select(`
        *,
        listing:listings(title, address, city, photos)
      `)
      .eq('user_id', user!.id)
      .order('start_time', { ascending: false });
    
    if (data) {
      setBookings(data as unknown as Booking[]);
    }
    setLoading(false);
  };

  const upcomingBookings = bookings.filter(b => 
    isFuture(new Date(b.start_time)) && ['confirmed', 'pending'].includes(b.status)
  );
  const activeBookings = bookings.filter(b => 
    !isFuture(new Date(b.start_time)) && !isPast(new Date(b.end_time)) && b.status === 'active'
  );
  const pastBookings = bookings.filter(b => 
    isPast(new Date(b.end_time)) || b.status === 'completed' || b.status === 'cancelled'
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return 'bg-primary/10 text-primary';
      case 'active': return 'bg-success/10 text-success';
      case 'completed': return 'bg-muted text-muted-foreground';
      case 'cancelled': return 'bg-destructive/10 text-destructive';
      default: return 'bg-secondary/10 text-secondary';
    }
  };

  const BookingCard = ({ booking, index }: { booking: Booking; index: number }) => (
    <Link to={`/booking-confirmation/${booking.id}`}>
      <Card className="overflow-hidden card-hover animate-fade-up opacity-0" style={{ animationDelay: `${0.1 + index * 0.1}s`, animationFillMode: 'forwards' }}>
        <CardContent className="p-0 flex">
          <div className="w-24 h-24 bg-muted flex-shrink-0 overflow-hidden">
            {booking.listing?.photos?.[0] ? (
              <img src={booking.listing.photos[0]} alt="" className="w-full h-full object-cover transition-transform duration-500 hover:scale-110" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Car className="w-8 h-8 text-muted-foreground" />
              </div>
            )}
          </div>
          <div className="flex-1 p-3 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold line-clamp-1">{booking.listing?.title}</h3>
                <Badge className={getStatusColor(booking.status)} variant="secondary">
                  {booking.status}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                <MapPin className="w-3 h-3" />
                {booking.listing?.address}
              </p>
            </div>
            <div className="flex items-center justify-between mt-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Calendar className="w-3 h-3" />
                {format(new Date(booking.start_time), 'MMM d, h:mm a')}
              </div>
              <span className="font-semibold text-primary">₹{booking.total_price}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );

  return (
    <AppLayout>
      <div className="py-4 space-y-4 page-transition">
        <h1 className="text-2xl font-display font-bold animate-fade-up opacity-0" style={{ animationDelay: '0.1s', animationFillMode: 'forwards' }}>My Bookings</h1>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 bg-muted rounded-xl animate-pulse" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="text-center py-12">
            <Clock className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-semibold mb-2">No bookings yet</h3>
            <p className="text-muted-foreground text-sm mb-4">
              Start by finding a parking spot near you
            </p>
            <Link to="/explore">
              <Button>Find Parking</Button>
            </Link>
          </div>
        ) : (
          <Tabs defaultValue="upcoming">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="upcoming">
                Upcoming ({upcomingBookings.length})
              </TabsTrigger>
              <TabsTrigger value="active">
                Active ({activeBookings.length})
              </TabsTrigger>
              <TabsTrigger value="past">
                Past ({pastBookings.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="upcoming" className="space-y-3 mt-4">
              {upcomingBookings.length === 0 ? (
                <p className="text-center text-muted-foreground py-8 animate-fade-in">No upcoming bookings</p>
              ) : (
                upcomingBookings.map((booking, index) => (
                  <BookingCard key={booking.id} booking={booking} index={index} />
                ))
              )}
            </TabsContent>

            <TabsContent value="active" className="space-y-3 mt-4">
              {activeBookings.length === 0 ? (
                <p className="text-center text-muted-foreground py-8 animate-fade-in">No active bookings</p>
              ) : (
                activeBookings.map((booking, index) => (
                  <BookingCard key={booking.id} booking={booking} index={index} />
                ))
              )}
            </TabsContent>

            <TabsContent value="past" className="space-y-3 mt-4">
              {pastBookings.length === 0 ? (
                <p className="text-center text-muted-foreground py-8 animate-fade-in">No past bookings</p>
              ) : (
                pastBookings.map((booking, index) => (
                  <BookingCard key={booking.id} booking={booking} index={index} />
                ))
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </AppLayout>
  );
}
