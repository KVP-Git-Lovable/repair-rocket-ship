import { useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Edit, Save, Trash2, Shield, Clock, Wrench, CheckCircle2, XCircle, Calendar, DollarSign, FileText, MapPin, Zap, Search, Plus } from "lucide-react";
import ContractSpareParts from "@/components/contract/ContractSpareParts";
import ContractPaymentMilestones from "@/components/contract/ContractPaymentMilestones";
import EscalationMatrix, { type EscalationLevel } from "@/components/contract/EscalationMatrix";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const statusBadge: Record<string, string> = { Active: "status-resolved", Expired: "status-critical", "Pending Renewal": "status-progress", Draft: "status-open", Suspended: "status-critical", Cancelled: "status-critical" };

function proposePMDates(startDate: string, endDate: string, frequency: string): string[] {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const months: Record<string, number> = { Monthly: 1, "Bi-Monthly": 2, Quarterly: 3, "Half-Yearly": 6, Annual: 12 };
  const interval = months[frequency] || 3;
  const dates: string[] = [];
  const current = new Date(start);
  current.setMonth(current.getMonth() + interval);
  while (current <= end) {
    dates.push(current.toISOString().split("T")[0]);
    current.setMonth(current.getMonth() + interval);
  }
  return dates;
}

export default function ServiceContractDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState<any>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [pmDialogOpen, setPmDialogOpen] = useState(false);
  const [proposedDates, setProposedDates] = useState<string[]>([]);
  const [creatingPM, setCreatingPM] = useState(false);
  const [assetSearch, setAssetSearch] = useState("");

  const { data: contract, isLoading } = useQuery({
    queryKey: ["contract", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("contracts").select("*").eq("id", id!).single();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  const { data: coveredAssets = [] } = useQuery({
    queryKey: ["contract-assets", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("contract_covered_assets").select("*").eq("contract_id", id!).order("created_at");
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  const { data: relatedTickets = [] } = useQuery({
    queryKey: ["contract-tickets", contract?.customer_name],
    queryFn: async () => {
      const { data, error } = await supabase.from("tickets").select("id, ticket_number, issue, status, priority, created_at").eq("customer_name", contract!.customer_name).order("created_at", { ascending: false }).limit(10);
      if (error) throw error;
      return data;
    },
    enabled: !!contract?.customer_name,
  });

  const { data: customerAssets = [] } = useQuery({
    queryKey: ["customer-assets-for-contract", contract?.customer_id],
    queryFn: async () => {
      const { data, error } = await supabase.from("customer_assets").select("*").eq("customer_id", contract!.customer_id!).order("asset_name");
      if (error) throw error;
      return data;
    },
    enabled: !!contract?.customer_id,
  });

  const addAssetMutation = useMutation({
    mutationFn: async (assetId: string) => {
      const asset = customerAssets.find((a: any) => a.id === assetId);
      if (!asset) throw new Error("Asset not found");
      const { error } = await supabase.from("contract_covered_assets").insert({
        contract_id: id!,
        asset_name: asset.asset_name,
        customer_asset_id: asset.id,
        model: asset.model || null,
        serial_number: asset.serial_number || null,
        site_address: asset.site_address || contract?.address || null,
        same_sla_pm: true,
        same_address: true,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contract-assets", id] });
      toast.success("Asset added");
    },
    onError: (e) => toast.error(e.message),
  });

  const removeAssetMutation = useMutation({
    mutationFn: async (assetRecordId: string) => {
      const { error } = await supabase.from("contract_covered_assets").delete().eq("id", assetRecordId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contract-assets", id] });
      toast.success("Asset removed");
    },
    onError: (e) => toast.error(e.message),
  });

  const updateContract = useMutation({
    mutationFn: async (updates: any) => {
      const { error } = await supabase.from("contracts").update({ ...updates, updated_at: new Date().toISOString() }).eq("id", id!);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contract", id] });
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
      setEditing(false);
      toast.success("Contract updated");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteContract = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("contracts").delete().eq("id", id!);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
      toast.success("Contract deleted");
      navigate("/service-contracts");
    },
    onError: (e) => toast.error(e.message),
  });

  const startEdit = () => {
    setEditData({ ...contract });
    setEditing(true);
  };

  const saveEdit = () => {
    if (!editData) return;
    const { id: _, created_at, ...updates } = editData;
    updateContract.mutate(updates);
  };

  const setField = (field: string, value: any) => {
    setEditData((prev: any) => ({ ...prev, [field]: value }));
  };

  const handleProposePM = () => {
    if (!contract) return;
    const dates = proposePMDates(contract.start_date, contract.end_date, contract.pm_frequency || "Quarterly");
    setProposedDates(dates);
    setPmDialogOpen(true);
  };

  const createPMSchedules = async () => {
    if (!contract || proposedDates.length === 0) return;
    setCreatingPM(true);
    try {
      // Create PM schedules for each covered asset on each proposed date
      const assets = coveredAssets.length > 0 ? coveredAssets : [{ asset_name: contract.asset_name || "General", site_address: contract.address }];
      const schedules = proposedDates.flatMap(date =>
        assets.map((asset: any) => ({
          contract_id: contract.id,
          customer_id: contract.customer_id,
          customer_name: contract.customer_name,
          asset_id: asset.customer_asset_id || null,
          asset_name: asset.asset_name,
          site_address: asset.same_address !== false ? (contract.address || asset.site_address) : asset.site_address,
          scheduled_date: date,
          scheduled_time: "09:00",
          pm_type: contract.pm_frequency || "Quarterly",
          status: "Scheduled",
        }))
      );

      const { error } = await supabase.from("pm_schedules").insert(schedules);
      if (error) throw error;

      toast.success(`Created ${schedules.length} PM schedules`);
      setPmDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["pm-schedules"] });
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setCreatingPM(false);
    }
  };

  if (isLoading) return <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading...</div>;
  if (!contract) return <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Contract not found</div>;

  const data = editing ? editData : contract;
  const now = new Date();
  const daysLeft = Math.ceil((new Date(contract.end_date).getTime() - now.getTime()) / 86400000);
  const isExpired = daysLeft < 0;
  const isExpiring = daysLeft > 0 && daysLeft < 90;
  const priorityClass: Record<string, string> = { Critical: "status-critical", High: "status-critical", Medium: "status-progress", Low: "status-open" };
  const statusClassTicket: Record<string, string> = { Open: "status-open", "In Progress": "status-progress", Escalated: "status-critical", Resolved: "status-resolved" };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate("/service-contracts")} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft size={16} /> Back
        </button>
        <div className="flex-1" />
        {!editing ? (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleProposePM} className="gap-1.5"><Zap size={14} /> Propose PM Dates</Button>
            <Button variant="outline" size="sm" onClick={startEdit} className="gap-1.5"><Edit size={14} /> Edit</Button>
            <Button variant="destructive" size="sm" onClick={() => setDeleteOpen(true)} className="gap-1.5"><Trash2 size={14} /> Delete</Button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditing(false)}>Cancel</Button>
            <Button size="sm" onClick={saveEdit} disabled={updateContract.isPending} className="gap-1.5"><Save size={14} /> {updateContract.isPending ? "Saving..." : "Save"}</Button>
          </div>
        )}
      </div>

      {/* Contract header */}
      <div className="bg-card rounded-lg border p-5 mb-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-2">
          <span className="font-mono text-primary font-semibold text-lg">{contract.contract_number}</span>
          {editing ? (
            <Select value={data.status} onValueChange={(v) => setField("status", v)}>
              <SelectTrigger className="h-7 w-[160px] text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {["Active", "Draft", "Pending Renewal", "Suspended", "Cancelled", "Expired"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          ) : (
            <span className={`status-badge ${statusBadge[data.status] || "status-open"}`}>{data.status}</span>
          )}
          {editing ? (
            <Select value={data.contract_type} onValueChange={(v) => setField("contract_type", v)}>
              <SelectTrigger className="h-7 w-[160px] text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="AMC">AMC</SelectItem>
                <SelectItem value="Warranty">Warranty</SelectItem>
                <SelectItem value="Service Agreement">Service Agreement</SelectItem>
              </SelectContent>
            </Select>
          ) : (
            <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{data.contract_type}</span>
          )}
          {editing ? (
            <Select value={data.coverage_type || "Comprehensive"} onValueChange={(v) => setField("coverage_type", v)}>
              <SelectTrigger className="h-7 w-[180px] text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Comprehensive">Comprehensive</SelectItem>
                <SelectItem value="Non-Comprehensive">Non-Comprehensive</SelectItem>
                <SelectItem value="Labor-Only">Labor-Only</SelectItem>
              </SelectContent>
            </Select>
          ) : (
            <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{data.coverage_type || "Comprehensive"}</span>
          )}
          <span className={`text-xs font-medium sm:ml-auto ${isExpired ? "text-destructive" : isExpiring ? "text-[hsl(var(--warning))]" : "text-[hsl(var(--success))]"}`}>
            {isExpired ? "Expired" : `${daysLeft} days remaining`}
          </span>
        </div>
        <h1 className="text-lg font-semibold text-foreground">{contract.customer_name}</h1>
        {editing ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-2">
            <div className="space-y-1"><Label className="text-xs">Contact Person</Label><Input className="h-8 text-sm" value={data.contact_person || ""} onChange={(e) => setField("contact_person", e.target.value)} /></div>
            <div className="space-y-1"><Label className="text-xs">Contact Phone</Label><Input className="h-8 text-sm" value={data.contact_phone || ""} onChange={(e) => setField("contact_phone", e.target.value)} /></div>
            <div className="space-y-1"><Label className="text-xs">Address</Label><Input className="h-8 text-sm" value={data.address || ""} onChange={(e) => setField("address", e.target.value)} /></div>
          </div>
        ) : (
          <>
            {contract.contact_person && <p className="text-sm text-muted-foreground">{contract.contact_person} · {contract.contact_phone}</p>}
            {contract.address && (
              <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1"><MapPin size={12} /> {contract.address}</p>
            )}
          </>
        )}
      </div>

      {/* Key metrics */}
      {(() => {
        const billingMultiplier: Record<string, number> = { Monthly: 12, Quarterly: 4, "Half-Yearly": 2, Annual: 1, "One-Time": 1 };
        const sv = Number((data as any).service_value || 0);
        const bf = data.billing_frequency || "Quarterly";
        const annualVal = sv > 0 ? sv * (billingMultiplier[bf] || 4) : Number(data.value || 0);
        const startD = new Date(data.start_date);
        const endD = new Date(data.end_date);
        const years = Math.max(0, (endD.getTime() - startD.getTime()) / (365.25 * 86400000));
        const totalVal = Math.round(annualVal * years);

        return (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-4">
            <div className="stat-card">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><Calendar size={12} /> Period</div>
              {editing ? (
                <div className="space-y-1">
                  <Input type="date" className="h-7 text-xs" value={data.start_date} onChange={(e) => setField("start_date", e.target.value)} />
                  <Input type="date" className="h-7 text-xs" value={data.end_date} onChange={(e) => setField("end_date", e.target.value)} />
                </div>
              ) : (
                <div className="text-sm font-medium text-foreground">{contract.start_date} → {contract.end_date}</div>
              )}
            </div>
            <div className="stat-card">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><DollarSign size={12} /> Service Value</div>
              {editing ? (
                <Input type="number" className="h-7 text-xs" value={(data as any).service_value || 0} onChange={(e) => setField("service_value", parseFloat(e.target.value) || 0)} />
              ) : (
                <>
                  <div className="text-sm font-medium text-foreground">₹{sv.toLocaleString()}</div>
                  <div className="text-[10px] text-muted-foreground">per {bf.toLowerCase()} cycle</div>
                </>
              )}
              {editing && (
                <Select value={data.billing_frequency || "Quarterly"} onValueChange={(v) => setField("billing_frequency", v)}>
                  <SelectTrigger className="h-7 text-xs mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["Monthly", "Quarterly", "Half-Yearly", "Annual", "One-Time"].map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
            </div>
            <div className="stat-card">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><DollarSign size={12} /> Annual Value</div>
              <div className="text-sm font-medium text-foreground">₹{annualVal.toLocaleString()}</div>
              <div className="text-[10px] text-muted-foreground">{bf} billing</div>
            </div>
            <div className="stat-card">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><DollarSign size={12} /> Total Value</div>
              <div className="text-sm font-medium text-foreground">₹{totalVal.toLocaleString()}</div>
              <div className="text-[10px] text-muted-foreground">{years.toFixed(1)} years</div>
            </div>
            <div className="stat-card">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><Clock size={12} /> SLA Response</div>
              {editing ? (
                <Select value={String(data.sla_response_hours || 4)} onValueChange={(v) => setField("sla_response_hours", Number(v))}>
                  <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>{[1, 2, 4, 8, 12, 24, 48].map(h => <SelectItem key={h} value={String(h)}>{h} hours</SelectItem>)}</SelectContent>
                </Select>
              ) : (
                <div className="text-sm font-medium text-foreground">{data.sla_response_hours || 4} hours</div>
              )}
            </div>
            <div className="stat-card">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><Wrench size={12} /> SLA Resolution</div>
              {editing ? (
                <Select value={String(data.sla_resolution_hours || 24)} onValueChange={(v) => setField("sla_resolution_hours", Number(v))}>
                  <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>{[4, 8, 12, 24, 48, 72, 168].map(h => <SelectItem key={h} value={String(h)}>{h} hours</SelectItem>)}</SelectContent>
                </Select>
              ) : (
                <div className="text-sm font-medium text-foreground">{data.sla_resolution_hours || 24} hours</div>
              )}
            </div>
          </div>
        );
      })()}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        {/* SLA & PM Details */}
        <div className="bg-card rounded-lg border p-5 space-y-4">
          <h2 className="font-semibold text-sm text-foreground border-b pb-2">SLA & Preventive Maintenance</h2>
          {editing ? (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1"><Label className="text-xs">Working Hours</Label>
                <Select value={data.working_hours || "9 AM - 6 PM"} onValueChange={(v) => setField("working_hours", v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="9 AM - 6 PM">9 AM - 6 PM</SelectItem><SelectItem value="8 AM - 8 PM">8 AM - 8 PM</SelectItem><SelectItem value="24x7">24x7</SelectItem></SelectContent>
                </Select>
              </div>
              <div className="space-y-1"><Label className="text-xs">Working Days</Label>
                <Select value={data.working_days || "Mon-Sat"} onValueChange={(v) => setField("working_days", v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="Mon-Fri">Mon-Fri</SelectItem><SelectItem value="Mon-Sat">Mon-Sat</SelectItem><SelectItem value="All Days">All Days</SelectItem></SelectContent>
                </Select>
              </div>
              <div className="space-y-1"><Label className="text-xs">PM Frequency</Label>
                <Select value={data.pm_frequency || "Quarterly"} onValueChange={(v) => {
                  const visits: Record<string, number> = { Monthly: 12, "Bi-Monthly": 6, Quarterly: 4, "Half-Yearly": 2, Annual: 1 };
                  setEditData((prev: any) => ({ ...prev, pm_frequency: v, pm_visits_per_year: visits[v] || 4 }));
                }}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>{["Monthly", "Bi-Monthly", "Quarterly", "Half-Yearly", "Annual"].map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1"><Label className="text-xs">PM Visits / Year</Label><Input className="h-8 text-xs" type="number" value={data.pm_visits_per_year || 4} onChange={(e) => setField("pm_visits_per_year", parseInt(e.target.value) || 0)} /></div>
              <div className="space-y-1"><Label className="text-xs">Max Breakdowns / Year</Label><Input className="h-8 text-xs" type="number" value={data.max_breakdowns_per_year || 0} onChange={(e) => setField("max_breakdowns_per_year", parseInt(e.target.value) || 0)} placeholder="0 = Unlimited" /></div>
              <div className="flex items-center gap-2 pt-5"><Switch checked={data.auto_renew || false} onCheckedChange={(v) => setField("auto_renew", v)} /><Label className="text-xs">Auto-Renew</Label></div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <div><Label className="text-xs text-muted-foreground">Working Hours</Label><p className="text-sm">{data.working_hours || "9 AM - 6 PM"}</p></div>
              <div><Label className="text-xs text-muted-foreground">Working Days</Label><p className="text-sm">{data.working_days || "Mon-Sat"}</p></div>
              <div><Label className="text-xs text-muted-foreground">PM Frequency</Label><p className="text-sm">{data.pm_frequency || "Quarterly"}</p></div>
              <div><Label className="text-xs text-muted-foreground">PM Visits / Year</Label><p className="text-sm">{data.pm_visits_per_year || 4}</p></div>
              <div><Label className="text-xs text-muted-foreground">Max Breakdowns / Year</Label><p className="text-sm">{data.max_breakdowns_per_year || "Unlimited"}</p></div>
              <div><Label className="text-xs text-muted-foreground">Auto-Renew</Label><p className="text-sm">{data.auto_renew ? "Yes" : "No"}</p></div>
            </div>
          )}
          {!editing && data.penalty_clause && (
            <div><Label className="text-xs text-muted-foreground">Penalty Clause</Label><p className="text-sm text-foreground">{data.penalty_clause}</p></div>
          )}
          {editing && (
            <div className="space-y-1"><Label className="text-xs">Penalty Clause</Label><Input className="h-8 text-xs" value={data.penalty_clause || ""} onChange={(e) => setField("penalty_clause", e.target.value)} /></div>
          )}
        </div>

        {/* Spares */}
        <div className="bg-card rounded-lg border p-5 space-y-4">
          <h2 className="font-semibold text-sm text-foreground border-b pb-2">Spares Coverage</h2>
          {editing ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Switch checked={data.spares_included || false} onCheckedChange={(v) => setField("spares_included", v)} />
                <Label className="text-sm">Spare parts included</Label>
              </div>
              {data.spares_included && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Max Spares Value (₹/Year)</Label>
                      <Input className="h-8 text-xs" type="number" value={(data as any).spares_max_value || 0} onChange={(e) => setField("spares_max_value", parseFloat(e.target.value) || 0)} />
                    </div>
                    <div className="flex items-center gap-2 pt-5">
                      <Switch checked={(data as any).consumables_included || false} onCheckedChange={(v) => setField("consumables_included", v)} />
                      <Label className="text-xs">Consumables Included</Label>
                    </div>
                  </div>
                  {(data as any).consumables_included && (
                    <div className="space-y-1">
                      <Label className="text-xs">Consumables List</Label>
                      <Textarea className="text-xs" value={(data as any).consumables_list || ""} onChange={(e) => setField("consumables_list", e.target.value)} placeholder="Filters, belts, lubricants, gaskets..." rows={2} />
                    </div>
                  )}
                  <div className="space-y-1">
                    <Label className="text-xs">Spares Coverage Details</Label>
                    <Textarea className="text-xs" value={data.spares_coverage_details || ""} onChange={(e) => setField("spares_coverage_details", e.target.value)} placeholder="Coverage details..." rows={2} />
                  </div>
                  <ContractSpareParts contractId={id!} />
                </>
              )}
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 mb-2">
                {data.spares_included ? (
                  <span className="flex items-center gap-1.5 text-sm text-[hsl(var(--success))] font-medium"><CheckCircle2 size={16} /> Spares Included</span>
                ) : (
                  <span className="flex items-center gap-1.5 text-sm text-muted-foreground"><XCircle size={16} /> Spares Not Included</span>
                )}
              </div>
              {data.spares_included && (
                <div className="space-y-2">
                  {(data as any).spares_max_value > 0 && (
                    <p className="text-sm"><span className="text-muted-foreground">Max Value:</span> <strong>₹{Number((data as any).spares_max_value).toLocaleString()}/year</strong></p>
                  )}
                  <p className="text-sm">
                    <span className="text-muted-foreground">Consumables:</span>{" "}
                    {(data as any).consumables_included ? (
                      <span className="text-[hsl(var(--success))]">Included</span>
                    ) : (
                      <span className="text-muted-foreground">Not Included</span>
                    )}
                  </p>
                  {(data as any).consumables_included && (data as any).consumables_list && (
                    <p className="text-xs text-muted-foreground bg-muted/50 rounded-lg p-2">{(data as any).consumables_list}</p>
                  )}
                  {data.spares_coverage_details && (
                    <p className="text-sm text-muted-foreground bg-muted/50 rounded-lg p-3">{data.spares_coverage_details}</p>
                  )}
                  <ContractSpareParts contractId={id!} readOnly />
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Covered Assets */}
      <div className="bg-card rounded-lg border p-5 mb-4">
        <h2 className="font-semibold text-sm text-foreground border-b pb-2 mb-3 flex items-center gap-2">
          <Shield size={14} /> Covered Assets ({coveredAssets.length})
        </h2>

        {/* Add asset section (when editing) */}
        {editing && contract?.customer_id && customerAssets.length > 0 && (
          <div className="mb-4 space-y-2">
            <div className="flex items-center gap-2 bg-muted/50 border rounded-md px-3 py-1.5">
              <Search size={14} className="text-muted-foreground" />
              <input
                value={assetSearch}
                onChange={(e) => setAssetSearch(e.target.value)}
                placeholder="Search customer assets to add..."
                className="bg-transparent text-sm outline-none w-full placeholder:text-muted-foreground"
              />
            </div>
            <div className="max-h-[200px] overflow-y-auto border rounded-lg divide-y">
              {customerAssets
                .filter((a: any) => {
                  if (!assetSearch) return true;
                  const q = assetSearch.toLowerCase();
                  return a.asset_name.toLowerCase().includes(q) || (a.serial_number || "").toLowerCase().includes(q) || (a.model || "").toLowerCase().includes(q);
                })
                .map((a: any) => {
                  const alreadyAdded = coveredAssets.some((ca: any) => ca.customer_asset_id === a.id);
                  return (
                    <div key={a.id} className="flex items-center justify-between px-3 py-2 text-xs hover:bg-muted/50">
                      <div>
                        <span className="font-medium text-foreground">{a.asset_name}</span>
                        {a.serial_number && <span className="text-muted-foreground ml-2">S/N: {a.serial_number}</span>}
                        {a.model && <span className="text-muted-foreground ml-2">Model: {a.model}</span>}
                      </div>
                      <Button
                        variant={alreadyAdded ? "ghost" : "outline"}
                        size="sm"
                        className="h-6 text-[10px]"
                        disabled={alreadyAdded || addAssetMutation.isPending}
                        onClick={() => addAssetMutation.mutate(a.id)}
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
          <p className="text-sm text-muted-foreground text-center py-4">No specific assets linked to this contract.</p>
        ) : (
          <div className="space-y-3">
            {coveredAssets.map((a: any) => (
              <div key={a.id} className="p-3 bg-muted/50 rounded-lg">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-medium text-sm text-foreground">{a.asset_name}</div>
                    <div className="text-xs text-muted-foreground">
                      {[a.model && `Model: ${a.model}`, a.serial_number && `S/N: ${a.serial_number}`].filter(Boolean).join(" · ") || "—"}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-right text-xs text-muted-foreground">
                      {a.same_address ? (
                        <span className="flex items-center gap-1"><CheckCircle2 size={10} className="text-[hsl(var(--success))]" /> Contract address</span>
                      ) : (
                        <span>{a.site_address || "—"}</span>
                      )}
                    </div>
                    {editing && (
                      <Button variant="ghost" size="sm" className="h-6 px-1 text-destructive hover:text-destructive" onClick={() => removeAssetMutation.mutate(a.id)}>
                        <Trash2 size={12} />
                      </Button>
                    )}
                  </div>
                </div>
                {!a.same_sla_pm && (
                  <div className="mt-2 pt-2 border-t flex flex-wrap gap-3 text-xs text-muted-foreground">
                    {a.custom_sla_response_hours && <span>Response: <strong className="text-foreground">{a.custom_sla_response_hours}h</strong></span>}
                    {a.custom_sla_resolution_hours && <span>Resolution: <strong className="text-foreground">{a.custom_sla_resolution_hours}h</strong></span>}
                    {a.custom_pm_frequency && <span>PM: <strong className="text-foreground">{a.custom_pm_frequency}</strong></span>}
                    {a.custom_pm_visits_per_year && <span>Visits/yr: <strong className="text-foreground">{a.custom_pm_visits_per_year}</strong></span>}
                  </div>
                )}
                {a.coverage_notes && <p className="text-xs text-muted-foreground mt-1">{a.coverage_notes}</p>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Inclusions / Exclusions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <div className="bg-card rounded-lg border p-5">
          <h2 className="font-semibold text-sm text-foreground border-b pb-2 mb-3 flex items-center gap-2">
            <CheckCircle2 size={14} className="text-[hsl(var(--success))]" /> Inclusions
          </h2>
          {editing ? (
            <Textarea className="text-sm" value={data.inclusions || ""} onChange={(e) => setField("inclusions", e.target.value)} rows={4} />
          ) : (
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{data.inclusions || "Not specified."}</p>
          )}
        </div>
        <div className="bg-card rounded-lg border p-5">
          <h2 className="font-semibold text-sm text-foreground border-b pb-2 mb-3 flex items-center gap-2">
            <XCircle size={14} className="text-destructive" /> Exclusions
          </h2>
          {editing ? (
            <Textarea className="text-sm" value={data.exclusions || ""} onChange={(e) => setField("exclusions", e.target.value)} rows={4} />
          ) : (
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{data.exclusions || "Not specified."}</p>
          )}
        </div>
      </div>

      {/* Terms */}
      <div className="bg-card rounded-lg border p-5 mb-4">
        <h2 className="font-semibold text-sm text-foreground border-b pb-2 mb-3 flex items-center gap-2">
          <FileText size={14} /> Additional Terms
        </h2>
        {editing ? (
          <Textarea className="text-sm" value={data.terms || ""} onChange={(e) => setField("terms", e.target.value)} rows={3} />
        ) : (
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{data.terms || "Not specified."}</p>
        )}
      </div>

      {/* Escalation Matrix */}
      <div className="bg-card rounded-lg border p-5 mb-4">
        <h2 className="font-semibold text-sm text-foreground border-b pb-2 mb-3 flex items-center gap-2">
          <Shield size={14} /> Escalation Matrix
        </h2>
        <EscalationMatrix
          value={(data.escalation_matrix as EscalationLevel[]) || []}
          onChange={(levels) => setField("escalation_matrix", levels)}
          readOnly={!editing}
        />
      </div>

      {/* Payment Milestones */}
      <div className="bg-card rounded-lg border p-5 mb-4">
        <ContractPaymentMilestones
          contractId={id!}
          billingFrequency={contract.billing_frequency || "Quarterly"}
          serviceValue={Number((contract as any).service_value || 0)}
          startDate={contract.start_date}
          endDate={contract.end_date}
          readOnly={!editing}
        />
      </div>

      {/* Related Tickets */}
      <div className="bg-card rounded-lg border p-5 mb-4">
        <h2 className="font-semibold text-sm text-foreground border-b pb-2 mb-3">
          Recent Tickets ({relatedTickets.length})
        </h2>
        {relatedTickets.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">No tickets found for this customer.</p>
        ) : (
          <div className="space-y-2">
            {relatedTickets.map((t: any) => (
              <div key={t.id} onClick={() => navigate(`/tickets/${t.id}`)} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg cursor-pointer hover:bg-muted transition-colors">
                <span className="font-mono text-xs text-primary font-medium">{t.ticket_number}</span>
                <span className="text-sm text-foreground flex-1 truncate">{t.issue}</span>
                <span className={`status-badge text-[10px] ${priorityClass[t.priority] || ""}`}>{t.priority}</span>
                <span className={`status-badge text-[10px] ${statusClassTicket[t.status] || ""}`}>{t.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete confirmation */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Contract?</DialogTitle>
            <DialogDescription>This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">This will permanently delete contract <strong>{contract.contract_number}</strong> and all covered assets.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => deleteContract.mutate()} disabled={deleteContract.isPending}>
              {deleteContract.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* PM Date Proposal Dialog */}
      <Dialog open={pmDialogOpen} onOpenChange={setPmDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Proposed PM Schedule</DialogTitle>
            <DialogDescription>
              Based on {contract.pm_frequency || "Quarterly"} frequency from {contract.start_date} to {contract.end_date}
            </DialogDescription>
          </DialogHeader>
          {proposedDates.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No PM dates fall within the contract period.</p>
          ) : (
            <div className="max-h-[300px] overflow-y-auto space-y-2">
              {proposedDates.map((date, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Calendar size={14} className="text-primary" />
                    <span className="text-sm font-medium">{new Date(date).toLocaleDateString("en-IN", { weekday: "short", year: "numeric", month: "short", day: "numeric" })}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">Visit #{i + 1}</span>
                </div>
              ))}
              <p className="text-xs text-muted-foreground mt-2">
                {coveredAssets.length > 0
                  ? `Will create ${proposedDates.length * coveredAssets.length} PM schedules (${proposedDates.length} dates × ${coveredAssets.length} assets)`
                  : `Will create ${proposedDates.length} PM schedules`}
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPmDialogOpen(false)}>Cancel</Button>
            {proposedDates.length > 0 && (
              <Button onClick={createPMSchedules} disabled={creatingPM}>
                {creatingPM ? "Creating..." : "Create PM Schedules"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
