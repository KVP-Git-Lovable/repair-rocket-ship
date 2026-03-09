import { useState } from "react";
import { Plus, Filter, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";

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
  const isMobile = useIsMobile();
  const filtered = activeTab === "All" ? mockTickets : mockTickets.filter((t) => t.status === activeTab);

  return (
    <div>
      <div className="flex items-center justify-between page-header">
        <div>
          <h1 className="page-title">Service Tickets</h1>
          <p className="page-subtitle">Manage and track all service requests</p>
        </div>
        <Button className="gap-2" size={isMobile ? "sm" : "default"}>
          <Plus size={16} /> {!isMobile && "New Ticket"}
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
        <div className="flex bg-muted rounded-lg p-1 gap-0.5 overflow-x-auto w-full sm:w-auto">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors whitespace-nowrap ${
                activeTab === tab
                  ? "bg-card text-foreground font-medium shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto sm:ml-auto">
          <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 flex-1 sm:flex-initial">
            <Search size={14} className="text-muted-foreground" />
            <input placeholder="Search tickets..." className="bg-transparent text-sm outline-none w-full sm:w-40 placeholder:text-muted-foreground" />
          </div>
          <Button variant="outline" size="sm" className="gap-2 shrink-0">
            <Filter size={14} /> {!isMobile && "Filters"}
          </Button>
        </div>
      </div>

      {/* Mobile: Card layout */}
      {isMobile ? (
        <div className="space-y-3">
          {filtered.map((t) => (
            <div key={t.id} className="bg-card rounded-lg border p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-primary font-medium text-sm">{t.id}</span>
                <span className={t.sla === "Breached" ? "text-destructive text-xs font-medium" : "text-muted-foreground text-xs"}>{t.sla}</span>
              </div>
              <div>
                <div className="font-medium text-foreground text-sm">{t.issue}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{t.customer}</div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`status-badge ${priorityClass[t.priority]}`}>{t.priority}</span>
                <span className={`status-badge ${statusClass[t.status]}`}>{t.status}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
                <span>{t.dispatcher}</span>
                <span>{t.created}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Desktop: Table layout */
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
      )}
    </div>
  );
}