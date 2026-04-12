import { useState } from "react";
import { Search, Plus, Package, Calendar, Shield, Wrench, MapPin, ChevronRight, ArrowLeft, Edit, Trash2, Save, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";

const statusBadge: Record<string, string> = {
  Operational: "status-resolved", "Needs Repair": "status-critical", "Under Maintenance": "status-progress", Decommissioned: "status-open",
};
const lifecycleBadge: Record<string, string> = {
  Active: "status-resolved", Commissioned: "status-progress", Decommissioned: "status-critical", "Pending Install": "status-open",
};

const categories = ["All", "HVAC", "Power", "Safety", "Elevator", "Plumbing", "Electrical", "Fire System", "General"];
const statuses = ["Operational", "Needs Repair", "Under Maintenance", "Decommissioned"];
const lifecycleStatuses = ["Active", "Commissioned", "Decommissioned", "Pending Install"];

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
  const queryClient = useQueryClient();
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>({});

  const { data: assets = [], isLoading } = useQuery({
    queryKey: ["customer-assets"],
    queryFn: async () => {
      const { data, error } = await supabase.from("customer_assets").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("customers").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("id, name, category_name, brand, model_number").order("name");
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

  const saveMutation = useMutation({
    mutationFn: async () => {
      const customer = customers.find((c) => c.id === form.customer_id);
      const payload = {
        asset_name: form.asset_name, category: form.category, model: form.model || null, serial_number: form.serial_number || null,
        customer_id: form.customer_id, customer_name: customer?.name || "", site_address: form.site_address || null,
        install_date: form.install_date || null, warranty_expiry: form.warranty_expiry || null, amc_expiry: form.amc_expiry || null,
        status: form.status || "Operational", lifecycle_status: form.lifecycle_status || "Active",
        commissioning_date: form.commissioning_date || null, decommission_date: form.decommission_date || null,
        notes: form.notes || null, product_id: form.product_id || null, contract_id: form.contract_id || null,
        updated_at: new Date().toISOString(),
      };
      if (form.id) {
        const { error } = await supabase.from("customer_assets").update(payload).eq("id", form.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("customer_assets").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customer-assets"] });
      setCreateOpen(false);
      setEditing(false);
      setForm({});
      toast.success(form.id ? "Asset updated" : "Asset registered");
    },
    onError: (e) => toast.error(e.message),
  });

  const selectedAsset = assets.find((a) => a.id === selectedAssetId);

  const filtered = assets.filter((a) => {
    const matchCategory = activeCategory === "All" || a.category === activeCategory;
    const matchSearch = !search || a.asset_name.toLowerCase().includes(search.toLowerCase()) || a.customer_name.toLowerCase().includes(search.toLowerCase()) || (a.serial_number || "").toLowerCase().includes(search.toLowerCase());
    return matchCategory && matchSearch;
  });

  const openCreate = () => {
    setForm({ asset_name: "", category: "General", model: "", serial_number: "", customer_id: "", site_address: "", install_date: "", warranty_expiry: "", amc_expiry: "", status: "Operational", lifecycle_status: "Active", commissioning_date: "", decommission_date: "", notes: "" });
    setCreateOpen(true);
  };

  const openEdit = () => {
    if (!selectedAsset) return;
    setForm({ ...selectedAsset });
    setEditing(true);
    setCreateOpen(true);
  };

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

      {/* Create/Edit Dialog */}
      <Dialog open={createOpen} onOpenChange={(o) => { if (!o) { setCreateOpen(false); setEditing(false); setForm({}); } else setCreateOpen(true); }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Edit Asset" : "Register New Asset"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Asset Name</Label><Input value={form.asset_name || ""} onChange={(e) => setForm({ ...form, asset_name: e.target.value })} placeholder="e.g. Central HVAC Unit" /></div>
              <div><Label className="text-xs">Category</Label>
                <Select value={form.category || "General"} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{categories.filter(c => c !== "All").map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Model</Label><Input value={form.model || ""} onChange={(e) => setForm({ ...form, model: e.target.value })} /></div>
              <div><Label className="text-xs">Serial Number</Label><Input value={form.serial_number || ""} onChange={(e) => setForm({ ...form, serial_number: e.target.value })} /></div>
            </div>
            <div>
              <Label className="text-xs">Product (from Product Master)</Label>
              <Select value={form.product_id || ""} onValueChange={(v) => {
                const prod = products.find((p: any) => p.id === v);
                setForm({ ...form, product_id: v, model: prod?.model_number || form.model });
              }}>
                <SelectTrigger><SelectValue placeholder="Link to product" /></SelectTrigger>
                <SelectContent>{products.map((p: any) => <SelectItem key={p.id} value={p.id}>{p.name} {p.brand ? `(${p.brand})` : ""}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Service Contract</Label>
              <Select value={form.contract_id || "none"} onValueChange={(v) => setForm({ ...form, contract_id: v === "none" ? null : v })}>
                <SelectTrigger><SelectValue placeholder="Link to service contract" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {contracts.filter((c: any) => !form.customer_id || c.customer_name === customers.find((cu: any) => cu.id === form.customer_id)?.name).map((c: any) => <SelectItem key={c.id} value={c.id}>{c.contract_number} - {c.customer_name} ({c.contract_type})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Customer</Label>
                <Select value={form.customer_id || ""} onValueChange={(v) => setForm({ ...form, customer_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select customer" /></SelectTrigger>
                  <SelectContent>{customers.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">Site Address</Label><Input value={form.site_address || ""} onChange={(e) => setForm({ ...form, site_address: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Status</Label>
                <Select value={form.status || "Operational"} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{statuses.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">Lifecycle Status</Label>
                <Select value={form.lifecycle_status || "Active"} onValueChange={(v) => setForm({ ...form, lifecycle_status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{lifecycleStatuses.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label className="text-xs">Install Date</Label><Input type="date" value={form.install_date || ""} onChange={(e) => setForm({ ...form, install_date: e.target.value })} /></div>
              <div><Label className="text-xs">Commissioning Date</Label><Input type="date" value={form.commissioning_date || ""} onChange={(e) => setForm({ ...form, commissioning_date: e.target.value })} /></div>
              <div><Label className="text-xs">Decommission Date</Label><Input type="date" value={form.decommission_date || ""} onChange={(e) => setForm({ ...form, decommission_date: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Warranty Expiry</Label><Input type="date" value={form.warranty_expiry || ""} onChange={(e) => setForm({ ...form, warranty_expiry: e.target.value })} /></div>
              <div><Label className="text-xs">AMC Expiry</Label><Input type="date" value={form.amc_expiry || ""} onChange={(e) => setForm({ ...form, amc_expiry: e.target.value })} /></div>
            </div>
            <div><Label className="text-xs">Notes</Label><Textarea value={form.notes || ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} placeholder="Additional notes..." /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setCreateOpen(false); setEditing(false); setForm({}); }}>Cancel</Button>
            <Button onClick={() => saveMutation.mutate()} disabled={!form.asset_name || !form.customer_id || saveMutation.isPending}>
              {saveMutation.isPending ? "Saving..." : editing ? "Update" : "Register"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
