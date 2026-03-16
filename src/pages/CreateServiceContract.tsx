import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export default function CreateServiceContract() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("customers").select("id, name, contact_person, phone").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: contracts = [] } = useQuery({
    queryKey: ["contracts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("contracts").select("id");
      if (error) throw error;
      return data;
    },
  });

  const [form, setForm] = useState({
    customer_id: "",
    customer_name: "",
    contract_type: "AMC",
    coverage_type: "Comprehensive",
    start_date: "",
    end_date: "",
    value: 0,
    billing_frequency: "Quarterly",
    auto_renew: false,
    // SLA
    sla_response_hours: 4,
    sla_resolution_hours: 24,
    working_hours: "9 AM - 6 PM",
    working_days: "Mon-Sat",
    // PM
    pm_frequency: "Quarterly",
    pm_visits_per_year: 4,
    // Spares
    spares_included: false,
    spares_coverage_details: "",
    max_breakdowns_per_year: 0,
    // Terms
    inclusions: "",
    exclusions: "",
    penalty_clause: "",
    terms: "",
    // Contact
    contact_person: "",
    contact_phone: "",
    asset_name: "",
  });

  const [coveredAssets, setCoveredAssets] = useState<Array<{
    asset_name: string; asset_category: string; model: string; serial_number: string; site_address: string; coverage_notes: string;
  }>>([]);

  const selectedCustomer = useMemo(() => customers.find((c: any) => c.id === form.customer_id), [customers, form.customer_id]);

  const { data: customerAssets = [] } = useQuery({
    queryKey: ["customer-assets", form.customer_id],
    queryFn: async () => {
      const { data, error } = await supabase.from("customer_assets").select("*").eq("customer_id", form.customer_id).order("asset_name");
      if (error) throw error;
      return data;
    },
    enabled: !!form.customer_id,
  });

  const handleCustomerChange = (customerId: string) => {
    const customer = customers.find((c: any) => c.id === customerId);
    setForm({
      ...form,
      customer_id: customerId,
      customer_name: customer?.name || "",
      contact_person: customer?.contact_person || "",
      contact_phone: customer?.phone || "",
    });
    setCoveredAssets([]);
  };

  const addAssetRow = () => {
    setCoveredAssets([...coveredAssets, { asset_name: "", asset_category: "General", model: "", serial_number: "", site_address: "", coverage_notes: "" }]);
  };

  const addFromCustomerAsset = (assetId: string) => {
    const asset = customerAssets.find((a: any) => a.id === assetId);
    if (!asset) return;
    setCoveredAssets([...coveredAssets, {
      asset_name: asset.asset_name,
      asset_category: asset.category || "General",
      model: asset.model || "",
      serial_number: asset.serial_number || "",
      site_address: asset.site_address || "",
      coverage_notes: "",
    }]);
  };

  const updateAssetRow = (index: number, field: string, value: string) => {
    const updated = [...coveredAssets];
    (updated[index] as any)[field] = value;
    setCoveredAssets(updated);
  };

  const removeAssetRow = (index: number) => {
    setCoveredAssets(coveredAssets.filter((_, i) => i !== index));
  };

  const createContract = useMutation({
    mutationFn: async () => {
      const prefix = form.contract_type === "AMC" ? "AMC" : form.contract_type === "Warranty" ? "WRT" : "SVC";
      const num = `${prefix}-${new Date().getFullYear()}-${String(contracts.length + 1).padStart(3, "0")}`;

      const { data: contract, error } = await supabase.from("contracts").insert({
        contract_number: num,
        customer_id: form.customer_id || null,
        customer_name: form.customer_name,
        asset_name: coveredAssets.map(a => a.asset_name).join(", ") || form.asset_name || null,
        contract_type: form.contract_type,
        coverage_type: form.coverage_type,
        start_date: form.start_date,
        end_date: form.end_date,
        value: form.value,
        billing_frequency: form.billing_frequency,
        auto_renew: form.auto_renew,
        sla_response_hours: form.sla_response_hours,
        sla_resolution_hours: form.sla_resolution_hours,
        working_hours: form.working_hours,
        working_days: form.working_days,
        pm_frequency: form.pm_frequency,
        pm_visits_per_year: form.pm_visits_per_year,
        spares_included: form.spares_included,
        spares_coverage_details: form.spares_coverage_details || null,
        max_breakdowns_per_year: form.max_breakdowns_per_year || null,
        inclusions: form.inclusions || null,
        exclusions: form.exclusions || null,
        penalty_clause: form.penalty_clause || null,
        terms: form.terms || null,
        contact_person: form.contact_person || null,
        contact_phone: form.contact_phone || null,
        status: "Active",
      }).select().single();
      if (error) throw error;

      // Insert covered assets
      if (coveredAssets.length > 0 && contract) {
        const { error: assetError } = await supabase.from("contract_covered_assets").insert(
          coveredAssets.map(a => ({ ...a, contract_id: contract.id }))
        );
        if (assetError) throw assetError;
      }

      return contract;
    },
    onSuccess: (contract) => {
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
      toast.success("Service contract created");
      navigate(`/service-contracts/${contract.id}`);
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div>
      <button onClick={() => navigate("/service-contracts")} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
        <ArrowLeft size={16} /> Back to Contracts
      </button>

      <div className="page-header">
        <h1 className="page-title">Create Service Contract</h1>
        <p className="page-subtitle">Define coverage, SLA, assets, spares, and terms</p>
      </div>

      <div className="space-y-6 max-w-4xl">
        {/* Section 1: Customer & Contract Basics */}
        <div className="bg-card rounded-lg border p-5">
          <h2 className="font-semibold text-sm text-foreground border-b pb-2 mb-4">Customer & Contract Type</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Customer *</Label>
              <Select value={form.customer_id} onValueChange={handleCustomerChange}>
                <SelectTrigger><SelectValue placeholder="Select customer" /></SelectTrigger>
                <SelectContent>
                  {customers.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Contact Person</Label>
              <Input value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Contact Phone</Label>
              <Input value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Contract Type *</Label>
              <Select value={form.contract_type} onValueChange={(v) => setForm({ ...form, contract_type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="AMC">AMC</SelectItem>
                  <SelectItem value="Warranty">Warranty</SelectItem>
                  <SelectItem value="Service Agreement">Service Agreement</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Coverage Type *</Label>
              <Select value={form.coverage_type} onValueChange={(v) => setForm({ ...form, coverage_type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Comprehensive">Comprehensive (Parts + Labor)</SelectItem>
                  <SelectItem value="Non-Comprehensive">Non-Comprehensive (Labor Only, Parts Chargeable)</SelectItem>
                  <SelectItem value="Labor-Only">Labor-Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
            <div className="space-y-2">
              <Label>Start Date *</Label>
              <Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>End Date *</Label>
              <Input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Contract Value (₹)</Label>
              <Input type="number" value={form.value} onChange={(e) => setForm({ ...form, value: parseFloat(e.target.value) || 0 })} />
            </div>
            <div className="space-y-2">
              <Label>Billing Frequency</Label>
              <Select value={form.billing_frequency} onValueChange={(v) => setForm({ ...form, billing_frequency: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["Monthly", "Quarterly", "Half-Yearly", "Annual", "One-Time"].map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-3 mt-4">
            <Switch checked={form.auto_renew} onCheckedChange={(v) => setForm({ ...form, auto_renew: v })} />
            <Label>Auto-renew contract</Label>
          </div>
        </div>

        {/* Section 2: SLA */}
        <div className="bg-card rounded-lg border p-5">
          <h2 className="font-semibold text-sm text-foreground border-b pb-2 mb-4">SLA Terms</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Response Time (hours)</Label>
              <Select value={String(form.sla_response_hours)} onValueChange={(v) => setForm({ ...form, sla_response_hours: Number(v) })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[1, 2, 4, 8, 12, 24, 48].map(h => <SelectItem key={h} value={String(h)}>{h} hours</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Resolution Time (hours)</Label>
              <Select value={String(form.sla_resolution_hours)} onValueChange={(v) => setForm({ ...form, sla_resolution_hours: Number(v) })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[4, 8, 12, 24, 48, 72, 168].map(h => <SelectItem key={h} value={String(h)}>{h} hours</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Working Hours</Label>
              <Select value={form.working_hours} onValueChange={(v) => setForm({ ...form, working_hours: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="9 AM - 6 PM">9 AM - 6 PM</SelectItem>
                  <SelectItem value="8 AM - 8 PM">8 AM - 8 PM</SelectItem>
                  <SelectItem value="24x7">24x7</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Working Days</Label>
              <Select value={form.working_days} onValueChange={(v) => setForm({ ...form, working_days: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Mon-Fri">Mon-Fri</SelectItem>
                  <SelectItem value="Mon-Sat">Mon-Sat</SelectItem>
                  <SelectItem value="All Days">All Days (incl. holidays)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <div className="space-y-2">
              <Label>Max Breakdowns / Year</Label>
              <Input type="number" value={form.max_breakdowns_per_year} onChange={(e) => setForm({ ...form, max_breakdowns_per_year: parseInt(e.target.value) || 0 })} placeholder="0 = Unlimited" />
            </div>
            <div className="space-y-2">
              <Label>Penalty Clause</Label>
              <Input value={form.penalty_clause} onChange={(e) => setForm({ ...form, penalty_clause: e.target.value })} placeholder="e.g. 1% deduction per hour of SLA breach" />
            </div>
          </div>
        </div>

        {/* Section 3: PM & Spares */}
        <div className="bg-card rounded-lg border p-5">
          <h2 className="font-semibold text-sm text-foreground border-b pb-2 mb-4">Preventive Maintenance & Spares</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>PM Frequency</Label>
              <Select value={form.pm_frequency} onValueChange={(v) => {
                const visits: Record<string, number> = { Monthly: 12, "Bi-Monthly": 6, Quarterly: 4, "Half-Yearly": 2, Annual: 1 };
                setForm({ ...form, pm_frequency: v, pm_visits_per_year: visits[v] || 4 });
              }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["Monthly", "Bi-Monthly", "Quarterly", "Half-Yearly", "Annual"].map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>PM Visits / Year</Label>
              <Input type="number" value={form.pm_visits_per_year} onChange={(e) => setForm({ ...form, pm_visits_per_year: parseInt(e.target.value) || 0 })} />
            </div>
            <div className="flex items-center gap-3 pt-6">
              <Switch checked={form.spares_included} onCheckedChange={(v) => setForm({ ...form, spares_included: v })} />
              <Label>Spare parts included in contract</Label>
            </div>
          </div>
          {form.spares_included && (
            <div className="space-y-2 mt-4">
              <Label>Spares Coverage Details</Label>
              <Textarea value={form.spares_coverage_details} onChange={(e) => setForm({ ...form, spares_coverage_details: e.target.value })} placeholder="e.g. All OEM spares covered up to ₹50,000/year. Consumables excluded. Filters, belts, bearings included..." rows={3} />
            </div>
          )}
        </div>

        {/* Section 4: Covered Assets */}
        <div className="bg-card rounded-lg border p-5">
          <div className="flex items-center justify-between border-b pb-2 mb-4">
            <h2 className="font-semibold text-sm text-foreground">Covered Assets ({coveredAssets.length})</h2>
            <div className="flex items-center gap-2">
              {customerAssets.length > 0 && (
                <Select onValueChange={addFromCustomerAsset}>
                  <SelectTrigger className="h-8 text-xs w-[180px]"><SelectValue placeholder="Add from customer" /></SelectTrigger>
                  <SelectContent>
                    {customerAssets.map((a: any) => <SelectItem key={a.id} value={a.id}>{a.asset_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
              <Button variant="outline" size="sm" onClick={addAssetRow}>+ Add Row</Button>
            </div>
          </div>

          {coveredAssets.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No assets added. Add assets covered under this contract.</p>
          ) : (
            <div className="space-y-3">
              {coveredAssets.map((asset, i) => (
                <div key={i} className="grid grid-cols-1 sm:grid-cols-6 gap-2 p-3 bg-muted/50 rounded-lg items-end">
                  <div className="space-y-1">
                    <Label className="text-xs">Asset Name *</Label>
                    <Input className="h-8 text-xs" value={asset.asset_name} onChange={(e) => updateAssetRow(i, "asset_name", e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Category</Label>
                    <Input className="h-8 text-xs" value={asset.asset_category} onChange={(e) => updateAssetRow(i, "asset_category", e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Model</Label>
                    <Input className="h-8 text-xs" value={asset.model} onChange={(e) => updateAssetRow(i, "model", e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Serial No.</Label>
                    <Input className="h-8 text-xs" value={asset.serial_number} onChange={(e) => updateAssetRow(i, "serial_number", e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Site Address</Label>
                    <Input className="h-8 text-xs" value={asset.site_address} onChange={(e) => updateAssetRow(i, "site_address", e.target.value)} />
                  </div>
                  <Button variant="ghost" size="sm" className="text-destructive h-8" onClick={() => removeAssetRow(i)}>Remove</Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 5: Terms */}
        <div className="bg-card rounded-lg border p-5">
          <h2 className="font-semibold text-sm text-foreground border-b pb-2 mb-4">Scope & Terms</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Inclusions</Label>
              <Textarea value={form.inclusions} onChange={(e) => setForm({ ...form, inclusions: e.target.value })} placeholder="What's included: PM visits, breakdown support, remote monitoring, labor charges..." rows={4} />
            </div>
            <div className="space-y-2">
              <Label>Exclusions</Label>
              <Textarea value={form.exclusions} onChange={(e) => setForm({ ...form, exclusions: e.target.value })} placeholder="What's excluded: Civil work, electrical supply, vandalism, acts of God, consumables..." rows={4} />
            </div>
          </div>
          <div className="space-y-2 mt-4">
            <Label>Additional Terms & Conditions</Label>
            <Textarea value={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.value })} placeholder="Any other terms, conditions, or notes..." rows={3} />
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-3 pb-8">
          <Button variant="outline" onClick={() => navigate("/service-contracts")}>Cancel</Button>
          <Button onClick={() => createContract.mutate()} disabled={createContract.isPending || !form.customer_name || !form.start_date || !form.end_date}>
            {createContract.isPending ? "Creating..." : "Create Contract"}
          </Button>
        </div>
      </div>
    </div>
  );
}
