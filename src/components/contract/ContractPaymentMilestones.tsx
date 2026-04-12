import { useState } from "react";
import { Calendar, DollarSign, CheckCircle2, Clock, AlertTriangle, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Props {
  contractId: string;
  billingFrequency?: string;
  serviceValue?: number;
  startDate?: string;
  endDate?: string;
  readOnly?: boolean;
}

const statusColors: Record<string, string> = {
  Pending: "bg-muted text-muted-foreground",
  Invoiced: "bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30",
  Paid: "bg-[hsl(var(--success))]/10 text-[hsl(var(--success))] border-[hsl(var(--success))]/30",
  Overdue: "bg-destructive/10 text-destructive border-destructive/30",
};

export default function ContractPaymentMilestones({ contractId, billingFrequency, serviceValue, startDate, endDate, readOnly }: Props) {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<any>({});

  const { data: milestones = [], isLoading } = useQuery({
    queryKey: ["payment-milestones", contractId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payment_milestones")
        .select("*")
        .eq("contract_id", contractId)
        .order("due_date");
      if (error) throw error;
      return data;
    },
  });

  const generateMutation = useMutation({
    mutationFn: async () => {
      if (!startDate || !endDate || !serviceValue || !billingFrequency) throw new Error("Missing contract details");

      // Delete existing milestones first
      await supabase.from("payment_milestones").delete().eq("contract_id", contractId);

      const start = new Date(startDate);
      const end = new Date(endDate);
      const monthsMap: Record<string, number> = { Monthly: 1, Quarterly: 3, "Half-Yearly": 6, Annual: 12, "One-Time": 0 };
      const interval = monthsMap[billingFrequency] || 3;

      const records: any[] = [];
      if (interval === 0) {
        // One-time
        records.push({
          contract_id: contractId,
          milestone_number: 1,
          due_date: startDate,
          amount: serviceValue,
          status: "Pending",
        });
      } else {
        let current = new Date(start);
        let num = 1;
        while (current <= end) {
          records.push({
            contract_id: contractId,
            milestone_number: num,
            due_date: current.toISOString().split("T")[0],
            amount: serviceValue,
            status: "Pending",
          });
          num++;
          current.setMonth(current.getMonth() + interval);
        }
      }

      const { error } = await supabase.from("payment_milestones").insert(records);
      if (error) throw error;
      return records.length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ["payment-milestones", contractId] });
      toast.success(`Generated ${count} payment milestones`);
    },
    onError: (e) => toast.error(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: any }) => {
      const { error } = await supabase.from("payment_milestones").update({ ...updates, updated_at: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payment-milestones", contractId] });
      setEditingId(null);
      toast.success("Milestone updated");
    },
    onError: (e) => toast.error(e.message),
  });

  const totalAmount = milestones.reduce((s: number, m: any) => s + Number(m.amount || 0), 0);
  const paidAmount = milestones.reduce((s: number, m: any) => s + Number(m.paid_amount || 0), 0);
  const pendingCount = milestones.filter((m: any) => m.status === "Pending" || m.status === "Overdue").length;

  const startEditing = (m: any) => {
    setEditingId(m.id);
    setEditData({ due_date: m.due_date || "", amount: m.amount || 0, status: m.status, invoice_number: m.invoice_number || "", paid_date: m.paid_date || "", paid_amount: m.paid_amount || 0, notes: m.notes || "" });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm text-foreground">Payment Milestones ({milestones.length})</h3>
        {!readOnly && (
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-xs"
            onClick={() => generateMutation.mutate()}
            disabled={generateMutation.isPending || !serviceValue}
          >
            <Calendar size={12} /> {milestones.length > 0 ? "Regenerate" : "Generate"} Milestones
          </Button>
        )}
      </div>

      {/* Summary bar */}
      {milestones.length > 0 && (
        <div className="flex flex-wrap gap-4 text-xs">
          <span className="flex items-center gap-1"><DollarSign size={12} /> Total: <strong>₹{totalAmount.toLocaleString()}</strong></span>
          <span className="flex items-center gap-1 text-[hsl(var(--success))]"><CheckCircle2 size={12} /> Collected: <strong>₹{paidAmount.toLocaleString()}</strong></span>
          <span className="flex items-center gap-1 text-muted-foreground"><Clock size={12} /> Pending: <strong>{pendingCount}</strong></span>
          {totalAmount > 0 && (
            <span className="flex items-center gap-1"><AlertTriangle size={12} /> Outstanding: <strong>₹{(totalAmount - paidAmount).toLocaleString()}</strong></span>
          )}
        </div>
      )}

      {isLoading ? (
        <p className="text-sm text-muted-foreground text-center py-4">Loading...</p>
      ) : milestones.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">
          No payment milestones. {!readOnly && "Click 'Generate Milestones' to create based on billing frequency."}
        </p>
      ) : (
        <div className="space-y-2">
          {milestones.map((m: any) => (
            <div key={m.id} className="p-3 bg-muted/50 rounded-lg">
              {editingId === m.id ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Due Date</Label>
                      <Input type="date" className="h-7 text-xs" value={editData.due_date || ""} onChange={(e) => setEditData({ ...editData, due_date: e.target.value })} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Amount (₹)</Label>
                      <Input type="number" className="h-7 text-xs" value={editData.amount || 0} onChange={(e) => setEditData({ ...editData, amount: parseFloat(e.target.value) || 0 })} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Status</Label>
                      <Select value={editData.status} onValueChange={(v) => setEditData({ ...editData, status: v })}>
                        <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {["Pending", "Invoiced", "Paid", "Overdue"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Invoice #</Label>
                      <Input className="h-7 text-xs" value={editData.invoice_number} onChange={(e) => setEditData({ ...editData, invoice_number: e.target.value })} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Paid Amount</Label>
                      <Input type="number" className="h-7 text-xs" value={editData.paid_amount} onChange={(e) => setEditData({ ...editData, paid_amount: parseFloat(e.target.value) || 0 })} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Paid Date</Label>
                      <Input type="date" className="h-7 text-xs" value={editData.paid_date} onChange={(e) => setEditData({ ...editData, paid_date: e.target.value })} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Notes</Label>
                      <Input className="h-7 text-xs" value={editData.notes} onChange={(e) => setEditData({ ...editData, notes: e.target.value })} />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" className="h-7 text-xs" onClick={() => updateMutation.mutate({ id: m.id, updates: editData })} disabled={updateMutation.isPending}>Save</Button>
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setEditingId(null)}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3" onClick={() => !readOnly && startEditing(m)} role={readOnly ? undefined : "button"}>
                  <span className="text-xs text-muted-foreground font-mono w-6">#{m.milestone_number}</span>
                  <span className="text-xs text-foreground w-24">{new Date(m.due_date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</span>
                  <span className="text-xs font-medium text-foreground w-24">₹{Number(m.amount).toLocaleString()}</span>
                  <Badge variant="outline" className={`text-[10px] ${statusColors[m.status] || ""}`}>{m.status}</Badge>
                  {m.invoice_number && <span className="text-[10px] text-muted-foreground flex items-center gap-1"><FileText size={10} />{m.invoice_number}</span>}
                  {m.paid_amount > 0 && <span className="text-[10px] text-[hsl(var(--success))]">Paid: ₹{Number(m.paid_amount).toLocaleString()}</span>}
                  <span className="flex-1" />
                  {m.notes && <span className="text-[10px] text-muted-foreground truncate max-w-[120px]">{m.notes}</span>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
