import { useState } from "react";
import { Plus, Filter, Search } from "lucide-react";
import { Button } from "@/components/ui/button";

const mockTickets = [
  { id: "TKT-1042", customer: "Acme Corp", issue: "HVAC compressor failure", priority: "High", status: "In Progress", dispatcher: "Raj Kumar", created: "2026-03-09", sla: "4h left" },
  { id: "TKT-1041", customer: "TechNova Ltd", issue: "UPS battery replacement", priority: "Medium", status: "Open", dispatcher: "Unassigned", created: "2026-03-09", sla: "6h left" },
  { id: "TKT-1040", customer: "Global Mfg", issue: "Generator maintenance", priority: "Low", status: "Open", dispatcher: "Priya Singh", created: "2026-03-08", sla: "12h left" },
  { id: "TKT-1039", customer: "City Hospital", issue: "Chiller unit leak", priority: "Critical", status: "Escalated", dispatcher: "Amit Patel", created: "2026-03-08", sla: "Breached" },
  { id: "TKT-1038", customer: "Metro Mall", issue: "Fire alarm malfunction", priority: "High", status: "In Progress", dispatcher: "Sanjay Verma", created: "2026-03-07", sla: "2h left" },
  { id: "TKT-1037", customer: "Pine Residences", issue: "Elevator inspection", priority: "Medium", status: "Resolved", dispatcher: "Meera Joshi", created: "2026-03-07", sla: "Completed" },
  { id: "TKT-1036", customer: "Sunrise Hotel", issue: "Water heater repair", priority: "Low", status: "Resolved", dispatcher: "Raj Kumar", created: "2026-03-06", sla: "Completed" },
];

const priorityClass: Record<string, string> = { Critical: "status-critical", High: "status-critical", Medium: "status-progress", Low: "status-open" };
const statusClass: Record<string, string> = { Open: "status-open", "In Progress": "status-progress", Escalated: "status-critical", Resolved: "status-resolved" };

const tabs = ["All", "Open", "In Progress", "Escalated", "Resolved"];

export default function Tickets() {
  const [activeTab, setActiveTab] = useState("All");
  const filtered = activeTab === "All" ? mockTickets : mockTickets.filter((t) => t.status === activeTab);

  return (
    <div>
      <div className="flex items-center justify-between page-header">
        <div>
          <h1 className="page-title">Service Tickets</h1>
          <p className="page-subtitle">Manage and track all service requests</p>
        </div>
        <Button className="gap-2">
          <Plus size={16} /> New Ticket
        </Button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <div className="flex bg-muted rounded-lg p-1 gap-0.5">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                activeTab === tab
                  ? "bg-card text-foreground font-medium shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5">
            <Search size={14} className="text-muted-foreground" />
            <input placeholder="Search tickets..." className="bg-transparent text-sm outline-none w-40 placeholder:text-muted-foreground" />
          </div>
          <Button variant="outline" size="sm" className="gap-2">
            <Filter size={14} /> Filters
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-card rounded-lg border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="text-left py-3 px-5 font-medium text-muted-foreground">Ticket</th>
              <th className="text-left py-3 px-5 font-medium text-muted-foreground">Customer</th>
              <th className="text-left py-3 px-5 font-medium text-muted-foreground">Issue</th>
              <th className="text-left py-3 px-5 font-medium text-muted-foreground">Priority</th>
              <th className="text-left py-3 px-5 font-medium text-muted-foreground">Status</th>
              <th className="text-left py-3 px-5 font-medium text-muted-foreground">Dispatcher</th>
              <th className="text-left py-3 px-5 font-medium text-muted-foreground">Created</th>
              <th className="text-left py-3 px-5 font-medium text-muted-foreground">SLA</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((t) => (
              <tr key={t.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors cursor-pointer">
                <td className="py-3 px-5 font-mono text-primary font-medium">{t.id}</td>
                <td className="py-3 px-5">{t.customer}</td>
                <td className="py-3 px-5">{t.issue}</td>
                <td className="py-3 px-5"><span className={`status-badge ${priorityClass[t.priority]}`}>{t.priority}</span></td>
                <td className="py-3 px-5"><span className={`status-badge ${statusClass[t.status]}`}>{t.status}</span></td>
                <td className="py-3 px-5 text-muted-foreground">{t.dispatcher}</td>
                <td className="py-3 px-5 text-muted-foreground">{t.created}</td>
                <td className="py-3 px-5">
                  <span className={t.sla === "Breached" ? "text-destructive font-medium" : "text-muted-foreground"}>
                    {t.sla}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
