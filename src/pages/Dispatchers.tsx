import { useState } from "react";
import { MapPin, Phone, Wrench, Star, CircleDot, Plus, ArrowLeft, TrendingUp, Clock, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const statusColors: Record<string, string> = {
  "On Site": "text-[hsl(var(--warning))]",
  Available: "text-[hsl(var(--success))]",
  "In Transit": "text-primary",
  "Off Duty": "text-muted-foreground",
};

const proficiencyLabels = ["", "Beginner", "Basic", "Intermediate", "Advanced", "Expert"];
const proficiencyColors = ["", "text-muted-foreground", "text-[hsl(var(--info))]", "text-[hsl(var(--warning))]", "text-[hsl(var(--success))]", "text-primary"];

export default function Dispatchers() {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedDispatcherId, setSelectedDispatcherId] = useState<string | null>(null);
  const [skillDialogOpen, setSkillDialogOpen] = useState(false);
  const [newSkill, setNewSkill] = useState({ skill_name: "", proficiency_level: 1 });
  const [newDispatcher, setNewDispatcher] = useState({
    name: "", role: "Technician", phone: "", location: "Base Office", skills: "",
  });

  const { data: dispatchers = [], isLoading } = useQuery({
    queryKey: ["dispatchers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("dispatchers").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: skills = [] } = useQuery({
    queryKey: ["engineer_skills", selectedDispatcherId],
    queryFn: async () => {
      const { data, error } = await supabase.from("engineer_skills").select("*").eq("dispatcher_id", selectedDispatcherId!).order("proficiency_level", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!selectedDispatcherId,
  });

  const createDispatcher = useMutation({
    mutationFn: async () => {
      const initials = newDispatcher.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
      const { error } = await supabase.from("dispatchers").insert({
        name: newDispatcher.name, role: newDispatcher.role, phone: newDispatcher.phone,
        location: newDispatcher.location, skills: newDispatcher.skills.split(",").map((s) => s.trim()).filter(Boolean),
        status: "Available", avatar: initials,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dispatchers"] });
      setDialogOpen(false);
      setNewDispatcher({ name: "", role: "Technician", phone: "", location: "Base Office", skills: "" });
      toast.success("Dispatcher added");
    },
    onError: (e) => toast.error(e.message),
  });

  const addSkill = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("engineer_skills").insert({
        dispatcher_id: selectedDispatcherId,
        skill_name: newSkill.skill_name,
        proficiency_level: newSkill.proficiency_level,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["engineer_skills", selectedDispatcherId] });
      setSkillDialogOpen(false);
      setNewSkill({ skill_name: "", proficiency_level: 1 });
      toast.success("Skill added");
    },
    onError: (e) => toast.error(e.message),
  });

  // Detail view with skill mapping
  if (selectedDispatcherId) {
    const dispatcher = dispatchers.find((d: any) => d.id === selectedDispatcherId) as any;
    if (!dispatcher) return null;

    const totalResolved = skills.reduce((sum: number, s: any) => sum + (s.tickets_resolved || 0), 0);
    const avgHours = skills.length > 0 ? (skills.reduce((sum: number, s: any) => sum + (Number(s.avg_resolution_hours) || 0), 0) / skills.length).toFixed(1) : "0";

    return (
      <div>
        <button onClick={() => setSelectedDispatcherId(null)} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft size={16} /> Back to Dispatchers
        </button>

        <div className="page-header">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="w-14 h-14 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-lg">
              {dispatcher.avatar || dispatcher.name?.slice(0, 2)}
            </div>
            <div>
              <h1 className="page-title">{dispatcher.name}</h1>
              <p className="page-subtitle">{dispatcher.role} · {dispatcher.phone || "No phone"}</p>
            </div>
            <div className={`flex items-center gap-1 text-sm font-medium sm:ml-auto ${statusColors[dispatcher.status] || "text-muted-foreground"}`}>
              <CircleDot size={14} /> {dispatcher.status}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          <div className="stat-card">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><Award size={14} /> Skills</div>
            <div className="text-2xl font-bold text-foreground">{skills.length}</div>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><Star size={14} /> Rating</div>
            <div className="text-2xl font-bold text-foreground">{dispatcher.rating || 0}</div>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><TrendingUp size={14} /> Skill Tickets</div>
            <div className="text-2xl font-bold text-foreground">{totalResolved}</div>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><Clock size={14} /> Avg Resolution</div>
            <div className="text-2xl font-bold text-foreground">{avgHours}h</div>
          </div>
        </div>

        {/* Skill Mapping */}
        <div className="bg-card rounded-lg border">
          <div className="flex items-center justify-between px-5 py-4 border-b">
            <div>
              <h2 className="font-semibold text-foreground">Skill Mapping</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Skills improve as tickets are resolved on time</p>
            </div>
            <Dialog open={skillDialogOpen} onOpenChange={setSkillDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1.5"><Plus size={14} /> Add Skill</Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-sm">
                <DialogHeader><DialogTitle>Add Skill</DialogTitle></DialogHeader>
                <div className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label>Skill Name *</Label>
                    <Input value={newSkill.skill_name} onChange={(e) => setNewSkill({ ...newSkill, skill_name: e.target.value })} placeholder="e.g. HVAC Systems" />
                  </div>
                  <div className="space-y-2">
                    <Label>Starting Level</Label>
                    <Select value={String(newSkill.proficiency_level)} onValueChange={(v) => setNewSkill({ ...newSkill, proficiency_level: parseInt(v) })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5].map((l) => <SelectItem key={l} value={String(l)}>{l} — {proficiencyLabels[l]}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button onClick={() => addSkill.mutate()} className="w-full" disabled={!newSkill.skill_name || addSkill.isPending}>Add Skill</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {skills.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">No skills mapped yet. Add skills to track proficiency growth.</div>
          ) : (
            <div className="divide-y">
              {skills.map((skill: any) => (
                <div key={skill.id} className="px-5 py-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Wrench size={14} className="text-muted-foreground" />
                      <span className="font-medium text-sm text-foreground">{skill.skill_name}</span>
                    </div>
                    <span className={`text-xs font-semibold ${proficiencyColors[skill.proficiency_level]}`}>
                      {proficiencyLabels[skill.proficiency_level]} (L{skill.proficiency_level})
                    </span>
                  </div>

                  {/* Proficiency bar */}
                  <div className="flex gap-1 mb-2">
                    {[1, 2, 3, 4, 5].map((level) => (
                      <div
                        key={level}
                        className={`h-2 flex-1 rounded-full ${level <= skill.proficiency_level ? "bg-primary" : "bg-muted"}`}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span>{skill.tickets_resolved} tickets resolved</span>
                    <span>Avg: {Number(skill.avg_resolution_hours).toFixed(1)}h</span>
                    {skill.last_used && <span>Last: {new Date(skill.last_used).toLocaleDateString()}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // List view
  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div>
          <h1 className="page-title">Dispatchers</h1>
          <p className="page-subtitle">Manage field engineers, availability, and skills</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" size={isMobile ? "sm" : "default"}>
              <Plus size={16} /> {!isMobile && "Add Dispatcher"}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader><DialogTitle>Add Dispatcher</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>Full Name *</Label>
                <Input value={newDispatcher.name} onChange={(e) => setNewDispatcher({ ...newDispatcher, name: e.target.value })} placeholder="e.g. Raj Kumar" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Select value={newDispatcher.role} onValueChange={(v) => setNewDispatcher({ ...newDispatcher, role: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["Technician", "Senior Technician", "Lead Engineer"].map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Phone</Label>
                  <Input value={newDispatcher.phone} onChange={(e) => setNewDispatcher({ ...newDispatcher, phone: e.target.value })} placeholder="+91 ..." />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Skills (comma-separated)</Label>
                <Input value={newDispatcher.skills} onChange={(e) => setNewDispatcher({ ...newDispatcher, skills: e.target.value })} placeholder="HVAC, Electrical, Plumbing" />
              </div>
              <Button onClick={() => createDispatcher.mutate()} className="w-full" disabled={createDispatcher.isPending || !newDispatcher.name}>
                {createDispatcher.isPending ? "Adding..." : "Add Dispatcher"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading dispatchers...</div>
      ) : dispatchers.length === 0 ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">No dispatchers yet. Add your first dispatcher!</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {dispatchers.map((d: any) => (
            <div
              key={d.id}
              onClick={() => setSelectedDispatcherId(d.id)}
              className="bg-card rounded-lg border p-4 md:p-5 hover:shadow-md transition-shadow cursor-pointer"
            >
              <div className="flex items-start gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold text-sm">
                  {d.avatar || d.name?.slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-foreground">{d.name}</div>
                  <div className="text-xs text-muted-foreground">{d.role}</div>
                </div>
                <div className={`flex items-center gap-1 text-xs font-medium ${statusColors[d.status] || "text-muted-foreground"}`}>
                  <CircleDot size={12} /> {d.status}
                </div>
              </div>

              <div className="space-y-2 text-sm mb-4">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin size={14} /> <span className="truncate">{d.location || "—"}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone size={14} /> {d.phone || "—"}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 mb-4">
                {(d.skills || []).map((skill: string) => (
                  <span key={skill} className="status-badge status-open">
                    <Wrench size={10} className="mr-1" /> {skill}
                  </span>
                ))}
              </div>

              <div className="flex items-center justify-between pt-3 border-t text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Star size={12} className="text-[hsl(var(--warning))]" /> {d.rating || 0}
                </span>
                <span>{d.tickets_resolved || 0} tickets resolved</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}