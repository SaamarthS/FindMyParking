import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Explore from "./pages/Explore";
import Listing from "./pages/Listing";
import Booking from "./pages/Booking";
import BookingConfirmation from "./pages/BookingConfirmation";
import Bookings from "./pages/Bookings";
import Profile from "./pages/Profile";
import EditProfile from "./pages/EditProfile";
import Settings from "./pages/Settings";
import Help from "./pages/Help";
import Terms from "./pages/Terms";
import VerifyIdentity from "./pages/VerifyIdentity";
import PaymentMethods from "./pages/PaymentMethods";
import Vehicles from "./pages/Vehicles";
import BecomeOwner from "./pages/BecomeOwner";
import AddListing from "./pages/owner/AddListing";
import EditListing from "./pages/owner/EditListing";
import OwnerListings from "./pages/owner/Listings";
import OwnerBookings from "./pages/owner/OwnerBookings";
import OwnerEarnings from "./pages/owner/OwnerEarnings";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/listing/:id" element={<Listing />} />
            <Route path="/booking/:id" element={<Booking />} />
            <Route path="/booking-confirmation/:id" element={<BookingConfirmation />} />
            <Route path="/bookings" element={<Bookings />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/profile/edit" element={<EditProfile />} />
            <Route path="/profile/vehicles" element={<Vehicles />} />
            <Route path="/profile/verify" element={<VerifyIdentity />} />
            <Route path="/profile/payments" element={<PaymentMethods />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/help" element={<Help />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/become-owner" element={<BecomeOwner />} />
            <Route path="/owner/add-listing" element={<AddListing />} />
            <Route path="/owner/edit-listing/:id" element={<EditListing />} />
            <Route path="/owner/listings" element={<OwnerListings />} />
            <Route path="/owner/bookings" element={<OwnerBookings />} />
            <Route path="/owner/earnings" element={<OwnerEarnings />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
