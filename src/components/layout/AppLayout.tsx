import { ReactNode } from 'react';
import { Header } from './Header';
import { BottomNav } from './BottomNav';
import { useAuth } from '@/contexts/AuthContext';
import { useOwnerBookingNotifications } from '@/hooks/useOwnerBookingNotifications';

interface AppLayoutProps {
  children: ReactNode;
  hideNav?: boolean;
  hideHeader?: boolean;
  fullScreen?: boolean;
}

export function AppLayout({ children, hideNav = false, hideHeader = false, fullScreen = false }: AppLayoutProps) {
  const { user } = useAuth();
  
  // Listen for new bookings and show toast notifications for owners
  useOwnerBookingNotifications();

  return (
    <div className="min-h-screen bg-background">
      {!hideHeader && <Header />}
      <main className={fullScreen ? '' : hideHeader ? 'pb-20 px-4 max-w-7xl mx-auto' : 'pt-14 pb-20 px-4 max-w-7xl mx-auto'}>
        {children}
      </main>
      {!hideNav && <BottomNav />}
    </div>
  );
}
