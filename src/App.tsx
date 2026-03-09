import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppLayout from "./components/AppLayout";
import Dashboard from "./pages/Dashboard";
import Tickets from "./pages/Tickets";
import Dispatchers from "./pages/Dispatchers";
import Appointments from "./pages/Appointments";
import CustomerAssets from "./pages/CustomerAssets";
import SpareParts from "./pages/SpareParts";
import PlaceholderPage from "./pages/PlaceholderPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/tickets" element={<Tickets />} />
            <Route path="/dispatchers" element={<Dispatchers />} />
            <Route path="/appointments" element={<Appointments />} />
            <Route path="/customers" element={<PlaceholderPage />} />
            <Route path="/assets" element={<CustomerAssets />} />
            <Route path="/spare-parts" element={<PlaceholderPage />} />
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
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
