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
    if (!user || !isOwner) return;

    const fetchListingsAndBookings = async () => {
      // Get owner's listings
      const { data: listings } = await supabase
        .from('listings')
        .select('id, title')
        .eq('owner_id', user.id);

      if (!listings || listings.length === 0) return;

      const ids = listings.map(l => l.id);
      setListingIds(ids);

      // Get recent bookings for these listings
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
    };

    fetchListingsAndBookings();

    // Subscribe to new bookings
    const channel = supabase
      .channel('notification-bell')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'bookings',
        },
        async (payload) => {
          const newBooking = payload.new as { id: string; listing_id: string; total_price: number; created_at: string };
          
          if (listingIds.includes(newBooking.listing_id)) {
            const { data: listing } = await supabase
              .from('listings')
              .select('title')
              .eq('id', newBooking.listing_id)
              .maybeSingle();

            const newNotif: Notification = {
              id: newBooking.id,
              listing_title: listing?.title || 'Parking Spot',
              total_price: newBooking.total_price,
              created_at: newBooking.created_at,
              read: false,
            };

            setNotifications(prev => [newNotif, ...prev.slice(0, 9)]);
            setUnreadCount(prev => prev + 1);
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
      // Mark all as read when dropdown opens
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    }
  };

  const handleViewAll = () => {
    navigate('/owner/bookings');
  };

  if (!user || !isOwner) {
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
                  onClick={() => navigate('/owner/bookings')}
                >
                  <span className="font-medium text-sm">
                    🎉 New booking for {notif.listing_title}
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
