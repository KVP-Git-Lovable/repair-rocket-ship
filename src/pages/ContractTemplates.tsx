import { useState } from "react";
import { Plus, Search, FileText, Edit, Trash2, Loader2 } from "lucide-react";
import TemplateSpareParts from "@/components/contract/TemplateSpareParts";
import EscalationMatrix, { type EscalationLevel } from "@/components/contract/EscalationMatrix";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import CollapsibleSection from "@/components/contract/CollapsibleSection";
import { CommercialSection, CoverageSection, PenaltySection, PmProgramSection, RenewalSection, ScopeSection, SlaSection } from "@/components/contract/ContractTermsSections";
import { getPmProgram, newContractTerms, normalizeFrequency, pickContractTerms, pmTaskLabel } from "@/lib/contractTerms";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const contractTypes = ["AMC", "Warranty", "Service Agreement"];
const coverageTypes = ["Comprehensive", "Non-Comprehensive", "Labor-Only"];

export default function ContractTemplates() {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>({});

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ["contract-templates"],
    queryFn: async () => {
      const { data, error } = await supabase.from("contract_templates").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  // Fetch distinct asset categories from customer_assets for the lookup
  const { data: assetCategories = [] } = useQuery({
    queryKey: ["asset-categories-lookup"],
    queryFn: async () => {
      const { data, error } = await supabase.from("customer_assets").select("category").order("category");
      if (error) throw error;
      const unique = [...new Set((data || []).map((a: any) => a.category).filter(Boolean))];
      return unique as string[];
    },
  });

  const filtered = templates.filter((t: any) => {
    if (!search) return true;
    return t.name.toLowerCase().includes(search.toLowerCase()) || (t.description || "").toLowerCase().includes(search.toLowerCase());
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        ...pickContractTerms(form),
        name: form.name,
        description: form.description || null,
        contract_type: form.contract_type || "AMC",
        coverage_type: form.coverage_type || "Comprehensive",
        sla_response_hours: form.sla_response_hours || 4,
        sla_resolution_hours: form.sla_resolution_hours || 24,
        pm_frequency: getPmProgram(form)[0].frequency,
        pm_visits_per_year: form.pm_visits_per_year || 4,
        spares_included: form.spares_included || false,
        spares_max_value: form.spares_max_value || 0,
        spares_coverage_details: form.spares_coverage_details || null,
        consumables_included: form.consumables_included || false,
        consumables_list: form.consumables_list || null,
        inclusions: form.inclusions || null,
        exclusions: form.exclusions || null,
        penalty_clause: form.penalty_clause || null,
        billing_frequency: normalizeFrequency(form.billing_frequency || "Quarterly"),
        working_hours: form.working_hours || "9 AM - 6 PM",
        working_days: form.working_days || "Mon-Sat",
        max_breakdowns_per_year: form.max_breakdowns_per_year || null,
        auto_renew: form.auto_renew || false,
        annual_value: form.annual_value || 0,
        terms: form.terms || null,
        asset_category: form.asset_category || null,
        escalation_matrix: form.escalation_matrix || [],
        updated_at: new Date().toISOString(),
      };
      if (form.id) {
        const { error } = await supabase.from("contract_templates").update(payload).eq("id", form.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("contract_templates").insert({ ...payload, created_by: user?.id });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contract-templates"] });
      setDialogOpen(false);
      setForm({});
      toast.success(form.id ? "Template updated" : "Template created");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("contract_templates").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contract-templates"] });
      toast.success("Template deleted");
    },
    onError: (e) => toast.error(e.message),
  });

  const patch = (changes: Record<string, any>) => setForm((prev: any) => ({ ...prev, ...changes }));

  const openCreate = () => {
    setForm({ ...newContractTerms(), contract_type: "AMC", coverage_type: "Comprehensive", sla_response_hours: 4, sla_resolution_hours: 24, pm_frequency: "Quarterly", pm_visits_per_year: 4, billing_frequency: "Quarterly", working_hours: "9 AM - 6 PM", working_days: "Mon-Sat", escalation_matrix: [{ level: 1, name: "", phone: "", email: "" }] });
    setEditing(false);
    setDialogOpen(true);
  };

  const openEdit = (t: any) => {
    setForm({ ...t });
    setEditing(true);
    setDialogOpen(true);
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div>
          <h1 className="page-title">Contract Templates</h1>
          <p className="page-subtitle">Reusable service contract templates for quick contract creation</p>
        </div>
        <Button className="gap-2" size={isMobile ? "sm" : "default"} onClick={openCreate}>
          <Plus size={16} /> {!isMobile && "New Template"}
        </Button>
      </div>

      <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 mb-4 w-full sm:w-80">
        <Search size={14} className="text-muted-foreground" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search templates..." className="bg-transparent text-sm outline-none w-full placeholder:text-muted-foreground" />
      </div>

      {isLoading ? (
        <div className="bg-card rounded-lg border p-12 text-center"><Loader2 className="animate-spin mx-auto text-muted-foreground" /></div>
      ) : filtered.length === 0 ? (
        <div className="bg-card rounded-lg border p-12 text-center">
          <FileText size={40} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">{templates.length === 0 ? "No templates yet. Create your first contract template!" : "No templates match your search."}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((t: any) => (
            <div key={t.id} className="bg-card rounded-lg border p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="font-semibold text-sm text-foreground">{t.name}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{t.description || "No description"}</div>
                </div>
                <span className="status-badge text-[10px] status-resolved">{t.contract_type}</span>
              </div>
              <div className="space-y-1 text-xs text-muted-foreground mb-3">
                {t.asset_category && <div>Asset: {t.asset_category}</div>}
                <div>Coverage: {t.coverage_type} · SLA: {t.sla_response_hours}h / {t.sla_resolution_hours}h</div>
                <div>PM: {getPmProgram(t).map(pmTaskLabel).join(", ")} ({t.pm_visits_per_year}x/yr) · Billing: {t.billing_frequency}</div>
                {t.spares_included && <div>Spares included (Max: ₹{Number(t.spares_max_value || 0).toLocaleString()})</div>}
                {t.annual_value > 0 && <div>Annual Value: ₹{Number(t.annual_value).toLocaleString()}</div>}
              </div>
              <div className="flex items-center gap-2 pt-2 border-t">
                <Button variant="ghost" size="sm" className="gap-1 text-xs h-7" onClick={() => openEdit(t)}><Edit size={12} /> Edit</Button>
                <Button variant="ghost" size="sm" className="gap-1 text-xs h-7 text-destructive hover:text-destructive" onClick={() => deleteMutation.mutate(t.id)}><Trash2 size={12} /> Delete</Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={(o) => { if (!o) { setDialogOpen(false); setForm({}); } else setDialogOpen(true); }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Edit Template" : "Create Contract Template"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <CollapsibleSection title="Basic Details" summary={[form.contract_type, form.coverage_type].filter(Boolean).join(" · ")} defaultOpen>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><Label className="text-xs">Template Name *</Label><Input value={form.name || ""} onChange={(e) => patch({ name: e.target.value })} placeholder="e.g. Standard AMC - HVAC" /></div>
                <div><Label className="text-xs">Contract Type</Label>
                  <Select value={form.contract_type || "AMC"} onValueChange={(v) => patch({ contract_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{contractTypes.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div><Label className="text-xs">Description</Label><Textarea value={form.description || ""} onChange={(e) => patch({ description: e.target.value })} rows={2} placeholder="Template description..." /></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><Label className="text-xs">Asset Covered (Category)</Label>
                  <Select value={form.asset_category || "none"} onValueChange={(v) => patch({ asset_category: v === "none" ? null : v })}>
                    <SelectTrigger><SelectValue placeholder="Select asset category" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">— None —</SelectItem>
                      {assetCategories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div><Label className="text-xs">Coverage Type</Label>
                  <Select value={form.coverage_type || "Comprehensive"} onValueChange={(v) => patch({ coverage_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{coverageTypes.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label className="text-xs">Annual Value (₹)</Label><Input type="number" value={form.annual_value || ""} onChange={(e) => patch({ annual_value: Number(e.target.value) })} /></div>
              </div>
            </CollapsibleSection>

            <RenewalSection value={form} onChange={patch} />
            <ScopeSection value={form} onChange={patch} />
            <CoverageSection value={form} onChange={patch}>
              {/* Linked spare parts need a saved template */}
              {form.id ? (
                <TemplateSpareParts templateId={form.id} />
              ) : (
                <p className="text-xs text-muted-foreground">Save the template first, then you can link specific spare parts.</p>
              )}
            </CoverageSection>
            <PenaltySection value={form} onChange={patch} />
            <SlaSection value={form} onChange={patch} />
            <PmProgramSection value={form} onChange={patch} />
            <CommercialSection value={form} onChange={patch} showBillingFrequency />

            <CollapsibleSection title="Terms & Conditions" summary={form.terms ? "Added" : "None"}>
              <Textarea aria-label="Terms & Conditions" value={form.terms || ""} onChange={(e) => patch({ terms: e.target.value })} rows={4} placeholder="General terms and conditions..." />
            </CollapsibleSection>

            <CollapsibleSection title="Escalation Matrix" summary={`${(form.escalation_matrix || []).length} level(s)`}>
              <p className="text-xs text-muted-foreground">Define escalation contacts that will be applied when this template is used.</p>
              <EscalationMatrix
                value={(form.escalation_matrix as EscalationLevel[]) || []}
                onChange={(levels) => patch({ escalation_matrix: levels })}
              />
            </CollapsibleSection>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setDialogOpen(false); setForm({}); }}>Cancel</Button>
            <Button onClick={() => saveMutation.mutate()} disabled={!form.name || saveMutation.isPending}>
              {saveMutation.isPending ? "Saving..." : editing ? "Update" : "Create Template"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
