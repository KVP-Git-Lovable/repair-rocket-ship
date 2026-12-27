import { useState } from "react";
import { Package, Plus, Clock, CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";

const statusIcon: Record<string, React.ReactNode> = {
  pending: <Clock size={13} className="text-[hsl(var(--warning,45_93%_47%))]" />,
  approved: <CheckCircle size={13} className="text-[hsl(var(--success,142_76%_36%))]" />,
  rejected: <XCircle size={13} className="text-destructive" />,
  fulfilled: <Package size={13} className="text-primary" />,
};

const statusBadge: Record<string, string> = {
  pending: "status-progress",
  approved: "status-resolved",
  rejected: "status-critical",
  fulfilled: "status-open",
};

interface Props {
  ticketId: string;
  ticketNumber: string;
}

export default function TicketSpareRequest({ ticketId, ticketNumber }: Props) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ part_name: "", sku: "", quantity_requested: 1, notes: "" });

  const { data: dispatchers = [] } = useQuery({
    queryKey: ["dispatchers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("dispatchers").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const [selectedDispatcher, setSelectedDispatcher] = useState("");

  // Get requisitions related to this ticket (by matching notes containing ticket number)
  const { data: requisitions = [] } = useQuery({
    queryKey: ["ticket-requisitions", ticketId],
    queryFn: async () => {
      const { data, error } = await supabase.from("bag_requisitions").select("*").like("notes", `%${ticketNumber}%`).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!ticketNumber,
  });

  // Get parts used (logged from Bag Inventory) for this ticket
  const { data: usageLogs = [] } = useQuery({
    queryKey: ["ticket-usage-logs", ticketId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bag_usage_log")
        .select("*")
        .or(`ticket_id.eq.${ticketId},ticket_number.eq.${ticketNumber}`)
        .order("used_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!ticketId,
  });

  const createRequisition = useMutation({
    mutationFn: async () => {
      if (!selectedDispatcher) throw new Error("Select an engineer");
      const { error } = await supabase.from("bag_requisitions").insert({
        dispatcher_id: selectedDispatcher,
        part_name: form.part_name,
        sku: form.sku || null,
        quantity_requested: form.quantity_requested,
        notes: `Ticket: ${ticketNumber} | ${form.notes}`,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-requisitions", ticketId] });
      queryClient.invalidateQueries({ queryKey: ["bag-requisitions"] });
      setOpen(false);
      setForm({ part_name: "", sku: "", quantity_requested: 1, notes: "" });
      toast.success("Spare part requested");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="bg-card rounded-lg border p-5 mb-4">
      <div className="flex items-center justify-between border-b pb-2 mb-3">
        <h2 className="font-semibold text-sm text-foreground flex items-center gap-2">
          <Package size={14} /> Spare Parts Requests ({requisitions.length})
        </h2>
        <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="gap-1.5">
          <Plus size={14} /> Request Part
        </Button>
      </div>

      {requisitions.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">No spare part requests for this ticket.</p>
      ) : (
        <div className="space-y-2">
          {requisitions.map((r: any) => (
            <div key={r.id} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-1.5">{statusIcon[r.status]}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-foreground">{r.part_name}</span>
                  {r.sku && <span className="text-[10px] text-muted-foreground font-mono">{r.sku}</span>}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  Qty: {r.quantity_requested}{r.quantity_approved != null ? ` → Approved: ${r.quantity_approved}` : ""} · {format(new Date(r.created_at), "MMM d, yyyy")}
                </div>
              </div>
              <span className={`status-badge text-[10px] ${statusBadge[r.status] || "status-open"}`}>{r.status}</span>
            </div>
          ))}
        </div>
      )}

      <div className="mt-5 pt-3 border-t">
        <h3 className="font-semibold text-sm text-foreground flex items-center gap-2 mb-3">
          <Package size={14} /> Parts Used ({usageLogs.length})
        </h3>
        {usageLogs.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-3">No parts recorded as used for this ticket yet. Add a part from the Charges tab or from Bag Inventory.</p>
        ) : (
          <div className="space-y-2">
            {usageLogs.map((u: any) => (
              <div key={u.id} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                <CheckCircle size={13} className="text-[hsl(var(--success,142_76%_36%))]" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-foreground">{u.part_name}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Qty Used: {u.quantity_used}{u.customer_name ? ` · ${u.customer_name}` : ""} · {format(new Date(u.used_at), "MMM d, yyyy HH:mm")}
                  </div>
                </div>
                <span className="status-badge text-[10px] status-resolved">used</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Request Spare Part for {ticketNumber}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Part Name *</Label>
              <Input value={form.part_name} onChange={(e) => setForm({ ...form, part_name: e.target.value })} placeholder="e.g. Capacitor 25µF" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">SKU</Label>
                <Input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="Optional" />
              </div>
              <div>
                <Label className="text-xs">Quantity *</Label>
                <Input type="number" min={1} value={form.quantity_requested} onChange={(e) => setForm({ ...form, quantity_requested: parseInt(e.target.value) || 1 })} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Engineer *</Label>
              <Select value={selectedDispatcher} onValueChange={setSelectedDispatcher}>
                <SelectTrigger><SelectValue placeholder="Select engineer" /></SelectTrigger>
                <SelectContent>
                  {dispatchers.map((d: any) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Notes</Label>
              <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Reason or details..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => createRequisition.mutate()} disabled={!form.part_name || !selectedDispatcher || createRequisition.isPending}>
              {createRequisition.isPending ? "Requesting..." : "Submit Request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
