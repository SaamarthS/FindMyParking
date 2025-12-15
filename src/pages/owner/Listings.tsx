import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Plus, 
  MapPin, 
  Car,
  Settings,
  Eye,
  Trash2
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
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

interface Listing {
  id: string;
  title: string;
  address: string;
  city: string;
  base_price_per_hour: number;
  total_slots: number;
  available_slots: number;
  is_active: boolean;
  photos: string[];
}

export default function OwnerListings() {
  const { user, isOwner } = useAuth();
  const navigate = useNavigate();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !isOwner) {
      navigate('/become-owner');
      return;
    }
    fetchListings();
  }, [user, isOwner]);

  const fetchListings = async () => {
    const { data } = await supabase
      .from('listings')
      .select('*')
      .eq('owner_id', user!.id)
      .order('created_at', { ascending: false });
    
    if (data) {
      setListings(data as Listing[]);
    }
    setLoading(false);
  };

  const handleDelete = async (listingId: string) => {
    setDeletingId(listingId);
    
    const { error } = await supabase
      .from('listings')
      .delete()
      .eq('id', listingId)
      .eq('owner_id', user!.id);
    
    if (error) {
      toast.error('Failed to delete listing');
      console.error('Delete error:', error);
    } else {
      setListings(prev => prev.filter(l => l.id !== listingId));
      toast.success('Listing removed successfully');
    }
    
    setDeletingId(null);
  };

  return (
    <AppLayout>
      <div className="py-4 space-y-4 page-transition">
        {/* Header */}
        <div className="flex items-center justify-between animate-fade-up opacity-0" style={{ animationDelay: '0.1s', animationFillMode: 'forwards' }}>
          <h1 className="text-2xl font-display font-bold">My Listings</h1>
          <Link to="/owner/add-listing">
            <Button size="sm" className="gap-2 btn-glow">
              <Plus className="w-4 h-4" />
              Add New
            </Button>
          </Link>
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-3 gap-3">
          <Card className="card-hover animate-fade-up opacity-0" style={{ animationDelay: '0.2s', animationFillMode: 'forwards' }}>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-primary">{listings.length}</p>
              <p className="text-xs text-muted-foreground">Total Listings</p>
            </CardContent>
          </Card>
          <Card className="card-hover animate-fade-up opacity-0" style={{ animationDelay: '0.25s', animationFillMode: 'forwards' }}>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-success">
                {listings.filter(l => l.is_active).length}
              </p>
              <p className="text-xs text-muted-foreground">Active</p>
            </CardContent>
          </Card>
          <Card className="card-hover animate-fade-up opacity-0" style={{ animationDelay: '0.3s', animationFillMode: 'forwards' }}>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold">
                {listings.reduce((acc, l) => acc + l.total_slots, 0)}
              </p>
              <p className="text-xs text-muted-foreground">Total Slots</p>
            </CardContent>
          </Card>
        </div>

        {/* Listings */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 bg-muted rounded-xl animate-pulse" />
            ))}
          </div>
        ) : listings.length === 0 ? (
          <div className="text-center py-12">
            <Car className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-semibold mb-2">No listings yet</h3>
            <p className="text-muted-foreground text-sm mb-4">
              Add your first parking space to start earning
            </p>
            <Link to="/owner/add-listing">
              <Button>Add Parking Space</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {listings.map((listing, index) => (
              <Card key={listing.id} className="overflow-hidden card-hover animate-fade-up opacity-0" style={{ animationDelay: `${0.35 + index * 0.1}s`, animationFillMode: 'forwards' }}>
                <CardContent className="p-0 flex">
                  <div className="w-24 h-24 bg-muted flex-shrink-0 overflow-hidden">
                    {listing.photos?.[0] ? (
                      <img src={listing.photos[0]} alt="" className="w-full h-full object-cover transition-transform duration-500 hover:scale-110" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Car className="w-8 h-8 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 p-3 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold line-clamp-1">{listing.title}</h3>
                        <Badge variant={listing.is_active ? 'default' : 'secondary'}>
                          {listing.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                        <MapPin className="w-3 h-3" />
                        {listing.address}, {listing.city}
                      </p>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <div className="text-sm">
                        <span className="font-semibold text-primary">₹{listing.base_price_per_hour}/hr</span>
                        <span className="text-muted-foreground ml-2">
                          {listing.available_slots}/{listing.total_slots} slots
                        </span>
                      </div>
                      <div className="flex gap-1">
                        <Link to={`/listing/${listing.id}`}>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Eye className="w-4 h-4" />
                          </Button>
                        </Link>
                        <Link to={`/owner/edit-listing/${listing.id}`}>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Settings className="w-4 h-4" />
                          </Button>
                        </Link>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                              disabled={deletingId === listing.id}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Remove Parking Listing?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will permanently remove "{listing.title}" from your listings. 
                                This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(listing.id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Remove
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}