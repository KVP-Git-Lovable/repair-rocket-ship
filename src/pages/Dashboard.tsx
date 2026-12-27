import { AlertTriangle, CheckCircle, Clock, Target, Ticket, TrendingUp } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import SlaBadge from "@/components/ticket/SlaBadge";

const priorityClass: Record<string, string> = { Critical: "status-critical", High: "status-critical", Medium: "status-progress", Low: "status-open" };
const statusClass: Record<string, string> = { Open: "status-open", "In Progress": "status-progress", Escalated: "status-critical", Resolved: "status-resolved" };
const PERIODS = [7, 30, 90];

type Metrics = {
  open: number;
  critical_open: number;
  breached: number;
  due_soon: number;
  resolved: number;
  sla_measured: number;
  sla_met: number;
  response_measured: number;
  response_met: number;
  first_time_measured: number;
  first_time_fixed: number;
  avg_resolution_hours: number | null;
  csat: number | null;
  csat_count: number;
};

const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "—");

const TICKET_COLUMNS = "id, ticket_number, customer_id, customer_name, issue, priority, status, engineer_name, created_at, closed_at, responded_at, response_due_at, resolution_due_at, sla_working_hours, sla_working_days";

export default function Dashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const days = PERIODS.includes(Number(searchParams.get("days"))) ? Number(searchParams.get("days")) : 30;

  const metrics = useQuery({
    queryKey: ["dashboard", "metrics", days],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("service_dashboard", { _days: days });
      if (error) throw error;
      return data as unknown as Metrics;
    },
    refetchInterval: 60_000,
  });

  const attention = useQuery({
    queryKey: ["dashboard", "attention"],
    queryFn: async () => {
      const { data, error } = await supabase.from("tickets").select(TICKET_COLUMNS)
        .neq("status", "Resolved").not("resolution_due_at", "is", null)
        .order("resolution_due_at").order("id").limit(1000);
      if (error) throw error;
      // Most urgent first: priority, then the earliest deadline
      const rank = ["Critical", "High", "Medium", "Low"];
      return data.sort((a, b) => rank.indexOf(a.priority) - rank.indexOf(b.priority)).slice(0, 6);
    },
    refetchInterval: 60_000,
  });

  const recent = useQuery({
    queryKey: ["dashboard", "recent"],
    queryFn: async () => {
      const { data, error } = await supabase.from("tickets").select(TICKET_COLUMNS).order("created_at", { ascending: false }).order("id").limit(6);
      if (error) throw error;
      return data;
    },
    refetchInterval: 60_000,
  });

  const m = metrics.data;
  const cards = [
    { label: "Open Tickets", value: m?.open, detail: m && `${m.critical_open} critical`, icon: Ticket, color: "text-primary", to: "/tickets?status=open" },
    { label: "Overdue (SLA)", value: m?.breached, detail: m && `${m.due_soon} more due within 4 hours`, icon: AlertTriangle, color: "text-destructive", to: "/tickets?status=open&sla=breached" },
    { label: "SLA Compliance", value: m && percent(m.sla_met, m.sla_measured), detail: m && `${m.sla_met} of ${m.sla_measured} fixed on time`, icon: Target, color: "text-success", to: "/tickets?status=Resolved" },
    { label: "First-Time Fix", value: m && percent(m.first_time_fixed, m.first_time_measured), detail: m && `${m.first_time_fixed} of ${m.first_time_measured} needed no follow-up`, icon: CheckCircle, color: "text-success", to: "/tickets?status=Resolved" },
    { label: "Avg Resolution", value: m && (m.avg_resolution_hours == null ? "—" : `${Number(m.avg_resolution_hours).toFixed(1)}h`), detail: m && `${m.resolved} tickets resolved`, icon: Clock, color: "text-info", to: "/tickets?status=Resolved" },
    { label: "Customer Rating", value: m && (m.csat == null ? "—" : `${Number(m.csat).toFixed(1)}/5`), detail: m && `${m.csat_count} ratings`, icon: TrendingUp, color: "text-warning", to: "/feedback" },
  ];

  const list = (title: string, rows: NonNullable<typeof recent.data> | undefined, error: Error | null, empty: string, to: string) => (
    <section aria-label={title} className="bg-card rounded-lg border">
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <h2 className="font-semibold text-foreground">{title}</h2>
        <Link to={to} className="text-sm text-primary hover:underline">View all →</Link>
      </div>
      {error ? (
        <p className="p-4 text-sm text-destructive">Could not load tickets: {error.message}</p>
      ) : !rows ? (
        <p className="p-4 text-sm text-muted-foreground">Loading...</p>
      ) : rows.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul>
          {rows.map((t) => (
            <li key={t.id} className="flex items-center gap-3 px-4 py-2.5 border-b last:border-0 text-sm">
              <Link to={`/tickets/${t.id}`} target="_blank" className="font-mono text-primary font-medium hover:underline shrink-0">{t.ticket_number}</Link>
              <div className="flex-1 min-w-0">
                <div className="truncate text-foreground">{t.issue}</div>
                <div className="truncate text-xs text-muted-foreground">
                  {t.customer_id ? (
                    <Link to={`/customers/${t.customer_id}`} target="_blank" className="hover:underline">{t.customer_name}</Link>
                  ) : t.customer_name}
                  {" · "}{t.engineer_name || "Unassigned"}
                </div>
              </div>
              <span className={`status-badge hidden sm:inline-flex ${priorityClass[t.priority] || ""}`}>{t.priority}</span>
              <span className={`status-badge hidden lg:inline-flex ${statusClass[t.status] || ""}`}>{t.status}</span>
              <SlaBadge ticket={t} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  return (
    <div>
      <div className="page-header flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Live view of field service operations</p>
        </div>
        <div className="flex bg-muted rounded-lg p-1 gap-0.5" role="group" aria-label="Period for results">
          {PERIODS.map((p) => (
            <button
              key={p}
              onClick={() => setSearchParams({ days: String(p) }, { replace: true })}
              aria-pressed={days === p}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors ${days === p ? "bg-card text-foreground font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              {p} days
            </button>
          ))}
        </div>
      </div>

      {metrics.error && <p className="mb-4 text-sm text-destructive">Could not load the figures: {metrics.error.message}</p>}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-2">
        {cards.map((c) => (
          <Link key={c.label} to={c.to} className="stat-card !p-4 block">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">{c.label}</span>
              <c.icon size={16} className={c.color} />
            </div>
            <div className="text-2xl font-bold text-foreground">{c.value ?? "…"}</div>
            <div className="text-xs text-muted-foreground mt-1">{c.detail || "\u00a0"}</div>
          </Link>
        ))}
      </div>
      <p className="text-xs text-muted-foreground mb-6">
        Open and overdue show now; the other figures cover the last {days} days.
        {m && m.response_measured > 0 && ` Customers were answered on time for ${percent(m.response_met, m.response_measured)} of resolved tickets with a recorded response.`}
      </p>

      <div className="space-y-4">
        {list("Needs attention", attention.data, attention.error, "No open ticket has a deadline.", "/tickets?status=open")}
        {list("Recent tickets", recent.data, recent.error, "No tickets yet.", "/tickets")}
      </div>
    </div>
  );
}
