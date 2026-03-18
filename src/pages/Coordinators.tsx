import { useState } from "react";
import { Phone, MapPin, CircleDot, Plus, Users, Headphones } from "lucide-react";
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
  Available: "text-[hsl(var(--success))]", Busy: "text-[hsl(var(--warning))]",
  "Off Duty": "text-muted-foreground",
};

export default function Coordinators() {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ name: "", phone: "", email: "", location: "Head Office" });

  // Dispatchers are coordinators — role contains "Dispatcher" or "Coordinator"
  const { data: coordinators = [], isLoading } = useQuery({
    queryKey: ["coordinators"],
    queryFn: async () => {
      const { data, error } = await supabase.from("dispatchers").select("*")
        .or("role.eq.Dispatcher,role.eq.Coordinator,role.eq.Service Coordinator")
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  // Count tickets assigned by each dispatcher
  const { data: ticketStats = {} } = useQuery({
    queryKey: ["coordinator-ticket-stats"],
    queryFn: async () => {
      const { data, error } = await supabase.from("tickets").select("dispatcher_name, status");
      if (error) throw error;
      const stats: Record<string, { total: number; open: number }> = {};
      (data || []).forEach((t: any) => {
        if (!t.dispatcher_name || t.dispatcher_name === "Unassigned") return;
        if (!stats[t.dispatcher_name]) stats[t.dispatcher_name] = { total: 0, open: 0 };
        stats[t.dispatcher_name].total++;
        if (t.status === "Open" || t.status === "In Progress") stats[t.dispatcher_name].open++;
      });
      return stats;
    },
  });

  const addCoordinator = useMutation({
    mutationFn: async () => {
      const initials = form.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
      const { error } = await supabase.from("dispatchers").insert({
        name: form.name, role: "Dispatcher", phone: form.phone || null,
        email: form.email || null, location: form.location,
        status: "Available", avatar: initials, skills: [],
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coordinators"] });
      setDialogOpen(false);
      setForm({ name: "", phone: "", email: "", location: "Head Office" });
      toast.success("Dispatcher added");
    },
    onError: (e) => toast.error(e.message),
  });

  const filtered = coordinators.filter((c: any) =>
    !search || c.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div>
          <h1 className="page-title">Dispatchers</h1>
          <p className="page-subtitle">Coordinators who allocate work to service engineers</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild><Button className="gap-2" size={isMobile ? "sm" : "default"}><Plus size={16} /> {!isMobile && "Add Dispatcher"}</Button></DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader><DialogTitle>Add Dispatcher</DialogTitle></DialogHeader>
            <div className="space-y-3 pt-2">
              <div className="space-y-1.5"><Label>Full Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Priya Sharma" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Email</Label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              </div>
              <div className="space-y-1.5"><Label>Office Location</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
              <Button onClick={() => addCoordinator.mutate()} className="w-full" disabled={addCoordinator.isPending || !form.name}>
                {addCoordinator.isPending ? "Adding..." : "Add Dispatcher"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 mb-4 w-full sm:w-72">
        <Users size={14} className="text-muted-foreground" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search dispatchers..." className="bg-transparent text-sm outline-none w-full placeholder:text-muted-foreground" />
      </div>

      {isLoading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-card rounded-lg border p-12 text-center">
          <Headphones size={40} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">No dispatchers found. Add your first dispatcher coordinator!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((c: any) => {
            const stats = (ticketStats as any)[c.name] || { total: 0, open: 0 };
            return (
              <div key={c.id} className="bg-card rounded-lg border p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-11 h-11 rounded-full bg-accent/50 text-accent-foreground flex items-center justify-center font-semibold text-sm">
                    {c.avatar || c.name?.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-foreground">{c.name}</div>
                    <div className="text-xs text-muted-foreground">{c.role}</div>
                  </div>
                  <div className={`flex items-center gap-1 text-xs font-medium ${statusColors[c.status] || "text-muted-foreground"}`}>
                    <CircleDot size={12} /> {c.status}
                  </div>
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground mb-3">
                  {c.phone && <span className="flex items-center gap-1"><Phone size={12} /> {c.phone}</span>}
                  {c.location && <span className="flex items-center gap-1"><MapPin size={12} /> {c.location}</span>}
                </div>

                <div className="flex items-center justify-between pt-3 border-t text-xs text-muted-foreground">
                  <span>Total dispatched: <strong className="text-foreground">{stats.total}</strong></span>
                  <span>Active: <strong className="text-[hsl(var(--warning))]">{stats.open}</strong></span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
