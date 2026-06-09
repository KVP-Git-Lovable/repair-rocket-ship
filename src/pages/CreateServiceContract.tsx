import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import SparePartsPickerLocal, { type LocalSparePart } from "@/components/contract/SparePartsPickerLocal";
import EscalationMatrix, { type EscalationLevel } from "@/components/contract/EscalationMatrix";

export default function CreateServiceContract() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("customers").select("id, name, contact_person, phone, address").order("name");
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

  const { data: templates = [] } = useQuery({
    queryKey: ["contract-templates"],
    queryFn: async () => {
      const { data, error } = await supabase.from("contract_templates").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  const [form, setForm] = useState({
    template_id: "",
    customer_id: "",
    customer_name: "",
    contract_type: "AMC",
    coverage_type: "Comprehensive",
    start_date: "",
    end_date: "",
    service_value: 0,
    value: 0,
    billing_frequency: "Quarterly",
    auto_renew: false,
    address: "",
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
    spares_max_value: 0,
    consumables_included: false,
    consumables_list: "",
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

  // Compute annual value from service value & billing frequency
  const billingMultiplier: Record<string, number> = { Monthly: 12, Quarterly: 4, "Half-Yearly": 2, Annual: 1, "One-Time": 1 };
  const annualContractValue = form.service_value * (billingMultiplier[form.billing_frequency] || 4);

  // Compute total contract value from annual value & contract period
  const computeTotalContractValue = () => {
    if (!form.start_date || !form.end_date) return 0;
    const start = new Date(form.start_date);
    const end = new Date(form.end_date);
    const years = Math.max(0, (end.getTime() - start.getTime()) / (365.25 * 86400000));
    return Math.round(annualContractValue * years);
  };
  const totalContractValue = computeTotalContractValue();

  const applyTemplate = (templateId: string) => {
    const t = templates.find((tpl: any) => tpl.id === templateId);
    if (!t) return;
    if (Array.isArray(t.escalation_matrix) && t.escalation_matrix.length > 0) {
      setEscalationMatrix(t.escalation_matrix as EscalationLevel[]);
    }
    setForm(prev => ({
      ...prev,
      template_id: templateId,
      contract_type: t.contract_type || prev.contract_type,
      coverage_type: t.coverage_type || prev.coverage_type,
      sla_response_hours: t.sla_response_hours || prev.sla_response_hours,
      sla_resolution_hours: t.sla_resolution_hours || prev.sla_resolution_hours,
      pm_frequency: t.pm_frequency || prev.pm_frequency,
      pm_visits_per_year: t.pm_visits_per_year || prev.pm_visits_per_year,
      spares_included: t.spares_included || false,
      spares_max_value: t.spares_max_value || 0,
      spares_coverage_details: t.spares_coverage_details || "",
      consumables_included: t.consumables_included || false,
      consumables_list: t.consumables_list || "",
      inclusions: t.inclusions || "",
      exclusions: t.exclusions || "",
      penalty_clause: t.penalty_clause || "",
      billing_frequency: t.billing_frequency || prev.billing_frequency,
      working_hours: t.working_hours || prev.working_hours,
      working_days: t.working_days || prev.working_days,
      max_breakdowns_per_year: t.max_breakdowns_per_year || 0,
      auto_renew: t.auto_renew || false,
      service_value: t.annual_value ? t.annual_value / (billingMultiplier[t.billing_frequency || "Quarterly"] || 4) : prev.service_value,
      terms: t.terms || prev.terms,
    }));
    toast.success(`Template "${t.name}" applied`);
  };

  type CoveredAsset = {
    customer_asset_id: string;
    asset_name: string;
    model: string;
    serial_number: string;
    site_address: string;
    coverage_notes: string;
    same_sla_pm: boolean;
    same_address: boolean;
    custom_sla_response_hours: number;
    custom_sla_resolution_hours: number;
    custom_pm_frequency: string;
    custom_pm_visits_per_year: number;
  };

  const [coveredAssets, setCoveredAssets] = useState<CoveredAsset[]>([]);
  const [linkedSpareParts, setLinkedSpareParts] = useState<LocalSparePart[]>([]);
  const [assetSearch, setAssetSearch] = useState("");
  const [escalationMatrix, setEscalationMatrix] = useState<EscalationLevel[]>([
    { level: 1, name: "", phone: "", email: "" },
  ]);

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
      address: customer?.address || "",
    });
    setCoveredAssets([]);
  };

  const addFromCustomerAsset = (assetId: string) => {
    const asset = customerAssets.find((a: any) => a.id === assetId);
    if (!asset) return;
    // Prevent duplicate
    if (coveredAssets.some(a => a.customer_asset_id === assetId)) {
      toast.error("Asset already added");
      return;
    }
    setCoveredAssets([...coveredAssets, {
      customer_asset_id: asset.id,
      asset_name: asset.asset_name,
      model: asset.model || "",
      serial_number: asset.serial_number || "",
      site_address: asset.site_address || "",
      coverage_notes: "",
      same_sla_pm: true,
      same_address: true,
      custom_sla_response_hours: form.sla_response_hours,
      custom_sla_resolution_hours: form.sla_resolution_hours,
      custom_pm_frequency: form.pm_frequency,
      custom_pm_visits_per_year: form.pm_visits_per_year,
    }]);
  };

  const updateAssetRow = (index: number, field: string, value: any) => {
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
        value: annualContractValue,
        service_value: form.service_value,
        billing_frequency: form.billing_frequency,
        auto_renew: form.auto_renew,
        address: form.address || null,
        sla_response_hours: form.sla_response_hours,
        sla_resolution_hours: form.sla_resolution_hours,
        working_hours: form.working_hours,
        working_days: form.working_days,
        pm_frequency: form.pm_frequency,
        pm_visits_per_year: form.pm_visits_per_year,
        spares_included: form.spares_included,
        spares_coverage_details: form.spares_coverage_details || null,
        spares_max_value: form.spares_max_value || 0,
        consumables_included: form.consumables_included,
        consumables_list: form.consumables_list || null,
        max_breakdowns_per_year: form.max_breakdowns_per_year || null,
        inclusions: form.inclusions || null,
        exclusions: form.exclusions || null,
        penalty_clause: form.penalty_clause || null,
        terms: form.terms || null,
        contact_person: form.contact_person || null,
        contact_phone: form.contact_phone || null,
        template_id: form.template_id || null,
        escalation_matrix: escalationMatrix as any,
        status: "Active",
      }).select().single();
      if (error) throw error;

      // Insert covered assets
      if (coveredAssets.length > 0 && contract) {
        const { error: assetError } = await supabase.from("contract_covered_assets").insert(
          coveredAssets.map(a => ({
            contract_id: contract.id,
            asset_name: a.asset_name,
            customer_asset_id: a.customer_asset_id || null,
            model: a.model || null,
            serial_number: a.serial_number || null,
            site_address: a.same_address ? (form.address || a.site_address) : a.site_address,
            coverage_notes: a.coverage_notes || null,
            same_sla_pm: a.same_sla_pm,
            same_address: a.same_address,
            custom_sla_response_hours: a.same_sla_pm ? null : a.custom_sla_response_hours,
            custom_sla_resolution_hours: a.same_sla_pm ? null : a.custom_sla_resolution_hours,
            custom_pm_frequency: a.same_sla_pm ? null : a.custom_pm_frequency,
            custom_pm_visits_per_year: a.same_sla_pm ? null : a.custom_pm_visits_per_year,
          }))
        );
        if (assetError) throw assetError;
      }

      // Insert linked spare parts
      if (linkedSpareParts.length > 0 && contract) {
        const { error: spError } = await supabase.from("contract_spare_parts").insert(
          linkedSpareParts.map(sp => ({
            contract_id: contract.id,
            spare_part_id: sp.spare_part_id,
            coverage_status: sp.coverage_status,
          }))
        );
        if (spError) throw spError;
      }

      // Auto-generate payment milestones
      if (contract && form.service_value > 0 && form.start_date && form.end_date) {
        const monthsMap: Record<string, number> = { Monthly: 1, Quarterly: 3, "Half-Yearly": 6, Annual: 12, "One-Time": 0 };
        const interval = monthsMap[form.billing_frequency] || 3;
        const milestones: any[] = [];
        const start = new Date(form.start_date);
        const end = new Date(form.end_date);

        if (interval === 0) {
          milestones.push({
            contract_id: contract.id,
            milestone_number: 1,
            due_date: form.start_date,
            amount: form.service_value,
            status: "Pending",
          });
        } else {
          let current = new Date(start);
          let num = 1;
          while (current <= end) {
            milestones.push({
              contract_id: contract.id,
              milestone_number: num,
              due_date: current.toISOString().split("T")[0],
              amount: form.service_value,
              status: "Pending",
            });
            num++;
            current.setMonth(current.getMonth() + interval);
          }
        }

        if (milestones.length > 0) {
          await supabase.from("payment_milestones").insert(milestones);
        }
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
        {/* Template Selector */}
        <div className="bg-card rounded-lg border p-5">
          <h2 className="font-semibold text-sm text-foreground border-b pb-2 mb-4">Contract Template (Optional)</h2>
          <div className="space-y-2">
            <Label>Apply a Template</Label>
            <Select value={form.template_id || "none"} onValueChange={(v) => v !== "none" ? applyTemplate(v) : setForm({ ...form, template_id: "" })}>
              <SelectTrigger><SelectValue placeholder="Select a template to auto-fill fields" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">— No Template —</SelectItem>
                {templates.map((t: any) => (
                  <SelectItem key={t.id} value={t.id}>{t.name} ({t.contract_type}){t.asset_category ? ` · ${t.asset_category}` : ""}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">Selecting a template will pre-fill contract type, SLA, PM, spares, and terms fields.</p>
          </div>
        </div>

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
            <div className="space-y-2">
              <Label>Address</Label>
              <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Service address" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
            <div className="space-y-2">
              <Label>Start Date *</Label>
              <Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>End Date *</Label>
              <Input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
            <div className="space-y-2">
              <Label>Service Value (₹)</Label>
              <Input type="number" value={form.service_value || ""} onChange={(e) => setForm({ ...form, service_value: parseFloat(e.target.value) || 0 })} placeholder="Per billing cycle" />
              <p className="text-[10px] text-muted-foreground">Service value based on billing frequency</p>
            </div>
            <div className="space-y-2">
              <Label>Annual Contract Value (₹)</Label>
              <Input type="number" value={annualContractValue} readOnly className="bg-muted/50" />
              <p className="text-[10px] text-muted-foreground">= Service Value × {billingMultiplier[form.billing_frequency] || 4} ({form.billing_frequency})</p>
            </div>
            <div className="space-y-2">
              <Label>Total Contract Value (₹)</Label>
              <Input type="number" value={totalContractValue} readOnly className="bg-muted/50" />
              <p className="text-[10px] text-muted-foreground">= Annual Value × contract period</p>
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
            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Max Spares Value (₹/Year)</Label>
                  <Input type="number" value={form.spares_max_value} onChange={(e) => setForm({ ...form, spares_max_value: parseFloat(e.target.value) || 0 })} placeholder="e.g. 50000" />
                </div>
                <div className="flex items-center gap-3 pt-6">
                  <Switch checked={form.consumables_included} onCheckedChange={(v) => setForm({ ...form, consumables_included: v })} />
                  <Label>Consumables included</Label>
                </div>
              </div>
              {form.consumables_included && (
                <div className="space-y-2">
                  <Label>Consumables List</Label>
                  <Textarea value={form.consumables_list} onChange={(e) => setForm({ ...form, consumables_list: e.target.value })} placeholder="Filters, belts, lubricants, gaskets, o-rings..." rows={2} />
                </div>
              )}
              <div className="space-y-2">
                <Label>Spares Coverage Details</Label>
                <Textarea value={form.spares_coverage_details} onChange={(e) => setForm({ ...form, spares_coverage_details: e.target.value })} placeholder="e.g. All OEM spares covered up to ₹50,000/year..." rows={3} />
              </div>
              <SparePartsPickerLocal value={linkedSpareParts} onChange={setLinkedSpareParts} />
            </div>
          )}
        </div>

        {/* Section 4: Covered Assets */}
        <div className="bg-card rounded-lg border p-5">
          <div className="flex items-center justify-between border-b pb-2 mb-4">
            <h2 className="font-semibold text-sm text-foreground">Covered Assets ({coveredAssets.length})</h2>
          </div>

          {form.customer_id && customerAssets.length > 0 && (
            <div className="mb-4 space-y-2">
              <div className="flex items-center gap-2 bg-muted/50 border rounded-md px-3 py-1.5">
                <Search size={14} className="text-muted-foreground" />
                <input
                  value={assetSearch}
                  onChange={(e) => setAssetSearch(e.target.value)}
                  placeholder="Search customer assets..."
                  className="bg-transparent text-sm outline-none w-full placeholder:text-muted-foreground"
                />
              </div>
              <div className="max-h-[200px] overflow-y-auto border rounded-lg divide-y">
                {customerAssets
                  .filter((a: any) => {
                    if (!assetSearch) return true;
                    const q = assetSearch.toLowerCase();
                    return a.asset_name.toLowerCase().includes(q) || (a.serial_number || "").toLowerCase().includes(q) || (a.model || "").toLowerCase().includes(q) || (a.category || "").toLowerCase().includes(q);
                  })
                  .map((a: any) => {
                    const alreadyAdded = coveredAssets.some(ca => ca.customer_asset_id === a.id);
                    return (
                      <div key={a.id} className="flex items-center justify-between px-3 py-2 text-xs hover:bg-muted/50">
                        <div>
                          <span className="font-medium text-foreground">{a.asset_name}</span>
                          {a.serial_number && <span className="text-muted-foreground ml-2">S/N: {a.serial_number}</span>}
                          {a.model && <span className="text-muted-foreground ml-2">Model: {a.model}</span>}
                          <span className="text-muted-foreground ml-2">{a.category}</span>
                        </div>
                        <Button
                          variant={alreadyAdded ? "ghost" : "outline"}
                          size="sm"
                          className="h-6 text-[10px]"
                          disabled={alreadyAdded}
                          onClick={() => addFromCustomerAsset(a.id)}
                        >
                          {alreadyAdded ? "Added" : "Add"}
                        </Button>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {coveredAssets.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              {form.customer_id ? "No assets added. Select assets from the customer's asset master above." : "Select a customer first to add covered assets."}
            </p>
          ) : (
            <div className="space-y-4">
              {coveredAssets.map((asset, i) => (
                <div key={i} className="p-4 bg-muted/50 rounded-lg space-y-3">
                  {/* Asset info row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="font-medium text-sm text-foreground">{asset.asset_name}</div>
                      <div className="text-xs text-muted-foreground">
                        {[asset.model && `Model: ${asset.model}`, asset.serial_number && `S/N: ${asset.serial_number}`].filter(Boolean).join(" · ") || "No model/serial info"}
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" className="text-destructive h-7 text-xs" onClick={() => removeAssetRow(i)}>Remove</Button>
                  </div>

                  {/* Same Address checkbox */}
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={asset.same_address}
                      onCheckedChange={(v) => updateAssetRow(i, "same_address", !!v)}
                    />
                    <Label className="text-xs text-muted-foreground">Same address as contract</Label>
                  </div>
                  {!asset.same_address && (
                    <div className="space-y-1">
                      <Label className="text-xs">Site Address</Label>
                      <Input className="h-8 text-xs" value={asset.site_address} onChange={(e) => updateAssetRow(i, "site_address", e.target.value)} placeholder="Enter asset-specific address" />
                    </div>
                  )}

                  {/* Same SLA & PM checkbox */}
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={asset.same_sla_pm}
                      onCheckedChange={(v) => updateAssetRow(i, "same_sla_pm", !!v)}
                    />
                    <Label className="text-xs text-muted-foreground">Same SLA & PM schedule as contract</Label>
                  </div>
                  {!asset.same_sla_pm && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-background rounded-md border">
                      <div className="space-y-1">
                        <Label className="text-xs">Response (hrs)</Label>
                        <Select value={String(asset.custom_sla_response_hours)} onValueChange={(v) => updateAssetRow(i, "custom_sla_response_hours", Number(v))}>
                          <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {[1, 2, 4, 8, 12, 24, 48].map(h => <SelectItem key={h} value={String(h)}>{h}h</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Resolution (hrs)</Label>
                        <Select value={String(asset.custom_sla_resolution_hours)} onValueChange={(v) => updateAssetRow(i, "custom_sla_resolution_hours", Number(v))}>
                          <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {[4, 8, 12, 24, 48, 72, 168].map(h => <SelectItem key={h} value={String(h)}>{h}h</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">PM Frequency</Label>
                        <Select value={asset.custom_pm_frequency} onValueChange={(v) => {
                          const visits: Record<string, number> = { Monthly: 12, "Bi-Monthly": 6, Quarterly: 4, "Half-Yearly": 2, Annual: 1 };
                          const updated = [...coveredAssets];
                          updated[i].custom_pm_frequency = v;
                          updated[i].custom_pm_visits_per_year = visits[v] || 4;
                          setCoveredAssets(updated);
                        }}>
                          <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {["Monthly", "Bi-Monthly", "Quarterly", "Half-Yearly", "Annual"].map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">PM Visits/Yr</Label>
                        <Input className="h-8 text-xs" type="number" value={asset.custom_pm_visits_per_year} onChange={(e) => updateAssetRow(i, "custom_pm_visits_per_year", parseInt(e.target.value) || 0)} />
                      </div>
                    </div>
                  )}

                  {/* Coverage notes */}
                  <div className="space-y-1">
                    <Label className="text-xs">Coverage Notes</Label>
                    <Input className="h-8 text-xs" value={asset.coverage_notes} onChange={(e) => updateAssetRow(i, "coverage_notes", e.target.value)} placeholder="Optional notes about this asset's coverage" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Escalation Matrix */}
        <div className="bg-card rounded-lg border p-5">
          <h2 className="font-semibold text-sm text-foreground border-b pb-2 mb-4">Escalation Matrix</h2>
          <p className="text-xs text-muted-foreground mb-3">Define escalation contacts (L1, L2, L3...) for SLA breaches and issue resolution.</p>
          <EscalationMatrix value={escalationMatrix} onChange={setEscalationMatrix} />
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
