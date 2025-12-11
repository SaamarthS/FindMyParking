import { useState } from 'react';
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
  const { user, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    businessName: '',
    upiId: '',
  });

  const benefits = [
    { icon: TrendingUp, title: 'Earn Extra Income', desc: 'Turn your unused parking space into a revenue stream' },
    { icon: Clock, title: 'Flexible Schedule', desc: 'Set your own availability and pricing' },
    { icon: Shield, title: 'Verified Drivers', desc: 'Only KYC-verified users can book your space' },
    { icon: Wallet, title: 'Easy Payouts', desc: 'Get paid directly to your UPI or bank account' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);

    // Add owner role
    const { error: roleError } = await supabase
      .from('user_roles')
      .insert({ user_id: user.id, role: 'owner' });

    if (roleError && !roleError.message.includes('duplicate')) {
      toast({ title: 'Error', description: roleError.message, variant: 'destructive' });
      setLoading(false);
      return;
    }

    // Add owner details
    const { error: detailsError } = await supabase
      .from('owner_details')
      .insert({
        user_id: user.id,
        business_name: formData.businessName,
        upi_id: formData.upiId,
      });

    setLoading(false);

    if (detailsError) {
      toast({ title: 'Error', description: detailsError.message, variant: 'destructive' });
      return;
    }

    await refreshProfile();
    toast({ title: 'Welcome, Owner!', description: 'You can now list your parking spaces.' });
    navigate('/owner/add-listing');
  };

  if (!user) {
    navigate('/auth');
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
