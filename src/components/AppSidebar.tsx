import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Ticket, Users, Calendar, Package, Wrench,
  ClipboardList, BookOpen, MapPin, FileText, DollarSign, Star,
  CheckCircle, AlertTriangle, Video, Layers, Settings, ChevronLeft,
  ChevronRight, ChevronDown, Briefcase, Shield, Box, LogOut, CalendarClock, Bot,
  Building2, Gauge, Warehouse, ShoppingCart, PackageCheck, ScanLine, Flame, Undo2, ArrowLeftRight,
  Bell, Image, Camera, ClipboardCheck, UserPlus, TrendingUp, GraduationCap, UserMinus, Clock, CalendarDays, CalendarRange, Map as MapIcon, Hammer
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

const navGroups = [
  {
    label: "AI",
    items: [
      { to: "/ai-assistant", icon: Bot, label: "AI Assistant" },
    ],
  },
  {
    label: "Overview",
    items: [
      { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
      { to: "/customers", icon: Briefcase, label: "Customers" },
      { to: "/tickets", icon: Ticket, label: "Service Tickets" },
      { to: "/appointments", icon: Calendar, label: "Appointments" },
      { to: "/dispatch", icon: CalendarRange, label: "Dispatch Console" },
      { to: "/preventive-maintenance", icon: CalendarClock, label: "PM Calendar" },
    ],
  },
  {
    label: "Contracts",
    items: [
      { to: "/service-contracts", icon: Shield, label: "Service Contracts" },
      { to: "/contract-templates", icon: FileText, label: "Contract Templates" },
      { to: "/payment-schedules", icon: DollarSign, label: "Payment Schedules" },
      { to: "/amc-warranty", icon: Shield, label: "AMC & Warranty" },
      { to: "/invoices", icon: FileText, label: "Invoices" },
      { to: "/expenses", icon: DollarSign, label: "Expenses" },
    ],
  },
  {
    label: "Quality",
    items: [
      { to: "/knowledge-base", icon: BookOpen, label: "Knowledge Base" },
      { to: "/feedback", icon: Star, label: "Feedback & Rating" },
      { to: "/case-closure", icon: CheckCircle, label: "Case Closure" },
      { to: "/defects", icon: AlertTriangle, label: "Defects & R&D" },
    ],
  },
  {
    label: "Support",
    items: [
      { to: "/escalation", icon: Layers, label: "L1/L2 Escalation" },
      { to: "/video-call", icon: Video, label: "Expert Video Call" },
    ],
  },
  {
    label: "People",
    items: [
      { to: "/coordinators", icon: Users, label: "Dispatchers" },
      { to: "/dispatchers", icon: Briefcase, label: "Service Engineers" },
      { to: "/skills-competency", icon: Layers, label: "Skills & Competency" },
    ],
  },
  {
    label: "Operations",
    items: [
      { to: "/brands", icon: Layers, label: "Brands" },
      { to: "/products", icon: Package, label: "Product Master" },
      { to: "/assets", icon: Package, label: "Asset Master" },
      { to: "/checklist-templates", icon: ClipboardList, label: "Checklists" },
      { to: "/work-types", icon: Hammer, label: "Work Types" },
      { to: "/territories", icon: MapIcon, label: "Territories" },
      { to: "/spare-parts", icon: Wrench, label: "Spare Parts" },
      { to: "/locations", icon: MapPin, label: "Locations" },
      { to: "/vendors", icon: Building2, label: "Vendors" },
      { to: "/meter-readings", icon: Gauge, label: "Meter Readings" },
      { to: "/meter-master", icon: Settings, label: "Meter Master" },
      { to: "/bag-inventory", icon: Box, label: "Bag Inventory" },
      { to: "/checkin-checkout", icon: MapPin, label: "Check In/Out" },
    ],
  },
  {
    label: "Inventory",
    startClosed: true,
    items: [
      { to: "/inventory/dashboard", icon: LayoutDashboard, label: "Inventory Dashboard" },
      { to: "/inventory/items", icon: Warehouse, label: "Inventory Master" },
      { to: "/inventory/requisitions", icon: ShoppingCart, label: "Purchases" },
      { to: "/inventory/grn", icon: PackageCheck, label: "Goods Receipt" },
      { to: "/inventory/audit", icon: ScanLine, label: "Stock Audit" },
      { to: "/inventory/consumption", icon: Flame, label: "Consumption" },
      { to: "/inventory/expiry", icon: CalendarClock, label: "Expiry Management" },
      { to: "/inventory/rtv", icon: Undo2, label: "Return to Vendor" },
      { to: "/inventory/transfers", icon: ArrowLeftRight, label: "Location Transfers" },
      { to: "/inventory/alerts", icon: Bell, label: "Low Stock Alerts" },
    ],
  },
  {
    label: "Visual Merchandising",
    startClosed: true,
    items: [
      { to: "/vm/dashboard", icon: LayoutDashboard, label: "VM Dashboard" },
      { to: "/vm/planograms", icon: Image, label: "Planograms" },
      { to: "/vm/tasks", icon: Camera, label: "Compliance Tasks" },
      { to: "/vm/review", icon: ClipboardCheck, label: "Compliance Audit" },
    ],
  },
  {
    label: "Employee",
    startClosed: true,
    items: [
      { to: "/staff/dashboard", icon: LayoutDashboard, label: "Employee Dashboard" },
      { to: "/staff/employees", icon: Users, label: "Employees" },
      { to: "/staff/recruitment", icon: UserPlus, label: "Recruitment" },
      { to: "/staff/performance", icon: TrendingUp, label: "Performance" },
      { to: "/staff/performance-reviews", icon: Star, label: "Performance Reviews" },
      { to: "/staff/lms", icon: GraduationCap, label: "Learning (LMS)" },
      { to: "/staff/training", icon: BookOpen, label: "Training Programs" },
      { to: "/staff/feedback", icon: Star, label: "Employee Feedback" },
      { to: "/staff/offboarding", icon: UserMinus, label: "Offboarding" },
      { to: "/staff/attendance", icon: Clock, label: "Live Attendance" },
      { to: "/staff/leave", icon: Calendar, label: "Leave Management" },
      { to: "/staff/regularization", icon: ClipboardList, label: "Regularization" },
      { to: "/staff/leave-balances", icon: DollarSign, label: "Leave Balances" },
      { to: "/staff/holidays", icon: CalendarDays, label: "Holidays" },
      { to: "/staff/working-days", icon: CalendarDays, label: "Working Days" },
      { to: "/staff/policy", icon: Shield, label: "Attendance Policy" },
    ],
  },
  {
    label: "Administration",
    items: [
      { to: "/settings/users", icon: Users, label: "Users" },
      { to: "/settings/roles", icon: Shield, label: "User Roles" },
      { to: "/settings/hierarchy", icon: Briefcase, label: "User Hierarchy" },
      { to: "/settings/permissions", icon: Settings, label: "Permission Sets" },
    ],
  },
];

interface AppSidebarProps {
  onNavigate?: () => void;
}

export default function AppSidebar({ onNavigate }: AppSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const { signOut } = useAuth();
  const [toggled, setToggled] = useState<Record<string, boolean>>({});

  return (
    <aside
      className={cn(
        "flex flex-col h-screen bg-[hsl(var(--sidebar-background))] text-[hsl(var(--sidebar-foreground))] border-r border-[hsl(var(--sidebar-border))] transition-all duration-300 shrink-0",
        collapsed ? "w-16" : "w-60"
      )}
    >
      {/* Header */}
      <div className="flex items-center h-14 px-4 border-b border-[hsl(var(--sidebar-border))]">
        {!collapsed && (
          <span className="text-base font-semibold text-[hsl(var(--sidebar-primary))] tracking-tight truncate">
            FieldServ Pro
          </span>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="ml-auto p-1 rounded hover:bg-[hsl(var(--sidebar-accent))] text-[hsl(var(--sidebar-foreground))] transition-colors"
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-2 px-2 space-y-4">
        {navGroups.map((group) => {
          // Long module groups start closed unless you are inside one of their pages
          const hasActive = group.items.some((item) => location.pathname.startsWith(item.to));
          const open = toggled[group.label] ?? (!("startClosed" in group) || hasActive);
          return (
          <div key={group.label}>
            {!collapsed && (
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setToggled((t) => ({ ...t, [group.label]: !open }))}
                className="flex w-full items-center justify-between px-2 mb-1 text-[10px] font-semibold uppercase tracking-widest text-[hsl(var(--sidebar-foreground))] opacity-60 hover:opacity-100"
              >
                {group.label}
                {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
              </button>
            )}
            <ul className={cn("space-y-0.5", !open && !collapsed && "hidden")}>
              {group.items.map((item) => {
                const isActive = location.pathname === item.to;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      onClick={onNavigate}
                      className={cn(
                        "flex items-center gap-3 rounded-md px-2.5 py-2 text-sm transition-colors",
                        isActive
                          ? "bg-[hsl(var(--sidebar-accent))] text-[hsl(var(--sidebar-primary))] font-medium"
                          : "hover:bg-[hsl(var(--sidebar-accent))] text-[hsl(var(--sidebar-foreground))]"
                      )}
                      title={item.label}
                    >
                      <item.icon size={18} className="shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-[hsl(var(--sidebar-border))] p-2 space-y-0.5">
        <NavLink
          to="/settings"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-md px-2.5 py-2 text-sm hover:bg-[hsl(var(--sidebar-accent))] transition-colors"
          title="Settings"
        >
          <Settings size={18} className="shrink-0" />
          {!collapsed && <span>Settings</span>}
        </NavLink>
        <button
          onClick={() => { signOut(); onNavigate?.(); }}
          className="flex items-center gap-3 rounded-md px-2.5 py-2 text-sm hover:bg-[hsl(var(--sidebar-accent))] transition-colors w-full text-left text-[hsl(var(--sidebar-foreground))]"
          title="Sign Out"
        >
          <LogOut size={18} className="shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );
}
