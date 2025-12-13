import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, MapPin, Car, Clock, Shield, Star, ChevronRight, LogIn, Sparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";

const Index = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = () => {
    navigate(`/explore?q=${encodeURIComponent(searchQuery)}`);
  };

  const features = [
    {
      icon: MapPin,
      title: "Find Nearby",
      description: "Discover parking spots within walking distance",
      gradient: "from-primary to-primary/70",
    },
    {
      icon: Zap,
      title: "Book Instantly",
      description: "Reserve your spot in seconds, arrive stress-free",
      gradient: "from-accent to-accent/70",
    },
    {
      icon: Shield,
      title: "Verified Owners",
      description: "All parking spaces are vetted for your safety",
      gradient: "from-success to-success/70",
    },
  ];

  const stats = [
    { value: "10K+", label: "Happy Drivers" },
    { value: "500+", label: "Parking Spots" },
    { value: "4.9", label: "App Rating" },
  ];

  return (
    <AppLayout hideNav={false} hideHeader={true} fullScreen={true}>
      <div className="flex flex-col min-h-screen overflow-hidden">
        {/* Hero Section */}
        <section className="relative px-4 pt-16 pb-12 gradient-primary overflow-hidden">
          {/* Animated background elements */}
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute -top-20 -right-20 w-64 h-64 bg-primary-foreground/10 rounded-full blur-3xl animate-float" />
            <div className="absolute top-1/2 -left-20 w-48 h-48 bg-accent/20 rounded-full blur-3xl animate-float" style={{ animationDelay: "1s" }} />
            <div className="absolute bottom-0 right-1/4 w-32 h-32 bg-primary-foreground/5 rounded-full blur-2xl animate-float" style={{ animationDelay: "2s" }} />
          </div>
          
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background/20" />
          
          {/* Sign In Button - Top Right */}
          {!user && (
            <div className="absolute top-4 right-4 z-20 animate-fade-in" style={{ animationDelay: "0.8s", opacity: 0 }}>
              <Button
                variant="secondary"
                className="rounded-full px-5 py-2.5 h-auto text-sm bg-primary-foreground/20 text-primary-foreground border border-primary-foreground/20 hover:bg-primary-foreground/30 backdrop-blur-sm transition-all duration-300 hover:scale-105"
                onClick={() => navigate("/auth")}
              >
                <LogIn className="w-4 h-4 mr-2" />
                Sign In
              </Button>
            </div>
          )}
          
          <div className="relative z-10 max-w-lg mx-auto">
            {/* Logo & Title */}
            <div className="text-center mb-10 animate-fade-up" style={{ animationDelay: "0.1s", opacity: 0 }}>
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-primary-foreground/20 backdrop-blur-md mb-5 animate-glow-pulse shadow-lg">
                <Car className="w-10 h-10 text-primary-foreground" />
              </div>
              <h1 className="text-4xl font-display font-bold text-primary-foreground mb-3 tracking-tight">
                FindMyParking
              </h1>
              <p className="text-primary-foreground/80 text-lg font-light">
                Find & book parking spots instantly
              </p>
            </div>

            {/* Search Bar */}
            <div className="animate-scale-in" style={{ animationDelay: "0.3s", opacity: 0 }}>
              <div className="glass rounded-2xl p-2.5 shadow-elevated border border-primary-foreground/10 transition-all duration-300 hover:shadow-2xl">
                <div className="flex items-center gap-2">
                  <div className="flex-1 relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <Input
                      type="text"
                      placeholder="Where do you want to park?"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                      className="pl-12 border-0 bg-transparent h-14 text-base focus-visible:ring-0 placeholder:text-muted-foreground/60"
                    />
                  </div>
                  <Button 
                    onClick={handleSearch}
                    className="h-14 px-8 rounded-xl font-semibold text-base shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02]"
                  >
                    Search
                  </Button>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex justify-center gap-3 mt-8 animate-fade-up" style={{ animationDelay: "0.5s", opacity: 0 }}>
              <Button
                variant="secondary"
                className="rounded-full px-5 py-2.5 h-auto text-sm bg-primary-foreground/15 text-primary-foreground border border-primary-foreground/20 hover:bg-primary-foreground/25 backdrop-blur-sm transition-all duration-300 hover:scale-105"
                onClick={() => navigate("/explore")}
              >
                <MapPin className="w-4 h-4 mr-2" />
                Near me
              </Button>
              <Button
                variant="secondary"
                className="rounded-full px-5 py-2.5 h-auto text-sm bg-primary-foreground/15 text-primary-foreground border border-primary-foreground/20 hover:bg-primary-foreground/25 backdrop-blur-sm transition-all duration-300 hover:scale-105"
                onClick={() => navigate("/bookings")}
              >
                <Clock className="w-4 h-4 mr-2" />
                My bookings
              </Button>
            </div>

            {/* Stats */}
            <div className="flex justify-center gap-8 mt-10 animate-fade-up" style={{ animationDelay: "0.6s", opacity: 0 }}>
              {stats.map((stat, index) => (
                <div key={index} className="text-center">
                  <div className="text-2xl font-display font-bold text-primary-foreground">{stat.value}</div>
                  <div className="text-xs text-primary-foreground/60 font-medium">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="px-4 py-10 bg-background">
          <div className="max-w-lg mx-auto">
            <div className="flex items-center gap-2 mb-6 animate-fade-up" style={{ animationDelay: "0.7s", opacity: 0 }}>
              <Sparkles className="w-5 h-5 text-accent" />
              <h2 className="text-xl font-display font-semibold">
                Why FindMyParking?
              </h2>
            </div>
            <div className="space-y-4">
              {features.map((feature, index) => (
                <div
                  key={index}
                  className="group flex items-start gap-4 p-5 rounded-2xl bg-card shadow-soft border border-border/50 transition-all duration-300 hover:shadow-elevated hover:scale-[1.02] hover:border-primary/20 animate-slide-in-right cursor-pointer"
                  style={{ animationDelay: `${0.8 + index * 0.1}s`, opacity: 0 }}
                >
                  <div className={`flex-shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center shadow-md group-hover:scale-110 transition-transform duration-300`}>
                    <feature.icon className="w-6 h-6 text-primary-foreground" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg mb-1 group-hover:text-primary transition-colors duration-300">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-1 transition-all duration-300 mt-1" />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Become Owner CTA */}
        <section className="px-4 py-10">
          <div className="max-w-lg mx-auto animate-fade-up" style={{ animationDelay: "1.1s", opacity: 0 }}>
            <div className="relative overflow-hidden rounded-3xl gradient-gold p-7 shadow-elevated">
              {/* Decorative elements */}
              <div className="absolute top-0 right-0 w-40 h-40 bg-accent-foreground/10 rounded-full blur-3xl" />
              <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-accent-foreground/5 rounded-full blur-2xl" />
              
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-accent-foreground/20">
                    <Star className="w-4 h-4 text-accent-foreground" />
                  </div>
                  <span className="text-sm font-semibold text-accent-foreground/80 uppercase tracking-wide">
                    Earn with your space
                  </span>
                </div>
                <h3 className="text-2xl font-display font-bold text-accent-foreground mb-3">
                  List Your Parking Space
                </h3>
                <p className="text-sm text-accent-foreground/75 mb-5 leading-relaxed">
                  Turn your unused parking into passive income. Join hundreds of owners earning on FindMyParking.
                </p>
                <Button
                  variant="secondary"
                  className="bg-accent-foreground text-accent hover:bg-accent-foreground/90 font-semibold px-6 py-3 h-auto shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02]"
                  onClick={() => navigate("/become-owner")}
                >
                  Get Started
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom spacing for nav */}
        <div className="h-24" />
      </div>
    </AppLayout>
  );
};

export default Index;
