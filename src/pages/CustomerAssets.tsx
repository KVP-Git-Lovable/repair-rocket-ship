import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import AssetFormDialog, { assetCategories } from "@/components/asset/AssetFormDialog";
import { Search, Plus, Package, Calendar, Shield, Wrench, MapPin, ChevronRight, ArrowLeft, Edit, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

const statusBadge: Record<string, string> = {
  Operational: "status-resolved", "Needs Repair": "status-critical", "Under Maintenance": "status-progress", Decommissioned: "status-open",
};
const lifecycleBadge: Record<string, string> = {
  Active: "status-resolved", Commissioned: "status-progress", Decommissioned: "status-critical", "Pending Install": "status-open",
};

const categories = ["All", ...assetCategories];

const warrantyStatus = (expiry: string | null) => {
  if (!expiry) return { label: "N/A", class: "text-muted-foreground" };
  const exp = new Date(expiry);
  const now = new Date();
  const daysLeft = Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) return { label: "Expired", class: "text-destructive" };
  if (daysLeft < 90) return { label: `${daysLeft}d left`, class: "text-[hsl(var(--warning))]" };
  return { label: "Active", class: "text-[hsl(var(--success))]" };
};

export default function CustomerAssets() {
  const isMobile = useIsMobile();
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  // The open asset lives in the address so other screens can link straight to it
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedAssetId = searchParams.get("asset");
  const setSelectedAssetId = (id: string | null) => setSearchParams(id ? { asset: id } : {});
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState(false);

  const { data: assets = [], isLoading } = useQuery({
    queryKey: ["customer-assets"],
    queryFn: async () => {
      const { data, error } = await supabase.from("customer_assets").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: contracts = [] } = useQuery({
    queryKey: ["contracts-lookup"],
    queryFn: async () => {
      const { data, error } = await supabase.from("contracts").select("id, contract_number, customer_name, contract_type, status, sla_response_hours, sla_resolution_hours, coverage_type").eq("status", "Active").order("contract_number");
      if (error) throw error;
      return data;
    },
  });

  // Service history from tickets linked to this asset
  const { data: serviceHistory = [] } = useQuery({
    queryKey: ["asset-service-history", selectedAssetId],
    queryFn: async () => {
      const asset = assets.find((a) => a.id === selectedAssetId);
      if (!asset) return [];
      const { data, error } = await supabase.from("tickets").select("id, ticket_number, issue, status, priority, dispatcher_name, created_at, resolution_notes").ilike("asset_name", `%${asset.asset_name}%`).order("created_at", { ascending: false }).limit(20);
      if (error) throw error;
      return data;
    },
    enabled: !!selectedAssetId,
  });

  // PM visits for this asset
  const { data: pmVisits = [] } = useQuery({
    queryKey: ["asset-pm-visits", selectedAssetId],
    queryFn: async () => {
      if (!selectedAssetId) return [];
      const { data, error } = await supabase.from("pm_schedules").select("*").eq("asset_id", selectedAssetId).order("scheduled_date", { ascending: false }).limit(20);
      if (error) throw error;
      return data;
    },
    enabled: !!selectedAssetId,
  });

  const selectedAsset = assets.find((a) => a.id === selectedAssetId);

  const filtered = assets.filter((a) => {
    const matchCategory = activeCategory === "All" || a.category === activeCategory;
    const matchSearch = !search || a.asset_name.toLowerCase().includes(search.toLowerCase()) || a.customer_name.toLowerCase().includes(search.toLowerCase()) || (a.serial_number || "").toLowerCase().includes(search.toLowerCase());
    return matchCategory && matchSearch;
  });

  const openCreate = () => { setEditing(false); setCreateOpen(true); };
  const openEdit = () => { setEditing(true); setCreateOpen(true); };

  const assetDialog = (
    <AssetFormDialog open={createOpen} onOpenChange={setCreateOpen} asset={editing ? selectedAsset : undefined} />
  );

  // Detail view
  if (selectedAsset) {
    const w = warrantyStatus(selectedAsset.warranty_expiry);
    const amc = warrantyStatus(selectedAsset.amc_expiry);
    return (
      <div>
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => setSelectedAssetId(null)} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft size={16} /> Back to Assets
          </button>
          <div className="flex-1" />
          <Button variant="outline" size="sm" onClick={openEdit} className="gap-1.5"><Edit size={14} /> Edit</Button>
        </div>

        <div className="page-header">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center"><Package size={24} className="text-primary" /></div>
            <div>
              <h1 className="page-title">{selectedAsset.asset_name}</h1>
              <p className="page-subtitle">{selectedAsset.model || "—"} · {selectedAsset.serial_number || "—"}</p>
            </div>
            <div className="sm:ml-auto flex items-center gap-2">
              <span className={`status-badge ${statusBadge[selectedAsset.status]}`}>{selectedAsset.status}</span>
              <span className={`status-badge ${lifecycleBadge[(selectedAsset as any).lifecycle_status] || "status-open"}`}>{(selectedAsset as any).lifecycle_status || "Active"}</span>
            </div>
          </div>
        </div>

        {/* Info cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="stat-card">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2"><MapPin size={14} /> Location</div>
            <div className="text-sm font-medium text-foreground">{selectedAsset.customer_name}</div>
            <div className="text-xs text-muted-foreground mt-0.5">{selectedAsset.site_address || "—"}</div>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2"><Calendar size={14} /> Lifecycle</div>
            <div className="text-sm font-medium text-foreground">Installed: {selectedAsset.install_date || "—"}</div>
            <div className="text-xs text-muted-foreground mt-0.5">Commissioned: {(selectedAsset as any).commissioning_date || "—"}</div>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2"><Shield size={14} /> Warranty</div>
            <div className={`text-sm font-medium ${w.class}`}>{w.label}</div>
            <div className="text-xs text-muted-foreground mt-0.5">Expires: {selectedAsset.warranty_expiry || "—"}</div>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2"><Wrench size={14} /> AMC</div>
            <div className={`text-sm font-medium ${amc.class}`}>{amc.label}</div>
            <div className="text-xs text-muted-foreground mt-0.5">Expires: {selectedAsset.amc_expiry || "—"}</div>
          </div>
        </div>

        {/* Contract Link */}
        {(selectedAsset as any).contract_id && (() => {
          const linkedContract = contracts.find((c: any) => c.id === (selectedAsset as any).contract_id);
          return linkedContract ? (
            <div className="bg-card rounded-lg border p-5 mb-4">
              <h2 className="font-semibold text-sm text-foreground border-b pb-2 mb-2">Linked Service Contract</h2>
              <div className="flex items-center gap-4 text-sm">
                <span className="font-mono text-primary">{linkedContract.contract_number}</span>
                <span className="text-muted-foreground">{linkedContract.contract_type}</span>
                <span className="text-muted-foreground">SLA: {linkedContract.sla_response_hours}h / {linkedContract.sla_resolution_hours}h</span>
                <span className={`status-badge text-[10px] status-resolved`}>{linkedContract.status}</span>
              </div>
            </div>
          ) : null;
        })()}

        {/* Notes */}
        {(selectedAsset as any).notes && (
          <div className="bg-card rounded-lg border p-5 mb-4">
            <h2 className="font-semibold text-sm text-foreground border-b pb-2 mb-2">Notes</h2>
            <p className="text-sm text-muted-foreground">{(selectedAsset as any).notes}</p>
          </div>
        )}

        {/* Service History from Tickets */}
        <div className="bg-card rounded-lg border mb-4">
          <div className="px-5 py-4 border-b">
            <h2 className="font-semibold text-foreground">Service History</h2>
            <p className="text-xs text-muted-foreground mt-0.5">{serviceHistory.length} ticket(s) linked to this asset</p>
          </div>
          {serviceHistory.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">No service tickets found for this asset</div>
          ) : (
            <div className="divide-y">
              {serviceHistory.map((t: any) => (
                <div key={t.id} className="p-4 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-mono text-xs text-primary">{t.ticket_number}</span>
                      <span className={`status-badge text-[10px] ${t.status === "Resolved" ? "status-resolved" : t.status === "Open" ? "status-open" : "status-progress"}`}>{t.status}</span>
                    </div>
                    <div className="text-sm text-foreground">{t.issue}</div>
                    <div className="text-xs text-muted-foreground">{t.dispatcher_name || "Unassigned"} · {format(new Date(t.created_at), "MMM d, yyyy")}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* PM Visits */}
        <div className="bg-card rounded-lg border">
          <div className="px-5 py-4 border-b">
            <h2 className="font-semibold text-foreground">PM Visits</h2>
            <p className="text-xs text-muted-foreground mt-0.5">{pmVisits.length} preventive maintenance visit(s)</p>
          </div>
          {pmVisits.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">No PM visits scheduled for this asset</div>
          ) : (
            <div className="divide-y">
              {pmVisits.map((pm: any) => (
                <div key={pm.id} className="p-4 flex items-center gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-sm font-medium text-foreground">{pm.pm_type}</span>
                      <span className={`status-badge text-[10px] ${pm.status === "Completed" ? "status-resolved" : pm.status === "Missed" ? "status-critical" : "status-open"}`}>{pm.status}</span>
                    </div>
                    <div className="text-xs text-muted-foreground">{pm.scheduled_date} · {pm.dispatcher_name || "Unassigned"}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        {assetDialog}
      </div>
    );
  }

  // List view
  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div>
          <h1 className="page-title">Asset Master</h1>
          <p className="page-subtitle">Track equipment, warranties, lifecycle, and service history</p>
        </div>
        <Button className="gap-2" size={isMobile ? "sm" : "default"} onClick={openCreate}>
          <Plus size={16} /> {!isMobile && "Register Asset"}
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
        <div className="flex bg-muted rounded-lg p-1 gap-0.5 overflow-x-auto w-full sm:w-auto">
          {categories.map((cat) => (
            <button key={cat} onClick={() => setActiveCategory(cat)} className={`px-3 py-1.5 text-sm rounded-md transition-colors whitespace-nowrap ${activeCategory === cat ? "bg-card text-foreground font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
              {cat}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto sm:ml-auto">
          <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 flex-1 sm:flex-initial">
            <Search size={14} className="text-muted-foreground" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search assets..." className="bg-transparent text-sm outline-none w-full sm:w-40 placeholder:text-muted-foreground" />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-card rounded-lg border p-12 text-center"><Loader2 className="animate-spin mx-auto text-muted-foreground" /></div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((asset) => {
              const w = warrantyStatus(asset.warranty_expiry);
              const amc = warrantyStatus(asset.amc_expiry);
              return (
                <div key={asset.id} onClick={() => setSelectedAssetId(asset.id)} className="bg-card rounded-lg border p-4 md:p-5 hover:shadow-md transition-shadow cursor-pointer group">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0"><Package size={20} className="text-primary" /></div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-foreground text-sm truncate">{asset.asset_name}</div>
                      <div className="text-xs text-muted-foreground">{asset.model || "—"}</div>
                    </div>
                    <span className={`status-badge text-[10px] ${statusBadge[asset.status]}`}>{asset.status}</span>
                  </div>
                  <div className="space-y-1.5 text-xs text-muted-foreground mb-3">
                    <div className="flex items-center gap-2"><MapPin size={12} /><span className="truncate">{asset.customer_name} — {asset.site_address || "—"}</span></div>
                    <div className="flex items-center gap-2"><Calendar size={12} /> Installed: {asset.install_date || "—"}</div>
                  </div>
                  <div className="flex items-center gap-4 pt-3 border-t text-xs">
                    <div className="flex items-center gap-1.5"><Shield size={12} className="text-muted-foreground" /><span className="text-muted-foreground">Warranty:</span><span className={`font-medium ${w.class}`}>{w.label}</span></div>
                    <div className="flex items-center gap-1.5"><Wrench size={12} className="text-muted-foreground" /><span className="text-muted-foreground">AMC:</span><span className={`font-medium ${amc.class}`}>{amc.label}</span></div>
                    <ChevronRight size={14} className="ml-auto text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              );
            })}
          </div>
          {filtered.length === 0 && (
            <div className="bg-card rounded-lg border p-12 text-center">
              <Package size={40} className="text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No assets found matching your filters</p>
            </div>
          )}
        </>
      )}

      {assetDialog}
    </div>
  );
}
