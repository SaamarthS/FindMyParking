import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { MapPin, Shield, Building2, User } from 'lucide-react';
import logo from '@/assets/logo.png';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { z } from 'zod';

const emailSchema = z.string().email('Please enter a valid email');
const passwordSchema = z.string().min(6, 'Password must be at least 6 characters');
const nameSchema = z.string().min(2, 'Name must be at least 2 characters');
const businessNameSchema = z.string().min(2, 'Business name must be at least 2 characters');
const upiSchema = z.string().min(3, 'Please enter a valid UPI ID');

type UserType = 'user' | 'owner';

export default function Auth() {
  const navigate = useNavigate();
  const { signIn, signUp, user } = useAuth();
  const { toast } = useToast();
  
  const [isLoading, setIsLoading] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupName, setSignupName] = useState('');
  const [userType, setUserType] = useState<UserType>('user');
  const [businessName, setBusinessName] = useState('');
  const [upiId, setUpiId] = useState('');

  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      emailSchema.parse(loginEmail);
      passwordSchema.parse(loginPassword);
    } catch (err) {
      if (err instanceof z.ZodError) {
        toast({ title: 'Validation Error', description: err.errors[0].message, variant: 'destructive' });
        return;
      }
    }

    setIsLoading(true);
    const { error } = await signIn(loginEmail, loginPassword);
    setIsLoading(false);

    if (error) {
      toast({
        title: 'Login Failed',
        description: error.message === 'Invalid login credentials' 
          ? 'Invalid email or password. Please try again.' 
          : error.message,
        variant: 'destructive',
      });
    } else {
      navigate('/');
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      nameSchema.parse(signupName);
      emailSchema.parse(signupEmail);
      passwordSchema.parse(signupPassword);
      
      if (userType === 'owner') {
        businessNameSchema.parse(businessName);
        upiSchema.parse(upiId);
      }
    } catch (err) {
      if (err instanceof z.ZodError) {
        toast({ title: 'Validation Error', description: err.errors[0].message, variant: 'destructive' });
        return;
      }
    }

    setIsLoading(true);
    const { error } = await signUp(signupEmail, signupPassword, signupName);

    if (error) {
      setIsLoading(false);
      toast({
        title: 'Signup Failed',
        description: error.message.includes('already registered')
          ? 'This email is already registered. Please login instead.'
          : error.message,
        variant: 'destructive',
      });
      return;
    }

    // If user selected owner, grant owner role
    if (userType === 'owner') {
      const { data, error: roleError } = await supabase.rpc('grant_owner_role', {
        p_business_name: businessName.trim(),
        p_upi_id: upiId.trim(),
      });

      const result = data as { success: boolean; error?: string } | null;
      
      if (roleError || (result && !result.success)) {
        setIsLoading(false);
        toast({
          title: 'Owner Registration Failed',
          description: result?.error || roleError?.message || 'Failed to register as owner',
          variant: 'destructive',
        });
        return;
      }
    }

    setIsLoading(false);
    toast({
      title: 'Welcome to FindMyParking!',
      description: userType === 'owner' 
        ? 'Your owner account has been created. Start listing your parking spaces!'
        : 'Your account has been created successfully.',
    });
    navigate('/');
  };

  return (
    <div className="min-h-screen gradient-hero flex items-center justify-center p-4 overflow-hidden">
      {/* Floating background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-32 h-32 bg-primary/5 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-20 right-10 w-40 h-40 bg-accent/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/3 w-24 h-24 bg-primary/5 rounded-full blur-2xl animate-float" style={{ animationDelay: '2s' }} />
      </div>

      <div className="w-full max-w-md space-y-8 relative z-10">
        {/* Logo & Branding */}
        <div className="text-center space-y-4 animate-fade-up opacity-0" style={{ animationDelay: '0.1s', animationFillMode: 'forwards' }}>
          <img src={logo} alt="FindMyParking" className="h-24 w-auto mx-auto animate-float" />
          <p className="text-muted-foreground">Find & book parking spots instantly</p>
        </div>

        {/* Features */}
        <div className="flex justify-center gap-6 text-sm text-muted-foreground animate-fade-up opacity-0" style={{ animationDelay: '0.2s', animationFillMode: 'forwards' }}>
          <div className="flex items-center gap-2 transition-transform duration-300 hover:scale-105">
            <MapPin className="w-4 h-4 text-primary" />
            <span>Live Maps</span>
          </div>
          <div className="flex items-center gap-2 transition-transform duration-300 hover:scale-105">
            <Shield className="w-4 h-4 text-primary" />
            <span>Secure</span>
          </div>
        </div>

        {/* Auth Card */}
        <Card className="glass-card animate-scale-in opacity-0" style={{ animationDelay: '0.3s', animationFillMode: 'forwards' }}>
          <CardHeader className="text-center">
            <CardTitle className="text-xl">Get Started</CardTitle>
            <CardDescription>Sign in or create an account</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="login">Login</TabsTrigger>
                <TabsTrigger value="signup">Sign Up</TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email</Label>
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="you@example.com"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Password</Label>
                    <Input
                      id="login-password"
                      type="password"
                      placeholder="••••••••"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? 'Signing in...' : 'Sign In'}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="signup">
                <form onSubmit={handleSignup} className="space-y-4">
                  {/* User Type Selection */}
                  <div className="space-y-3">
                    <Label>I want to</Label>
                    <RadioGroup
                      value={userType}
                      onValueChange={(value) => setUserType(value as UserType)}
                      className="grid grid-cols-2 gap-3"
                    >
                      <div>
                        <RadioGroupItem
                          value="user"
                          id="user-type"
                          className="peer sr-only"
                        />
                        <Label
                          htmlFor="user-type"
                          className="flex flex-col items-center justify-center rounded-lg border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/10 cursor-pointer transition-all"
                        >
                          <User className="mb-2 h-6 w-6" />
                          <span className="text-sm font-medium">Find Parking</span>
                        </Label>
                      </div>
                      <div>
                        <RadioGroupItem
                          value="owner"
                          id="owner-type"
                          className="peer sr-only"
                        />
                        <Label
                          htmlFor="owner-type"
                          className="flex flex-col items-center justify-center rounded-lg border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/10 cursor-pointer transition-all"
                        >
                          <Building2 className="mb-2 h-6 w-6" />
                          <span className="text-sm font-medium">List Parking</span>
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signup-name">Full Name</Label>
                    <Input
                      id="signup-name"
                      type="text"
                      placeholder="John Doe"
                      value={signupName}
                      onChange={(e) => setSignupName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-email">Email</Label>
                    <Input
                      id="signup-email"
                      type="email"
                      placeholder="you@example.com"
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-password">Password</Label>
                    <Input
                      id="signup-password"
                      type="password"
                      placeholder="••••••••"
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      required
                    />
                  </div>

                  {/* Owner-specific fields */}
                  {userType === 'owner' && (
                    <div className="space-y-4 pt-2 border-t border-border">
                      <p className="text-sm text-muted-foreground">Owner Details</p>
                      <div className="space-y-2">
                        <Label htmlFor="business-name">Business Name</Label>
                        <Input
                          id="business-name"
                          type="text"
                          placeholder="My Parking Business"
                          value={businessName}
                          onChange={(e) => setBusinessName(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="upi-id">UPI ID (for payouts)</Label>
                        <Input
                          id="upi-id"
                          type="text"
                          placeholder="yourname@upi"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          required
                        />
                      </div>
                    </div>
                  )}

                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? 'Creating account...' : userType === 'owner' ? 'Create Owner Account' : 'Create Account'}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          By continuing, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
}
