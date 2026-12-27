import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";

export const assetCategories = ["HVAC", "Power", "Safety", "Elevator", "Plumbing", "Electrical", "Fire System", "General"];
const statuses = ["Operational", "Needs Repair", "Under Maintenance", "Decommissioned"];
const lifecycleStatuses = ["Active", "Commissioned", "Decommissioned", "Pending Install"];

const blankAsset = {
  asset_name: "", category: "General", model: "", serial_number: "", customer_id: "", site_address: "", install_date: "",
  warranty_expiry: "", amc_expiry: "", status: "Operational", lifecycle_status: "Active", commissioning_date: "",
  decommission_date: "", notes: "",
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Existing asset to edit; leave empty to register a new one. */
  asset?: any;
  /** Fixes the asset to this customer (used from the customer record). */
  customer?: { id: string; address?: string | null };
}

export default function AssetFormDialog({ open, onOpenChange, asset, customer }: Props) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<any>(blankAsset);

  useEffect(() => {
    if (!open) return;
    setForm(asset ? { ...asset } : { ...blankAsset, customer_id: customer?.id || "", site_address: customer?.address || "" });
  }, [open, asset?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const { data: customers = [] } = useQuery({
    queryKey: ["customers", "lookup"],
    queryFn: async () => {
      const { data, error } = await supabase.from("customers").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
    enabled: open,
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("id, name, category_name, brand, model_number").order("name");
      if (error) throw error;
      return data;
    },
    enabled: open,
  });

  const { data: contracts = [] } = useQuery({
    queryKey: ["contracts", "asset-form"],
    queryFn: async () => {
      const { data, error } = await supabase.from("contracts").select("id, contract_number, customer_id, customer_name, contract_type, status").order("contract_number");
      if (error) throw error;
      return data;
    },
    enabled: open,
  });

  // Active contracts of the chosen customer, plus whatever the asset is already linked to
  const contractOptions = contracts.filter(
    (c) => c.id === form.contract_id || (c.status === "Active" && (!form.customer_id || c.customer_id === form.customer_id)),
  );

  const saveMutation = useMutation({
    mutationFn: async () => {
      const owner = customers.find((c) => c.id === form.customer_id);
      const payload = {
        asset_name: form.asset_name, category: form.category, model: form.model || null, serial_number: form.serial_number || null,
        customer_id: form.customer_id, customer_name: owner?.name || form.customer_name || "", site_address: form.site_address || null,
        install_date: form.install_date || null, warranty_expiry: form.warranty_expiry || null, amc_expiry: form.amc_expiry || null,
        status: form.status || "Operational", lifecycle_status: form.lifecycle_status || "Active",
        commissioning_date: form.commissioning_date || null, decommission_date: form.decommission_date || null,
        notes: form.notes || null, product_id: form.product_id || null, contract_id: form.contract_id || null,
        updated_at: new Date().toISOString(),
      };
      const { error } = form.id
        ? await supabase.from("customer_assets").update(payload).eq("id", form.id)
        : await supabase.from("customer_assets").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customer-assets"] });
      queryClient.invalidateQueries({ queryKey: ["customer-record-assets"] });
      onOpenChange(false);
      toast.success(form.id ? "Asset updated" : "Asset registered");
    },
    onError: (e) => toast.error(e.message),
  });

  const set = (changes: Record<string, any>) => setForm((prev: any) => ({ ...prev, ...changes }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{asset ? "Edit Asset" : "Register New Asset"}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Asset Name</Label><Input value={form.asset_name || ""} onChange={(e) => set({ asset_name: e.target.value })} placeholder="e.g. Central HVAC Unit" /></div>
            <div><Label className="text-xs">Category</Label>
              <Select value={form.category || "General"} onValueChange={(v) => set({ category: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{assetCategories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Model</Label><Input value={form.model || ""} onChange={(e) => set({ model: e.target.value })} /></div>
            <div><Label className="text-xs">Serial Number</Label><Input value={form.serial_number || ""} onChange={(e) => set({ serial_number: e.target.value })} /></div>
          </div>
          <div>
            <Label className="text-xs">Product (from Product Master)</Label>
            <Select value={form.product_id || ""} onValueChange={(v) => {
              const prod = products.find((p) => p.id === v);
              set({ product_id: v, model: prod?.model_number || form.model });
            }}>
              <SelectTrigger><SelectValue placeholder="Link to product" /></SelectTrigger>
              <SelectContent>{products.map((p) => <SelectItem key={p.id} value={p.id}>{p.name} {p.brand ? `(${p.brand})` : ""}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Service Contract</Label>
            <Select value={form.contract_id || "none"} onValueChange={(v) => set({ contract_id: v === "none" ? null : v })}>
              <SelectTrigger><SelectValue placeholder="Link to service contract" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {contractOptions.map((c) => <SelectItem key={c.id} value={c.id}>{c.contract_number} - {c.customer_name} ({c.contract_type})</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Customer</Label>
              <Select value={form.customer_id || ""} onValueChange={(v) => set({ customer_id: v, contract_id: null })} disabled={!!customer}>
                <SelectTrigger><SelectValue placeholder="Select customer" /></SelectTrigger>
                <SelectContent>{customers.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label className="text-xs">Site Address</Label><Input value={form.site_address || ""} onChange={(e) => set({ site_address: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Status</Label>
              <Select value={form.status || "Operational"} onValueChange={(v) => set({ status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{statuses.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label className="text-xs">Lifecycle Status</Label>
              <Select value={form.lifecycle_status || "Active"} onValueChange={(v) => set({ lifecycle_status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{lifecycleStatuses.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><Label className="text-xs">Install Date</Label><Input type="date" value={form.install_date || ""} onChange={(e) => set({ install_date: e.target.value })} /></div>
            <div><Label className="text-xs">Commissioning Date</Label><Input type="date" value={form.commissioning_date || ""} onChange={(e) => set({ commissioning_date: e.target.value })} /></div>
            <div><Label className="text-xs">Decommission Date</Label><Input type="date" value={form.decommission_date || ""} onChange={(e) => set({ decommission_date: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">Warranty Expiry</Label><Input type="date" value={form.warranty_expiry || ""} onChange={(e) => set({ warranty_expiry: e.target.value })} /></div>
            <div><Label className="text-xs">AMC Expiry</Label><Input type="date" value={form.amc_expiry || ""} onChange={(e) => set({ amc_expiry: e.target.value })} /></div>
          </div>
          <div><Label className="text-xs">Notes</Label><Textarea value={form.notes || ""} onChange={(e) => set({ notes: e.target.value })} rows={2} placeholder="Additional notes..." /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => saveMutation.mutate()} disabled={!form.asset_name || !form.customer_id || saveMutation.isPending}>
            {saveMutation.isPending ? "Saving..." : asset ? "Update" : "Register"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
