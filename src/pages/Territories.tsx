import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { Clock, ExternalLink, MapPin, Pencil, Plus, Trash2, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useDispatchSetup, type DispatchSetup } from "@/hooks/useDispatch";
import { isFieldEngineer } from "@/lib/dispatch";
import { parseWindow } from "@/lib/sla";
import { supabase } from "@/integrations/supabase/client";

type Territory = DispatchSetup["territories"][number];

const HOURS = Array.from({ length: 19 }, (_, i) => i + 5); // 5 AM to 11 PM
const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
const DAYS = ["Mon-Fri", "Mon-Sat", "All Days"];
const day = (date: string) => format(parseISO(date), "d MMM yyyy");

const emptyForm = { name: "", cities: "", start: 9, end: 18, days: "Mon-Sat", description: "", active: true };

export default function Territories() {
  const queryClient = useQueryClient();
  const { data: setup, error } = useDispatchSetup();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["dispatch"] });

  const [editing, setEditing] = useState<{ id: string | null } | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [removing, setRemoving] = useState<Territory | null>(null);
  const [adding, setAdding] = useState<Territory | null>(null);
  const [member, setMember] = useState({ engineer: "", type: "Primary", from: "", to: "" });

  const startEdit = (t: Territory | null) => {
    if (t) {
      const w = parseWindow(t.working_hours, t.working_days);
      setForm({
        name: t.name, cities: t.cities.join(", "), start: Math.floor(w.startMin / 60), end: Math.floor(w.endMin / 60),
        days: t.working_days, description: t.description ?? "", active: t.is_active,
      });
    } else setForm(emptyForm);
    setEditing({ id: t?.id ?? null });
  };

  const save = useMutation({
    mutationFn: async () => {
      const row = {
        name: form.name.trim(),
        cities: form.cities.split(",").map((c) => c.trim()).filter(Boolean),
        working_hours: `${hourLabel(form.start)} - ${hourLabel(form.end)}`,
        working_days: form.days,
        description: form.description.trim() || null,
        is_active: form.active,
      };
      const { error } = editing?.id
        ? await supabase.from("service_territories").update(row).eq("id", editing.id)
        : await supabase.from("service_territories").insert(row);
      if (error) throw new Error(error.code === "23505" ? "A territory with this name already exists" : error.message);
    },
    onSuccess: () => { refresh(); setEditing(null); toast.success("Territory saved"); },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("service_territories").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { refresh(); toast.success("Territory deleted"); },
    onError: (e) => toast.error(e.message),
  });

  // An engineer has one main territory, so choosing it again here moves them
  const currentPrimary = setup?.members.find((m) => m.engineer_id === member.engineer && m.membership_type === "Primary");
  const movingFrom = member.type === "Primary" && currentPrimary && currentPrimary.territory_id !== adding?.id
    ? setup?.territories.find((t) => t.id === currentPrimary.territory_id)?.name
    : null;

  const addMember = useMutation({
    mutationFn: async () => {
      const primary = member.type === "Primary";
      const row = {
        territory_id: adding!.id,
        engineer_id: member.engineer,
        membership_type: member.type,
        start_date: primary ? null : member.from,
        end_date: primary ? null : member.to,
      };
      const { error } = primary && currentPrimary
        ? await supabase.from("territory_members").update(row).eq("id", currentPrimary.id)
        : await supabase.from("territory_members").insert(row);
      if (error) throw error;
    },
    onSuccess: () => { refresh(); setAdding(null); toast.success("Engineer added"); },
    onError: (e) => toast.error(e.message),
  });

  const removeMember = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("territory_members").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { refresh(); toast.success("Removed from territory"); },
    onError: (e) => toast.error(e.message),
  });

  const engineers = setup?.engineers.filter((e) => isFieldEngineer(e.role)) ?? [];
  const today = format(new Date(), "yyyy-MM-dd");
  const unplaced = engineers.filter((e) => !setup?.members.some((m) => m.engineer_id === e.id && m.membership_type === "Primary"));
  const datesValid = member.type === "Primary" || (!!member.from && !!member.to && member.from <= member.to);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div>
          <h1 className="page-title">Service Territories</h1>
          <p className="page-subtitle">Areas, operating hours and who covers them</p>
        </div>
        <Button className="gap-2" onClick={() => startEdit(null)}><Plus size={16} /> Add Territory</Button>
      </div>

      {error && <div className="bg-card rounded-lg border p-6 text-sm text-destructive">Couldn't load territories. {error.message}</div>}
      {!error && !setup && <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading...</div>}
      {setup && setup.territories.length === 0 && (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">No territories yet. Add one and list the cities it covers.</div>
      )}
      {unplaced.length > 0 && setup!.territories.length > 0 && (
        <p className="text-xs text-muted-foreground mb-3">No main territory yet: {unplaced.map((e) => e.name).join(", ")}</p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {setup?.territories.map((t) => {
          const members = setup.members
            .filter((m) => m.territory_id === t.id)
            .map((m) => ({ ...m, engineer: setup.engineers.find((e) => e.id === m.engineer_id) }))
            .sort((a, b) => a.membership_type.localeCompare(b.membership_type) || (a.engineer?.name ?? "").localeCompare(b.engineer?.name ?? ""));
          return (
            <section key={t.id} aria-label={`${t.name} territory`} className="bg-card rounded-lg border p-4">
              <div className="flex items-start gap-2">
                <div className="flex-1 min-w-0">
                  <h2 className="font-semibold text-foreground">
                    {t.name} {!t.is_active && <span className="status-badge bg-muted text-muted-foreground text-[10px]">Inactive</span>}
                  </h2>
                  {t.description && <p className="text-xs text-muted-foreground">{t.description}</p>}
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Edit ${t.name}`} onClick={() => startEdit(t)}><Pencil size={14} /></Button>
                <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Delete ${t.name}`} onClick={() => setRemoving(t)}><Trash2 size={14} className="text-destructive" /></Button>
              </div>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground mt-2"><Clock size={12} /> {t.working_days}, {t.working_hours}</p>
              <p className="flex items-start gap-1.5 text-xs text-muted-foreground mt-1"><MapPin size={12} className="mt-0.5 shrink-0" /> {t.cities.join(", ") || "No cities listed"}</p>

              <ul className="mt-3 border-t divide-y">
                {members.map((m) => {
                  const temporary = m.membership_type === "Secondary";
                  const state = !temporary ? null : m.end_date! < today ? "Ended" : m.start_date! > today ? "Upcoming" : "Active now";
                  return (
                    <li key={m.id} className="flex items-center gap-2 py-2">
                      <a href={`/dispatchers/${m.engineer_id}`} target="_blank" rel="noopener noreferrer" className="text-sm text-foreground hover:text-primary inline-flex items-center gap-1">
                        {m.engineer?.name} <ExternalLink size={10} />
                      </a>
                      <span className="text-[11px] text-muted-foreground flex-1">
                        {temporary ? `Temporary cover, ${day(m.start_date!)} to ${day(m.end_date!)} · ${state}` : "Main territory"}
                      </span>
                      <Button variant="ghost" size="icon" className="h-6 w-6" aria-label={`Remove ${m.engineer?.name} from ${t.name}`} onClick={() => removeMember.mutate(m.id)}><X size={12} /></Button>
                    </li>
                  );
                })}
                {members.length === 0 && <li className="py-2 text-xs text-muted-foreground">No engineers yet.</li>}
              </ul>
              <Button variant="outline" size="sm" className="mt-2 gap-1.5 h-8 text-xs" onClick={() => { setMember({ engineer: "", type: "Primary", from: "", to: "" }); setAdding(t); }}>
                <UserPlus size={13} /> Add engineer
              </Button>
            </section>
          );
        })}
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>{editing?.id ? "Edit Territory" : "Add Territory"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="t-name">Name *</Label>
              <Input id="t-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="t-cities">Cities (comma-separated)</Label>
              <Input id="t-cities" value={form.cities} onChange={(e) => setForm({ ...form, cities: e.target.value })} placeholder="Mumbai, Pune" />
              <p className="text-[11px] text-muted-foreground">A job belongs here when its site address or customer city names one of these.</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {(["start", "end"] as const).map((key) => (
                <div key={key} className="space-y-1">
                  <Label>{key === "start" ? "Opens" : "Closes"}</Label>
                  <Select value={String(form[key])} onValueChange={(v) => setForm({ ...form, [key]: Number(v) })}>
                    <SelectTrigger aria-label={key === "start" ? "Opens" : "Closes"}><SelectValue /></SelectTrigger>
                    <SelectContent>{HOURS.map((h) => <SelectItem key={h} value={String(h)}>{hourLabel(h)}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              ))}
              <div className="space-y-1">
                <Label>Days</Label>
                <Select value={form.days} onValueChange={(v) => setForm({ ...form, days: v })}>
                  <SelectTrigger aria-label="Days"><SelectValue /></SelectTrigger>
                  <SelectContent>{[...new Set([...DAYS, form.days])].map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="t-desc">Description</Label>
              <Input id="t-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="flex items-center gap-2">
              <Switch id="t-active" checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} />
              <Label htmlFor="t-active">Active</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={() => save.mutate()} disabled={!form.name.trim() || form.end <= form.start || save.isPending}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!adding} onOpenChange={(o) => !o && setAdding(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Add engineer to {adding?.name}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Engineer *</Label>
              <Select value={member.engineer} onValueChange={(v) => setMember({ ...member, engineer: v })}>
                <SelectTrigger aria-label="Engineer"><SelectValue placeholder="Select engineer" /></SelectTrigger>
                <SelectContent>{engineers.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Cover</Label>
              <Select value={member.type} onValueChange={(v) => setMember({ ...member, type: v })}>
                <SelectTrigger aria-label="Cover"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Primary">Main territory</SelectItem>
                  <SelectItem value="Secondary">Temporary cover</SelectItem>
                </SelectContent>
              </Select>
              {movingFrom && <p className="text-[11px] text-[hsl(var(--warning))]">Their main territory moves here from {movingFrom}.</p>}
            </div>
            {member.type === "Secondary" && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="m-from">From *</Label>
                  <Input id="m-from" type="date" value={member.from} onChange={(e) => setMember({ ...member, from: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="m-to">To *</Label>
                  <Input id="m-to" type="date" value={member.to} min={member.from} onChange={(e) => setMember({ ...member, to: e.target.value })} />
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAdding(null)}>Cancel</Button>
            <Button onClick={() => addMember.mutate()} disabled={!member.engineer || !datesValid || addMember.isPending}>Add</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {removing?.name}?</AlertDialogTitle>
            <AlertDialogDescription>Its engineer cover is removed. Engineers, tickets and visits stay as they are.</AlertDialogDescription>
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
