import { useState } from "react";
import { MapPin, Phone, Wrench, Star, CircleDot, Plus } from "lucide-react";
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
  "On Site": "text-[hsl(var(--warning))]",
  Available: "text-[hsl(var(--success))]",
  "In Transit": "text-primary",
  "Off Duty": "text-muted-foreground",
};

export default function Dispatchers() {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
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

  const createDispatcher = useMutation({
    mutationFn: async () => {
      const initials = newDispatcher.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
      const { error } = await supabase.from("dispatchers").insert({
        name: newDispatcher.name,
        role: newDispatcher.role,
        phone: newDispatcher.phone,
        location: newDispatcher.location,
        skills: newDispatcher.skills.split(",").map((s) => s.trim()).filter(Boolean),
        status: "Available",
        avatar: initials,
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
            <div key={d.id} className="bg-card rounded-lg border p-4 md:p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold text-sm">
                  {d.avatar || d.name?.slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-foreground">{d.name}</div>
                  <div className="text-xs text-muted-foreground">{d.role}</div>
                </div>
                <div className={`flex items-center gap-1 text-xs font-medium ${statusColors[d.status] || "text-muted-foreground"}`}>
                  <CircleDot size={12} />
                  {d.status}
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