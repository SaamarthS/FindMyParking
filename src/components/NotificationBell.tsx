import { useState, useEffect } from 'react';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { formatDistanceToNow } from 'date-fns';
import { useNavigate } from 'react-router-dom';

interface Notification {
  id: string;
  listing_title: string;
  total_price: number;
  created_at: string;
  read: boolean;
}

export function NotificationBell() {
  const { user, isOwner } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [listingIds, setListingIds] = useState<string[]>([]);

  useEffect(() => {
    if (!user) return;

    const fetchNotifications = async () => {
      if (isOwner) {
        // Owner: Get bookings for their listings
        const { data: listings } = await supabase
          .from('listings')
          .select('id, title')
          .eq('owner_id', user.id);

        if (!listings || listings.length === 0) return;

        const ids = listings.map(l => l.id);
        setListingIds(ids);

        const { data: bookings } = await supabase
          .from('bookings')
          .select('id, listing_id, total_price, created_at')
          .in('listing_id', ids)
          .order('created_at', { ascending: false })
          .limit(10);

        if (bookings) {
          const notifs = bookings.map(b => ({
            id: b.id,
            listing_title: listings.find(l => l.id === b.listing_id)?.title || 'Parking Spot',
            total_price: b.total_price,
            created_at: b.created_at,
            read: false,
          }));
          setNotifications(notifs);
          setUnreadCount(notifs.length);
        }
      } else {
        // User: Get their own bookings
        const { data: bookings } = await supabase
          .from('bookings')
          .select('id, listing_id, total_price, created_at, status, listings(title)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(10);

        if (bookings) {
          const notifs = bookings.map(b => ({
            id: b.id,
            listing_title: (b.listings as any)?.title || 'Parking Spot',
            total_price: b.total_price,
            created_at: b.created_at,
            read: false,
          }));
          setNotifications(notifs);
          setUnreadCount(notifs.length);
        }
      }
    };

    fetchNotifications();

    // Subscribe to booking changes
    const channel = supabase
      .channel('notification-bell')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookings',
        },
        async (payload) => {
          const booking = payload.new as { id: string; listing_id: string; user_id: string; total_price: number; created_at: string; status: string };
          
          // For owners: check if booking is for their listing
          // For users: check if it's their booking
          const isRelevant = isOwner 
            ? listingIds.includes(booking.listing_id)
            : booking.user_id === user.id;

          if (isRelevant) {
            const { data: listing } = await supabase
              .from('listings')
              .select('title')
              .eq('id', booking.listing_id)
              .maybeSingle();

            const newNotif: Notification = {
              id: booking.id,
              listing_title: listing?.title || 'Parking Spot',
              total_price: booking.total_price,
              created_at: booking.created_at,
              read: false,
            };

            if (payload.eventType === 'INSERT') {
              setNotifications(prev => [newNotif, ...prev.slice(0, 9)]);
              setUnreadCount(prev => prev + 1);
            } else if (payload.eventType === 'UPDATE') {
              setNotifications(prev => 
                prev.map(n => n.id === booking.id ? { ...newNotif, read: n.read } : n)
              );
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, isOwner, listingIds.length]);

  const handleOpenChange = (open: boolean) => {
    if (open) {
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    }
  };

  const handleViewAll = () => {
    navigate(isOwner ? '/owner/bookings' : '/bookings');
  };

  if (!user) {
    return (
      <Button variant="ghost" size="icon" className="relative">
        <Bell className="w-5 h-5" />
      </Button>
    );
  }

  return (
    <DropdownMenu onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-secondary text-secondary-foreground text-xs font-bold rounded-full flex items-center justify-center px-1">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent 
        align="end" 
        className="w-80 bg-popover border border-border shadow-lg z-50"
      >
        <div className="px-3 py-2 font-semibold text-sm border-b border-border">
          Notifications
        </div>
        {notifications.length === 0 ? (
          <div className="px-3 py-6 text-center text-muted-foreground text-sm">
            No notifications yet
          </div>
        ) : (
          <>
            <div className="max-h-[300px] overflow-y-auto">
              {notifications.map((notif) => (
                <DropdownMenuItem 
                  key={notif.id}
                  className={`px-3 py-3 cursor-pointer flex flex-col items-start gap-1 ${!notif.read ? 'bg-primary/5' : ''}`}
                  onClick={() => navigate(isOwner ? '/owner/bookings' : '/bookings')}
                >
                  <span className="font-medium text-sm">
                    {isOwner ? `🎉 New booking for ${notif.listing_title}` : `📍 Booking at ${notif.listing_title}`}
                  </span>
                  <div className="flex items-center justify-between w-full text-xs text-muted-foreground">
                    <span>₹{notif.total_price}</span>
                    <span>{formatDistanceToNow(new Date(notif.created_at), { addSuffix: true })}</span>
                  </div>
                </DropdownMenuItem>
              ))}
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              className="px-3 py-2 text-center text-primary text-sm font-medium cursor-pointer justify-center"
              onClick={handleViewAll}
            >
              View all bookings
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
