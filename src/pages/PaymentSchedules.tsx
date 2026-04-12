import { useState, useMemo } from "react";
import { DollarSign, CheckCircle2, Clock, AlertTriangle, Calendar, FileText, Search } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";

const statusColors: Record<string, string> = {
  Pending: "bg-muted text-muted-foreground",
  Invoiced: "bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30",
  Paid: "bg-[hsl(var(--success))]/10 text-[hsl(var(--success))] border-[hsl(var(--success))]/30",
  Overdue: "bg-destructive/10 text-destructive border-destructive/30",
};

export default function PaymentSchedules() {
  const navigate = useNavigate();
  const [filterStatus, setFilterStatus] = useState("all");
  const [search, setSearch] = useState("");

  const { data: milestones = [], isLoading } = useQuery({
    queryKey: ["all-payment-milestones"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payment_milestones")
        .select("*, contracts(contract_number, customer_name, id)")
        .order("due_date");
      if (error) throw error;
      return data;
    },
  });

  const filtered = useMemo(() => milestones.filter((m: any) => {
    const matchStatus = filterStatus === "all" || m.status === filterStatus;
    const contract = m.contracts as any;
    const matchSearch = !search || 
      contract?.customer_name?.toLowerCase().includes(search.toLowerCase()) ||
      contract?.contract_number?.toLowerCase().includes(search.toLowerCase()) ||
      (m.invoice_number || "").toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  }), [milestones, filterStatus, search]);

  const totalAmount = milestones.reduce((s: number, m: any) => s + Number(m.amount || 0), 0);
  const paidAmount = milestones.reduce((s: number, m: any) => s + Number(m.paid_amount || 0), 0);
  const pendingCount = milestones.filter((m: any) => m.status === "Pending").length;
  const overdueCount = milestones.filter((m: any) => m.status === "Overdue").length;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Payment Schedules</h1>
        <p className="page-subtitle">Track billing milestones and collections across all service contracts</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="stat-card">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><DollarSign size={12} /> Total Billed</div>
          <div className="text-2xl font-bold text-foreground">₹{(totalAmount / 100000).toFixed(1)}L</div>
        </div>
        <div className="stat-card">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><CheckCircle2 size={12} /> Collected</div>
          <div className="text-2xl font-bold text-[hsl(var(--success))]">₹{(paidAmount / 100000).toFixed(1)}L</div>
        </div>
        <div className="stat-card">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><Clock size={12} /> Pending</div>
          <div className="text-2xl font-bold text-foreground">{pendingCount}</div>
        </div>
        <div className="stat-card">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><AlertTriangle size={12} /> Overdue</div>
          <div className="text-2xl font-bold text-destructive">{overdueCount}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
        <div className="flex bg-muted rounded-lg p-1 gap-0.5">
          {["all", "Pending", "Invoiced", "Paid", "Overdue"].map((s) => (
            <button key={s} onClick={() => setFilterStatus(s)} className={`px-3 py-1.5 text-sm rounded-md transition-colors whitespace-nowrap ${filterStatus === s ? "bg-card text-foreground font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
              {s === "all" ? "All" : s}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 sm:ml-auto">
          <Search size={14} className="text-muted-foreground" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by customer, contract..." className="bg-transparent text-sm outline-none w-full sm:w-48 placeholder:text-muted-foreground" />
        </div>
      </div>

      {isLoading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">
          {milestones.length === 0 ? "No payment milestones yet. Generate them from service contracts." : "No milestones match your filters."}
        </div>
      ) : (
        <div className="bg-card rounded-lg border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="text-left py-2.5 px-3 text-xs font-medium text-muted-foreground">Contract</th>
                <th className="text-left py-2.5 px-3 text-xs font-medium text-muted-foreground">Customer</th>
                <th className="text-left py-2.5 px-3 text-xs font-medium text-muted-foreground">#</th>
                <th className="text-left py-2.5 px-3 text-xs font-medium text-muted-foreground">Due Date</th>
                <th className="text-right py-2.5 px-3 text-xs font-medium text-muted-foreground">Amount</th>
                <th className="text-center py-2.5 px-3 text-xs font-medium text-muted-foreground">Status</th>
                <th className="text-left py-2.5 px-3 text-xs font-medium text-muted-foreground">Invoice</th>
                <th className="text-right py-2.5 px-3 text-xs font-medium text-muted-foreground">Paid</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m: any) => {
                const contract = m.contracts as any;
                return (
                  <tr
                    key={m.id}
                    className="border-b last:border-0 hover:bg-muted/30 cursor-pointer transition-colors"
                    onClick={() => contract?.id && navigate(`/service-contracts/${contract.id}`)}
                  >
                    <td className="py-2.5 px-3 font-mono text-xs text-primary">{contract?.contract_number || "—"}</td>
                    <td className="py-2.5 px-3 text-foreground">{contract?.customer_name || "—"}</td>
                    <td className="py-2.5 px-3 text-muted-foreground">#{m.milestone_number}</td>
                    <td className="py-2.5 px-3 text-foreground">{new Date(m.due_date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</td>
                    <td className="py-2.5 px-3 text-right font-medium">₹{Number(m.amount).toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-center">
                      <Badge variant="outline" className={`text-[10px] ${statusColors[m.status] || ""}`}>{m.status}</Badge>
                    </td>
                    <td className="py-2.5 px-3 text-xs text-muted-foreground">{m.invoice_number || "—"}</td>
                    <td className="py-2.5 px-3 text-right text-xs text-[hsl(var(--success))]">{m.paid_amount > 0 ? `₹${Number(m.paid_amount).toLocaleString()}` : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
