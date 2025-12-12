import { useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export function useOwnerBookingNotifications() {
  const { user, isOwner } = useAuth();
  const { toast } = useToast();
  const listingIdsRef = useRef<string[]>([]);

  useEffect(() => {
    if (!user || !isOwner) return;

    // Fetch owner's listing IDs
    const fetchListings = async () => {
      const { data: listings } = await supabase
        .from('listings')
        .select('id, title')
        .eq('owner_id', user.id);

      if (listings && listings.length > 0) {
        listingIdsRef.current = listings.map(l => l.id);
      }
    };

    fetchListings();

    // Subscribe to new bookings
    const channel = supabase
      .channel('owner-booking-notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'bookings',
        },
        async (payload) => {
          const newBooking = payload.new as { listing_id: string; total_price: number };
          
          // Check if this booking is for one of the owner's listings
          if (listingIdsRef.current.includes(newBooking.listing_id)) {
            // Get listing title
            const { data: listing } = await supabase
              .from('listings')
              .select('title')
              .eq('id', newBooking.listing_id)
              .single();

            toast({
              title: "🎉 New Booking!",
              description: `Someone just booked ${listing?.title || 'your parking spot'} for ₹${newBooking.total_price}`,
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, isOwner, toast]);
}
