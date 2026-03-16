import { useState, useMemo } from "react";
import { format, addDays, startOfWeek, isSameDay, isToday, parseISO } from "date-fns";
import { Calendar as CalendarIcon, Plus, Clock, MapPin, User, ChevronLeft, ChevronRight, List, LayoutGrid, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

const typeColors: Record<string, string> = {
  Maintenance: "status-open",
  Repair: "status-critical",
  Inspection: "status-progress",
  Installation: "status-resolved",
  "Service Ticket": "bg-primary/10 text-primary border-primary/30",
};

const statusColors: Record<string, string> = {
  Scheduled: "text-primary",
  "In Progress": "text-[hsl(var(--warning))]",
  Completed: "text-[hsl(var(--success))]",
  Cancelled: "text-muted-foreground",
  "No Show": "text-destructive",
};

const statusBadgeClass: Record<string, string> = {
  Scheduled: "status-open",
  "In Progress": "status-progress",
  Completed: "status-resolved",
  Cancelled: "bg-muted text-muted-foreground",
  "No Show": "status-critical",
};

const timeSlots = [
  "08:00", "08:30", "09:00", "09:30", "10:00", "10:30",
  "11:00", "11:30", "12:00", "12:30", "13:00", "13:30",
  "14:00", "14:30", "15:00", "15:30", "16:00", "16:30",
  "17:00", "17:30", "18:00",
];

export default function Appointments() {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [view, setView] = useState<"day" | "week">(isMobile ? "day" : "week");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newApt, setNewApt] = useState({
    title: "", customer_name: "", dispatcher_name: "", appointment_time: "09:00", duration: "1h", location: "", type: "Maintenance", ticket_id: "", ticket_number: "", notes: "",
  });

  const { data: appointments = [], isLoading } = useQuery({
    queryKey: ["appointments"],
    queryFn: async () => {
      const { data, error } = await supabase.from("appointments").select("*").order("appointment_date", { ascending: true });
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

  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("customers").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: tickets = [] } = useQuery({
    queryKey: ["tickets-open"],
    queryFn: async () => {
      const { data, error } = await supabase.from("tickets").select("id, ticket_number, issue, customer_name, location_address, dispatcher_name").in("status", ["Open", "In Progress", "Escalated"]).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const createAppointment = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("appointments").insert({
        title: newApt.title,
        customer_name: newApt.customer_name,
        dispatcher_name: newApt.dispatcher_name || null,
        appointment_date: format(selectedDate, "yyyy-MM-dd"),
        appointment_time: newApt.appointment_time,
        duration: newApt.duration,
        location: newApt.location || null,
        type: newApt.type,
        status: "Scheduled",
        ticket_id: newApt.ticket_id || null,
        ticket_number: newApt.ticket_number || null,
        notes: newApt.notes || null,
        created_by: user?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      setDialogOpen(false);
      setNewApt({ title: "", customer_name: "", dispatcher_name: "", appointment_time: "09:00", duration: "1h", location: "", type: "Maintenance", ticket_id: "", ticket_number: "", notes: "" });
      toast.success("Appointment created");
    },
    onError: (e) => toast.error(e.message),
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("appointments").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      toast.success("Status updated");
    },
    onError: (e) => toast.error(e.message),
  });

  const handleTicketSelect = (ticketId: string) => {
    const ticket = tickets.find((t: any) => t.id === ticketId);
    if (ticket) {
      setNewApt({
        ...newApt,
        ticket_id: ticketId,
        ticket_number: ticket.ticket_number,
        title: ticket.issue || newApt.title,
        customer_name: ticket.customer_name || newApt.customer_name,
        location: ticket.location_address || newApt.location,
        dispatcher_name: ticket.dispatcher_name || newApt.dispatcher_name,
      });
    }
  };

  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const dayAppointments = useMemo(() => {
    if (view === "day") {
      return appointments.filter((a: any) => isSameDay(parseISO(a.appointment_date), selectedDate));
    }
    return appointments;
  }, [appointments, selectedDate, view]);

  const getAppointmentsForDay = (day: Date) =>
    appointments.filter((a: any) => isSameDay(parseISO(a.appointment_date), day));

  const navigateDay = (dir: number) => {
    setSelectedDate((d) => addDays(d, view === "week" ? 7 * dir : dir));
  };

  const renderAppointmentCard = (apt: any, compact = false) => (
    <div key={apt.id} className="flex items-start gap-3 rounded-md bg-accent/50 border border-accent p-2.5 hover:bg-accent transition-colors">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`font-medium ${compact ? "text-xs" : "text-sm"} text-foreground`}>{apt.title}</span>
          <span className={`status-badge text-[10px] ${typeColors[apt.type] || "status-open"}`}>{apt.type}</span>
          <span className={`status-badge text-[10px] ${statusBadgeClass[apt.status] || "status-open"}`}>{apt.status}</span>
        </div>
        <div className={`flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 mt-1 ${compact ? "text-[11px]" : "text-xs"} text-muted-foreground`}>
          <span className="flex items-center gap-1"><User size={11} /> {apt.dispatcher_name || "Unassigned"}</span>
          <span className="flex items-center gap-1"><Clock size={11} /> {apt.appointment_time} · {apt.duration}</span>
          {apt.location && <span className="flex items-center gap-1 truncate"><MapPin size={11} /> {apt.location}</span>}
        </div>
        {apt.ticket_number && (
          <button onClick={(e) => { e.stopPropagation(); navigate(`/tickets/${apt.ticket_id}`); }} className="flex items-center gap-1 mt-1 text-xs text-primary hover:underline">
            <Ticket size={11} /> {apt.ticket_number}
          </button>
        )}
      </div>
      <Select onValueChange={(v) => updateStatus.mutate({ id: apt.id, status: v })}>
        <SelectTrigger className="h-7 w-[110px] text-[11px]"><SelectValue placeholder={apt.status} /></SelectTrigger>
        <SelectContent>
          {["Scheduled", "In Progress", "Completed", "Cancelled", "No Show"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div>
          <h1 className="page-title">Appointments</h1>
          <p className="page-subtitle">Schedule and manage field service visits</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" size={isMobile ? "sm" : "default"}>
              <Plus size={16} /> {!isMobile && "New Appointment"}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Schedule Appointment</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-2">
              {/* Type */}
              <div className="space-y-2">
                <Label>Type *</Label>
                <Select value={newApt.type} onValueChange={(v) => setNewApt({ ...newApt, type: v, ticket_id: v !== "Service Ticket" ? "" : newApt.ticket_id, ticket_number: v !== "Service Ticket" ? "" : newApt.ticket_number })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["Maintenance", "Repair", "Inspection", "Installation", "Service Ticket"].map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              {/* Service Ticket link */}
              {newApt.type === "Service Ticket" && (
                <div className="space-y-2">
                  <Label>Link to Service Ticket *</Label>
                  <Select value={newApt.ticket_id} onValueChange={handleTicketSelect}>
                    <SelectTrigger><SelectValue placeholder="Select ticket" /></SelectTrigger>
                    <SelectContent>
                      {tickets.map((t: any) => <SelectItem key={t.id} value={t.id}>{t.ticket_number} — {t.issue}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                <Label>Title *</Label>
                <Input value={newApt.title} onChange={(e) => setNewApt({ ...newApt, title: e.target.value })} placeholder="Appointment title" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Customer *</Label>
                  <Select value={newApt.customer_name} onValueChange={(v) => setNewApt({ ...newApt, customer_name: v })}>
                    <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      {customers.map((c: any) => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Engineer</Label>
                  <Select value={newApt.dispatcher_name} onValueChange={(v) => setNewApt({ ...newApt, dispatcher_name: v })}>
                    <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      {dispatchers.map((d: any) => <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label>Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start text-left font-normal text-sm">
                        <CalendarIcon className="mr-2 h-3 w-3" />
                        {format(selectedDate, "MMM d")}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar mode="single" selected={selectedDate} onSelect={(d) => d && setSelectedDate(d)} className={cn("p-3 pointer-events-auto")} />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label>Time</Label>
                  <Select value={newApt.appointment_time} onValueChange={(v) => setNewApt({ ...newApt, appointment_time: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {timeSlots.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Duration</Label>
                  <Select value={newApt.duration} onValueChange={(v) => setNewApt({ ...newApt, duration: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["30m", "1h", "1.5h", "2h", "3h", "4h", "Full day"].map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Location</Label>
                <Input value={newApt.location} onChange={(e) => setNewApt({ ...newApt, location: e.target.value })} placeholder="Address" />
              </div>

              <Button onClick={() => createAppointment.mutate()} className="w-full" disabled={createAppointment.isPending || !newApt.title || !newApt.customer_name || (newApt.type === "Service Ticket" && !newApt.ticket_id)}>
                {createAppointment.isPending ? "Creating..." : "Schedule Appointment"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => navigateDay(-1)}>
            <ChevronLeft size={16} />
          </Button>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="min-w-[180px] justify-center gap-2 text-sm font-medium">
                <CalendarIcon size={14} />
                {view === "day" ? format(selectedDate, "EEEE, MMM d, yyyy") : `${format(weekStart, "MMM d")} – ${format(addDays(weekStart, 6), "MMM d, yyyy")}`}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={selectedDate} onSelect={(d) => d && setSelectedDate(d)} className={cn("p-3 pointer-events-auto")} />
            </PopoverContent>
          </Popover>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => navigateDay(1)}>
            <ChevronRight size={16} />
          </Button>
          <Button variant="ghost" size="sm" className="text-xs" onClick={() => setSelectedDate(new Date())}>
            Today
          </Button>
        </div>

        <div className="flex bg-muted rounded-lg p-1 gap-0.5 sm:ml-auto">
          <button onClick={() => setView("day")} className={`px-3 py-1.5 text-sm rounded-md transition-colors ${view === "day" ? "bg-card text-foreground font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
            <span className="flex items-center gap-1.5"><List size={14} /> Day</span>
          </button>
          <button onClick={() => setView("week")} className={`px-3 py-1.5 text-sm rounded-md transition-colors ${view === "week" ? "bg-card text-foreground font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
            <span className="flex items-center gap-1.5"><LayoutGrid size={14} /> Week</span>
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading appointments...</div>
      ) : view === "day" ? (
        <div className="space-y-3">
          <div className="bg-card rounded-lg border">
            <div className="px-5 py-3 border-b">
              <h2 className="font-semibold text-foreground text-sm">
                {format(selectedDate, "EEEE, MMMM d")} — {dayAppointments.length} appointment{dayAppointments.length !== 1 ? "s" : ""}
              </h2>
            </div>
            <div className="divide-y">
              {timeSlots.filter((_, i) => i % 2 === 0).map((slot) => {
                const slotApts = dayAppointments.filter((a: any) => a.appointment_time === slot || a.appointment_time === timeSlots[timeSlots.indexOf(slot) + 1]);
                return (
                  <div key={slot} className="flex min-h-[60px]">
                    <div className="w-16 sm:w-20 shrink-0 py-3 px-3 text-xs text-muted-foreground font-medium border-r bg-muted/30">
                      {slot}
                    </div>
                    <div className="flex-1 p-2 flex flex-col gap-1.5">
                      {slotApts.map((apt: any) => renderAppointmentCard(apt))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <>
          {!isMobile ? (
            <div className="bg-card rounded-lg border overflow-hidden">
              <div className="grid grid-cols-7 border-b">
                {weekDays.map((day) => (
                  <button
                    key={day.toISOString()}
                    onClick={() => { setSelectedDate(day); setView("day"); }}
                    className={cn(
                      "py-3 text-center border-r last:border-r-0 hover:bg-muted/50 transition-colors",
                      isSameDay(day, selectedDate) && "bg-accent/50",
                      isToday(day) && "ring-1 ring-inset ring-primary/20"
                    )}
                  >
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">{format(day, "EEE")}</div>
                    <div className={cn("text-lg font-semibold mt-0.5", isToday(day) ? "text-primary" : "text-foreground")}>{format(day, "d")}</div>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-7 min-h-[400px]">
                {weekDays.map((day) => {
                  const dayApts = getAppointmentsForDay(day);
                  return (
                    <div key={day.toISOString()} className="border-r last:border-r-0 p-2 space-y-1.5">
                      {dayApts.map((apt: any) => (
                        <div key={apt.id} className="rounded-md bg-accent/50 border border-accent p-2 hover:bg-accent transition-colors">
                          <div className="text-xs font-medium text-foreground truncate">{apt.title}</div>
                          <div className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-1">
                            <Clock size={10} /> {apt.appointment_time} · {apt.duration}
                          </div>
                          <div className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                            <User size={10} /> {apt.dispatcher_name || "Unassigned"}
                          </div>
                          <div className="mt-1.5 flex items-center gap-1">
                            <span className={`status-badge text-[10px] ${typeColors[apt.type] || "status-open"}`}>{apt.type}</span>
                            <span className={`status-badge text-[10px] ${statusBadgeClass[apt.status] || "status-open"}`}>{apt.status}</span>
                          </div>
                          {apt.ticket_number && (
                            <button onClick={() => navigate(`/tickets/${apt.ticket_id}`)} className="text-[10px] text-primary hover:underline mt-1 flex items-center gap-0.5">
                              <Ticket size={9} /> {apt.ticket_number}
                            </button>
                          )}
                        </div>
                      ))}
                      {dayApts.length === 0 && (
                        <div className="text-xs text-muted-foreground text-center py-8 opacity-50">No appointments</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {weekDays.map((day) => {
                const dayApts = getAppointmentsForDay(day);
                return (
                  <div key={day.toISOString()} className="bg-card rounded-lg border">
                    <button
                      onClick={() => { setSelectedDate(day); setView("day"); }}
                      className={cn("w-full flex items-center justify-between px-4 py-3 border-b", isToday(day) && "bg-accent/30")}
                    >
                      <span className={cn("font-semibold text-sm", isToday(day) ? "text-primary" : "text-foreground")}>{format(day, "EEEE, MMM d")}</span>
                      <span className="text-xs text-muted-foreground">{dayApts.length} appt{dayApts.length !== 1 ? "s" : ""}</span>
                    </button>
                    {dayApts.length > 0 ? (
                      <div className="divide-y p-2 space-y-1.5">
                        {dayApts.map((apt: any) => renderAppointmentCard(apt, true))}
                      </div>
                    ) : (
                      <div className="px-4 py-4 text-xs text-muted-foreground text-center">No appointments</div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
