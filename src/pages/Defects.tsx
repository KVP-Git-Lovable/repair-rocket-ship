import { useState } from "react";
import { AlertTriangle, Plus, Search, Bug } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { format } from "date-fns";

const defectTypes = ["Design", "Manufacturing", "Material", "Software", "Installation", "Wear & Tear"];
const severities = ["Critical", "High", "Medium", "Low"];
const statuses = ["Reported", "Under Investigation", "Root Cause Found", "Fix in Progress", "Fixed", "Closed"];
const statusBadge: Record<string, string> = { Reported: "status-open", "Under Investigation": "status-progress", "Root Cause Found": "status-progress", "Fix in Progress": "status-progress", Fixed: "status-resolved", Closed: "status-resolved" };

export default function Defects() {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [form, setForm] = useState({ ticket_id: "", title: "", description: "", asset_name: "", defect_type: "Design", severity: "Medium", assigned_to: "" });

  const { data: defects = [] } = useQuery({
    queryKey: ["defect-reports"],
    queryFn: async () => {
      const { data, error } = await supabase.from("defect_reports").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: tickets = [] } = useQuery({
    queryKey: ["tickets-for-defects"],
    queryFn: async () => {
      const { data, error } = await supabase.from("tickets").select("id, ticket_number, customer_name, asset_name").order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      return data;
    },
  });

  const addDefect = useMutation({
    mutationFn: async () => {
      const ticket = tickets.find((t: any) => t.id === form.ticket_id);
      const { error } = await supabase.from("defect_reports").insert({
        ticket_id: form.ticket_id || null,
        ticket_number: ticket?.ticket_number || null,
        title: form.title,
        description: form.description || null,
        asset_name: form.asset_name || ticket?.asset_name || null,
        defect_type: form.defect_type,
        severity: form.severity,
        assigned_to: form.assigned_to || null,
        reported_by: user?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["defect-reports"] });
      setAddOpen(false);
      setForm({ ticket_id: "", title: "", description: "", asset_name: "", defect_type: "Design", severity: "Medium", assigned_to: "" });
      toast.success("Defect reported");
    },
    onError: (e) => toast.error(e.message),
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("defect_reports").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["defect-reports"] }); toast.success("Status updated"); },
    onError: (e) => toast.error(e.message),
  });

  const filtered = defects.filter((d: any) => {
    const matchSearch = !search || d.title.toLowerCase().includes(search.toLowerCase()) || (d.ticket_number || "").toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === "All" || d.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const openCount = defects.filter((d: any) => !["Fixed", "Closed"].includes(d.status)).length;
  const criticalCount = defects.filter((d: any) => d.severity === "Critical" && !["Fixed", "Closed"].includes(d.status)).length;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div><h1 className="page-title">Defects & R&D</h1><p className="page-subtitle">Report and track product defects from service tickets</p></div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild><Button className="gap-2" size={isMobile ? "sm" : "default"}><Plus size={16} /> Report Defect</Button></DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader><DialogTitle>Report Defect</DialogTitle></DialogHeader>
            <div className="space-y-3 pt-2">
              <div className="space-y-1.5"><Label>Title *</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Defect title" /></div>
              <div className="space-y-1.5">
                <Label>Linked Ticket</Label>
                <Select value={form.ticket_id} onValueChange={(v) => setForm({ ...form, ticket_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Optional - link to ticket" /></SelectTrigger>
                  <SelectContent>{tickets.map((t: any) => <SelectItem key={t.id} value={t.id}>{t.ticket_number} — {t.customer_name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Defect Type</Label>
                  <Select value={form.defect_type} onValueChange={(v) => setForm({ ...form, defect_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{defectTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Severity</Label>
                  <Select value={form.severity} onValueChange={(v) => setForm({ ...form, severity: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{severities.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5"><Label>Asset / Equipment</Label><Input value={form.asset_name} onChange={(e) => setForm({ ...form, asset_name: e.target.value })} placeholder="Affected asset" /></div>
              <div className="space-y-1.5"><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe the defect..." rows={3} /></div>
              <div className="space-y-1.5"><Label>Assign To (R&D)</Label><Input value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} placeholder="R&D engineer name" /></div>
              <Button onClick={() => addDefect.mutate()} className="w-full" disabled={addDefect.isPending || !form.title}>{addDefect.isPending ? "Reporting..." : "Report Defect"}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Total Defects</div><div className="text-2xl font-bold text-foreground">{defects.length}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Open</div><div className="text-2xl font-bold text-[hsl(var(--warning))]">{openCount}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Critical Open</div><div className="text-2xl font-bold text-destructive">{criticalCount}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Fixed</div><div className="text-2xl font-bold text-[hsl(var(--success))]">{defects.filter((d: any) => d.status === "Fixed" || d.status === "Closed").length}</div></div>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
        <div className="flex bg-muted rounded-lg p-1 gap-0.5 overflow-x-auto">
          {["All", ...statuses].map(s => (
            <button key={s} onClick={() => setFilterStatus(s)} className={`px-3 py-1.5 text-sm rounded-md transition-colors whitespace-nowrap ${filterStatus === s ? "bg-card text-foreground font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{s}</button>
          ))}
        </div>
        <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 sm:ml-auto w-full sm:w-auto">
          <Search size={14} className="text-muted-foreground" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search defects..." className="bg-transparent text-sm outline-none w-full sm:w-40 placeholder:text-muted-foreground" />
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((d: any) => (
          <div key={d.id} className="bg-card rounded-lg border p-4">
            <div className="flex items-start justify-between mb-2">
              <div>
                <div className="font-medium text-foreground">{d.title}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{d.ticket_number && <span className="font-mono text-primary mr-2">{d.ticket_number}</span>}{d.asset_name && <span>{d.asset_name} · </span>}{d.defect_type} · {format(new Date(d.created_at), "MMM d, yyyy")}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`status-badge ${d.severity === "Critical" ? "status-critical" : d.severity === "High" ? "status-critical" : "status-progress"}`}>{d.severity}</span>
                <Select value={d.status} onValueChange={(v) => updateStatus.mutate({ id: d.id, status: v })}>
                  <SelectTrigger className="h-7 text-xs w-auto"><SelectValue /></SelectTrigger>
                  <SelectContent>{statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            {d.description && <p className="text-sm text-muted-foreground">{d.description}</p>}
            {d.assigned_to && <div className="text-xs text-muted-foreground mt-2">Assigned to: <span className="font-medium text-foreground">{d.assigned_to}</span></div>}
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="bg-card rounded-lg border p-12 text-center">
            <Bug size={40} className="text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No defects reported yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
