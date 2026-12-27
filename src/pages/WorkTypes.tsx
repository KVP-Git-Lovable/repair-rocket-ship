import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardCheck, Clock, Package, Pencil, Plus, Trash2, Users, X } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useDispatchSetup, type WorkType } from "@/hooks/useDispatch";
import { DURATION_OPTIONS, durationLabel } from "@/lib/dispatch";
import { supabase } from "@/integrations/supabase/client";

const JOB_CATEGORIES = ["Maintenance", "Repair", "Inspection", "Installation", "Service Ticket"];

const emptyForm = {
  name: "", description: "", asset_category: "", ticket_category: "Maintenance", duration_mins: 60, crew_size: 1,
  required_skills: [] as string[], checklist_template_id: "none", is_active: true,
  parts: [] as { spare_part_id: string; quantity: number }[],
};

export default function WorkTypes() {
  const queryClient = useQueryClient();
  const { data: setup, error } = useDispatchSetup();
  const [editing, setEditing] = useState<{ id: string | null } | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [removing, setRemoving] = useState<WorkType | null>(null);

  const { data: options } = useQuery({
    queryKey: ["work-type-options"],
    queryFn: async () => {
      const [templates, parts, skills, assets] = await Promise.all([
        supabase.from("checklist_templates").select("id, name").order("name"),
        supabase.from("spare_parts").select("id, name, sku").order("name"),
        supabase.from("skill_master").select("skill_name"),
        supabase.from("customer_assets").select("category"),
      ]);
      const failed = [templates, parts, skills, assets].find((r) => r.error);
      if (failed?.error) throw failed.error;
      return { templates: templates.data!, parts: parts.data!, skills: skills.data!, assets: assets.data! };
    },
  });

  const unique = (values: (string | null | undefined)[]) => [...new Set(values.map((v) => v?.trim()).filter(Boolean) as string[])].sort();
  const skillNames = unique([...(options?.skills.map((s) => s.skill_name) ?? []), ...(setup?.skills.map((s) => s.skill_name) ?? []), ...form.required_skills]);
  const assetCategories = unique([...(options?.assets.map((a) => a.category) ?? []), ...(setup?.workTypes.map((w) => w.asset_category) ?? []), form.asset_category]);

  const startEdit = (w: WorkType | null) => {
    setForm(w ? {
      name: w.name, description: w.description ?? "", asset_category: w.asset_category ?? "", ticket_category: w.ticket_category,
      duration_mins: w.duration_mins, crew_size: w.crew_size, required_skills: w.required_skills,
      checklist_template_id: w.checklist_template_id ?? "none", is_active: w.is_active,
      parts: w.work_type_parts.map((p) => ({ spare_part_id: p.spare_part_id, quantity: p.quantity })),
    } : emptyForm);
    setEditing({ id: w?.id ?? null });
  };

  const save = useMutation({
    mutationFn: async () => {
      const { parts, ...rest } = form;
      const row = {
        ...rest,
        name: form.name.trim(),
        description: form.description.trim() || null,
        asset_category: form.asset_category || null,
        checklist_template_id: form.checklist_template_id === "none" ? null : form.checklist_template_id,
      };
      const saved = editing?.id
        ? await supabase.from("work_types").update(row).eq("id", editing.id).select("id").single()
        : await supabase.from("work_types").insert(row).select("id").single();
      if (saved.error) throw new Error(saved.error.code === "23505" ? "A work type with this name already exists" : saved.error.message);
      const id = saved.data.id;
      const wanted = parts.filter((p) => p.spare_part_id);
      if (wanted.length) {
        const { error } = await supabase.from("work_type_parts").upsert(wanted.map((p) => ({ ...p, work_type_id: id })), { onConflict: "work_type_id,spare_part_id" });
        if (error) throw error;
      }
      const stale = supabase.from("work_type_parts").delete().eq("work_type_id", id);
      const { error } = wanted.length ? await stale.not("spare_part_id", "in", `(${wanted.map((p) => p.spare_part_id).join(",")})`) : await stale;
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["dispatch"] }); setEditing(null); toast.success("Work type saved"); },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("work_types").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["dispatch"] }); toast.success("Work type deleted"); },
    onError: (e) => toast.error(e.message),
  });

  const setPart = (index: number, change: Partial<(typeof form.parts)[number]>) =>
    setForm((f) => ({ ...f, parts: f.parts.map((p, i) => (i === index ? { ...p, ...change } : p)) }));

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div>
          <h1 className="page-title">Work Types</h1>
          <p className="page-subtitle">Job templates: time needed, engineers, skills, checklist and parts</p>
        </div>
        <Button className="gap-2" onClick={() => startEdit(null)}><Plus size={16} /> Add Work Type</Button>
      </div>

      {error && <div className="bg-card rounded-lg border p-6 text-sm text-destructive">Couldn't load work types. {error.message}</div>}
      {!error && !setup && <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading...</div>}
      {setup && setup.workTypes.length === 0 && <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">No work types yet.</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {setup?.workTypes.map((w) => (
          <section key={w.id} aria-label={w.name} className="bg-card rounded-lg border p-4 space-y-2">
            <div className="flex items-start gap-2">
              <div className="flex-1 min-w-0">
                <h2 className="font-semibold text-foreground">
                  {w.name} {!w.is_active && <span className="status-badge bg-muted text-muted-foreground text-[10px]">Inactive</span>}
                </h2>
                <p className="text-xs text-muted-foreground">{[w.asset_category, w.ticket_category].filter(Boolean).join(" · ")}</p>
              </div>
              <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Edit ${w.name}`} onClick={() => startEdit(w)}><Pencil size={14} /></Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Delete ${w.name}`} onClick={() => setRemoving(w)}><Trash2 size={14} className="text-destructive" /></Button>
            </div>
            {w.description && <p className="text-xs text-muted-foreground">{w.description}</p>}
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><Clock size={12} /> {durationLabel(w.duration_mins)}</span>
              <span className="flex items-center gap-1"><Users size={12} /> {w.crew_size} engineer{w.crew_size > 1 ? "s" : ""}</span>
              <span className="flex items-center gap-1">
                <ClipboardCheck size={12} /> {options?.templates.find((t) => t.id === w.checklist_template_id)?.name ?? "No checklist"}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {w.required_skills.map((s) => <span key={s} className="status-badge status-open text-[10px]">{s}</span>)}
            </div>
            {w.work_type_parts.length > 0 && (
              <p className="flex items-start gap-1 text-xs text-muted-foreground">
                <Package size={12} className="mt-0.5 shrink-0" />
                {w.work_type_parts.map((p) => `${p.spare_parts?.name} × ${p.quantity}`).join(", ")}
              </p>
            )}
          </section>
        ))}
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="sm:max-w-xl max-h-[92vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing?.id ? "Edit Work Type" : "Add Work Type"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="w-name">Name *</Label>
              <Input id="w-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="w-desc">Description</Label>
              <Textarea id="w-desc" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Equipment category</Label>
                <Select value={form.asset_category || "none"} onValueChange={(v) => setForm({ ...form, asset_category: v === "none" ? "" : v })}>
                  <SelectTrigger aria-label="Equipment category"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Any</SelectItem>
                    {assetCategories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Ticket category</Label>
                <Select value={form.ticket_category} onValueChange={(v) => setForm({ ...form, ticket_category: v })}>
                  <SelectTrigger aria-label="Ticket category"><SelectValue /></SelectTrigger>
                  <SelectContent>{JOB_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Duration</Label>
                <Select value={String(form.duration_mins)} onValueChange={(v) => setForm({ ...form, duration_mins: Number(v) })}>
                  <SelectTrigger aria-label="Duration"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[...new Set([...DURATION_OPTIONS, form.duration_mins])].sort((a, b) => a - b).map((d) => <SelectItem key={d} value={String(d)}>{durationLabel(d)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="w-crew">Engineers needed</Label>
                <Input id="w-crew" type="number" min={1} max={10} value={form.crew_size} onChange={(e) => setForm({ ...form, crew_size: Math.min(10, Math.max(1, Number(e.target.value) || 1)) })} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Checklist added to tickets</Label>
              <Select value={form.checklist_template_id} onValueChange={(v) => setForm({ ...form, checklist_template_id: v })}>
                <SelectTrigger aria-label="Checklist"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {options?.templates.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <fieldset className="space-y-1">
              <legend className="text-sm font-medium">Required skills</legend>
              <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto rounded-md border p-2">
                {skillNames.map((s) => (
                  <label key={s} className="flex items-center gap-2 text-xs cursor-pointer">
                    <Checkbox
                      checked={form.required_skills.includes(s)}
                      onCheckedChange={(on) => setForm((f) => ({ ...f, required_skills: on ? [...f.required_skills, s] : f.required_skills.filter((x) => x !== s) }))}
                    />
                    {s}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Recommended parts</legend>
              {form.parts.map((part, i) => (
                <div key={i} className="flex gap-2">
                  <Select value={part.spare_part_id} onValueChange={(v) => setPart(i, { spare_part_id: v })}>
                    <SelectTrigger className="flex-1" aria-label={`Part ${i + 1}`}><SelectValue placeholder="Select spare part" /></SelectTrigger>
                    <SelectContent>
                      {options?.parts
                        .filter((p) => p.id === part.spare_part_id || !form.parts.some((x) => x.spare_part_id === p.id))
                        .map((p) => <SelectItem key={p.id} value={p.id}>{p.name}{p.sku ? ` (${p.sku})` : ""}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Input type="number" min={1} aria-label={`Quantity ${i + 1}`} className="w-20" value={part.quantity} onChange={(e) => setPart(i, { quantity: Math.max(1, Number(e.target.value) || 1) })} />
                  <Button variant="ghost" size="icon" aria-label={`Remove part ${i + 1}`} onClick={() => setForm((f) => ({ ...f, parts: f.parts.filter((_, x) => x !== i) }))}><X size={14} /></Button>
                </div>
              ))}
              <Button variant="outline" size="sm" className="gap-1.5 h-8 text-xs" onClick={() => setForm((f) => ({ ...f, parts: [...f.parts, { spare_part_id: "", quantity: 1 }] }))}>
                <Plus size={13} /> Add part
              </Button>
            </fieldset>
            <div className="flex items-center gap-2">
              <Switch id="w-active" checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} />
              <Label htmlFor="w-active">Offer on new tickets</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={() => save.mutate()} disabled={!form.name.trim() || save.isPending}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {removing?.name}?</AlertDialogTitle>
            <AlertDialogDescription>Tickets keep their checklists and visits but lose this work type.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => removing && remove.mutate(removing.id)}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
