import { useState } from "react";
import { Calendar, Clock, User, Plus, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const statusBadgeClassMap: Record<string, string> = {
  Scheduled: "status-open",
  "In Progress": "status-progress",
  Completed: "status-resolved",
  Cancelled: "bg-muted text-muted-foreground",
  "No Show": "status-critical",
};

const STATUSES = ["Scheduled", "In Progress", "Completed", "Cancelled", "No Show"];

interface Props {
  ticketId: string;
  ticketNumber: string;
  customerName: string;
  locationAddress?: string | null;
  engineerName?: string | null;
  defaultDuration?: string;
}

export default function TicketAppointments({ ticketId, ticketNumber, customerName, locationAddress, engineerName, defaultDuration = "1h" }: Props) {
  const engineer = engineerName && engineerName !== "Unassigned" ? engineerName : null;
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [newApt, setNewApt] = useState({
    title: "",
    appointment_date: "",
    appointment_time: "09:00",
    duration: "",
    notes: "",
  });
  const duration = newApt.duration || defaultDuration;

  const { data: crewNames = [] } = useQuery({
    queryKey: ["ticket-appointments", "engineers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("dispatchers").select("id, name");
      if (error) throw error;
      return data;
    },
  });

  const { data: appointments = [] } = useQuery({
    queryKey: ["ticket-appointments", ticketId],
    queryFn: async () => {
      const { data, error } = await supabase.from("appointments").select("*, appointment_crew(engineer_id)").eq("ticket_id", ticketId).order("appointment_date", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!ticketId,
  });

  const updateStatus = useMutation({
    mutationFn: async ({ aptId, status }: { aptId: string; status: string }) => {
      const { error } = await supabase.from("appointments").update({ status, updated_at: new Date().toISOString() }).eq("id", aptId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-appointments", ticketId] });
      toast.success("Appointment status updated");
    },
    onError: (e) => toast.error(e.message),
  });

  const createAppointment = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("appointments").insert({
        title: newApt.title || `Service Visit - ${ticketNumber}`,
        customer_name: customerName,
        dispatcher_name: engineer,
        appointment_date: newApt.appointment_date,
        appointment_time: newApt.appointment_time,
        duration,
        location: locationAddress || null,
        type: "Service Ticket",
        status: "Scheduled",
        ticket_id: ticketId,
        ticket_number: ticketNumber,
        notes: newApt.notes || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-appointments", ticketId] });
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      setCreateOpen(false);
      setNewApt({ title: "", appointment_date: "", appointment_time: "09:00", duration: "", notes: "" });
      toast.success("Appointment created");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="bg-card rounded-lg border p-5 mb-4">
      <div className="flex items-center justify-between border-b pb-2 mb-3">
        <h2 className="font-semibold text-sm text-foreground flex items-center gap-2">
          <Calendar size={14} /> Appointments ({appointments.length})
        </h2>
        <Button variant="outline" size="sm" onClick={() => setCreateOpen(true)} className="gap-1.5">
          <Plus size={14} /> Schedule
        </Button>
      </div>

      {appointments.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">No appointments linked to this ticket.</p>
      ) : (
        <div className="space-y-2">
          {appointments.map((apt: any) => (
            <div key={apt.id} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-foreground">{apt.title}</span>
                </div>
                <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Calendar size={11} /> {apt.appointment_date}</span>
                  <span className="flex items-center gap-1"><Clock size={11} /> {apt.appointment_time} · {apt.duration}</span>
                  <span className="flex items-center gap-1">
                    <User size={11} />
                    {[
                      apt.dispatcher_name || "Unassigned",
                      ...(apt.appointment_crew ?? []).map((c: any) => crewNames.find((d) => d.id === c.engineer_id)?.name).filter((n: any) => n && n !== apt.dispatcher_name),
                    ].join(", ")}
                  </span>
                </div>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className={`status-badge text-[10px] cursor-pointer flex items-center gap-1 ${statusBadgeClassMap[apt.status] || "status-open"}`}>
                    {apt.status} <ChevronDown size={10} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {STATUSES.map((s) => (
                    <DropdownMenuItem key={s} onClick={() => updateStatus.mutate({ aptId: apt.id, status: s })} className={apt.status === s ? "font-semibold" : ""}>
                      {s}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ))}
        </div>
      )}

      {/* Create Appointment Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Schedule Appointment for {ticketNumber}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Title</Label>
              <Input value={newApt.title} onChange={(e) => setNewApt({ ...newApt, title: e.target.value })} placeholder={`Service Visit - ${ticketNumber}`} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Date *</Label>
                <Input type="date" value={newApt.appointment_date} onChange={(e) => setNewApt({ ...newApt, appointment_date: e.target.value })} />
              </div>
              <div>
                <Label className="text-xs">Time</Label>
                <Input type="time" value={newApt.appointment_time} onChange={(e) => setNewApt({ ...newApt, appointment_time: e.target.value })} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Duration</Label>
              <Select value={duration} onValueChange={(v) => setNewApt({ ...newApt, duration: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[...new Set(["30m", "1h", "1.5h", "2h", "3h", "4h", "Full day", duration])].map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Notes</Label>
              <Input value={newApt.notes} onChange={(e) => setNewApt({ ...newApt, notes: e.target.value })} placeholder="Optional notes..." />
            </div>
            <div className="text-xs text-muted-foreground space-y-1">
              <p>Customer: <strong>{customerName}</strong></p>
              {locationAddress && <p>Location: <strong>{locationAddress}</strong></p>}
              <p>Engineer: <strong>{engineer || "Unassigned"}</strong></p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={() => createAppointment.mutate()} disabled={!newApt.appointment_date || createAppointment.isPending}>
              {createAppointment.isPending ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
