import { ReactNode } from 'react';
import { Header } from './Header';
import { BottomNav } from './BottomNav';
import { useAuth } from '@/contexts/AuthContext';

interface AppLayoutProps {
  children: ReactNode;
  hideNav?: boolean;
  fullScreen?: boolean;
}

export function AppLayout({ children, hideNav = false, fullScreen = false }: AppLayoutProps) {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className={fullScreen ? 'pt-14' : 'pt-14 pb-20 px-4 max-w-7xl mx-auto'}>
        {children}
      </main>
      {!hideNav && user && <BottomNav />}
    </div>
  );
}
