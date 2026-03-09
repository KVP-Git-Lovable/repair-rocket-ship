import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import AppLayout from "./components/AppLayout";
import Dashboard from "./pages/Dashboard";
import Tickets from "./pages/Tickets";
import Dispatchers from "./pages/Dispatchers";
import Appointments from "./pages/Appointments";
import CustomerAssets from "./pages/CustomerAssets";
import SpareParts from "./pages/SpareParts";
import BagInventory from "./pages/BagInventory";
import PlaceholderPage from "./pages/PlaceholderPage";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function ProtectedRoutes() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-muted-foreground text-sm">Loading...</div>
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/tickets" element={<Tickets />} />
        <Route path="/dispatchers" element={<Dispatchers />} />
        <Route path="/appointments" element={<Appointments />} />
        <Route path="/customers" element={<PlaceholderPage />} />
        <Route path="/assets" element={<CustomerAssets />} />
        <Route path="/spare-parts" element={<SpareParts />} />
        <Route path="/bag-inventory" element={<PlaceholderPage />} />
        <Route path="/checkin-checkout" element={<PlaceholderPage />} />
        <Route path="/amc-warranty" element={<PlaceholderPage />} />
        <Route path="/invoices" element={<PlaceholderPage />} />
        <Route path="/expenses" element={<PlaceholderPage />} />
        <Route path="/knowledge-base" element={<PlaceholderPage />} />
        <Route path="/feedback" element={<PlaceholderPage />} />
        <Route path="/case-closure" element={<PlaceholderPage />} />
        <Route path="/defects" element={<PlaceholderPage />} />
        <Route path="/escalation" element={<PlaceholderPage />} />
        <Route path="/video-call" element={<PlaceholderPage />} />
        <Route path="/settings" element={<PlaceholderPage />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

function AuthRoute() {
  const { session, loading } = useAuth();
  if (loading) return null;
  if (session) return <Navigate to="/" replace />;
  return <Auth />;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/auth" element={<AuthRoute />} />
            <Route path="/*" element={<ProtectedRoutes />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;