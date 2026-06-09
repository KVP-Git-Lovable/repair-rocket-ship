import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Ticket, Users, Calendar, Package, Wrench,
  ClipboardList, BookOpen, MapPin, FileText, DollarSign, Star,
  CheckCircle, AlertTriangle, Video, Layers, Settings, ChevronLeft,
  ChevronRight, Briefcase, Shield, Box, LogOut, CalendarClock, Bot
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
      { to: "/tickets", icon: Ticket, label: "Service Tickets" },
      { to: "/appointments", icon: Calendar, label: "Appointments" },
      { to: "/preventive-maintenance", icon: CalendarClock, label: "PM Calendar" },
    ],
  },
  {
    label: "People",
    items: [
      { to: "/coordinators", icon: Users, label: "Dispatchers" },
      { to: "/dispatchers", icon: Briefcase, label: "Service Engineers" },
      { to: "/skills-competency", icon: Layers, label: "Skills & Competency" },
      { to: "/customers", icon: Briefcase, label: "Customers" },
    ],
  },
  {
    label: "Operations",
    items: [
      { to: "/brands", icon: Layers, label: "Brands" },
      { to: "/products", icon: Package, label: "Product Master" },
      { to: "/assets", icon: Package, label: "Asset Master" },
      { to: "/checklist-templates", icon: ClipboardList, label: "Checklists" },
      { to: "/spare-parts", icon: Wrench, label: "Spare Parts" },
      { to: "/bag-inventory", icon: Box, label: "Bag Inventory" },
      { to: "/checkin-checkout", icon: MapPin, label: "Check In/Out" },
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
        {navGroups.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <span className="block px-2 mb-1 text-[10px] font-semibold uppercase tracking-widest text-[hsl(var(--sidebar-muted))]">
                {group.label}
              </span>
            )}
            <ul className="space-y-0.5">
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
        ))}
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
