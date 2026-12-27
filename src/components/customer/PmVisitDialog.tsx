import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Edit } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { formatDate } from "./RelatedSection";

export type PmVisit = Tables<"pm_schedules">;

export interface PmDialogState {
  mode: "view" | "form";
  visit?: PmVisit;
  assetId?: string;
}

const pmTypes = ["Quarterly", "Monthly", "Bi-Annual", "Annual", "Custom"];
const pmStatuses = ["Scheduled", "In Progress", "Completed", "Missed", "Cancelled"];

interface Props {
  customer: { id: string; name: string };
  assets: Tables<"customer_assets">[];
  state: PmDialogState;
  onChange: (state: PmDialogState | null) => void;
}

/** View, schedule or edit one PM visit. Mounted only while open. */
export default function PmVisitDialog({ customer, assets, state, onChange }: Props) {
  const queryClient = useQueryClient();
  const { visit } = state;
  const [form, setForm] = useState({
    asset_id: visit?.asset_id ?? state.assetId ?? "",
    scheduled_date: visit?.scheduled_date ?? "",
    scheduled_time: visit?.scheduled_time?.slice(0, 5) ?? "09:00",
    pm_type: visit?.pm_type ?? "Quarterly",
    dispatcher_id: visit?.dispatcher_id ?? "none",
    status: visit?.status ?? "Scheduled",
    notes: visit?.notes ?? "",
  });
  const set = (changes: Partial<typeof form>) => setForm((prev) => ({ ...prev, ...changes }));

  const { data: engineers = [] } = useQuery({
    queryKey: ["dispatchers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("dispatchers").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const save = useMutation({
    mutationFn: async () => {
      const asset = assets.find((a) => a.id === form.asset_id);
      const engineer = engineers.find((e) => e.id === form.dispatcher_id);
      // Keep the saved site unless the visit moves to a different asset
      const assetChanged = !!asset && asset.id !== visit?.asset_id;
      const payload = {
        customer_id: customer.id,
        customer_name: customer.name,
        asset_id: asset?.id ?? null,
        asset_name: asset?.asset_name ?? visit?.asset_name ?? "",
        site_address: assetChanged ? asset.site_address ?? "" : visit?.site_address ?? "",
        scheduled_date: form.scheduled_date,
        scheduled_time: form.scheduled_time,
        pm_type: form.pm_type,
        dispatcher_id: engineer?.id ?? null,
        dispatcher_name: engineer?.name ?? null,
        status: form.status,
        completed_date: form.status === "Completed" ? visit?.completed_date ?? format(new Date(), "yyyy-MM-dd") : null,
        notes: form.notes || null,
        updated_at: new Date().toISOString(),
      };
      const { error } = visit
        ? await supabase.from("pm_schedules").update(payload).eq("id", visit.id)
        : await supabase.from("pm_schedules").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pm-schedules"] });
      toast.success(visit ? "PM visit updated" : "PM visit scheduled");
      onChange(null);
    },
    onError: (e) => toast.error(e.message),
  });

  const viewing = state.mode === "view" && visit;
  const typeOptions = pmTypes.includes(form.pm_type) ? pmTypes : [form.pm_type, ...pmTypes];
  const canSave = !!form.scheduled_date && (!!form.asset_id || !!visit);

  return (
    <Dialog open onOpenChange={(open) => !open && onChange(null)}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{viewing ? "PM Visit Details" : visit ? "Edit PM Visit" : "Schedule PM Visit"}</DialogTitle></DialogHeader>
        {viewing ? (
          <>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              {([
                ["Asset", visit.asset_name], ["Status", visit.status], ["Date", formatDate(visit.scheduled_date)],
                ["Time", visit.scheduled_time?.slice(0, 5)], ["PM type", visit.pm_type], ["Engineer", visit.dispatcher_name || "Unassigned"],
                ["Site", visit.site_address], ["Notes", visit.notes],
              ] as const).map(([label, value]) => (
                <div key={label} className="min-w-0"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-foreground break-words">{value || "—"}</dd></div>
              ))}
            </dl>
            <DialogFooter><Button onClick={() => onChange({ mode: "form", visit })} className="gap-1.5"><Edit size={14} /> Edit</Button></DialogFooter>
          </>
        ) : (
          <>
            <div className="space-y-3">
              <div>
                <Label className="text-xs">Asset {!visit && "*"}</Label>
                <Select value={form.asset_id} onValueChange={(v) => set({ asset_id: v })}>
                  <SelectTrigger aria-label="Asset"><SelectValue placeholder={visit?.asset_name || "Select asset"} /></SelectTrigger>
                  <SelectContent>{assets.map((a) => <SelectItem key={a.id} value={a.id}>{a.asset_name}</SelectItem>)}</SelectContent>
                </Select>
                {!visit && assets.length === 0 && <p className="text-xs text-muted-foreground mt-1">Add an asset for this customer first.</p>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label htmlFor="pm-date" className="text-xs">Date *</Label><Input id="pm-date" type="date" value={form.scheduled_date} onChange={(e) => set({ scheduled_date: e.target.value })} /></div>
                <div><Label htmlFor="pm-time" className="text-xs">Time</Label><Input id="pm-time" type="time" value={form.scheduled_time} onChange={(e) => set({ scheduled_time: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">PM Type</Label>
                  <Select value={form.pm_type} onValueChange={(v) => set({ pm_type: v })}>
                    <SelectTrigger aria-label="PM Type"><SelectValue /></SelectTrigger>
                    <SelectContent>{typeOptions.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Engineer</Label>
                  <Select value={form.dispatcher_id} onValueChange={(v) => set({ dispatcher_id: v })}>
                    <SelectTrigger aria-label="Engineer"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Unassigned</SelectItem>
                      {engineers.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label className="text-xs">Status</Label>
                <Select value={form.status} onValueChange={(v) => set({ status: v })}>
                  <SelectTrigger aria-label="Status"><SelectValue /></SelectTrigger>
                  <SelectContent>{pmStatuses.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label htmlFor="pm-notes" className="text-xs">Notes</Label><Textarea id="pm-notes" rows={2} value={form.notes} onChange={(e) => set({ notes: e.target.value })} /></div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => onChange(null)}>Cancel</Button>
              <Button onClick={() => save.mutate()} disabled={!canSave || save.isPending}>{save.isPending ? "Saving..." : "Save"}</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
