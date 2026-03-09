import { useState } from "react";
import { Plus, Search, DollarSign, CheckCircle, Clock, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const expenseStatusBadge: Record<string, string> = { Pending: "status-progress", Approved: "status-resolved", Rejected: "status-critical" };
const categories = ["Travel", "Food", "Parts", "Accommodation", "Communication", "Tools", "Other"];

export default function Expenses() {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");
  const [newExp, setNewExp] = useState({ dispatcher_id: "", category: "Travel", description: "", amount: 0, ticket_number: "" });

  const { data: expenses = [], isLoading } = useQuery({
    queryKey: ["expenses"],
    queryFn: async () => {
      const { data, error } = await supabase.from("expenses").select("*").order("created_at", { ascending: false });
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

  const createExpense = useMutation({
    mutationFn: async () => {
      const disp = dispatchers.find((d: any) => d.id === newExp.dispatcher_id) as any;
      const { error } = await supabase.from("expenses").insert({
        dispatcher_id: newExp.dispatcher_id, dispatcher_name: disp?.name || "",
        category: newExp.category, description: newExp.description, amount: newExp.amount,
        ticket_number: newExp.ticket_number,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      setDialogOpen(false);
      setNewExp({ dispatcher_id: "", category: "Travel", description: "", amount: 0, ticket_number: "" });
      toast.success("Expense submitted");
    },
    onError: (e) => toast.error(e.message),
  });

  const updateExpenseStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const update: any = { status };
      if (status === "Approved") { update.approved_by = user?.id; update.approved_at = new Date().toISOString(); }
      const { error } = await supabase.from("expenses").update(update).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["expenses"] }); toast.success("Expense updated"); },
  });

  const filtered = expenses.filter((e: any) => filterStatus === "all" || e.status === filterStatus);
  const totalPending = expenses.filter((e: any) => e.status === "Pending").reduce((s: number, e: any) => s + Number(e.amount), 0);
  const totalApproved = expenses.filter((e: any) => e.status === "Approved").reduce((s: number, e: any) => s + Number(e.amount), 0);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div><h1 className="page-title">Expenses</h1><p className="page-subtitle">Track and approve field engineer expenses</p></div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild><Button className="gap-2" size={isMobile ? "sm" : "default"}><Plus size={16} /> {!isMobile && "Submit Expense"}</Button></DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader><DialogTitle>Submit Expense</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>Engineer *</Label>
                <Select value={newExp.dispatcher_id} onValueChange={(v) => setNewExp({ ...newExp, dispatcher_id: v })}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{dispatchers.map((d: any) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent></Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Category</Label><Select value={newExp.category} onValueChange={(v) => setNewExp({ ...newExp, category: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
                <div className="space-y-2"><Label>Amount (₹) *</Label><Input type="number" value={newExp.amount} onChange={(e) => setNewExp({ ...newExp, amount: parseFloat(e.target.value) || 0 })} /></div>
              </div>
              <div className="space-y-2"><Label>Description *</Label><Input value={newExp.description} onChange={(e) => setNewExp({ ...newExp, description: e.target.value })} /></div>
              <div className="space-y-2"><Label>Ticket #</Label><Input value={newExp.ticket_number} onChange={(e) => setNewExp({ ...newExp, ticket_number: e.target.value })} placeholder="TKT-XXXX" /></div>
              <Button onClick={() => createExpense.mutate()} className="w-full" disabled={!newExp.dispatcher_id || !newExp.description || !newExp.amount || createExpense.isPending}>Submit Expense</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Pending Approval</div><div className="text-2xl font-bold text-[hsl(var(--warning))]">₹{totalPending.toLocaleString()}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Approved</div><div className="text-2xl font-bold text-[hsl(var(--success))]">₹{totalApproved.toLocaleString()}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Total Claims</div><div className="text-2xl font-bold">{expenses.length}</div></div>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
        <div className="flex bg-muted rounded-lg p-1 gap-0.5">
          {["all", "Pending", "Approved", "Rejected"].map((s) => (
            <button key={s} onClick={() => setFilterStatus(s)} className={`px-3 py-1.5 text-sm rounded-md transition-colors whitespace-nowrap ${filterStatus === s ? "bg-card text-foreground font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{s === "all" ? "All" : s}</button>
          ))}
        </div>
      </div>

      {isLoading ? <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading...</div> : (
        <div className="space-y-3">
          {filtered.map((exp: any) => (
            <div key={exp.id} className="bg-card rounded-lg border p-4 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-sm text-foreground">{exp.description}</span>
                  <span className={`status-badge text-[10px] ${expenseStatusBadge[exp.status]}`}>{exp.status}</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span>{exp.dispatcher_name}</span>
                  <span className="status-badge status-open text-[10px]">{exp.category}</span>
                  {exp.ticket_number && <span className="font-mono text-primary">{exp.ticket_number}</span>}
                  <span>{new Date(exp.created_at).toLocaleDateString()}</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-lg font-bold text-foreground whitespace-nowrap">₹{Number(exp.amount).toLocaleString()}</span>
                {exp.status === "Pending" && (
                  <div className="flex gap-1">
                    <Button size="sm" className="h-7 text-xs gap-1" onClick={() => updateExpenseStatus.mutate({ id: exp.id, status: "Approved" })}><CheckCircle size={12} /> Approve</Button>
                    <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => updateExpenseStatus.mutate({ id: exp.id, status: "Rejected" })}><XCircle size={12} /></Button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}