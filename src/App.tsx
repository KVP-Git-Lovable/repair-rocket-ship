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
import CustomerDetail from "./pages/CustomerDetail";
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
import Locations from "./pages/Locations";
import DispatchConsole from "./pages/DispatchConsole";
import Territories from "./pages/Territories";
import WorkTypes from "./pages/WorkTypes";
import Vendors from "./pages/Vendors";
import MeterReadings from "./pages/MeterReadings";
import MeterMaster from "./pages/master/MeterMaster";
import InventoryDashboard from "./pages/dashboards/InventoryDashboard";
import VMDashboard from "./pages/dashboards/VMDashboard";
import EmployeesDashboard from "./pages/dashboards/EmployeesDashboard";
import InventoryItems from "./pages/inventory/InventoryItems";
import Requisitions from "./pages/inventory/Requisitions";
import GoodsReceipt from "./pages/inventory/GoodsReceipt";
import StockAudit from "./pages/inventory/StockAudit";
import ConsumptionLog from "./pages/inventory/ConsumptionLog";
import ExpiryManagement from "./pages/inventory/ExpiryManagement";
import ReturnToVendor from "./pages/inventory/ReturnToVendor";
import StoreTransfers from "./pages/inventory/StoreTransfers";
import LowStockAlerts from "./pages/inventory/LowStockAlerts";
import Planograms from "./pages/vm/Planograms";
import ComplianceTasks from "./pages/vm/ComplianceTasks";
import ReviewSubmissions from "./pages/vm/ReviewSubmissions";
import EmployeeLayout from "./components/EmployeeLayout";
import Employees from "./pages/staff/Employees";
import EmployeeDetails from "./pages/staff/EmployeeDetails";
import Recruitment from "./pages/staff/Recruitment";
import RequisitionDetails from "./pages/staff/RequisitionDetails";
import EmployeeFeedback from "./pages/staff/EmployeeFeedback";
import PerformanceReviews from "./pages/staff/PerformanceReviews";
import PerformanceManagement from "./pages/staff/PerformanceManagement";
import TrainingPrograms from "./pages/staff/TrainingPrograms";
import LearningManagement from "./pages/staff/LearningManagement";
import EmployeeOffboarding from "./pages/staff/EmployeeOffboarding";
import Attendance from "./pages/staff/Attendance";
import LeaveManagement from "./pages/staff/LeaveManagement";
import Regularization from "./pages/staff/Regularization";
import LeaveBalances from "./pages/staff/LeaveBalances";
import Holidays from "./pages/staff/Holidays";
import WorkingDays from "./pages/staff/WorkingDays";
import AttendancePolicy from "./pages/staff/AttendancePolicy";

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
        <Route path="/customers/:id" element={<CustomerDetail />} />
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
        <Route path="/dispatch" element={<DispatchConsole />} />
        <Route path="/territories" element={<Territories />} />
        <Route path="/work-types" element={<WorkTypes />} />
        <Route path="/locations" element={<Locations />} />
        <Route path="/vendors" element={<Vendors />} />
        <Route path="/meter-readings" element={<MeterReadings />} />
        <Route path="/meter-master" element={<MeterMaster />} />
        <Route path="/inventory/dashboard" element={<InventoryDashboard />} />
        <Route path="/inventory/items" element={<InventoryItems />} />
        <Route path="/inventory/requisitions" element={<Requisitions />} />
        <Route path="/inventory/grn" element={<GoodsReceipt />} />
        <Route path="/inventory/audit" element={<StockAudit />} />
        <Route path="/inventory/consumption" element={<ConsumptionLog />} />
        <Route path="/inventory/expiry" element={<ExpiryManagement />} />
        <Route path="/inventory/rtv" element={<ReturnToVendor />} />
        <Route path="/inventory/transfers" element={<StoreTransfers />} />
        <Route path="/inventory/alerts" element={<LowStockAlerts />} />
        <Route path="/vm/dashboard" element={<VMDashboard />} />
        <Route path="/vm/planograms" element={<Planograms />} />
        <Route path="/vm/tasks" element={<ComplianceTasks />} />
        <Route path="/vm/review" element={<ReviewSubmissions />} />
        <Route element={<EmployeeLayout />}>
          <Route path="/staff/dashboard" element={<EmployeesDashboard />} />
          <Route path="/staff/employees" element={<Employees />} />
          <Route path="/staff/employees/:id" element={<EmployeeDetails />} />
          <Route path="/staff/recruitment" element={<Recruitment />} />
          <Route path="/staff/recruitment/:id" element={<RequisitionDetails />} />
          <Route path="/staff/performance" element={<PerformanceManagement />} />
          <Route path="/staff/performance-reviews" element={<PerformanceReviews />} />
          <Route path="/staff/training" element={<TrainingPrograms />} />
          <Route path="/staff/lms" element={<LearningManagement />} />
          <Route path="/staff/feedback" element={<EmployeeFeedback />} />
          <Route path="/staff/offboarding" element={<EmployeeOffboarding />} />
          <Route path="/staff/attendance" element={<Attendance />} />
          <Route path="/staff/leave" element={<LeaveManagement />} />
          <Route path="/staff/regularization" element={<Regularization />} />
          <Route path="/staff/leave-balances" element={<LeaveBalances />} />
          <Route path="/staff/holidays" element={<Holidays />} />
          <Route path="/staff/working-days" element={<WorkingDays />} />
          <Route path="/staff/policy" element={<AttendancePolicy />} />
        </Route>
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