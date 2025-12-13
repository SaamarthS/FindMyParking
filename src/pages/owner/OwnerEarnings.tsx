import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { IndianRupee, TrendingUp, Calendar, ArrowUpRight } from 'lucide-react';
import { format, startOfMonth, startOfWeek, subMonths } from 'date-fns';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface EarningRecord {
  id: string;
  total_price: number;
  status: string;
  end_time: string;
  listing: {
    title: string;
  };
  profile: {
    full_name: string | null;
  };
}

interface ChartData {
  date: string;
  earnings: number;
}

export default function OwnerEarnings() {
  const { user } = useAuth();
  const [earnings, setEarnings] = useState<EarningRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [chartData, setChartData] = useState<ChartData[]>([]);

  useEffect(() => {
    if (user) {
      fetchEarnings();
    }
  }, [user]);

  const fetchEarnings = async () => {
    setIsLoading(true);
    
    // First get owner's listings
    const { data: listings } = await supabase
      .from('listings')
      .select('id')
      .eq('owner_id', user!.id);

    if (!listings || listings.length === 0) {
      setIsLoading(false);
      return;
    }

    const listingIds = listings.map(l => l.id);

    // Get completed/confirmed bookings for payout history
    const { data: bookingsData } = await supabase
      .from('bookings')
      .select(`
        id,
        total_price,
        status,
        end_time,
        listing:listings(title),
        profile:profiles(full_name)
      `)
      .in('listing_id', listingIds)
      .in('status', ['completed', 'confirmed', 'active'])
      .order('end_time', { ascending: false });

    if (bookingsData) {
      const typedEarnings = bookingsData.map(b => ({
        id: b.id,
        total_price: b.total_price,
        status: b.status || 'pending',
        end_time: b.end_time,
        listing: { title: (b.listing as any)?.title || 'Unknown' },
        profile: { full_name: (b.profile as any)?.full_name || 'Guest' }
      }));
      setEarnings(typedEarnings);
      
      // Generate chart data for last 6 months
      generateChartData(typedEarnings);
    }

    setIsLoading(false);
  };

  const generateChartData = (earningsData: EarningRecord[]) => {
    const monthlyData: Record<string, number> = {};
    const now = new Date();
    
    // Initialize last 6 months with 0
    for (let i = 5; i >= 0; i--) {
      const monthDate = subMonths(now, i);
      const key = format(monthDate, 'MMM yyyy');
      monthlyData[key] = 0;
    }

    // Sum earnings by month
    earningsData.forEach(e => {
      if (e.status === 'completed' || e.status === 'confirmed') {
        const key = format(new Date(e.end_time), 'MMM yyyy');
        if (monthlyData[key] !== undefined) {
          monthlyData[key] += e.total_price;
        }
      }
    });

    const data = Object.entries(monthlyData).map(([date, earnings]) => ({
      date,
      earnings
    }));

    setChartData(data);
  };

  const completedEarnings = earnings.filter(e => e.status === 'completed' || e.status === 'confirmed');
  
  const totalEarnings = completedEarnings.reduce((sum, e) => sum + e.total_price, 0);
  
  const thisMonthStart = startOfMonth(new Date());
  const thisMonthEarnings = completedEarnings
    .filter(e => new Date(e.end_time) >= thisMonthStart)
    .reduce((sum, e) => sum + e.total_price, 0);

  const thisWeekStart = startOfWeek(new Date());
  const thisWeekEarnings = completedEarnings
    .filter(e => new Date(e.end_time) >= thisWeekStart)
    .reduce((sum, e) => sum + e.total_price, 0);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500/10 text-green-500';
      case 'confirmed': return 'bg-blue-500/10 text-blue-500';
      case 'active': return 'bg-amber-500/10 text-amber-500';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="p-4 space-y-4">
          <Skeleton className="h-8 w-48" />
          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-24" />)}
          </div>
          <Skeleton className="h-64" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="p-4 space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Earnings</h1>
          <p className="text-muted-foreground text-sm">Track your revenue and payouts</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-3 gap-3">
          <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-primary mb-1">
                <IndianRupee className="h-4 w-4" />
                <span className="text-xs font-medium">Total</span>
              </div>
              <p className="text-xl font-bold">₹{totalEarnings.toLocaleString()}</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Calendar className="h-4 w-4" />
                <span className="text-xs font-medium">This Month</span>
              </div>
              <p className="text-xl font-bold">₹{thisMonthEarnings.toLocaleString()}</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <TrendingUp className="h-4 w-4" />
                <span className="text-xs font-medium">This Week</span>
              </div>
              <p className="text-xl font-bold">₹{thisWeekEarnings.toLocaleString()}</p>
            </CardContent>
          </Card>
        </div>

        {/* Revenue Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Revenue Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorEarnings" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis 
                    dataKey="date" 
                    tick={{ fontSize: 10 }} 
                    className="text-muted-foreground"
                  />
                  <YAxis 
                    tick={{ fontSize: 10 }} 
                    className="text-muted-foreground"
                    tickFormatter={(value) => `₹${value}`}
                  />
                  <Tooltip 
                    formatter={(value: number) => [`₹${value.toLocaleString()}`, 'Earnings']}
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="earnings" 
                    stroke="hsl(var(--primary))" 
                    fillOpacity={1} 
                    fill="url(#colorEarnings)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Payout History */}
        <div>
          <h2 className="text-lg font-semibold mb-3">Payout History</h2>
          {completedEarnings.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center text-muted-foreground">
                No completed bookings yet
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {completedEarnings.slice(0, 10).map((earning) => (
                <Card key={earning.id} className="hover:bg-accent/50 transition-colors">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{earning.listing.title}</p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{earning.profile.full_name || 'Guest'}</span>
                        <span>•</span>
                        <span>{format(new Date(earning.end_time), 'MMM d, yyyy')}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge className={getStatusColor(earning.status)}>
                        {earning.status}
                      </Badge>
                      <div className="flex items-center text-green-500 font-semibold">
                        <ArrowUpRight className="h-4 w-4" />
                        ₹{earning.total_price}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
