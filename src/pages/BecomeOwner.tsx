import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { 
  ArrowLeft, 
  Building2, 
  TrendingUp, 
  Shield, 
  Clock,
  CheckCircle2,
  Wallet
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export default function BecomeOwner() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    businessName: '',
    upiId: '',
  });

  // Redirect to auth if not logged in
  useEffect(() => {
    if (!isLoading && !user) {
      navigate('/auth');
    }
  }, [user, isLoading, navigate]);

  const benefits = [
    { icon: TrendingUp, title: 'Earn Extra Income', desc: 'Turn your unused parking space into a revenue stream' },
    { icon: Clock, title: 'Flexible Schedule', desc: 'Set your own availability and pricing' },
    { icon: Shield, title: 'Verified Drivers', desc: 'Only KYC-verified users can book your space' },
    { icon: Wallet, title: 'Easy Payouts', desc: 'Get paid directly to your UPI or bank account' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    // Basic client-side validation
    if (formData.businessName.trim().length < 2) {
      toast({ title: 'Error', description: 'Business name must be at least 2 characters', variant: 'destructive' });
      return;
    }

    if (formData.upiId.trim().length < 3) {
      toast({ title: 'Error', description: 'Valid UPI ID is required', variant: 'destructive' });
      return;
    }

    setLoading(true);

    // Use the secure server-side function to grant owner role
    const { data, error } = await supabase.rpc('grant_owner_role', {
      p_business_name: formData.businessName.trim(),
      p_upi_id: formData.upiId.trim(),
    });

    setLoading(false);

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      return;
    }

    const result = data as { success: boolean; error?: string };
    
    if (!result.success) {
      toast({ title: 'Error', description: result.error || 'Failed to complete setup', variant: 'destructive' });
      return;
    }

    // Force a page reload to refresh the auth context with new role
    window.location.href = '/owner/add-listing';
  };

  // Show loading or redirect if not authenticated
  if (isLoading || !user) {
    return null;
  }

  return (
    <AppLayout hideNav>
      <div className="py-4 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-xl font-display font-bold">Become an Owner</h1>
        </div>

        {step === 1 ? (
          <>
            {/* Hero */}
            <div className="text-center space-y-4 py-6">
              <div className="w-20 h-20 rounded-3xl gradient-gold mx-auto flex items-center justify-center shadow-gold">
                <Building2 className="w-10 h-10 text-secondary-foreground" />
              </div>
              <h2 className="text-2xl font-display font-bold">
                Earn money from your parking space
              </h2>
              <p className="text-muted-foreground">
                Join thousands of owners earning extra income by listing their parking spots
              </p>
            </div>

            {/* Benefits */}
            <div className="grid grid-cols-2 gap-4">
              {benefits.map((benefit) => (
                <Card key={benefit.title} className="border-border/50">
                  <CardContent className="p-4 space-y-2">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <benefit.icon className="w-5 h-5 text-primary" />
                    </div>
                    <h3 className="font-semibold text-sm">{benefit.title}</h3>
                    <p className="text-xs text-muted-foreground">{benefit.desc}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Button 
              size="lg" 
              className="w-full shadow-glow" 
              onClick={() => setStep(2)}
            >
              Get Started
            </Button>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Business Details</CardTitle>
                <CardDescription>Tell us about your parking business</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="businessName">Business / Property Name</Label>
                  <Input
                    id="businessName"
                    placeholder="e.g., Downtown Parking, My Home Garage"
                    value={formData.businessName}
                    onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                    required
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Payment Details</CardTitle>
                <CardDescription>Where should we send your earnings?</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="upiId">UPI ID</Label>
                  <Input
                    id="upiId"
                    placeholder="yourname@upi"
                    value={formData.upiId}
                    onChange={(e) => setFormData({ ...formData, upiId: e.target.value })}
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Earnings will be transferred to this UPI ID
                  </p>
                </div>
              </CardContent>
            </Card>

            <div className="flex items-start gap-3 p-4 rounded-xl bg-primary/5 border border-primary/20">
              <CheckCircle2 className="w-5 h-5 text-primary mt-0.5" />
              <div className="text-sm">
                <p className="font-medium">Almost there!</p>
                <p className="text-muted-foreground">
                  After registration, you'll be able to add your first parking listing.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <Button type="button" variant="outline" onClick={() => setStep(1)} className="flex-1">
                Back
              </Button>
              <Button type="submit" disabled={loading} className="flex-1 shadow-glow">
                {loading ? 'Setting up...' : 'Complete Setup'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </AppLayout>
  );
}
