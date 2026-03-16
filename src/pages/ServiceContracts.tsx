import { useState, useMemo } from "react";
import { Plus, Search, Shield, FileText, Calendar, DollarSign, AlertTriangle, Clock, Wrench, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";

const statusBadge: Record<string, string> = { Active: "status-resolved", Expired: "status-critical", "Pending Renewal": "status-progress", Draft: "status-open" };
const coverageColors: Record<string, string> = {
  Comprehensive: "bg-[hsl(var(--success))]/10 text-[hsl(var(--success))] border-[hsl(var(--success))]/30",
  "Non-Comprehensive": "bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30",
  "Labor-Only": "bg-accent text-accent-foreground border-accent",
};

export default function ServiceContracts() {
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  const { data: contracts = [], isLoading } = useQuery({
    queryKey: ["contracts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("contracts").select("*").order("end_date", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const filtered = useMemo(() => contracts.filter((c: any) => {
    const matchType = filterType === "all" || c.contract_type === filterType;
    const matchStatus = filterStatus === "all" || c.status === filterStatus;
    const matchSearch = !search || c.customer_name?.toLowerCase().includes(search.toLowerCase()) || c.asset_name?.toLowerCase().includes(search.toLowerCase()) || c.contract_number?.toLowerCase().includes(search.toLowerCase());
    return matchType && matchSearch && matchStatus;
  }), [contracts, filterType, filterStatus, search]);

  const now = new Date();
  const activeCount = contracts.filter((c: any) => c.status === "Active").length;
  const expiringCount = contracts.filter((c: any) => { const d = new Date(c.end_date); return d > now && d < new Date(now.getTime() + 90 * 86400000); }).length;
  const totalValue = contracts.filter((c: any) => c.status === "Active").reduce((s: number, c: any) => s + Number(c.value || 0), 0);
  const expiredCount = contracts.filter((c: any) => new Date(c.end_date) < now).length;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div>
          <h1 className="page-title">Service Contracts</h1>
          <p className="page-subtitle">Manage AMC, warranty, and service agreements with SLA governance</p>
        </div>
        <Button className="gap-2" size={isMobile ? "sm" : "default"} onClick={() => navigate("/service-contracts/new")}>
          <Plus size={16} /> {!isMobile && "New Contract"}
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="stat-card">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><Shield size={12} /> Active Contracts</div>
          <div className="text-2xl font-bold text-foreground">{activeCount}</div>
        </div>
        <div className="stat-card">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><DollarSign size={12} /> Active Value</div>
          <div className="text-2xl font-bold text-foreground">₹{(totalValue / 100000).toFixed(1)}L</div>
        </div>
        <div className="stat-card">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><AlertTriangle size={12} /> Expiring (90d)</div>
          <div className="text-2xl font-bold text-[hsl(var(--warning))]">{expiringCount}</div>
        </div>
        <div className="stat-card">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><Calendar size={12} /> Expired</div>
          <div className="text-2xl font-bold text-destructive">{expiredCount}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
        <div className="flex bg-muted rounded-lg p-1 gap-0.5">
          {["all", "AMC", "Warranty", "Service Agreement"].map((t) => (
            <button key={t} onClick={() => setFilterType(t)} className={`px-3 py-1.5 text-sm rounded-md transition-colors whitespace-nowrap ${filterType === t ? "bg-card text-foreground font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
              {t === "all" ? "All Types" : t}
            </button>
          ))}
        </div>

        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[130px] h-8 text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="Active">Active</SelectItem>
            <SelectItem value="Draft">Draft</SelectItem>
            <SelectItem value="Expired">Expired</SelectItem>
            <SelectItem value="Pending Renewal">Pending Renewal</SelectItem>
          </SelectContent>
        </Select>

        <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 sm:ml-auto">
          <Search size={14} className="text-muted-foreground" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search contracts..." className="bg-transparent text-sm outline-none w-full sm:w-40 placeholder:text-muted-foreground" />
        </div>
      </div>

      {/* Contract list */}
      {isLoading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading contracts...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">
          {contracts.length === 0 ? "No contracts yet. Create your first service contract!" : "No contracts match your filters."}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((c: any) => {
            const daysLeft = Math.ceil((new Date(c.end_date).getTime() - now.getTime()) / 86400000);
            const isExpiring = daysLeft > 0 && daysLeft < 90;
            const isExpired = daysLeft < 0;
            return (
              <div
                key={c.id}
                onClick={() => navigate(`/service-contracts/${c.id}`)}
                className={`bg-card rounded-lg border p-4 hover:shadow-md transition-shadow cursor-pointer ${isExpiring ? "border-[hsl(var(--warning))]/40" : isExpired ? "border-destructive/30" : ""}`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="font-mono text-xs text-primary mb-0.5">{c.contract_number}</div>
                    <div className="font-semibold text-sm text-foreground">{c.customer_name}</div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className={`status-badge text-[10px] ${statusBadge[c.status] || "status-open"}`}>{c.status}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border ${coverageColors[c.coverage_type] || coverageColors["Comprehensive"]}`}>{c.coverage_type || "Comprehensive"}</span>
                  </div>
                </div>

                {c.asset_name && <div className="text-xs text-muted-foreground mb-1">🔧 {c.asset_name}</div>}

                {/* SLA summary */}
                <div className="flex items-center gap-3 text-xs text-muted-foreground mb-2">
                  <span className="flex items-center gap-1"><Clock size={10} /> Response: {c.sla_response_hours || 4}h</span>
                  <span className="flex items-center gap-1"><Wrench size={10} /> Resolution: {c.sla_resolution_hours || 24}h</span>
                </div>

                <div className="flex items-center gap-3 text-xs text-muted-foreground mb-2">
                  {c.spares_included && <span className="flex items-center gap-1"><CheckCircle2 size={10} className="text-[hsl(var(--success))]" /> Spares included</span>}
                  {c.pm_visits_per_year && <span>PM: {c.pm_visits_per_year}x/yr</span>}
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t">
                  <span className="text-muted-foreground">{c.start_date} → {c.end_date}</span>
                  <span className={`font-medium ${isExpired ? "text-destructive" : isExpiring ? "text-[hsl(var(--warning))]" : "text-[hsl(var(--success))]"}`}>
                    {isExpired ? "Expired" : `${daysLeft}d left`}
                  </span>
                </div>

                {c.value && (
                  <div className="text-xs text-muted-foreground mt-1.5">
                    ₹{Number(c.value).toLocaleString()} · {c.billing_frequency || "Quarterly"} billing
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
