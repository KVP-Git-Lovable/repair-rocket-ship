import { useState } from "react";
import { Layers, Plus, Search, Video, Phone, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { format } from "date-fns";

const levels = ["L1", "L2", "L3"];
const escStatuses = ["Open", "In Progress", "Resolved", "Closed"];
const statusBadge: Record<string, string> = { Open: "status-open", "In Progress": "status-progress", Resolved: "status-resolved", Closed: "status-resolved" };

export default function Escalation() {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filterLevel, setFilterLevel] = useState("All");
  const [form, setForm] = useState({ ticket_id: "", escalation_level: "L1", reason: "", description: "", escalated_to: "", schedule_video: false, video_call_scheduled_at: "" });

  const { data: escalations = [] } = useQuery({
    queryKey: ["escalations"],
    queryFn: async () => {
      const { data, error } = await supabase.from("escalations").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: tickets = [] } = useQuery({
    queryKey: ["tickets-for-escalation"],
    queryFn: async () => {
      const { data, error } = await supabase.from("tickets").select("id, ticket_number, customer_name").order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      return data;
    },
  });

  const addEscalation = useMutation({
    mutationFn: async () => {
      const ticket = tickets.find((t: any) => t.id === form.ticket_id);
      const { error } = await supabase.from("escalations").insert({
        ticket_id: form.ticket_id,
        ticket_number: ticket?.ticket_number,
        customer_name: ticket?.customer_name || "Unknown",
        escalation_level: form.escalation_level,
        reason: form.reason,
        description: form.description || null,
        escalated_to: form.escalated_to || null,
        escalated_by: user?.id,
        video_call_scheduled_at: form.schedule_video && form.video_call_scheduled_at ? form.video_call_scheduled_at : null,
      });
      if (error) throw error;
      // Update ticket status
      await supabase.from("tickets").update({ status: "Escalated", updated_at: new Date().toISOString() }).eq("id", form.ticket_id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["escalations"] });
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      setAddOpen(false);
      setForm({ ticket_id: "", escalation_level: "L1", reason: "", description: "", escalated_to: "", schedule_video: false, video_call_scheduled_at: "" });
      toast.success("Ticket escalated");
    },
    onError: (e) => toast.error(e.message),
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("escalations").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["escalations"] }); toast.success("Updated"); },
    onError: (e) => toast.error(e.message),
  });

  const filtered = escalations.filter((e: any) => {
    const matchSearch = !search || (e.customer_name || "").toLowerCase().includes(search.toLowerCase()) || (e.ticket_number || "").toLowerCase().includes(search.toLowerCase());
    const matchLevel = filterLevel === "All" || e.escalation_level === filterLevel;
    return matchSearch && matchLevel;
  });

  const openCount = escalations.filter((e: any) => e.status === "Open" || e.status === "In Progress").length;
  const videoScheduled = escalations.filter((e: any) => e.video_call_scheduled_at && !e.video_call_completed).length;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div><h1 className="page-title">L1/L2 Escalation & Expert Video Call</h1><p className="page-subtitle">Escalate tickets and schedule expert video consultations</p></div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild><Button className="gap-2" size={isMobile ? "sm" : "default"}><Plus size={16} /> Escalate</Button></DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader><DialogTitle>Escalate Ticket</DialogTitle></DialogHeader>
            <div className="space-y-3 pt-2">
              <div className="space-y-1.5">
                <Label>Service Ticket *</Label>
                <Select value={form.ticket_id} onValueChange={(v) => setForm({ ...form, ticket_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select ticket" /></SelectTrigger>
                  <SelectContent>{tickets.map((t: any) => <SelectItem key={t.id} value={t.id}>{t.ticket_number} — {t.customer_name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Escalation Level</Label>
                  <Select value={form.escalation_level} onValueChange={(v) => setForm({ ...form, escalation_level: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{levels.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Escalate To</Label><Input value={form.escalated_to} onChange={(e) => setForm({ ...form, escalated_to: e.target.value })} placeholder="Expert / Team name" /></div>
              </div>
              <div className="space-y-1.5"><Label>Reason *</Label><Input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Why is this being escalated?" /></div>
              <div className="space-y-1.5"><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Additional context..." rows={2} /></div>
              <div className="flex items-center gap-2">
                <Checkbox checked={form.schedule_video} onCheckedChange={(c) => setForm({ ...form, schedule_video: !!c })} />
                <Label className="text-sm flex items-center gap-1.5"><Video size={14} /> Schedule Expert Video Call</Label>
              </div>
              {form.schedule_video && (
                <div className="space-y-1.5"><Label>Video Call Date/Time</Label><Input type="datetime-local" value={form.video_call_scheduled_at} onChange={(e) => setForm({ ...form, video_call_scheduled_at: e.target.value })} /></div>
              )}
              <Button onClick={() => addEscalation.mutate()} className="w-full" disabled={addEscalation.isPending || !form.ticket_id || !form.reason}>{addEscalation.isPending ? "Escalating..." : "Escalate Ticket"}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Total Escalations</div><div className="text-2xl font-bold text-foreground">{escalations.length}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Active</div><div className="text-2xl font-bold text-[hsl(var(--warning))]">{openCount}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Video Calls Pending</div><div className="text-2xl font-bold text-primary">{videoScheduled}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Resolved</div><div className="text-2xl font-bold text-[hsl(var(--success))]">{escalations.filter((e: any) => e.status === "Resolved" || e.status === "Closed").length}</div></div>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
        <div className="flex bg-muted rounded-lg p-1 gap-0.5">
          {["All", ...levels].map(l => (
            <button key={l} onClick={() => setFilterLevel(l)} className={`px-3 py-1.5 text-sm rounded-md transition-colors whitespace-nowrap ${filterLevel === l ? "bg-card text-foreground font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{l}</button>
          ))}
        </div>
        <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 sm:ml-auto w-full sm:w-auto">
          <Search size={14} className="text-muted-foreground" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." className="bg-transparent text-sm outline-none w-full sm:w-40 placeholder:text-muted-foreground" />
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((e: any) => (
          <div key={e.id} className="bg-card rounded-lg border p-4">
            <div className="flex items-start justify-between mb-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-xs font-bold ${e.escalation_level === "L1" ? "bg-[hsl(var(--warning))]/15 text-[hsl(var(--warning))]" : e.escalation_level === "L2" ? "bg-destructive/15 text-destructive" : "bg-primary/15 text-primary"}`}>{e.escalation_level}</span>
                  <span className="font-medium text-foreground">{e.reason}</span>
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  <span className="font-mono text-primary mr-2">{e.ticket_number}</span>
                  {e.customer_name} · {e.escalated_to && <span>→ {e.escalated_to} · </span>}{format(new Date(e.created_at), "MMM d, yyyy")}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {e.video_call_scheduled_at && !e.video_call_completed && (
                  <span className="flex items-center gap-1 text-xs text-primary"><Video size={12} /> {format(new Date(e.video_call_scheduled_at), "MMM d, HH:mm")}</span>
                )}
                <Select value={e.status} onValueChange={(v) => updateStatus.mutate({ id: e.id, status: v })}>
                  <SelectTrigger className="h-7 text-xs w-auto"><SelectValue /></SelectTrigger>
                  <SelectContent>{escStatuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            {e.description && <p className="text-sm text-muted-foreground">{e.description}</p>}
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="bg-card rounded-lg border p-12 text-center">
            <Layers size={40} className="text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No escalations yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
