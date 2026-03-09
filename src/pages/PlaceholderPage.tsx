import { Construction } from "lucide-react";
import { useLocation } from "react-router-dom";

const titles: Record<string, string> = {
  "/appointments": "Appointments",
  "/customers": "Customers",
  "/assets": "Customer Assets",
  "/spare-parts": "Spare Parts",
  "/bag-inventory": "Bag Inventory",
  "/checkin-checkout": "Check In / Check Out",
  "/amc-warranty": "AMC & Warranty",
  "/invoices": "Service Invoices",
  "/expenses": "Expenses Management",
  "/knowledge-base": "Knowledge Base",
  "/feedback": "Feedback & Rating",
  "/case-closure": "Case Closure",
  "/defects": "Defects & R&D",
  "/escalation": "L1/L2 Escalation",
  "/video-call": "Expert Video Call",
  "/settings": "Settings",
};

export default function PlaceholderPage() {
  const { pathname } = useLocation();
  const title = titles[pathname] || "Page";

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{title}</h1>
        <p className="page-subtitle">This module is coming soon</p>
      </div>
      <div className="bg-card rounded-lg border p-12 flex flex-col items-center justify-center text-center">
        <Construction size={48} className="text-muted-foreground mb-4" />
        <h2 className="text-lg font-semibold text-foreground mb-2">{title} Module</h2>
        <p className="text-sm text-muted-foreground max-w-md">
          This module is part of FieldServ Pro and will be built out with full functionality including database integration, forms, and workflows.
        </p>
      </div>
    </div>
  );
}
