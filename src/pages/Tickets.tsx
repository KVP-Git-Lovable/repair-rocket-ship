import { useState, useMemo } from "react";
import { Filter, Search, List, LayoutGrid, MapPin, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format, isWithinInterval, startOfDay, endOfDay, subDays } from "date-fns";
import { cn } from "@/lib/utils";
import { useNavigate, useSearchParams } from "react-router-dom";
import SlaBadge from "@/components/ticket/SlaBadge";
import { resolutionState } from "@/lib/sla";
import TicketMap from "@/components/TicketMap";
import CreateTicketDialog from "@/components/CreateTicketDialog";

const priorityClass: Record<string, string> = { Critical: "status-critical", High: "status-critical", Medium: "status-progress", Low: "status-open" };
const statusClass: Record<string, string> = { Open: "status-open", "In Progress": "status-progress", Escalated: "status-critical", Resolved: "status-resolved" };

const kanbanStatuses = ["Open", "In Progress", "Escalated", "Resolved"];
const statusBgColors: Record<string, string> = {
  Open: "bg-accent/30 border-accent",
  "In Progress": "bg-[hsl(38,92%,95%)] border-[hsl(38,92%,80%)]",
  Escalated: "bg-[hsl(0,60%,97%)] border-[hsl(0,60%,85%)]",
  Resolved: "bg-[hsl(142,50%,95%)] border-[hsl(142,60%,80%)]",
};

const timeFilters = [
  { label: "All Time", value: "all" },
  { label: "Today", value: "today" },
  { label: "Last 7 Days", value: "7days" },
  { label: "Last 30 Days", value: "30days" },
  { label: "Custom", value: "custom" },
];

export default function Tickets() {
  const [view, setView] = useState<"list" | "kanban" | "map">("list");
  const [search, setSearch] = useState("");
  const [filterDispatcher, setFilterDispatcher] = useState<string>("all");
  const [filterCustomer, setFilterCustomer] = useState<string>("all");
  const [filterAsset, setFilterAsset] = useState<string>("all");
  const [filterTime, setFilterTime] = useState<string>("all");
  // Status, priority and SLA filters live in the address so the Dashboard can link to them
  const [searchParams, setSearchParams] = useSearchParams();
  const filterStatus = searchParams.get("status") || "all";
  const filterPriority = searchParams.get("priority") || "all";
  const filterSla = searchParams.get("sla") || "all";
  const setParam = (key: string, value: string) =>
    setSearchParams((prev) => {
      if (value === "all") prev.delete(key);
      else prev.set(key, value);
      return prev;
    }, { replace: true });
  const [filterRegion, setFilterRegion] = useState<string>("all");
  const [customDateRange, setCustomDateRange] = useState<{ from: Date | undefined; to: Date | undefined }>({ from: undefined, to: undefined });
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ["tickets"],
    queryFn: async () => {
      const { data, error } = await supabase.from("tickets").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const updateTicketStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("tickets").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      toast.success("Ticket updated");
    },
    onError: (e) => toast.error(e.message),
  });

  const uniqueDispatchers = useMemo(() => [...new Set(tickets.map((t: any) => t.dispatcher_name).filter(Boolean))], [tickets]);
  const uniqueCustomers = useMemo(() => [...new Set(tickets.map((t: any) => t.customer_name).filter(Boolean))], [tickets]);
  const uniqueAssets = useMemo(() => [...new Set(tickets.map((t: any) => t.asset_name).filter(Boolean))], [tickets]);
  const uniqueRegions = useMemo(() => [...new Set(tickets.map((t: any) => t.location_address).filter(Boolean))].sort(), [tickets]);

  const filtered = useMemo(() => {
    return tickets.filter((t: any) => {
      const matchSearch = !search ||
        t.issue?.toLowerCase().includes(search.toLowerCase()) ||
        t.customer_name?.toLowerCase().includes(search.toLowerCase()) ||
        t.ticket_number?.toLowerCase().includes(search.toLowerCase()) ||
        t.asset_name?.toLowerCase().includes(search.toLowerCase());

      const matchDispatcher = filterDispatcher === "all" || t.dispatcher_name === filterDispatcher;
      const matchCustomer = filterCustomer === "all" || t.customer_name === filterCustomer;
      const matchAsset = filterAsset === "all" || t.asset_name === filterAsset;
      const matchStatus = filterStatus === "all" || (filterStatus === "open" ? t.status !== "Resolved" : t.status === filterStatus);
      const matchPriority = filterPriority === "all" || t.priority === filterPriority;
      const sla = filterSla === "all" ? "" : resolutionState(t).kind;
      const matchSla = filterSla === "all" || (filterSla === "breached" ? sla === "breached" : sla === "due-soon");
      const matchRegion = filterRegion === "all" || (t.location_address && t.location_address.toLowerCase().includes(filterRegion.toLowerCase()));

      let matchTime = true;
      if (filterTime !== "all" && t.created_at) {
        const ticketDate = new Date(t.created_at);
        const now = new Date();
        if (filterTime === "today") {
          matchTime = isWithinInterval(ticketDate, { start: startOfDay(now), end: endOfDay(now) });
        } else if (filterTime === "7days") {
          matchTime = ticketDate >= subDays(now, 7);
        } else if (filterTime === "30days") {
          matchTime = ticketDate >= subDays(now, 30);
        } else if (filterTime === "custom" && customDateRange.from && customDateRange.to) {
          matchTime = isWithinInterval(ticketDate, { start: startOfDay(customDateRange.from), end: endOfDay(customDateRange.to) });
        }
      }

      return matchSearch && matchDispatcher && matchCustomer && matchAsset && matchTime && matchStatus && matchPriority && matchSla && matchRegion;
    });
  }, [tickets, search, filterDispatcher, filterCustomer, filterAsset, filterTime, filterStatus, filterPriority, filterSla, filterRegion, customDateRange]);

  const ticketsByStatus = useMemo(() => {
    const grouped: Record<string, any[]> = {};
    kanbanStatuses.forEach(s => grouped[s] = []);
    filtered.forEach((t: any) => {
      if (grouped[t.status]) grouped[t.status].push(t);
    });
    return grouped;
  }, [filtered]);

  const handleDrop = (ticketId: string, newStatus: string) => {
    updateTicketStatus.mutate({ id: ticketId, status: newStatus });
  };

  const openTicket = (ticketId: string) => {
    navigate(`/tickets/${ticketId}`);
  };

  return (
    <div>
      <div className="flex items-center justify-between page-header">
        <div>
          <h1 className="page-title">Service Tickets</h1>
          <p className="page-subtitle">Manage and track all service requests</p>
        </div>
        <CreateTicketDialog />
      </div>

      {/* View Toggle & Filters */}
      <div className="flex flex-col gap-3 mb-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <div className="flex bg-muted rounded-lg p-1 gap-0.5">
            <button onClick={() => setView("list")} className={`px-3 py-1.5 text-sm rounded-md transition-colors flex items-center gap-1.5 ${view === "list" ? "bg-card text-foreground font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
              <List size={14} /> List
            </button>
            <button onClick={() => setView("kanban")} className={`px-3 py-1.5 text-sm rounded-md transition-colors flex items-center gap-1.5 ${view === "kanban" ? "bg-card text-foreground font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
              <LayoutGrid size={14} /> Kanban
            </button>
            <button onClick={() => setView("map")} className={`px-3 py-1.5 text-sm rounded-md transition-colors flex items-center gap-1.5 ${view === "map" ? "bg-card text-foreground font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
              <MapPin size={14} /> Map
            </button>
          </div>

          <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 flex-1 sm:flex-initial sm:ml-auto">
            <Search size={14} className="text-muted-foreground" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tickets..." className="bg-transparent text-sm outline-none w-full sm:w-40 placeholder:text-muted-foreground" />
          </div>
        </div>

        {/* Filters row */}
        <div className="flex flex-wrap items-center gap-2 relative z-[40]">
          <Select value={filterDispatcher} onValueChange={setFilterDispatcher}>
            <SelectTrigger className="w-[150px] h-8 text-xs"><SelectValue placeholder="Engineer" /></SelectTrigger>
              <SelectContent className="z-[41]">
              <SelectItem value="all">All Engineers</SelectItem>
              {uniqueDispatchers.map((d: any) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={filterCustomer} onValueChange={setFilterCustomer}>
            <SelectTrigger className="w-[150px] h-8 text-xs"><SelectValue placeholder="Customer" /></SelectTrigger>
              <SelectContent className="z-[41]">
              <SelectItem value="all">All Customers</SelectItem>
              {uniqueCustomers.map((c: any) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={filterAsset} onValueChange={setFilterAsset}>
            <SelectTrigger className="w-[150px] h-8 text-xs"><SelectValue placeholder="Asset" /></SelectTrigger>
              <SelectContent className="z-[41]">
              <SelectItem value="all">All Assets</SelectItem>
              {uniqueAssets.map((a: any) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={filterStatus} onValueChange={(v) => setParam("status", v)}>
            <SelectTrigger className="w-[130px] h-8 text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent className="z-[41]">
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="open">All Open</SelectItem>
              {kanbanStatuses.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={filterPriority} onValueChange={(v) => setParam("priority", v)}>
            <SelectTrigger className="w-[130px] h-8 text-xs" aria-label="Priority"><SelectValue placeholder="Priority" /></SelectTrigger>
            <SelectContent className="z-[41]">
              <SelectItem value="all">All Priorities</SelectItem>
              {["Critical", "High", "Medium", "Low"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={filterSla} onValueChange={(v) => setParam("sla", v)}>
            <SelectTrigger className="w-[130px] h-8 text-xs" aria-label="SLA"><SelectValue placeholder="SLA" /></SelectTrigger>
            <SelectContent className="z-[41]">
              <SelectItem value="all">Any SLA</SelectItem>
              <SelectItem value="breached">Overdue</SelectItem>
              <SelectItem value="due-soon">Due soon</SelectItem>
            </SelectContent>
          </Select>

          <Select value={filterRegion} onValueChange={setFilterRegion}>
            <SelectTrigger className="w-[150px] h-8 text-xs"><SelectValue placeholder="Region" /></SelectTrigger>
              <SelectContent className="z-[41]">
              <SelectItem value="all">All Regions</SelectItem>
              {uniqueRegions.map((r: any) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={filterTime} onValueChange={setFilterTime}>
            <SelectTrigger className="w-[130px] h-8 text-xs"><SelectValue placeholder="Time" /></SelectTrigger>
            <SelectContent className="z-[41]">
              {timeFilters.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
            </SelectContent>
          </Select>

          {filterTime === "custom" && (
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 text-xs gap-1">
                  <Calendar size={12} />
                  {customDateRange.from && customDateRange.to
                    ? `${format(customDateRange.from, "MMM d")} - ${format(customDateRange.to, "MMM d")}`
                    : "Pick dates"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 z-[1001]" align="start">
                <CalendarComponent
                  mode="range"
                  selected={customDateRange}
                  onSelect={(range) => setCustomDateRange({ from: range?.from, to: range?.to })}
                  className={cn("p-3 pointer-events-auto")}
                />
              </PopoverContent>
            </Popover>
          )}

          <span className="text-xs text-muted-foreground ml-auto">{filtered.length} tickets</span>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading tickets...</div>
      ) : view === "list" ? (
        filtered.length === 0 ? (
          <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">
            {tickets.length === 0 ? "No tickets yet. Create your first ticket!" : "No tickets match your filters."}
          </div>
        ) : isMobile ? (
          <div className="space-y-3">
            {filtered.map((t: any) => (
              <div key={t.id} onClick={() => openTicket(t.id)} className="bg-card rounded-lg border p-4 space-y-3 cursor-pointer hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-primary font-medium text-sm">{t.ticket_number}</span>
                  <SlaBadge ticket={t} />
                </div>
                <div>
                  <div className="font-medium text-foreground text-sm">{t.issue}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{t.customer_name}{t.asset_name && ` · ${t.asset_name}`}</div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`status-badge ${priorityClass[t.priority] || ""}`}>{t.priority}</span>
                  <span className={`status-badge ${statusClass[t.status] || ""}`}>{t.status}</span>
                  {t.source && <span className="text-[10px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{t.source}</span>}
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
                  <span>{t.dispatcher_name}</span>
                  <span>{new Date(t.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-card rounded-lg border overflow-x-auto">
             <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left py-3 px-5 font-medium text-muted-foreground">Ticket</th>
                  <th className="text-left py-3 px-5 font-medium text-muted-foreground">Type</th>
                  <th className="text-left py-3 px-5 font-medium text-muted-foreground">Customer</th>
                  <th className="text-left py-3 px-5 font-medium text-muted-foreground">Issue</th>
                  <th className="text-left py-3 px-5 font-medium text-muted-foreground">Asset</th>
                  <th className="text-left py-3 px-5 font-medium text-muted-foreground">Priority</th>
                  <th className="text-left py-3 px-5 font-medium text-muted-foreground">Status</th>
                  <th className="text-left py-3 px-5 font-medium text-muted-foreground">Engineer</th>
                  <th className="text-left py-3 px-5 font-medium text-muted-foreground">Created</th>
                  <th className="text-left py-3 px-5 font-medium text-muted-foreground">SLA</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t: any) => (
                  <tr key={t.id} onClick={() => openTicket(t.id)} className="border-b last:border-0 hover:bg-muted/30 transition-colors cursor-pointer">
                    <td className="py-3 px-5 font-mono text-primary font-medium">{t.ticket_number}</td>
                    <td className="py-3 px-5"><span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${(t as any).ticket_type === 'Preventive Maintenance' ? 'bg-[hsl(var(--info))]/10 text-[hsl(var(--info))]' : 'bg-muted text-muted-foreground'}`}>{(t as any).ticket_type || 'Issue'}</span></td>
                    <td className="py-3 px-5">{t.customer_name}</td>
                    <td className="py-3 px-5">{t.issue}</td>
                    <td className="py-3 px-5 text-muted-foreground text-xs">{t.asset_name || "—"}</td>
                    <td className="py-3 px-5"><span className={`status-badge ${priorityClass[t.priority] || ""}`}>{t.priority}</span></td>
                    <td className="py-3 px-5"><span className={`status-badge ${statusClass[t.status] || ""}`}>{t.status}</span></td>
                    <td className="py-3 px-5 text-muted-foreground">{t.dispatcher_name}</td>
                    <td className="py-3 px-5 text-muted-foreground">{new Date(t.created_at).toLocaleDateString()}</td>
                    <td className="py-3 px-5"><SlaBadge ticket={t} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : view === "kanban" ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {kanbanStatuses.map((status) => (
            <div
              key={status}
              className="flex-shrink-0 w-72 bg-muted/30 rounded-lg border"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const ticketId = e.dataTransfer.getData("ticketId");
                if (ticketId) handleDrop(ticketId, status);
              }}
            >
              <div className={`px-4 py-3 border-b ${statusBgColors[status]}`}>
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm text-foreground">{status}</h3>
                  <span className="text-xs text-muted-foreground bg-background px-2 py-0.5 rounded-full">{ticketsByStatus[status]?.length || 0}</span>
                </div>
              </div>
              <div className="p-2 space-y-2 min-h-[200px]">
                {ticketsByStatus[status]?.map((t: any) => (
                  <div
                    key={t.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("ticketId", t.id)}
                    onClick={() => openTicket(t.id)}
                    className="bg-card rounded-lg border p-3 cursor-grab hover:shadow-md transition-shadow active:cursor-grabbing"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-xs text-primary font-medium">{t.ticket_number}</span>
                      <span className={`status-badge text-[10px] ${priorityClass[t.priority]}`}>{t.priority}</span>
                    </div>
                    <div className="text-sm font-medium text-foreground mb-1 line-clamp-2">{t.issue}</div>
                    <div className="text-xs text-muted-foreground mb-2">{t.customer_name}</div>
                    {t.asset_name && <div className="text-xs text-muted-foreground mb-2">🔧 {t.asset_name}</div>}
                    <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
                      <span>{t.dispatcher_name}</span>
                      <SlaBadge ticket={t} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <TicketMap tickets={filtered} />
      )}
    </div>
  );
}
