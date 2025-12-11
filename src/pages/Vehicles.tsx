import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  ArrowLeft, 
  Plus, 
  Car, 
  Bike,
  Star,
  Trash2
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Vehicle {
  id: string;
  registration_number: string;
  vehicle_type: string;
  is_default: boolean;
}

export default function Vehicles() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newVehicle, setNewVehicle] = useState({
    registration_number: '',
    vehicle_type: 'car',
  });

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    fetchVehicles();
  }, [user]);

  const fetchVehicles = async () => {
    const { data } = await supabase
      .from('vehicles')
      .select('*')
      .eq('user_id', user!.id)
      .order('is_default', { ascending: false });
    
    if (data) {
      setVehicles(data as Vehicle[]);
    }
    setLoading(false);
  };

  const handleAddVehicle = async () => {
    if (!newVehicle.registration_number.trim()) return;

    const { error } = await supabase
      .from('vehicles')
      .insert([{
        user_id: user!.id,
        registration_number: newVehicle.registration_number.toUpperCase(),
        vehicle_type: newVehicle.vehicle_type as 'car' | 'two_wheeler',
        is_default: vehicles.length === 0,
      }]);

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      return;
    }

    toast({ title: 'Vehicle added!' });
    setDialogOpen(false);
    setNewVehicle({ registration_number: '', vehicle_type: 'car' });
    fetchVehicles();
  };

  const handleSetDefault = async (vehicleId: string) => {
    // Remove default from all vehicles
    await supabase
      .from('vehicles')
      .update({ is_default: false })
      .eq('user_id', user!.id);

    // Set new default
    await supabase
      .from('vehicles')
      .update({ is_default: true })
      .eq('id', vehicleId);

    fetchVehicles();
    toast({ title: 'Default vehicle updated' });
  };

  const handleDelete = async (vehicleId: string) => {
    const { error } = await supabase
      .from('vehicles')
      .delete()
      .eq('id', vehicleId);

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      return;
    }

    toast({ title: 'Vehicle removed' });
    fetchVehicles();
  };

  return (
    <AppLayout hideNav>
      <div className="py-4 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-xl font-display font-bold">My Vehicles</h1>
          </div>
          
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2">
                <Plus className="w-4 h-4" />
                Add
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Vehicle</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Registration Number</Label>
                  <Input
                    placeholder="e.g., KA01AB1234"
                    value={newVehicle.registration_number}
                    onChange={(e) => setNewVehicle({ ...newVehicle, registration_number: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Vehicle Type</Label>
                  <Select
                    value={newVehicle.vehicle_type}
                    onValueChange={(value) => setNewVehicle({ ...newVehicle, vehicle_type: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="car">Car</SelectItem>
                      <SelectItem value="two_wheeler">Two Wheeler</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleAddVehicle} className="w-full">
                  Add Vehicle
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Vehicles List */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="h-20 bg-muted rounded-xl animate-pulse" />
            ))}
          </div>
        ) : vehicles.length === 0 ? (
          <div className="text-center py-12">
            <Car className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-semibold mb-2">No vehicles added</h3>
            <p className="text-muted-foreground text-sm mb-4">
              Add your vehicles for faster booking
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {vehicles.map((vehicle) => (
              <Card key={vehicle.id}>
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                      {vehicle.vehicle_type === 'car' ? (
                        <Car className="w-6 h-6 text-primary" />
                      ) : (
                        <Bike className="w-6 h-6 text-primary" />
                      )}
                    </div>
                    <div>
                      <p className="font-semibold">{vehicle.registration_number}</p>
                      <p className="text-sm text-muted-foreground capitalize">
                        {vehicle.vehicle_type.replace('_', ' ')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {vehicle.is_default ? (
                      <Badge className="bg-secondary/10 text-secondary">
                        <Star className="w-3 h-3 mr-1 fill-current" />
                        Default
                      </Badge>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSetDefault(vehicle.id)}
                      >
                        Set Default
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive"
                      onClick={() => handleDelete(vehicle.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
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
