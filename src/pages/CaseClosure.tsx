import { useState } from "react";
import { CheckCircle, Plus, Search, Calendar, Clock } from "lucide-react";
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

const closureTypes = ["Resolved", "Workaround", "Cannot Reproduce", "Duplicate", "Customer Withdrew", "No Fix Available"];

export default function CaseClosure() {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ ticket_id: "", closure_type: "Resolved", root_cause: "", resolution_summary: "", parts_used: "", labor_hours: "0", follow_up_required: false, follow_up_date: "", follow_up_notes: "" });

  const { data: closures = [] } = useQuery({
    queryKey: ["case-closures"],
    queryFn: async () => {
      const { data, error } = await supabase.from("case_closures").select("*").order("closed_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: tickets = [] } = useQuery({
    queryKey: ["tickets-for-closure"],
    queryFn: async () => {
      const { data, error } = await supabase.from("tickets").select("id, ticket_number, customer_name").order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      return data;
    },
  });

  const addClosure = useMutation({
    mutationFn: async () => {
      const ticket = tickets.find((t: any) => t.id === form.ticket_id);
      const { error } = await supabase.from("case_closures").insert({
        ticket_id: form.ticket_id,
        ticket_number: ticket?.ticket_number,
        customer_name: ticket?.customer_name || "Unknown",
        closure_type: form.closure_type,
        root_cause: form.root_cause || null,
        resolution_summary: form.resolution_summary || null,
        parts_used: form.parts_used || null,
        labor_hours: parseFloat(form.labor_hours) || 0,
        follow_up_required: form.follow_up_required,
        follow_up_date: form.follow_up_date || null,
        follow_up_notes: form.follow_up_notes || null,
        closed_by: user?.id,
      });
      if (error) throw error;
      // Also update ticket status to Resolved
      await supabase.from("tickets").update({ status: "Resolved", resolution_notes: form.resolution_summary, updated_at: new Date().toISOString() }).eq("id", form.ticket_id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["case-closures"] });
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      setAddOpen(false);
      setForm({ ticket_id: "", closure_type: "Resolved", root_cause: "", resolution_summary: "", parts_used: "", labor_hours: "0", follow_up_required: false, follow_up_date: "", follow_up_notes: "" });
      toast.success("Case closed successfully");
    },
    onError: (e) => toast.error(e.message),
  });

  const filtered = closures.filter((c: any) => !search || (c.customer_name || "").toLowerCase().includes(search.toLowerCase()) || (c.ticket_number || "").toLowerCase().includes(search.toLowerCase()));
  const followUpCount = closures.filter((c: any) => c.follow_up_required && !c.follow_up_date).length;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div><h1 className="page-title">Case Closure</h1><p className="page-subtitle">Close service tickets with root cause and resolution details</p></div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild><Button className="gap-2" size={isMobile ? "sm" : "default"}><Plus size={16} /> Close Case</Button></DialogTrigger>
          <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Close Service Case</DialogTitle></DialogHeader>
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
                  <Label>Closure Type</Label>
                  <Select value={form.closure_type} onValueChange={(v) => setForm({ ...form, closure_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{closureTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Labor Hours</Label><Input type="number" value={form.labor_hours} onChange={(e) => setForm({ ...form, labor_hours: e.target.value })} /></div>
              </div>
              <div className="space-y-1.5"><Label>Root Cause</Label><Textarea value={form.root_cause} onChange={(e) => setForm({ ...form, root_cause: e.target.value })} placeholder="What caused the issue?" rows={2} /></div>
              <div className="space-y-1.5"><Label>Resolution Summary</Label><Textarea value={form.resolution_summary} onChange={(e) => setForm({ ...form, resolution_summary: e.target.value })} placeholder="How was it resolved?" rows={2} /></div>
              <div className="space-y-1.5"><Label>Parts Used</Label><Input value={form.parts_used} onChange={(e) => setForm({ ...form, parts_used: e.target.value })} placeholder="List parts used" /></div>
              <div className="flex items-center gap-2">
                <Checkbox checked={form.follow_up_required} onCheckedChange={(c) => setForm({ ...form, follow_up_required: !!c })} />
                <Label className="text-sm">Follow-up required</Label>
              </div>
              {form.follow_up_required && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5"><Label>Follow-up Date</Label><Input type="date" value={form.follow_up_date} onChange={(e) => setForm({ ...form, follow_up_date: e.target.value })} /></div>
                  <div className="space-y-1.5"><Label>Follow-up Notes</Label><Input value={form.follow_up_notes} onChange={(e) => setForm({ ...form, follow_up_notes: e.target.value })} /></div>
                </div>
              )}
              <Button onClick={() => addClosure.mutate()} className="w-full" disabled={addClosure.isPending || !form.ticket_id}>{addClosure.isPending ? "Closing..." : "Close Case"}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Total Closed</div><div className="text-2xl font-bold text-foreground">{closures.length}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Pending Follow-ups</div><div className="text-2xl font-bold text-[hsl(var(--warning))]">{followUpCount}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Avg Labor Hours</div><div className="text-2xl font-bold text-foreground">{closures.length ? (closures.reduce((s: number, c: any) => s + Number(c.labor_hours || 0), 0) / closures.length).toFixed(1) : "—"}</div></div>
      </div>

      <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 mb-4 w-full sm:w-72">
        <Search size={14} className="text-muted-foreground" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search closures..." className="bg-transparent text-sm outline-none w-full placeholder:text-muted-foreground" />
      </div>

      <div className="bg-card rounded-lg border overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b bg-muted/50">
            <th className="text-left py-3 px-5 font-medium text-muted-foreground">Ticket</th>
            <th className="text-left py-3 px-5 font-medium text-muted-foreground">Customer</th>
            <th className="text-left py-3 px-5 font-medium text-muted-foreground">Type</th>
            <th className="text-left py-3 px-5 font-medium text-muted-foreground">Root Cause</th>
            <th className="text-left py-3 px-5 font-medium text-muted-foreground">Hours</th>
            <th className="text-left py-3 px-5 font-medium text-muted-foreground">Follow-up</th>
            <th className="text-left py-3 px-5 font-medium text-muted-foreground">Closed</th>
          </tr></thead>
          <tbody>
            {filtered.map((c: any) => (
              <tr key={c.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                <td className="py-3 px-5 font-mono text-primary text-xs">{c.ticket_number}</td>
                <td className="py-3 px-5 text-foreground">{c.customer_name}</td>
                <td className="py-3 px-5"><span className="status-badge status-resolved">{c.closure_type}</span></td>
                <td className="py-3 px-5 text-muted-foreground max-w-[200px] truncate">{c.root_cause || "—"}</td>
                <td className="py-3 px-5 text-muted-foreground">{c.labor_hours}h</td>
                <td className="py-3 px-5">{c.follow_up_required ? <span className="status-badge status-progress">Yes</span> : <span className="text-muted-foreground">—</span>}</td>
                <td className="py-3 px-5 text-muted-foreground text-xs">{format(new Date(c.closed_at), "MMM d, yyyy")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filtered.length === 0 && (
        <div className="bg-card rounded-lg border p-12 text-center mt-4">
          <CheckCircle size={40} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">No case closures yet.</p>
        </div>
      )}
    </div>
  );
}
