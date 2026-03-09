import { useState } from "react";
import { Plus, Clock, MapPin, LogIn, LogOut, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export default function CheckInCheckOut() {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newEntry, setNewEntry] = useState({ dispatcher_id: "", customer_name: "", site_address: "", ticket_number: "", notes: "" });

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["checkin_log"],
    queryFn: async () => {
      const { data, error } = await supabase.from("checkin_log").select("*").order("check_in_time", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: dispatchers = [] } = useQuery({
    queryKey: ["dispatchers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("dispatchers").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const checkIn = useMutation({
    mutationFn: async () => {
      const disp = dispatchers.find((d: any) => d.id === newEntry.dispatcher_id) as any;
      const { error } = await supabase.from("checkin_log").insert({
        dispatcher_id: newEntry.dispatcher_id,
        dispatcher_name: disp?.name || "",
        customer_name: newEntry.customer_name,
        site_address: newEntry.site_address,
        ticket_number: newEntry.ticket_number,
        notes: newEntry.notes,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["checkin_log"] });
      setDialogOpen(false);
      setNewEntry({ dispatcher_id: "", customer_name: "", site_address: "", ticket_number: "", notes: "" });
      toast.success("Checked in successfully");
    },
    onError: (e) => toast.error(e.message),
  });

  const checkOut = useMutation({
    mutationFn: async (logId: string) => {
      const { error } = await supabase.from("checkin_log").update({ check_out_time: new Date().toISOString() }).eq("id", logId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["checkin_log"] });
      toast.success("Checked out");
    },
  });

  const activeSessions = logs.filter((l: any) => !l.check_out_time);
  const completedSessions = logs.filter((l: any) => l.check_out_time);

  const formatDuration = (checkIn: string, checkOut: string) => {
    const mins = Math.round((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 60000);
    if (mins < 60) return `${mins}m`;
    return `${Math.floor(mins / 60)}h ${mins % 60}m`;
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div>
          <h1 className="page-title">Check In / Check Out</h1>
          <p className="page-subtitle">Track site visits and time spent on location</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" size={isMobile ? "sm" : "default"}><LogIn size={16} /> {!isMobile && "Check In"}</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader><DialogTitle>Check In to Site</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>Service Engineer *</Label>
                <Select value={newEntry.dispatcher_id} onValueChange={(v) => setNewEntry({ ...newEntry, dispatcher_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select engineer" /></SelectTrigger>
                  <SelectContent>{dispatchers.map((d: any) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Customer *</Label><Input value={newEntry.customer_name} onChange={(e) => setNewEntry({ ...newEntry, customer_name: e.target.value })} /></div>
                <div className="space-y-2"><Label>Ticket #</Label><Input value={newEntry.ticket_number} onChange={(e) => setNewEntry({ ...newEntry, ticket_number: e.target.value })} placeholder="TKT-XXXX" /></div>
              </div>
              <div className="space-y-2"><Label>Site Address</Label><Input value={newEntry.site_address} onChange={(e) => setNewEntry({ ...newEntry, site_address: e.target.value })} /></div>
              <div className="space-y-2"><Label>Notes</Label><Textarea value={newEntry.notes} onChange={(e) => setNewEntry({ ...newEntry, notes: e.target.value })} rows={2} /></div>
              <Button onClick={() => checkIn.mutate()} className="w-full" disabled={!newEntry.dispatcher_id || !newEntry.customer_name || checkIn.isPending}>Check In Now</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Active sessions */}
      {activeSessions.length > 0 && (
        <div className="mb-6">
          <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-[hsl(var(--success))] animate-pulse" /> Currently On Site ({activeSessions.length})</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {activeSessions.map((log: any) => (
              <div key={log.id} className="bg-card rounded-lg border border-[hsl(var(--success))]/30 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-sm text-foreground">{log.dispatcher_name}</span>
                  <span className="status-badge status-resolved text-[10px]">On Site</span>
                </div>
                <div className="space-y-1 text-xs text-muted-foreground mb-3">
                  <div className="flex items-center gap-2"><MapPin size={12} /> {log.customer_name}{log.site_address && ` · ${log.site_address}`}</div>
                  <div className="flex items-center gap-2"><Clock size={12} /> In: {new Date(log.check_in_time).toLocaleString()}</div>
                  {log.ticket_number && <div>Ticket: <span className="font-mono text-primary">{log.ticket_number}</span></div>}
                </div>
                <Button size="sm" variant="outline" className="w-full gap-1.5" onClick={() => checkOut.mutate(log.id)} disabled={checkOut.isPending}>
                  <LogOut size={14} /> Check Out
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* History */}
      <div className="bg-card rounded-lg border">
        <div className="px-5 py-4 border-b"><h2 className="font-semibold text-foreground">Visit History</h2></div>
        {isLoading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">Loading...</div>
        ) : completedSessions.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">No completed visits yet.</div>
        ) : isMobile ? (
          <div className="divide-y">
            {completedSessions.map((log: any) => (
              <div key={log.id} className="p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm text-foreground">{log.dispatcher_name}</span>
                  <span className="text-xs text-muted-foreground">{formatDuration(log.check_in_time, log.check_out_time)}</span>
                </div>
                <div className="text-xs text-muted-foreground">{log.customer_name}{log.site_address && ` · ${log.site_address}`}</div>
                <div className="text-xs text-muted-foreground">{new Date(log.check_in_time).toLocaleString()}</div>
                {log.notes && <div className="text-xs text-muted-foreground italic">{log.notes}</div>}
              </div>
            ))}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead><tr className="border-b bg-muted/50">
              <th className="text-left py-3 px-5 font-medium text-muted-foreground">Engineer</th>
              <th className="text-left py-3 px-5 font-medium text-muted-foreground">Customer</th>
              <th className="text-left py-3 px-5 font-medium text-muted-foreground">Check In</th>
              <th className="text-left py-3 px-5 font-medium text-muted-foreground">Check Out</th>
              <th className="text-left py-3 px-5 font-medium text-muted-foreground">Duration</th>
              <th className="text-left py-3 px-5 font-medium text-muted-foreground">Ticket</th>
              <th className="text-left py-3 px-5 font-medium text-muted-foreground">Notes</th>
            </tr></thead>
            <tbody>
              {completedSessions.map((log: any) => (
                <tr key={log.id} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="py-3 px-5 font-medium">{log.dispatcher_name}</td>
                  <td className="py-3 px-5 text-muted-foreground">{log.customer_name}</td>
                  <td className="py-3 px-5 text-muted-foreground text-xs">{new Date(log.check_in_time).toLocaleString()}</td>
                  <td className="py-3 px-5 text-muted-foreground text-xs">{new Date(log.check_out_time).toLocaleString()}</td>
                  <td className="py-3 px-5 font-medium">{formatDuration(log.check_in_time, log.check_out_time)}</td>
                  <td className="py-3 px-5 font-mono text-primary text-xs">{log.ticket_number || "—"}</td>
                  <td className="py-3 px-5 text-muted-foreground text-xs max-w-[200px] truncate">{log.notes || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}