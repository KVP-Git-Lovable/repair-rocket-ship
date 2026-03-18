import { useState } from "react";
import { CalendarDays, List, Plus, ChevronLeft, ChevronRight, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, addMonths, subMonths, isSameDay, isSameMonth } from "date-fns";

const statusClass: Record<string, string> = {
  Scheduled: "status-open",
  "In Progress": "status-progress",
  Completed: "status-resolved",
  Missed: "status-critical",
  Cancelled: "status-critical",
};

const pmTypes = ["Quarterly", "Monthly", "Bi-Annual", "Annual", "Custom"];

export default function PreventiveMaintenance() {
  const queryClient = useQueryClient();
  const [view, setView] = useState<"calendar" | "list">("calendar");
  const [currentMonth, setCurrentMonth] = useState(new Date(2026, 2, 1));
  const [createOpen, setCreateOpen] = useState(false);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [form, setForm] = useState({ customer_id: "", asset_id: "", scheduled_date: "", scheduled_time: "09:00", dispatcher_id: "", pm_type: "Quarterly", notes: "" });

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);

  const { data: pmSchedules = [], isLoading } = useQuery({
    queryKey: ["pm-schedules"],
    queryFn: async () => {
      const { data, error } = await supabase.from("pm_schedules").select("*").order("scheduled_date");
      if (error) throw error;
      return data;
    },
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("customers").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: assets = [] } = useQuery({
    queryKey: ["customer-assets-for-pm", form.customer_id],
    queryFn: async () => {
      let q = supabase.from("customer_assets").select("id, asset_name, customer_name, site_address, category");
      if (form.customer_id) q = q.eq("customer_id", form.customer_id);
      const { data, error } = await q.order("asset_name");
      if (error) throw error;
      return data;
    },
  });

  const { data: dispatchers = [] } = useQuery({
    queryKey: ["dispatchers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("dispatchers").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: contracts = [] } = useQuery({
    queryKey: ["active-contracts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("contracts").select("*, contract_covered_assets(*)").eq("status", "Active");
      if (error) throw error;
      return data;
    },
  });

  const createPM = useMutation({
    mutationFn: async () => {
      const asset = assets.find((a: any) => a.id === form.asset_id);
      const customer = customers.find((c: any) => c.id === form.customer_id);
      const dispatcher = dispatchers.find((d: any) => d.id === form.dispatcher_id);
      const { error } = await supabase.from("pm_schedules").insert({
        customer_id: form.customer_id,
        asset_id: form.asset_id,
        customer_name: customer?.name || "",
        asset_name: asset?.asset_name || "",
        site_address: asset?.site_address || "",
        scheduled_date: form.scheduled_date,
        scheduled_time: form.scheduled_time,
        dispatcher_id: form.dispatcher_id || null,
        dispatcher_name: dispatcher?.name || null,
        pm_type: form.pm_type,
        notes: form.notes || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pm-schedules"] });
      setCreateOpen(false);
      setForm({ customer_id: "", asset_id: "", scheduled_date: "", scheduled_time: "09:00", dispatcher_id: "", pm_type: "Quarterly", notes: "" });
      toast.success("PM visit scheduled");
    },
    onError: (e) => toast.error(e.message),
  });

  const generateFromContracts = useMutation({
    mutationFn: async () => {
      const schedules: any[] = [];
      const freqMonths: Record<string, number> = { Monthly: 1, Quarterly: 3, "Bi-Annual": 6, Annual: 12 };
      for (const contract of contracts as any[]) {
        const freq = freqMonths[contract.pm_frequency] || 3;
        const coveredAssets = contract.contract_covered_assets || [];
        if (coveredAssets.length === 0) continue;
        let d = new Date(contract.start_date);
        const end = new Date(contract.end_date);
        while (d <= end) {
          for (const ca of coveredAssets) {
            schedules.push({
              contract_id: contract.id,
              customer_id: contract.customer_id,
              customer_name: contract.customer_name,
              asset_name: ca.asset_name,
              site_address: ca.site_address || "",
              scheduled_date: format(d, "yyyy-MM-dd"),
              scheduled_time: "09:00",
              pm_type: contract.pm_frequency || "Quarterly",
              notes: `Auto-generated from ${contract.contract_number}`,
            });
          }
          d = addMonths(d, freq);
        }
      }
      if (schedules.length === 0) throw new Error("No active contracts with covered assets found");
      const { error } = await supabase.from("pm_schedules").insert(schedules);
      if (error) throw error;
      return schedules.length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ["pm-schedules"] });
      setGenerateOpen(false);
      toast.success(`Generated ${count} PM visits from contracts`);
    },
    onError: (e) => toast.error(e.message),
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const updates: any = { status, updated_at: new Date().toISOString() };
      if (status === "Completed") updates.completed_date = format(new Date(), "yyyy-MM-dd");
      const { error } = await supabase.from("pm_schedules").update(updates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pm-schedules"] });
      toast.success("Status updated");
    },
  });

  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startPad = getDay(monthStart);

  const schedulesForDate = (date: Date) =>
    pmSchedules.filter((s: any) => isSameDay(new Date(s.scheduled_date), date));

  const monthSchedules = pmSchedules.filter((s: any) => isSameMonth(new Date(s.scheduled_date), currentMonth));

  const stats = {
    total: monthSchedules.length,
    scheduled: monthSchedules.filter((s: any) => s.status === "Scheduled").length,
    completed: monthSchedules.filter((s: any) => s.status === "Completed").length,
    missed: monthSchedules.filter((s: any) => s.status === "Missed").length,
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div>
          <h1 className="page-title">Preventive Maintenance</h1>
          <p className="page-subtitle">Plan and track scheduled service visits</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={async () => {
            try {
              toast.info("Generating PM tickets...");
              const { data, error } = await supabase.functions.invoke("generate-pm-tickets");
              if (error) throw error;
              queryClient.invalidateQueries({ queryKey: ["pm-schedules"] });
              toast.success(data?.message || "PM tickets generated");
            } catch (e: any) { toast.error(e.message); }
          }} className="gap-1.5">
            <CalendarDays size={14} /> Create PM Tickets
          </Button>
          <Button variant="outline" size="sm" onClick={() => setGenerateOpen(true)} className="gap-1.5">
            <RefreshCw size={14} /> Auto-Generate
          </Button>
          <Button size="sm" onClick={() => setCreateOpen(true)} className="gap-1.5">
            <Plus size={14} /> Schedule PM
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <div className="stat-card"><div className="text-2xl font-bold text-foreground">{stats.total}</div><div className="text-xs text-muted-foreground">This Month</div></div>
        <div className="stat-card"><div className="text-2xl font-bold text-[hsl(var(--info))]">{stats.scheduled}</div><div className="text-xs text-muted-foreground">Scheduled</div></div>
        <div className="stat-card"><div className="text-2xl font-bold text-[hsl(var(--success))]">{stats.completed}</div><div className="text-xs text-muted-foreground">Completed</div></div>
        <div className="stat-card"><div className="text-2xl font-bold text-destructive">{stats.missed}</div><div className="text-xs text-muted-foreground">Missed</div></div>
      </div>

      {/* View toggle + month nav */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex bg-muted rounded-lg p-1 gap-0.5">
          <button onClick={() => setView("calendar")} className={`px-3 py-1.5 text-sm rounded-md transition-colors ${view === "calendar" ? "bg-card text-foreground font-medium shadow-sm" : "text-muted-foreground"}`}>
            <CalendarDays size={14} className="inline mr-1.5" />Calendar
          </button>
          <button onClick={() => setView("list")} className={`px-3 py-1.5 text-sm rounded-md transition-colors ${view === "list" ? "bg-card text-foreground font-medium shadow-sm" : "text-muted-foreground"}`}>
            <List size={14} className="inline mr-1.5" />List
          </button>
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
            <ChevronLeft size={16} />
          </Button>
          <span className="text-sm font-medium text-foreground min-w-[120px] text-center">{format(currentMonth, "MMMM yyyy")}</span>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-card rounded-lg border p-12 text-center"><Loader2 className="animate-spin mx-auto text-muted-foreground" /></div>
      ) : view === "calendar" ? (
        <div className="bg-card rounded-lg border overflow-hidden">
          <div className="grid grid-cols-7 border-b">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="text-xs font-medium text-muted-foreground text-center py-2 border-r last:border-0">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {Array.from({ length: startPad }).map((_, i) => (
              <div key={`pad-${i}`} className="min-h-[80px] border-r border-b bg-muted/30" />
            ))}
            {days.map((day) => {
              const daySchedules = schedulesForDate(day);
              const isToday = isSameDay(day, new Date(2026, 2, 18));
              return (
                <div
                  key={day.toISOString()}
                  className={`min-h-[80px] border-r border-b p-1 cursor-pointer hover:bg-muted/30 transition-colors ${isToday ? "bg-primary/5" : ""}`}
                  onClick={() => { setSelectedDate(day); setForm((f) => ({ ...f, scheduled_date: format(day, "yyyy-MM-dd") })); setCreateOpen(true); }}
                >
                  <div className={`text-xs font-medium mb-1 ${isToday ? "text-primary" : "text-muted-foreground"}`}>{format(day, "d")}</div>
                  <div className="space-y-0.5">
                    {daySchedules.slice(0, 3).map((s: any) => (
                      <div key={s.id} className={`text-[10px] px-1 py-0.5 rounded truncate ${statusClass[s.status] || "status-open"}`} title={`${s.asset_name} - ${s.customer_name}`}>
                        {s.asset_name}
                      </div>
                    ))}
                    {daySchedules.length > 3 && <div className="text-[10px] text-muted-foreground px-1">+{daySchedules.length - 3} more</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-card rounded-lg border divide-y">
          {monthSchedules.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">No PM visits scheduled this month</div>
          ) : (
            monthSchedules.map((pm: any) => (
              <div key={pm.id} className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-sm text-foreground">{pm.asset_name}</span>
                    <span className={`status-badge text-[10px] ${statusClass[pm.status]}`}>{pm.status}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">{pm.customer_name} · {pm.site_address || "—"}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{pm.scheduled_date} at {pm.scheduled_time} · {pm.pm_type} · {pm.dispatcher_name || "Unassigned"}</div>
                </div>
                <Select value={pm.status} onValueChange={(v) => updateStatus.mutate({ id: pm.id, status: v })}>
                  <SelectTrigger className="w-[130px] h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["Scheduled", "In Progress", "Completed", "Missed", "Cancelled"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            ))
          )}
        </div>
      )}

      {/* Create PM Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Schedule PM Visit</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Customer</Label>
              <Select value={form.customer_id} onValueChange={(v) => setForm({ ...form, customer_id: v, asset_id: "" })}>
                <SelectTrigger><SelectValue placeholder="Select customer" /></SelectTrigger>
                <SelectContent>{customers.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Asset</Label>
              <Select value={form.asset_id} onValueChange={(v) => setForm({ ...form, asset_id: v })}>
                <SelectTrigger><SelectValue placeholder="Select asset" /></SelectTrigger>
                <SelectContent>{assets.map((a: any) => <SelectItem key={a.id} value={a.id}>{a.asset_name} — {a.category}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Date</Label>
                <Input type="date" value={form.scheduled_date} onChange={(e) => setForm({ ...form, scheduled_date: e.target.value })} />
              </div>
              <div>
                <Label className="text-xs">Time</Label>
                <Input type="time" value={form.scheduled_time} onChange={(e) => setForm({ ...form, scheduled_time: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">PM Type</Label>
                <Select value={form.pm_type} onValueChange={(v) => setForm({ ...form, pm_type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{pmTypes.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Assign Engineer</Label>
                <Select value={form.dispatcher_id} onValueChange={(v) => setForm({ ...form, dispatcher_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Optional" /></SelectTrigger>
                  <SelectContent>{dispatchers.map((d: any) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label className="text-xs">Notes</Label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} placeholder="Optional notes..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={() => createPM.mutate()} disabled={!form.customer_id || !form.asset_id || !form.scheduled_date || createPM.isPending}>
              {createPM.isPending ? "Scheduling..." : "Schedule"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Auto-Generate Dialog */}
      <Dialog open={generateOpen} onOpenChange={setGenerateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Auto-Generate PM Schedules</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            This will create PM visit schedules for all active service contracts based on their PM frequency and covered assets.
          </p>
          <p className="text-xs text-muted-foreground">Found {contracts.length} active contract(s).</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGenerateOpen(false)}>Cancel</Button>
            <Button onClick={() => generateFromContracts.mutate()} disabled={generateFromContracts.isPending}>
              {generateFromContracts.isPending ? "Generating..." : "Generate Schedules"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
