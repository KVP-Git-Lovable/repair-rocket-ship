// Module catalog for role-based access control.
// Action set: View, Create, Edit, Delete, Approve, Export
export interface ModuleDefinition {
  key: string;
  name: string;
  parent?: string;
  route?: string;
}

export type PermissionAction = "view" | "create" | "edit" | "delete" | "approve" | "export";

export const ACTIONS: PermissionAction[] = [
  "view",
  "create",
  "edit",
  "delete",
  "approve",
  "export",
];

export const modules: ModuleDefinition[] = [
  // Overview
  { key: "overview", name: "Overview" },
  { key: "overview.dashboard", name: "Dashboard", parent: "overview", route: "/dashboard" },
  { key: "overview.tickets", name: "Service Tickets", parent: "overview", route: "/tickets" },
  { key: "overview.appointments", name: "Appointments", parent: "overview", route: "/appointments" },
  { key: "overview.pm", name: "PM Calendar", parent: "overview", route: "/preventive-maintenance" },

  // People
  { key: "people", name: "People" },
  { key: "people.dispatchers", name: "Dispatchers", parent: "people", route: "/coordinators" },
  { key: "people.engineers", name: "Service Engineers", parent: "people", route: "/dispatchers" },
  { key: "people.skills", name: "Skills & Competency", parent: "people", route: "/skills-competency" },
  { key: "people.customers", name: "Customers", parent: "people", route: "/customers" },

  // Operations
  { key: "operations", name: "Operations" },
  { key: "operations.brands", name: "Brands", parent: "operations", route: "/brands" },
  { key: "operations.products", name: "Product Master", parent: "operations", route: "/products" },
  { key: "operations.assets", name: "Asset Master", parent: "operations", route: "/assets" },
  { key: "operations.checklists", name: "Checklists", parent: "operations", route: "/checklist-templates" },
  { key: "operations.spareparts", name: "Spare Parts", parent: "operations", route: "/spare-parts" },
  { key: "operations.baginventory", name: "Bag Inventory", parent: "operations", route: "/bag-inventory" },
  { key: "operations.checkin", name: "Check In/Out", parent: "operations", route: "/checkin-checkout" },

  // Contracts
  { key: "contracts", name: "Contracts" },
  { key: "contracts.service", name: "Service Contracts", parent: "contracts", route: "/service-contracts" },
  { key: "contracts.templates", name: "Contract Templates", parent: "contracts", route: "/contract-templates" },
  { key: "contracts.payments", name: "Payment Schedules", parent: "contracts", route: "/payment-schedules" },
  { key: "contracts.amc", name: "AMC & Warranty", parent: "contracts", route: "/amc-warranty" },
  { key: "contracts.invoices", name: "Invoices", parent: "contracts", route: "/invoices" },
  { key: "contracts.expenses", name: "Expenses", parent: "contracts", route: "/expenses" },

  // Quality
  { key: "quality", name: "Quality" },
  { key: "quality.kb", name: "Knowledge Base", parent: "quality", route: "/knowledge-base" },
  { key: "quality.feedback", name: "Feedback & Rating", parent: "quality", route: "/feedback" },
  { key: "quality.closure", name: "Case Closure", parent: "quality", route: "/case-closure" },
  { key: "quality.defects", name: "Defects & R&D", parent: "quality", route: "/defects" },

  // Support
  { key: "support", name: "Support" },
  { key: "support.escalation", name: "L1/L2 Escalation", parent: "support", route: "/escalation" },
  { key: "support.video", name: "Expert Video Call", parent: "support", route: "/video-call" },

  // User Management
  { key: "usermanagement", name: "User Management" },
  { key: "usermanagement.users", name: "Users", parent: "usermanagement", route: "/settings/users" },
  { key: "usermanagement.roles", name: "User Roles", parent: "usermanagement", route: "/settings/roles" },
  { key: "usermanagement.hierarchy", name: "User Hierarchy", parent: "usermanagement", route: "/settings/hierarchy" },
  { key: "usermanagement.permissions", name: "Permission Sets", parent: "usermanagement", route: "/settings/permissions" },
];

export const parentModules = modules.filter((m) => !m.parent);
export const getChildModules = (parentKey: string) =>
  modules.filter((m) => m.parent === parentKey);
