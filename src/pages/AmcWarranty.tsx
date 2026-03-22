import { useState } from "react";
import { Plus, Search, Shield, FileText, ArrowLeft, Calendar, DollarSign, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const statusBadge: Record<string, string> = { Active: "status-resolved", Expired: "status-critical", "Pending Renewal": "status-progress" };

export default function AmcWarranty() {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newContract, setNewContract] = useState({ customer_name: "", asset_name: "", contract_type: "AMC", start_date: "", end_date: "", value: 0, terms: "" });

  const { data: contracts = [], isLoading } = useQuery({
    queryKey: ["contracts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("contracts").select("*").order("end_date", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const createContract = useMutation({
    mutationFn: async () => {
      const num = `${newContract.contract_type === "AMC" ? "AMC" : "WRT"}-${new Date().getFullYear()}-${String(contracts.length + 1).padStart(3, "0")}`;
      const { error } = await supabase.from("contracts").insert({
        contract_number: num, customer_name: newContract.customer_name, asset_name: newContract.asset_name,
        contract_type: newContract.contract_type, start_date: newContract.start_date, end_date: newContract.end_date,
        value: newContract.value, terms: newContract.terms, status: "Active",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
      setDialogOpen(false);
      setNewContract({ customer_name: "", asset_name: "", contract_type: "AMC", start_date: "", end_date: "", value: 0, terms: "" });
      toast.success("Contract created");
    },
    onError: (e) => toast.error(e.message),
  });

  const filtered = contracts.filter((c: any) => {
    const matchType = filterType === "all" || c.contract_type === filterType;
    const matchSearch = !search || c.customer_name?.toLowerCase().includes(search.toLowerCase()) || c.asset_name?.toLowerCase().includes(search.toLowerCase()) || c.contract_number?.toLowerCase().includes(search.toLowerCase());
    return matchType && matchSearch;
  });

  const now = new Date();
  const expiringCount = contracts.filter((c: any) => { const d = new Date(c.end_date); return d > now && d < new Date(now.getTime() + 90 * 86400000); }).length;
  const totalValue = contracts.filter((c: any) => c.status === "Active").reduce((s: number, c: any) => s + Number(c.value || 0), 0);

  // Detail
  if (selectedId) {
    const contract = contracts.find((c: any) => c.id === selectedId) as any;
    if (!contract) return null;
    const daysLeft = Math.ceil((new Date(contract.end_date).getTime() - now.getTime()) / 86400000);

    return (
      <div>
        <button onClick={() => setSelectedId(null)} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors"><ArrowLeft size={16} /> Back</button>
        <div className="page-header">
          <h1 className="page-title">{contract.contract_number}</h1>
          <p className="page-subtitle">{contract.contract_type} · {contract.customer_name}</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Asset</div><div className="text-sm font-medium">{contract.asset_name || "—"}</div></div>
          <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Period</div><div className="text-sm font-medium">{contract.start_date} → {contract.end_date}</div></div>
          <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Value</div><div className="text-sm font-medium">₹{Number(contract.value).toLocaleString()}</div></div>
          <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Status</div><div className={`text-sm font-medium ${daysLeft < 0 ? "text-destructive" : daysLeft < 90 ? "text-[hsl(var(--warning))]" : "text-[hsl(var(--success))]"}`}>{daysLeft < 0 ? "Expired" : `${daysLeft} days left`}</div></div>
        </div>
        {contract.terms && <div className="bg-card rounded-lg border p-5"><h3 className="font-semibold text-sm mb-2">Terms & Conditions</h3><p className="text-sm text-muted-foreground">{contract.terms}</p></div>}
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div><h1 className="page-title">AMC & Warranty</h1><p className="page-subtitle">Manage contracts, renewals, and warranty claims</p></div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild><Button className="gap-2" size={isMobile ? "sm" : "default"}><Plus size={16} /> {!isMobile && "New Contract"}</Button></DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader><DialogTitle>Create Contract</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Customer *</Label><Input value={newContract.customer_name} onChange={(e) => setNewContract({ ...newContract, customer_name: e.target.value })} /></div>
                <div className="space-y-2"><Label>Asset</Label><Input value={newContract.asset_name} onChange={(e) => setNewContract({ ...newContract, asset_name: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2"><Label>Type</Label><Select value={newContract.contract_type} onValueChange={(v) => setNewContract({ ...newContract, contract_type: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="AMC">AMC</SelectItem><SelectItem value="Warranty">Warranty</SelectItem></SelectContent></Select></div>
                <div className="space-y-2"><Label>Start</Label><Input type="date" value={newContract.start_date} onChange={(e) => setNewContract({ ...newContract, start_date: e.target.value })} /></div>
                <div className="space-y-2"><Label>End</Label><Input type="date" value={newContract.end_date} onChange={(e) => setNewContract({ ...newContract, end_date: e.target.value })} /></div>
              </div>
              <div className="space-y-2"><Label>Annual Contract Value (₹)</Label><Input type="number" value={newContract.value} onChange={(e) => setNewContract({ ...newContract, value: parseFloat(e.target.value) || 0 })} /></div>
              <Button onClick={() => createContract.mutate()} className="w-full" disabled={!newContract.customer_name || !newContract.start_date || !newContract.end_date || createContract.isPending}>Create Contract</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Total Contracts</div><div className="text-2xl font-bold">{contracts.length}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Active Value</div><div className="text-2xl font-bold">₹{(totalValue / 100000).toFixed(1)}L</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Expiring Soon</div><div className="text-2xl font-bold text-[hsl(var(--warning))]">{expiringCount}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Expired</div><div className="text-2xl font-bold text-destructive">{contracts.filter((c: any) => c.status === "Expired").length}</div></div>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
        <div className="flex bg-muted rounded-lg p-1 gap-0.5">
          {["all", "AMC", "Warranty"].map((t) => (
            <button key={t} onClick={() => setFilterType(t)} className={`px-3 py-1.5 text-sm rounded-md transition-colors whitespace-nowrap ${filterType === t ? "bg-card text-foreground font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{t === "all" ? "All" : t}</button>
          ))}
        </div>
        <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 sm:ml-auto">
          <Search size={14} className="text-muted-foreground" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." className="bg-transparent text-sm outline-none w-full sm:w-40 placeholder:text-muted-foreground" />
        </div>
      </div>

      {isLoading ? <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading...</div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((c: any) => {
            const daysLeft = Math.ceil((new Date(c.end_date).getTime() - now.getTime()) / 86400000);
            const isExpiring = daysLeft > 0 && daysLeft < 90;
            const isExpired = daysLeft < 0;
            return (
              <div key={c.id} onClick={() => setSelectedId(c.id)} className={`bg-card rounded-lg border p-4 hover:shadow-md transition-shadow cursor-pointer ${isExpiring ? "border-[hsl(var(--warning))]/40" : isExpired ? "border-destructive/30" : ""}`}>
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="font-mono text-xs text-primary mb-0.5">{c.contract_number}</div>
                    <div className="font-semibold text-sm text-foreground">{c.customer_name}</div>
                  </div>
                  <span className={`status-badge text-[10px] ${c.contract_type === "AMC" ? "status-open" : "status-progress"}`}>{c.contract_type}</span>
                </div>
                {c.asset_name && <div className="text-xs text-muted-foreground mb-2">🔧 {c.asset_name}</div>}
                <div className="flex items-center justify-between text-xs pt-2 border-t">
                  <span className="text-muted-foreground">{c.start_date} → {c.end_date}</span>
                  <span className={`font-medium ${isExpired ? "text-destructive" : isExpiring ? "text-[hsl(var(--warning))]" : "text-[hsl(var(--success))]"}`}>
                    {isExpired ? "Expired" : `${daysLeft}d left`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}