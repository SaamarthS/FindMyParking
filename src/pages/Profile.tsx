import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  User, 
  Car, 
  Shield, 
  ChevronRight, 
  LogOut,
  Building2,
  CreditCard,
  HelpCircle,
  FileText,
  Settings,
  Plus
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function Profile() {
  const { user, profile, signOut, isOwner } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSignOut = async () => {
    await signOut();
    toast({ title: 'Signed out successfully' });
    navigate('/');
  };

  if (!user) {
    navigate('/auth');
    return null;
  }

  const menuItems = [
    { icon: User, label: 'Edit Profile', path: '/profile/edit' },
    { icon: Car, label: 'My Vehicles', path: '/profile/vehicles' },
    { icon: Shield, label: 'Verify Identity', path: '/profile/verify', badge: profile?.kyc_status !== 'verified' ? 'Pending' : null },
    { icon: CreditCard, label: 'Payment Methods', path: '/profile/payments' },
  ];

  const ownerItems = [
    { icon: Building2, label: 'Owner Dashboard', path: '/owner/listings' },
    { icon: Plus, label: 'Add Parking Space', path: '/owner/add-listing' },
  ];

  const supportItems = [
    { icon: HelpCircle, label: 'Help & Support', path: '/help' },
    { icon: FileText, label: 'Terms & Privacy', path: '/terms' },
    { icon: Settings, label: 'Settings', path: '/settings' },
  ];

  return (
    <AppLayout>
      <div className="py-4 space-y-4 page-transition">
        {/* Profile Header */}
        <Card className="glass-card card-hover animate-fade-up opacity-0" style={{ animationDelay: '0.1s', animationFillMode: 'forwards' }}>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <Avatar className="w-20 h-20 border-4 border-primary/20 ring-4 ring-primary/10 transition-all duration-300 hover:ring-primary/30">
                <AvatarImage src={profile?.avatar_url || ''} />
                <AvatarFallback className="bg-primary/10 text-primary text-xl">
                  {profile?.full_name?.charAt(0) || user.email?.charAt(0)?.toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h2 className="text-xl font-display font-bold">
                  {profile?.full_name || 'User'}
                </h2>
                <p className="text-sm text-muted-foreground">{user.email}</p>
                <div className="flex gap-2 mt-2">
                  {profile?.kyc_status === 'verified' && (
                    <Badge className="verified-badge">
                      <Shield className="w-3 h-3" />
                      Verified
                    </Badge>
                  )}
                  {isOwner && (
                    <Badge variant="secondary">
                      <Building2 className="w-3 h-3 mr-1" />
                      Owner
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Owner Section */}
        {!isOwner && (
          <Card className="bg-gradient-to-r from-primary/10 to-secondary/10 border-primary/20 card-hover animate-fade-up opacity-0" style={{ animationDelay: '0.2s', animationFillMode: 'forwards' }}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">Earn money with your parking space</h3>
                  <p className="text-sm text-muted-foreground">List your spot and start earning</p>
                </div>
                <Link to="/become-owner">
                  <Button size="sm">Become Owner</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Menu Items */}
        <Card className="animate-fade-up opacity-0 overflow-hidden" style={{ animationDelay: '0.3s', animationFillMode: 'forwards' }}>
          <CardContent className="p-0">
            {menuItems.map((item, index) => (
              <Link key={item.path} to={item.path}>
                <div className={`flex items-center justify-between p-4 menu-item-hover ${index !== 0 ? 'border-t border-border' : ''}`}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center icon-pulse">
                      <item.icon className="w-5 h-5 text-primary" />
                    </div>
                    <span className="font-medium">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.badge && (
                      <Badge variant="secondary" className="text-xs animate-pulse-soft">{item.badge}</Badge>
                    )}
                    <ChevronRight className="w-5 h-5 text-muted-foreground transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>

        {/* Owner Menu */}
        {isOwner && (
          <Card className="animate-fade-up opacity-0 overflow-hidden" style={{ animationDelay: '0.4s', animationFillMode: 'forwards' }}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Owner</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {ownerItems.map((item, index) => (
                <Link key={item.path} to={item.path}>
                  <div className={`flex items-center justify-between p-4 menu-item-hover ${index !== 0 ? 'border-t border-border' : ''}`}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-secondary/10 flex items-center justify-center icon-pulse">
                        <item.icon className="w-5 h-5 text-secondary-foreground" />
                      </div>
                      <span className="font-medium">{item.label}</span>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground" />
                  </div>
                </Link>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Support Menu */}
        <Card className="animate-fade-up opacity-0 overflow-hidden" style={{ animationDelay: '0.5s', animationFillMode: 'forwards' }}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Support</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {supportItems.map((item, index) => (
              <Link key={item.path} to={item.path}>
                <div className={`flex items-center justify-between p-4 menu-item-hover ${index !== 0 ? 'border-t border-border' : ''}`}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center icon-pulse">
                      <item.icon className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <span className="font-medium">{item.label}</span>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground" />
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>

        {/* Sign Out */}
        <Button 
          variant="outline" 
          className="w-full text-destructive hover:text-destructive hover:bg-destructive/10 animate-fade-up opacity-0 transition-all duration-300 hover:scale-[1.02]"
          style={{ animationDelay: '0.6s', animationFillMode: 'forwards' }}
          onClick={handleSignOut}
        >
          <LogOut className="w-5 h-5 mr-2" />
          Sign Out
        </Button>
      </div>
    </AppLayout>
  );
}
