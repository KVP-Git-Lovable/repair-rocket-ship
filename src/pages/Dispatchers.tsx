import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Phone, Wrench, Star, CircleDot, Plus, TrendingUp, Award, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const statusColors: Record<string, string> = {
  "On Site": "text-[hsl(var(--warning))]", Available: "text-[hsl(var(--success))]",
  "In Transit": "text-primary", "Off Duty": "text-muted-foreground",
};

const competencyBadge: Record<string, string> = {
  Expert: "bg-[hsl(var(--success))]/15 text-[hsl(var(--success))]",
  "Building Competency": "bg-[hsl(var(--warning))]/15 text-[hsl(var(--warning))]",
  Early: "bg-muted text-muted-foreground",
};

export default function Dispatchers() {
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [newDispatcher, setNewDispatcher] = useState({
    name: "", role: "Technician", phone: "", location: "Base Office", skills: "", email: "", specialization: "", experience_years: "",
  });

  const { data: dispatchers = [], isLoading } = useQuery({
    queryKey: ["dispatchers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("dispatchers").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  const createDispatcher = useMutation({
    mutationFn: async () => {
      const initials = newDispatcher.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
      const { error } = await supabase.from("dispatchers").insert({
        name: newDispatcher.name, role: newDispatcher.role, phone: newDispatcher.phone || null,
        location: newDispatcher.location, skills: newDispatcher.skills.split(",").map((s) => s.trim()).filter(Boolean),
        status: "Available", avatar: initials, email: newDispatcher.email || null,
        specialization: newDispatcher.specialization || null,
        experience_years: newDispatcher.experience_years ? parseFloat(newDispatcher.experience_years) : 0,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dispatchers"] });
      setDialogOpen(false);
      setNewDispatcher({ name: "", role: "Technician", phone: "", location: "Base Office", skills: "", email: "", specialization: "", experience_years: "" });
      toast.success("Engineer added");
    },
    onError: (e) => toast.error(e.message),
  });

  const filtered = dispatchers.filter((d: any) =>
    !search || d.name.toLowerCase().includes(search.toLowerCase()) || (d.specialization || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div>
          <h1 className="page-title">Service Engineer Master</h1>
          <p className="page-subtitle">Manage engineers, competency, skills, and productivity</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" size={isMobile ? "sm" : "default"}><Plus size={16} /> {!isMobile && "Add Engineer"}</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader><DialogTitle>Add Service Engineer</DialogTitle></DialogHeader>
            <div className="space-y-3 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>Full Name *</Label><Input value={newDispatcher.name} onChange={(e) => setNewDispatcher({ ...newDispatcher, name: e.target.value })} placeholder="e.g. Raj Kumar" /></div>
                <div className="space-y-1.5"><Label>Role</Label>
                  <Select value={newDispatcher.role} onValueChange={(v) => setNewDispatcher({ ...newDispatcher, role: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{["Technician", "Senior Technician", "Lead Engineer", "Specialist"].map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>Phone</Label><Input value={newDispatcher.phone} onChange={(e) => setNewDispatcher({ ...newDispatcher, phone: e.target.value })} placeholder="+91 ..." /></div>
                <div className="space-y-1.5"><Label>Email</Label><Input value={newDispatcher.email} onChange={(e) => setNewDispatcher({ ...newDispatcher, email: e.target.value })} placeholder="email@example.com" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>Specialization</Label><Input value={newDispatcher.specialization} onChange={(e) => setNewDispatcher({ ...newDispatcher, specialization: e.target.value })} placeholder="e.g. HVAC Expert" /></div>
                <div className="space-y-1.5"><Label>Experience (years)</Label><Input type="number" value={newDispatcher.experience_years} onChange={(e) => setNewDispatcher({ ...newDispatcher, experience_years: e.target.value })} /></div>
              </div>
              <div className="space-y-1.5"><Label>Skills (comma-separated)</Label><Input value={newDispatcher.skills} onChange={(e) => setNewDispatcher({ ...newDispatcher, skills: e.target.value })} placeholder="HVAC, Electrical, Plumbing" /></div>
              <Button onClick={() => createDispatcher.mutate()} className="w-full" disabled={createDispatcher.isPending || !newDispatcher.name}>
                {createDispatcher.isPending ? "Adding..." : "Add Engineer"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 mb-4 w-full sm:w-72">
        <BarChart3 size={14} className="text-muted-foreground" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search engineers..." className="bg-transparent text-sm outline-none w-full placeholder:text-muted-foreground" />
      </div>

      {isLoading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">No engineers found. Add your first service engineer!</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((d: any) => (
            <div
              key={d.id}
              onClick={() => navigate(`/dispatchers/${d.id}`)}
              className="bg-card rounded-lg border p-4 md:p-5 hover:shadow-md transition-shadow cursor-pointer"
            >
              <div className="flex items-start gap-3 mb-3">
                <div className="w-11 h-11 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold text-sm">
                  {d.avatar || d.name?.slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-foreground">{d.name}</div>
                  <div className="text-xs text-muted-foreground">{d.role}{d.specialization ? ` · ${d.specialization}` : ""}</div>
                </div>
                <div className={`flex items-center gap-1 text-xs font-medium ${statusColors[d.status] || "text-muted-foreground"}`}>
                  <CircleDot size={12} /> {d.status}
                </div>
              </div>

              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground mb-3">
                {d.location && <span className="flex items-center gap-1"><MapPin size={12} /> {d.location}</span>}
                {d.phone && <span className="flex items-center gap-1"><Phone size={12} /> {d.phone}</span>}
                {d.experience_years > 0 && <span className="flex items-center gap-1"><Award size={12} /> {d.experience_years} yrs</span>}
              </div>

              <div className="flex flex-wrap gap-1.5 mb-3">
                {(d.skills || []).slice(0, 4).map((skill: string) => (
                  <span key={skill} className="status-badge status-open text-[10px]"><Wrench size={10} className="mr-0.5" /> {skill}</span>
                ))}
                {(d.skills || []).length > 4 && <span className="text-[10px] text-muted-foreground">+{d.skills.length - 4}</span>}
              </div>

              <div className="flex items-center justify-between pt-3 border-t text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><Star size={12} className="text-[hsl(var(--warning))]" /> {d.rating || 0}</span>
                <span>{d.tickets_resolved || 0} resolved</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${competencyBadge[d.competency_level || "Early"]}`}>
                  {d.competency_level || "Early"}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}