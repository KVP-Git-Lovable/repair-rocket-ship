import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Edit, Save, Trash2, Shield, Clock, Wrench, CheckCircle2, XCircle, Calendar, DollarSign, FileText, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const statusBadge: Record<string, string> = { Active: "status-resolved", Expired: "status-critical", "Pending Renewal": "status-progress", Draft: "status-open" };

export default function ServiceContractDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState<any>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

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
          <span className={`status-badge ${statusBadge[data.status] || "status-open"}`}>{data.status}</span>
          <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{data.contract_type}</span>
          <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{data.coverage_type || "Comprehensive"}</span>
          <span className={`text-xs font-medium sm:ml-auto ${isExpired ? "text-destructive" : isExpiring ? "text-[hsl(var(--warning))]" : "text-[hsl(var(--success))]"}`}>
            {isExpired ? "Expired" : `${daysLeft} days remaining`}
          </span>
        </div>
        <h1 className="text-lg font-semibold text-foreground">{contract.customer_name}</h1>
        {contract.contact_person && <p className="text-sm text-muted-foreground">{contract.contact_person} · {contract.contact_phone}</p>}
        {(contract as any).address && (
          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1"><MapPin size={12} /> {(contract as any).address}</p>
        )}
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
        <div className="stat-card">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><Calendar size={12} /> Period</div>
          <div className="text-sm font-medium text-foreground">{contract.start_date} → {contract.end_date}</div>
        </div>
        <div className="stat-card">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><DollarSign size={12} /> Annual Value</div>
          <div className="text-sm font-medium text-foreground">₹{Number(contract.value).toLocaleString()}</div>
          <div className="text-xs text-muted-foreground">{contract.billing_frequency} billing</div>
        </div>
        <div className="stat-card">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><Clock size={12} /> SLA Response</div>
          <div className="text-sm font-medium text-foreground">{data.sla_response_hours || 4} hours</div>
        </div>
        <div className="stat-card">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><Wrench size={12} /> SLA Resolution</div>
          <div className="text-sm font-medium text-foreground">{data.sla_resolution_hours || 24} hours</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        {/* SLA & PM Details */}
        <div className="bg-card rounded-lg border p-5 space-y-4">
          <h2 className="font-semibold text-sm text-foreground border-b pb-2">SLA & Preventive Maintenance</h2>

          <div className="grid grid-cols-2 gap-4">
            <div><Label className="text-xs text-muted-foreground">Working Hours</Label><p className="text-sm">{data.working_hours || "9 AM - 6 PM"}</p></div>
            <div><Label className="text-xs text-muted-foreground">Working Days</Label><p className="text-sm">{data.working_days || "Mon-Sat"}</p></div>
            <div><Label className="text-xs text-muted-foreground">PM Frequency</Label><p className="text-sm">{data.pm_frequency || "Quarterly"}</p></div>
            <div><Label className="text-xs text-muted-foreground">PM Visits / Year</Label><p className="text-sm">{data.pm_visits_per_year || 4}</p></div>
            <div><Label className="text-xs text-muted-foreground">Max Breakdowns / Year</Label><p className="text-sm">{data.max_breakdowns_per_year || "Unlimited"}</p></div>
            <div><Label className="text-xs text-muted-foreground">Auto-Renew</Label><p className="text-sm">{data.auto_renew ? "Yes" : "No"}</p></div>
          </div>

          {data.penalty_clause && (
            <div><Label className="text-xs text-muted-foreground">Penalty Clause</Label><p className="text-sm text-foreground">{data.penalty_clause}</p></div>
          )}
        </div>

        {/* Spares */}
        <div className="bg-card rounded-lg border p-5 space-y-4">
          <h2 className="font-semibold text-sm text-foreground border-b pb-2">Spares Coverage</h2>
          <div className="flex items-center gap-2 mb-2">
            {data.spares_included ? (
              <span className="flex items-center gap-1.5 text-sm text-[hsl(var(--success))] font-medium"><CheckCircle2 size={16} /> Spares Included</span>
            ) : (
              <span className="flex items-center gap-1.5 text-sm text-muted-foreground"><XCircle size={16} /> Spares Not Included</span>
            )}
          </div>
          {data.spares_coverage_details && (
            <p className="text-sm text-muted-foreground bg-muted/50 rounded-lg p-3">{data.spares_coverage_details}</p>
          )}
        </div>
      </div>

      {/* Covered Assets */}
      <div className="bg-card rounded-lg border p-5 mb-4">
        <h2 className="font-semibold text-sm text-foreground border-b pb-2 mb-3 flex items-center gap-2">
          <Shield size={14} /> Covered Assets ({coveredAssets.length})
        </h2>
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
                  <div className="text-right text-xs text-muted-foreground">
                    {a.same_address ? (
                      <span className="flex items-center gap-1"><CheckCircle2 size={10} className="text-[hsl(var(--success))]" /> Contract address</span>
                    ) : (
                      <span>{a.site_address || "—"}</span>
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
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{data.inclusions || "Not specified."}</p>
        </div>
        <div className="bg-card rounded-lg border p-5">
          <h2 className="font-semibold text-sm text-foreground border-b pb-2 mb-3 flex items-center gap-2">
            <XCircle size={14} className="text-destructive" /> Exclusions
          </h2>
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{data.exclusions || "Not specified."}</p>
        </div>
      </div>

      {/* Terms */}
      {data.terms && (
        <div className="bg-card rounded-lg border p-5 mb-4">
          <h2 className="font-semibold text-sm text-foreground border-b pb-2 mb-3 flex items-center gap-2">
            <FileText size={14} /> Additional Terms
          </h2>
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{data.terms}</p>
        </div>
      )}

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
          <DialogHeader><DialogTitle>Delete Contract?</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">This will permanently delete contract <strong>{contract.contract_number}</strong> and all covered assets. This cannot be undone.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => deleteContract.mutate()} disabled={deleteContract.isPending}>
              {deleteContract.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
