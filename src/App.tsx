import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import AppLayout from "./components/AppLayout";
import Dashboard from "./pages/Dashboard";
import Index from "./pages/Index";
import Tickets from "./pages/Tickets";
import TicketDetail from "./pages/TicketDetail";
import Dispatchers from "./pages/Dispatchers";
import EngineerDetail from "./pages/EngineerDetail";
import Coordinators from "./pages/Coordinators";
import Appointments from "./pages/Appointments";
import Customers from "./pages/Customers";
import CustomerAssets from "./pages/CustomerAssets";
import SpareParts from "./pages/SpareParts";
import BagInventory from "./pages/BagInventory";
import CheckInCheckOut from "./pages/CheckInCheckOut";
import AmcWarranty from "./pages/AmcWarranty";
import ServiceContracts from "./pages/ServiceContracts";
import CreateServiceContract from "./pages/CreateServiceContract";
import ServiceContractDetail from "./pages/ServiceContractDetail";
import Invoices from "./pages/Invoices";
import Expenses from "./pages/Expenses";
import PreventiveMaintenance from "./pages/PreventiveMaintenance";
import ChecklistTemplates from "./pages/ChecklistTemplates";
import KnowledgeBase from "./pages/KnowledgeBase";
import Feedback from "./pages/Feedback";
import CaseClosure from "./pages/CaseClosure";
import Defects from "./pages/Defects";
import Escalation from "./pages/Escalation";
import ExpertVideoCall from "./pages/ExpertVideoCall";
import ProductMaster from "./pages/ProductMaster";
import Brands from "./pages/Brands";
import PlaceholderPage from "./pages/PlaceholderPage";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import AIAssistant from "./pages/AIAssistant";
import ContractTemplates from "./pages/ContractTemplates";
import PaymentSchedules from "./pages/PaymentSchedules";
import SkillsCompetency from "./pages/SkillsCompetency";
import SettingsHome from "./pages/admin/SettingsHome";
import AdminUsers from "./pages/admin/Users";
import AdminUserRoles from "./pages/admin/UserRoles";
import AdminUserHierarchy from "./pages/admin/UserHierarchy";
import AdminPermissionSets from "./pages/admin/PermissionSets";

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
        <Route path="/ai-assistant" element={<AIAssistant />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/tickets" element={<Tickets />} />
        <Route path="/tickets/:id" element={<TicketDetail />} />
        <Route path="/dispatchers" element={<Dispatchers />} />
        <Route path="/dispatchers/:id" element={<EngineerDetail />} />
        <Route path="/coordinators" element={<Coordinators />} />
        <Route path="/skills-competency" element={<SkillsCompetency />} />
        <Route path="/appointments" element={<Appointments />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/assets" element={<CustomerAssets />} />
        <Route path="/products" element={<ProductMaster />} />
        <Route path="/brands" element={<Brands />} />
        <Route path="/preventive-maintenance" element={<PreventiveMaintenance />} />
        <Route path="/checklist-templates" element={<ChecklistTemplates />} />
        <Route path="/spare-parts" element={<SpareParts />} />
        <Route path="/bag-inventory" element={<BagInventory />} />
        <Route path="/checkin-checkout" element={<CheckInCheckOut />} />
        <Route path="/amc-warranty" element={<AmcWarranty />} />
        <Route path="/service-contracts" element={<ServiceContracts />} />
        <Route path="/service-contracts/new" element={<CreateServiceContract />} />
        <Route path="/service-contracts/:id" element={<ServiceContractDetail />} />
        <Route path="/contract-templates" element={<ContractTemplates />} />
        <Route path="/payment-schedules" element={<PaymentSchedules />} />
        <Route path="/invoices" element={<Invoices />} />
        <Route path="/expenses" element={<Expenses />} />
        <Route path="/knowledge-base" element={<KnowledgeBase />} />
        <Route path="/feedback" element={<Feedback />} />
        <Route path="/case-closure" element={<CaseClosure />} />
        <Route path="/defects" element={<Defects />} />
        <Route path="/escalation" element={<Escalation />} />
        <Route path="/video-call" element={<ExpertVideoCall />} />
        <Route path="/settings" element={<SettingsHome />} />
        <Route path="/settings/users" element={<AdminUsers />} />
        <Route path="/settings/roles" element={<AdminUserRoles />} />
        <Route path="/settings/hierarchy" element={<AdminUserHierarchy />} />
        <Route path="/settings/permissions" element={<AdminPermissionSets />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

function AuthRoute() {
  const { session, loading } = useAuth();
  if (loading) return null;
  if (session) return <Navigate to="/dashboard" replace />;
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
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<AuthRoute />} />
            <Route path="/*" element={<ProtectedRoutes />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;