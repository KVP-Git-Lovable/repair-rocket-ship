import { useState } from "react";
import { Plus, Edit, Trash2, Search, Wrench, Award, Tag, Calendar, Users, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";

const skillCategories = ["General", "HVAC", "Electrical", "Plumbing", "Mechanical", "IT/Networking", "Safety", "Welding", "Instrumentation"];

// ── Skill Master Tab ──
function SkillMasterTab() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>({});

  const { data: skills = [], isLoading } = useQuery({
    queryKey: ["skill-master"],
    queryFn: async () => {
      const { data, error } = await supabase.from("skill_master").select("*, brands(name)").order("skill_name");
      if (error) throw error;
      return data;
    },
  });

  const { data: brands = [] } = useQuery({
    queryKey: ["brands"],
    queryFn: async () => {
      const { data, error } = await supabase.from("brands").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const save = useMutation({
    mutationFn: async () => {
      const payload = { skill_name: form.skill_name, category: form.category || "General", description: form.description || null, brand_id: form.brand_id || null, updated_at: new Date().toISOString() };
      if (form.id) {
        const { error } = await supabase.from("skill_master").update(payload).eq("id", form.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("skill_master").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["skill-master"] }); setOpen(false); setForm({}); toast.success("Skill saved"); },
    onError: (e) => toast.error(e.message),
  });

  const deleteSkill = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("skill_master").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["skill-master"] }); toast.success("Skill deleted"); },
  });

  const filtered = skills.filter((s: any) => !search || s.skill_name.toLowerCase().includes(search.toLowerCase()) || s.category.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <div className="flex items-center justify-between mb-4 gap-3">
        <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 flex-1 max-w-xs">
          <Search size={14} className="text-muted-foreground" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search skills..." className="bg-transparent text-sm outline-none w-full placeholder:text-muted-foreground" />
        </div>
        <Button size="sm" onClick={() => { setForm({}); setOpen(true); }} className="gap-1.5"><Plus size={14} /> Add Skill</Button>
      </div>

      {isLoading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-card rounded-lg border p-12 text-center">
          <Wrench size={40} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">No skills in the database. Add your first skill.</p>
        </div>
      ) : (
        <div className="bg-card rounded-lg border divide-y">
          {filtered.map((s: any) => (
            <div key={s.id} className="flex items-center gap-3 p-4 hover:bg-muted/30 transition-colors">
              <Wrench size={16} className="text-primary shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm text-foreground">{s.skill_name}</div>
                <div className="text-xs text-muted-foreground flex gap-2">
                  <span>{s.category}</span>
                  {(s as any).brands?.name && <span>· {(s as any).brands.name}</span>}
                </div>
                {s.description && <div className="text-xs text-muted-foreground mt-0.5">{s.description}</div>}
              </div>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setForm(s); setOpen(true); }}><Edit size={13} /></Button>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteSkill.mutate(s.id)}><Trash2 size={13} /></Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{form.id ? "Edit Skill" : "New Skill"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label className="text-xs">Skill Name *</Label><Input value={form.skill_name || ""} onChange={(e) => setForm({ ...form, skill_name: e.target.value })} placeholder="e.g. HVAC Diagnostics" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Category</Label>
                <Select value={form.category || "General"} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{skillCategories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">Brand (Optional)</Label>
                <Select value={form.brand_id || "none"} onValueChange={(v) => setForm({ ...form, brand_id: v === "none" ? null : v })}>
                  <SelectTrigger><SelectValue placeholder="Any brand" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Any brand</SelectItem>
                    {brands.map((b: any) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div><Label className="text-xs">Description</Label><Textarea value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} placeholder="What this skill covers..." /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => save.mutate()} disabled={!form.skill_name || save.isPending}>{save.isPending ? "Saving..." : form.id ? "Update" : "Create"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── Competency Framework Tab ──
function CompetencyFrameworkTab() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>({});

  const { data: levels = [], isLoading } = useQuery({
    queryKey: ["competency-framework"],
    queryFn: async () => {
      const { data, error } = await supabase.from("competency_framework").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const save = useMutation({
    mutationFn: async () => {
      const payload = { level_name: form.level_name, min_score: Number(form.min_score), max_score: Number(form.max_score), description: form.description || null, requirements: form.requirements || null, sort_order: Number(form.sort_order) || 0, color: form.color || "#6b7280", updated_at: new Date().toISOString() };
      if (form.id) {
        const { error } = await supabase.from("competency_framework").update(payload).eq("id", form.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("competency_framework").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["competency-framework"] }); setOpen(false); setForm({}); toast.success("Level saved"); },
    onError: (e) => toast.error(e.message),
  });

  const deleteLevel = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("competency_framework").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["competency-framework"] }); toast.success("Level deleted"); },
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-muted-foreground">{levels.length} competency levels defined</p>
        <Button size="sm" onClick={() => { setForm({ min_score: 0, max_score: 100, sort_order: levels.length + 1 }); setOpen(true); }} className="gap-1.5"><Plus size={14} /> Add Level</Button>
      </div>

      {isLoading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading...</div>
      ) : (
        <div className="space-y-3">
          {levels.map((level: any) => (
            <div key={level.id} className="bg-card rounded-lg border p-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-4 h-4 rounded-full shrink-0" style={{ backgroundColor: level.color }} />
                <div className="flex-1">
                  <div className="font-semibold text-sm text-foreground">{level.level_name}</div>
                  <div className="text-xs text-muted-foreground">Score: {level.min_score} – {level.max_score}</div>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setForm(level); setOpen(true); }}><Edit size={13} /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteLevel.mutate(level.id)}><Trash2 size={13} /></Button>
                </div>
              </div>
              {level.description && <p className="text-xs text-muted-foreground mb-1">{level.description}</p>}
              {level.requirements && <p className="text-xs text-muted-foreground italic">Requirements: {level.requirements}</p>}
              {/* Progress bar visual */}
              <div className="mt-2 h-2 bg-muted rounded-full overflow-hidden">
                <div className="h-full rounded-full" style={{ backgroundColor: level.color, width: `${level.max_score}%`, marginLeft: `${level.min_score}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{form.id ? "Edit Competency Level" : "New Competency Level"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label className="text-xs">Level Name *</Label><Input value={form.level_name || ""} onChange={(e) => setForm({ ...form, level_name: e.target.value })} placeholder="e.g. Expert" /></div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label className="text-xs">Min Score</Label><Input type="number" value={form.min_score ?? ""} onChange={(e) => setForm({ ...form, min_score: e.target.value })} /></div>
              <div><Label className="text-xs">Max Score</Label><Input type="number" value={form.max_score ?? ""} onChange={(e) => setForm({ ...form, max_score: e.target.value })} /></div>
              <div><Label className="text-xs">Sort Order</Label><Input type="number" value={form.sort_order ?? ""} onChange={(e) => setForm({ ...form, sort_order: e.target.value })} /></div>
            </div>
            <div><Label className="text-xs">Color</Label><Input type="color" value={form.color || "#6b7280"} onChange={(e) => setForm({ ...form, color: e.target.value })} className="h-10 w-20 p-1" /></div>
            <div><Label className="text-xs">Description</Label><Textarea value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} /></div>
            <div><Label className="text-xs">Requirements</Label><Textarea value={form.requirements || ""} onChange={(e) => setForm({ ...form, requirements: e.target.value })} rows={2} placeholder="What's needed to achieve this level..." /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => save.mutate()} disabled={!form.level_name || save.isPending}>{save.isPending ? "Saving..." : form.id ? "Update" : "Create"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── Availability Tab ──
function AvailabilityTab() {
  const queryClient = useQueryClient();
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));

  const { data: engineers = [] } = useQuery({
    queryKey: ["dispatchers-list"],
    queryFn: async () => {
      const { data, error } = await supabase.from("dispatchers").select("id, name, status, role, location, competency_score, competency_level").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: availability = [] } = useQuery({
    queryKey: ["engineer-availability", date],
    queryFn: async () => {
      const { data, error } = await supabase.from("engineer_availability").select("*").eq("date", date);
      if (error) throw error;
      return data;
    },
  });

  const { data: openTicketCounts = [] } = useQuery({
    queryKey: ["open-ticket-counts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("tickets").select("engineer_name").in("status", ["Open", "In Progress"]);
      if (error) throw error;
      const counts: Record<string, number> = {};
      (data || []).forEach((t: any) => { if (t.engineer_name) counts[t.engineer_name] = (counts[t.engineer_name] || 0) + 1; });
      return counts;
    },
  });

  const setAvailability = useMutation({
    mutationFn: async ({ dispatcherId, status }: { dispatcherId: string; status: string }) => {
      const { error } = await supabase.from("engineer_availability").upsert(
        { dispatcher_id: dispatcherId, date, status },
        { onConflict: "dispatcher_id,date" }
      );
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["engineer-availability", date] }); toast.success("Updated"); },
    onError: (e) => toast.error(e.message),
  });

  const getStatus = (engineerId: string) => {
    const av = availability.find((a: any) => a.dispatcher_id === engineerId);
    return av ? (av as any).status : "Available";
  };

  const statusColors: Record<string, string> = {
    Available: "bg-[hsl(var(--success))]/15 text-[hsl(var(--success))]",
    "On Leave": "bg-muted text-muted-foreground",
    "On Site": "bg-[hsl(var(--warning))]/15 text-[hsl(var(--warning))]",
    Busy: "bg-destructive/15 text-destructive",
  };

  const availableCount = engineers.filter((e: any) => getStatus(e.id) === "Available").length;

  return (
    <div>
      <div className="flex items-center justify-between mb-4 gap-3">
        <div className="flex items-center gap-3">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-auto" />
          <span className="text-sm text-muted-foreground">{availableCount} / {engineers.length} available</span>
        </div>
      </div>

      <div className="bg-card rounded-lg border divide-y">
        {engineers.map((eng: any) => {
          const status = getStatus(eng.id);
          const ticketCount = (openTicketCounts as any)[eng.name] || 0;
          return (
            <div key={eng.id} className="flex items-center gap-3 p-4">
              <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                {eng.name?.slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm text-foreground">{eng.name}</div>
                <div className="text-xs text-muted-foreground flex gap-2">
                  <span>{eng.role}</span>
                  {eng.location && <span>· {eng.location}</span>}
                  <span>· {ticketCount} open tickets</span>
                  {eng.competency_level && <span>· {eng.competency_level} ({eng.competency_score}%)</span>}
                </div>
              </div>
              <Select value={status} onValueChange={(v) => setAvailability.mutate({ dispatcherId: eng.id, status: v })}>
                <SelectTrigger className={`w-32 h-8 text-xs font-medium ${statusColors[status] || ""}`}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["Available", "On Site", "On Leave", "Busy"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Main Page ──
export default function SkillsCompetency() {
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Skills & Competency</h1>
        <p className="page-subtitle">Manage skill database, competency framework, and engineer availability</p>
      </div>
      <Tabs defaultValue="skills" className="space-y-4">
        <TabsList>
          <TabsTrigger value="skills" className="gap-1.5"><Wrench size={14} /> Skill Master</TabsTrigger>
          <TabsTrigger value="framework" className="gap-1.5"><Award size={14} /> Competency Framework</TabsTrigger>
          <TabsTrigger value="availability" className="gap-1.5"><Calendar size={14} /> Availability</TabsTrigger>
        </TabsList>
        <TabsContent value="skills"><SkillMasterTab /></TabsContent>
        <TabsContent value="framework"><CompetencyFrameworkTab /></TabsContent>
        <TabsContent value="availability"><AvailabilityTab /></TabsContent>
      </Tabs>
    </div>
  );
}
