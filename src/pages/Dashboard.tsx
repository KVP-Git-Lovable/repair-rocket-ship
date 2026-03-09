import {
  Ticket, Users, Clock, CheckCircle, AlertTriangle, TrendingUp,
  ArrowUpRight, ArrowDownRight
} from "lucide-react";

const stats = [
  { label: "Open Tickets", value: "47", change: "+5", up: true, icon: Ticket, color: "text-primary" },
  { label: "Dispatchers Active", value: "12", change: "+2", up: true, icon: Users, color: "text-[hsl(var(--success))]" },
  { label: "Avg Resolution", value: "4.2h", change: "-0.8h", up: false, icon: Clock, color: "text-[hsl(var(--info))]" },
  { label: "Resolved Today", value: "18", change: "+3", up: true, icon: CheckCircle, color: "text-[hsl(var(--success))]" },
  { label: "Critical Issues", value: "3", change: "+1", up: true, icon: AlertTriangle, color: "text-destructive" },
  { label: "CSAT Score", value: "4.6", change: "+0.2", up: true, icon: TrendingUp, color: "text-[hsl(var(--warning))]" },
];

const recentTickets = [
  { id: "TKT-1042", customer: "Acme Corp", issue: "HVAC compressor failure", priority: "High", status: "In Progress", dispatcher: "Raj Kumar", time: "2h ago" },
  { id: "TKT-1041", customer: "TechNova Ltd", issue: "UPS battery replacement", priority: "Medium", status: "Open", dispatcher: "Unassigned", time: "3h ago" },
  { id: "TKT-1040", customer: "Global Mfg", issue: "Generator maintenance", priority: "Low", status: "Open", dispatcher: "Priya Singh", time: "4h ago" },
  { id: "TKT-1039", customer: "City Hospital", issue: "Chiller unit leak", priority: "Critical", status: "Escalated", dispatcher: "Amit Patel", time: "5h ago" },
  { id: "TKT-1038", customer: "Metro Mall", issue: "Fire alarm malfunction", priority: "High", status: "In Progress", dispatcher: "Sanjay Verma", time: "6h ago" },
];

const priorityClass: Record<string, string> = {
  Critical: "status-critical",
  High: "status-critical",
  Medium: "status-progress",
  Low: "status-open",
};

const statusClass: Record<string, string> = {
  Open: "status-open",
  "In Progress": "status-progress",
  Escalated: "status-critical",
  Resolved: "status-resolved",
};

export default function Dashboard() {
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of field service operations</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        {stats.map((s) => (
          <div key={s.label} className="stat-card">
            <div className="flex items-center justify-between mb-3">
              <s.icon size={20} className={s.color} />
              <span className={`flex items-center text-xs font-medium ${s.up && s.label !== "Critical Issues" ? "text-[hsl(var(--success))]" : "text-destructive"}`}>
                {s.change}
                {s.up ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
              </span>
            </div>
            <div className="text-2xl font-bold text-foreground">{s.value}</div>
            <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Recent Tickets */}
      <div className="bg-card rounded-lg border">
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <h2 className="font-semibold text-foreground">Recent Tickets</h2>
          <a href="/tickets" className="text-sm text-primary hover:underline">View all →</a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="text-left py-3 px-5 font-medium text-muted-foreground">ID</th>
                <th className="text-left py-3 px-5 font-medium text-muted-foreground">Customer</th>
                <th className="text-left py-3 px-5 font-medium text-muted-foreground">Issue</th>
                <th className="text-left py-3 px-5 font-medium text-muted-foreground">Priority</th>
                <th className="text-left py-3 px-5 font-medium text-muted-foreground">Status</th>
                <th className="text-left py-3 px-5 font-medium text-muted-foreground">Dispatcher</th>
                <th className="text-left py-3 px-5 font-medium text-muted-foreground">Time</th>
              </tr>
            </thead>
            <tbody>
              {recentTickets.map((t) => (
                <tr key={t.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                  <td className="py-3 px-5 font-mono text-primary font-medium">{t.id}</td>
                  <td className="py-3 px-5">{t.customer}</td>
                  <td className="py-3 px-5 text-foreground">{t.issue}</td>
                  <td className="py-3 px-5">
                    <span className={`status-badge ${priorityClass[t.priority]}`}>{t.priority}</span>
                  </td>
                  <td className="py-3 px-5">
                    <span className={`status-badge ${statusClass[t.status]}`}>{t.status}</span>
                  </td>
                  <td className="py-3 px-5 text-muted-foreground">{t.dispatcher}</td>
                  <td className="py-3 px-5 text-muted-foreground">{t.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
