import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, MapPin, Car, Clock, Shield, Star, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppLayout } from "@/components/layout/AppLayout";

const Index = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = () => {
    navigate(`/explore?q=${encodeURIComponent(searchQuery)}`);
  };

  const features = [
    {
      icon: MapPin,
      title: "Find Nearby",
      description: "Discover parking spots within walking distance",
    },
    {
      icon: Clock,
      title: "Book Instantly",
      description: "Reserve your spot in seconds, arrive stress-free",
    },
    {
      icon: Shield,
      title: "Verified Owners",
      description: "All parking spaces are vetted for your safety",
    },
  ];

  const popularAreas = [
    { name: "Mumbai", spots: 234, image: "🏙️" },
    { name: "Delhi", spots: 189, image: "🏛️" },
    { name: "Bangalore", spots: 312, image: "💻" },
    { name: "Chennai", spots: 156, image: "🌊" },
  ];

  return (
    <AppLayout hideNav={false} hideHeader={true} fullScreen={true}>
      <div className="flex flex-col min-h-screen">
        {/* Hero Section */}
        <section className="relative px-4 pt-12 pb-8 gradient-primary">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background/10" />
          
          <div className="relative z-10 max-w-lg mx-auto">
            {/* Logo & Title */}
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary-foreground/20 backdrop-blur-sm mb-4">
                <Car className="w-8 h-8 text-primary-foreground" />
              </div>
              <h1 className="text-3xl font-display font-bold text-primary-foreground mb-2">
                FindMyParking
              </h1>
              <p className="text-primary-foreground/80">
                Find & book parking spots instantly
              </p>
            </div>

            {/* Search Bar */}
            <div className="glass rounded-2xl p-2 shadow-elevated">
              <div className="flex items-center gap-2">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Where do you want to park?"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                    className="pl-10 border-0 bg-transparent h-12 text-base focus-visible:ring-0"
                  />
                </div>
                <Button 
                  onClick={handleSearch}
                  className="h-12 px-6 rounded-xl font-semibold"
                >
                  Search
                </Button>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex justify-center gap-4 mt-6">
              <Button
                variant="secondary"
                className="rounded-full px-4 py-2 h-auto text-sm bg-primary-foreground/20 text-primary-foreground border-0 hover:bg-primary-foreground/30"
                onClick={() => navigate("/explore")}
              >
                <MapPin className="w-4 h-4 mr-2" />
                Near me
              </Button>
              <Button
                variant="secondary"
                className="rounded-full px-4 py-2 h-auto text-sm bg-primary-foreground/20 text-primary-foreground border-0 hover:bg-primary-foreground/30"
                onClick={() => navigate("/bookings")}
              >
                <Clock className="w-4 h-4 mr-2" />
                My bookings
              </Button>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="px-4 py-8">
          <div className="max-w-lg mx-auto">
            <h2 className="text-lg font-display font-semibold mb-4">
              Why FindMyParking?
            </h2>
            <div className="space-y-3">
              {features.map((feature, index) => (
                <div
                  key={index}
                  className="flex items-start gap-4 p-4 rounded-xl bg-card shadow-soft animate-fade-up"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="flex-shrink-0 w-10 h-10 rounded-lg gradient-primary flex items-center justify-center">
                    <feature.icon className="w-5 h-5 text-primary-foreground" />
                  </div>
                  <div>
                    <h3 className="font-medium mb-1">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Popular Areas Section */}
        <section className="px-4 py-6 bg-secondary/50">
          <div className="max-w-lg mx-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-display font-semibold">
                Popular Cities
              </h2>
              <Button variant="ghost" size="sm" className="text-primary">
                View all
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {popularAreas.map((area, index) => (
                <button
                  key={index}
                  onClick={() => navigate(`/explore?city=${area.name}`)}
                  className="flex items-center gap-3 p-4 rounded-xl bg-card shadow-soft hover:shadow-elevated transition-all duration-200 text-left"
                >
                  <span className="text-2xl">{area.image}</span>
                  <div>
                    <p className="font-medium">{area.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {area.spots} spots
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Become Owner CTA */}
        <section className="px-4 py-8">
          <div className="max-w-lg mx-auto">
            <div className="relative overflow-hidden rounded-2xl gradient-gold p-6">
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-2">
                  <Star className="w-5 h-5 text-accent-foreground" />
                  <span className="text-sm font-medium text-accent-foreground/80">
                    Earn with your parking space
                  </span>
                </div>
                <h3 className="text-xl font-display font-bold text-accent-foreground mb-2">
                  List Your Parking Space
                </h3>
                <p className="text-sm text-accent-foreground/80 mb-4">
                  Turn your unused parking into passive income. Join hundreds of owners earning on FindMyParking.
                </p>
                <Button
                  variant="secondary"
                  className="bg-accent-foreground text-accent hover:bg-accent-foreground/90"
                  onClick={() => navigate("/become-owner")}
                >
                  Get Started
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
              <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-accent-foreground/10 rounded-full blur-2xl" />
            </div>
          </div>
        </section>

        {/* Bottom spacing for nav */}
        <div className="h-20" />
      </div>
    </AppLayout>
  );
};

export default Index;
