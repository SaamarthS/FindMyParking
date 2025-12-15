import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Clock, 
  MapPin, 
  Calendar,
  User,
  IndianRupee
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { format, isPast, isFuture } from 'date-fns';

interface Booking {
  id: string;
  user_id: string;
  start_time: string;
  end_time: string;
  total_price: number;
  status: string;
  listing: {
    title: string;
  } | null;
  profile_name?: string;
}

export default function OwnerBookings() {
  const { user, isOwner } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const listingIdsRef = useRef<string[]>([]);

  useEffect(() => {
    if (!user || !isOwner) {
      navigate('/become-owner');
      return;
    }

    let channel: ReturnType<typeof supabase.channel> | null = null;

    const setupSubscription = async () => {
      // First get the owner's listing IDs
      const { data: listings } = await supabase
        .from('listings')
        .select('id')
        .eq('owner_id', user.id);

      if (!listings || listings.length === 0) {
        setLoading(false);
        return;
      }

      const listingIds = listings.map(l => l.id);
      listingIdsRef.current = listingIds;
      
      // Initial fetch
      await fetchBookingsWithIds(listingIds);

      // Subscribe to ALL bookings changes, filter client-side
      // (Supabase Realtime doesn't support IN filters properly)
      channel = supabase
        .channel('owner-bookings-realtime')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'bookings',
          },
          (payload) => {
            // Filter client-side: only refresh if the booking is for one of our listings
            const newBooking = payload.new as { listing_id?: string };
            const oldBooking = payload.old as { listing_id?: string };
            const relevantListingId = newBooking?.listing_id || oldBooking?.listing_id;
            
            if (relevantListingId && listingIdsRef.current.includes(relevantListingId)) {
              // Small delay to ensure transaction is committed
              setTimeout(() => fetchBookingsWithIds(listingIdsRef.current), 100);
            }
          }
        )
        .subscribe();
    };

    setupSubscription();

    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, [user, isOwner]);

  const fetchBookingsWithIds = async (listingIds: string[]) => {
    // Fetch bookings with listing info (no profile join - no FK relationship)
    const { data: bookingsData } = await supabase
      .from('bookings')
      .select(`
        *,
        listing:listings(title)
      `)
      .in('listing_id', listingIds)
      .order('start_time', { ascending: false });
    
    if (!bookingsData || bookingsData.length === 0) {
      setBookings([]);
      setLoading(false);
      return;
    }

    // Get unique user IDs from bookings
    const userIds = [...new Set(bookingsData.map(b => b.user_id))];
    
    // Fetch profiles for those users separately
    const { data: profilesData } = await supabase
      .from('profiles')
      .select('id, full_name')
      .in('id', userIds);

    // Create a map of user_id -> full_name
    const profileMap = new Map<string, string>();
    profilesData?.forEach(p => {
      profileMap.set(p.id, p.full_name || 'User');
    });

    // Combine bookings with profile names
    const enrichedBookings = bookingsData.map(b => ({
      ...b,
      profile_name: profileMap.get(b.user_id) || 'User'
    }));

    setBookings(enrichedBookings as Booking[]);
    setLoading(false);
  };

  const upcomingBookings = bookings.filter(b => 
    isFuture(new Date(b.start_time)) && ['confirmed', 'pending'].includes(b.status)
  );
  const todayBookings = bookings.filter(b => {
    const start = new Date(b.start_time);
    const today = new Date();
    return start.toDateString() === today.toDateString();
  });
  const pastBookings = bookings.filter(b => 
    isPast(new Date(b.end_time)) || b.status === 'completed'
  );

  const totalEarnings = bookings
    .filter(b => b.status === 'completed' || b.status === 'confirmed')
    .reduce((acc, b) => acc + b.total_price, 0);

  const todayEarnings = todayBookings
    .filter(b => b.status === 'completed' || b.status === 'confirmed')
    .reduce((acc, b) => acc + b.total_price, 0);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return 'bg-primary/10 text-primary';
      case 'active': return 'bg-success/10 text-success';
      case 'completed': return 'bg-muted text-muted-foreground';
      case 'cancelled': return 'bg-destructive/10 text-destructive';
      default: return 'bg-secondary/10 text-secondary';
    }
  };

  const BookingCard = ({ booking }: { booking: Booking }) => (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-semibold">{booking.listing?.title}</h3>
            <p className="text-sm text-muted-foreground flex items-center gap-1">
              <User className="w-3 h-3" />
              {booking.profile_name || 'User'}
            </p>
          </div>
          <Badge className={getStatusColor(booking.status)}>{booking.status}</Badge>
        </div>
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar className="w-4 h-4" />
            {format(new Date(booking.start_time), 'MMM d, h:mm a')} - {format(new Date(booking.end_time), 'h:mm a')}
          </div>
          <span className="font-semibold text-primary">₹{booking.total_price}</span>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <AppLayout>
      <div className="py-4 space-y-4">
        <h1 className="text-2xl font-display font-bold">Bookings</h1>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <Card className="bg-gradient-to-br from-primary/10 to-primary/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Calendar className="w-4 h-4" />
                <span className="text-xs">Total Bookings</span>
              </div>
              <p className="text-2xl font-bold">{bookings.length}</p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-secondary/10 to-secondary/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <IndianRupee className="w-4 h-4" />
                <span className="text-xs">Total Earnings</span>
              </div>
              <p className="text-2xl font-bold">₹{totalEarnings}</p>
            </CardContent>
          </Card>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Card className="bg-gradient-to-br from-accent/10 to-accent/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Clock className="w-4 h-4" />
                <span className="text-xs">Today's Bookings</span>
              </div>
              <p className="text-2xl font-bold">{todayBookings.length}</p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-accent/10 to-accent/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <IndianRupee className="w-4 h-4" />
                <span className="text-xs">Today's Earnings</span>
              </div>
              <p className="text-2xl font-bold">₹{todayEarnings}</p>
            </CardContent>
          </Card>
        </div>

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
            <p className="text-muted-foreground text-sm">
              Bookings will appear here when users reserve your spots
            </p>
          </div>
        ) : (
          <Tabs defaultValue="today">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="today">Today ({todayBookings.length})</TabsTrigger>
              <TabsTrigger value="upcoming">Upcoming ({upcomingBookings.length})</TabsTrigger>
              <TabsTrigger value="past">Past ({pastBookings.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="today" className="space-y-3 mt-4">
              {todayBookings.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No bookings today</p>
              ) : (
                todayBookings.map((booking) => <BookingCard key={booking.id} booking={booking} />)
              )}
            </TabsContent>

            <TabsContent value="upcoming" className="space-y-3 mt-4">
              {upcomingBookings.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No upcoming bookings</p>
              ) : (
                upcomingBookings.map((booking) => <BookingCard key={booking.id} booking={booking} />)
              )}
            </TabsContent>

            <TabsContent value="past" className="space-y-3 mt-4">
              {pastBookings.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No past bookings</p>
              ) : (
                pastBookings.map((booking) => <BookingCard key={booking.id} booking={booking} />)
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </AppLayout>
  );
}
