import { useState, useMemo, useCallback, useRef } from "react";
import { format, addDays, startOfWeek, isSameDay, isToday, parseISO } from "date-fns";
import { Calendar as CalendarIcon, Plus, Clock, MapPin, User, ChevronLeft, ChevronRight, List, LayoutGrid, Ticket, Pencil, Trash2, X, Filter, ExternalLink, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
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

const statusBadgeClass: Record<string, string> = {
  Scheduled: "status-open",
  "In Progress": "status-progress",
  Completed: "status-resolved",
  Cancelled: "bg-muted text-muted-foreground",
  "No Show": "status-critical",
};

const TYPES = ["Maintenance", "Repair", "Inspection", "Installation", "Service Ticket"];
const STATUSES = ["Scheduled", "In Progress", "Completed", "Cancelled", "No Show"];

const timeSlots = [
  "08:00", "08:30", "09:00", "09:30", "10:00", "10:30",
  "11:00", "11:30", "12:00", "12:30", "13:00", "13:30",
  "14:00", "14:30", "15:00", "15:30", "16:00", "16:30",
  "17:00", "17:30", "18:00",
];

const hourSlots = timeSlots.filter((_, i) => i % 2 === 0);

function getDurationMinutes(d: string) {
  if (d === "Full day") return 600;
  if (d?.endsWith("h")) return parseFloat(d) * 60;
  if (d?.endsWith("m")) return parseInt(d);
  return 60;
}

function getSlotIndex(time: string) {
  const idx = timeSlots.indexOf(time);
  return idx >= 0 ? idx : 2;
}

// Hover card component for appointments
function AppointmentHoverCard({ apt, navigate }: { apt: any; navigate: (path: string) => void }) {
  return (
    <div className="w-72 p-3 space-y-2">
      <div className="flex items-center gap-2 flex-wrap">
        <span className={`status-badge text-[10px] ${typeColors[apt.type] || "status-open"}`}>{apt.type}</span>
        <span className={`status-badge text-[10px] ${statusBadgeClass[apt.status] || "status-open"}`}>{apt.status}</span>
      </div>
      <h4 className="font-semibold text-sm text-foreground leading-tight">{apt.title}</h4>
      <div className="space-y-1.5 text-xs">
        <div className="flex items-center gap-2 text-muted-foreground">
          <User size={12} className="shrink-0" />
          <span className="text-foreground">{apt.customer_name}</span>
        </div>
        {apt.dispatcher_name && (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Wrench size={12} className="shrink-0" />
            <span className="text-foreground">{apt.dispatcher_name}</span>
          </div>
        )}
        <div className="flex items-center gap-2 text-muted-foreground">
          <Clock size={12} className="shrink-0" />
          <span className="text-foreground">{apt.appointment_date} · {apt.appointment_time} · {apt.duration}</span>
        </div>
        {apt.location && (
          <div className="flex items-center gap-2 text-muted-foreground">
            <MapPin size={12} className="shrink-0" />
            <span className="text-foreground truncate">{apt.location}</span>
          </div>
        )}
      </div>
      {apt.ticket_number && (
        <button
          onClick={(e) => { e.stopPropagation(); navigate(`/tickets/${apt.ticket_id}`); }}
          className="flex items-center gap-1.5 text-xs text-primary hover:underline mt-1"
        >
          <Ticket size={12} /> {apt.ticket_number} <ExternalLink size={10} />
        </button>
      )}
    </div>
  );
}

// Wrapper that shows hover card on appointment blocks
function HoverableAppointment({ apt, navigate, children, className, ...rest }: any) {
  const [hovered, setHovered] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const hoverTimeout = useRef<ReturnType<typeof setTimeout>>();
  const leaveTimeout = useRef<ReturnType<typeof setTimeout>>();

  const handleMouseEnter = (e: React.MouseEvent) => {
    clearTimeout(leaveTimeout.current);
    hoverTimeout.current = setTimeout(() => {
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      setPos({ x: rect.right + 8, y: rect.top });
      setHovered(true);
    }, 300);
  };

  const handleMouseLeave = () => {
    clearTimeout(hoverTimeout.current);
    leaveTimeout.current = setTimeout(() => setHovered(false), 200);
  };

  const handleCardEnter = () => {
    clearTimeout(leaveTimeout.current);
  };

  const handleCardLeave = () => {
    leaveTimeout.current = setTimeout(() => setHovered(false), 150);
  };

  return (
    <>
      <div
        className={className}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        {...rest}
      >
        {children}
      </div>
      {hovered && pos && (
        <div
          className="fixed z-[100] bg-popover border rounded-lg shadow-lg animate-in fade-in-0 zoom-in-95 duration-150"
          style={{
            top: Math.min(pos.y, window.innerHeight - 240),
            left: Math.min(pos.x, window.innerWidth - 300),
          }}
          onMouseEnter={handleCardEnter}
          onMouseLeave={handleCardLeave}
        >
          <AppointmentHoverCard apt={apt} navigate={navigate} />
        </div>
      )}
    </>
  );
}

export default function Appointments() {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [view, setView] = useState<"day" | "week">(isMobile ? "day" : "week");
  const [dialogOpen, setDialogOpen] = useState(false);

  // Filters
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [filterEngineer, setFilterEngineer] = useState("all");

  // Detail/Edit dialog
  const [detailApt, setDetailApt] = useState<any>(null);
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState<any>(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  // Drag state
  const [dragApt, setDragApt] = useState<any>(null);

  // Create form
  const [newApt, setNewApt] = useState({
    customer_name: "", customer_id: "", dispatcher_name: "", appointment_date: "",
    appointment_time: "09:00", duration: "1h", location: "", type: "Maintenance",
    ticket_id: "", ticket_number: "", notes: "", contact_person: "",
  });

  const { data: appointments = [], isLoading } = useQuery({
    queryKey: ["appointments"],
    queryFn: async () => {
      const { data, error } = await supabase.from("appointments").select("*, appointment_crew(engineer_id)").order("appointment_date", { ascending: true });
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
    queryKey: ["customers-full"],
    queryFn: async () => {
      const { data, error } = await supabase.from("customers").select("id, name, address, city, contact_person").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: tickets = [] } = useQuery({
    queryKey: ["tickets-open"],
    queryFn: async () => {
      const { data, error } = await supabase.from("tickets").select("id, ticket_number, issue, customer_name, location_address, engineer_name, asset_name").in("status", ["Open", "In Progress", "Escalated"]).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Engineers on a visit besides the lead
  const crewNames = useCallback(
    (apt: any): string[] =>
      (apt.appointment_crew ?? [])
        .map((c: any) => dispatchers.find((d: any) => d.id === c.engineer_id)?.name)
        .filter((n: string | undefined) => n && n !== apt.dispatcher_name),
    [dispatchers],
  );

  // Filtered appointments
  const filteredAppointments = useMemo(() => {
    return appointments.filter((a: any) => {
      if (filterStatus !== "all" && a.status !== filterStatus) return false;
      if (filterType !== "all" && a.type !== filterType) return false;
      if (filterEngineer !== "all" && a.dispatcher_name !== filterEngineer && !crewNames(a).includes(filterEngineer)) return false;
      return true;
    });
  }, [appointments, filterStatus, filterType, filterEngineer, crewNames]);

  const uniqueEngineers = useMemo(() => {
    const names = new Set<string>(appointments.flatMap((a: any) => [a.dispatcher_name, ...crewNames(a)]).filter(Boolean));
    return Array.from(names).sort();
  }, [appointments, crewNames]);

  // Mutations
  const createAppointment = useMutation({
    mutationFn: async () => {
      const title = newApt.type === "Service Ticket"
        ? `Service Visit - ${newApt.ticket_number}`
        : `${newApt.type} - ${newApt.customer_name}`;
      const { error } = await supabase.from("appointments").insert({
        title,
        customer_name: newApt.customer_name,
        dispatcher_name: newApt.dispatcher_name || null,
        appointment_date: newApt.appointment_date || format(selectedDate, "yyyy-MM-dd"),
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
      resetNewApt();
      toast.success("Appointment created");
    },
    onError: (e) => toast.error(e.message),
  });

  const updateAppointment = useMutation({
    mutationFn: async ({ appointment_crew: _crew, ...data }: any) => {
      const { error } = await supabase.from("appointments").update({ ...data, updated_at: new Date().toISOString() }).eq("id", data.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      toast.success("Appointment updated");
      setEditMode(false);
      setDetailApt(null);
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteAppointment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("appointments").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      toast.success("Appointment deleted");
      setDeleteConfirm(false);
      setDetailApt(null);
    },
    onError: (e) => toast.error(e.message),
  });

  const resetNewApt = () => setNewApt({
    customer_name: "", customer_id: "", dispatcher_name: "", appointment_date: "",
    appointment_time: "09:00", duration: "1h", location: "", type: "Maintenance",
    ticket_id: "", ticket_number: "", notes: "", contact_person: "",
  });

  const handleCustomerChange = (customerId: string) => {
    const c = customers.find((x: any) => x.id === customerId);
    if (c) {
      const loc = [c.address, c.city].filter(Boolean).join(", ");
      setNewApt(prev => ({
        ...prev, customer_name: c.name, customer_id: c.id,
        location: loc, contact_person: c.contact_person || "",
      }));
    }
  };

  const handleTicketSelect = (ticketId: string) => {
    const ticket = tickets.find((t: any) => t.id === ticketId);
    if (ticket) {
      setNewApt(prev => ({
        ...prev, ticket_id: ticketId, ticket_number: ticket.ticket_number,
        customer_name: ticket.customer_name || prev.customer_name,
        location: ticket.location_address || prev.location,
        dispatcher_name: ticket.engineer_name && ticket.engineer_name !== "Unassigned" ? ticket.engineer_name : prev.dispatcher_name,
      }));
    }
  };

  const openDetail = (apt: any) => {
    setDetailApt(apt);
    setEditData({ ...apt });
    setEditMode(false);
  };

  // Click-to-create: open dialog with pre-filled date and time
  const handleSlotClick = (date: Date, time: string) => {
    setNewApt(prev => ({
      ...prev,
      appointment_date: format(date, "yyyy-MM-dd"),
      appointment_time: time,
    }));
    setDialogOpen(true);
  };

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, apt: any) => {
    setDragApt(apt);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDrop = useCallback((e: React.DragEvent, targetDate: Date, targetTime?: string) => {
    e.preventDefault();
    if (!dragApt) return;
    const updates: any = { id: dragApt.id, appointment_date: format(targetDate, "yyyy-MM-dd") };
    if (targetTime) updates.appointment_time = targetTime;
    updateAppointment.mutate(updates);
    setDragApt(null);
  }, [dragApt, updateAppointment]);

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; };

  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const dayAppointments = useMemo(() => {
    if (view === "day") return filteredAppointments.filter((a: any) => isSameDay(parseISO(a.appointment_date), selectedDate));
    return filteredAppointments;
  }, [filteredAppointments, selectedDate, view]);

  const getAppointmentsForDay = (day: Date) =>
    filteredAppointments.filter((a: any) => isSameDay(parseISO(a.appointment_date), day));

  const navigateDay = (dir: number) => {
    setSelectedDate((d) => addDays(d, view === "week" ? 7 * dir : dir));
  };

  const activeFilters = [filterStatus, filterType, filterEngineer].filter(f => f !== "all").length;

  // ---- Render ----
  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div>
          <h1 className="page-title">Appointments</h1>
          <p className="page-subtitle">Schedule and manage field service visits</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) resetNewApt(); }}>
          <DialogTrigger asChild>
            <Button className="gap-2" size={isMobile ? "sm" : "default"}>
              <Plus size={16} /> {!isMobile && "New Appointment"}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Schedule Appointment</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>Type *</Label>
                <Select value={newApt.type} onValueChange={(v) => setNewApt(prev => ({ ...prev, type: v, ticket_id: v !== "Service Ticket" ? "" : prev.ticket_id, ticket_number: v !== "Service Ticket" ? "" : prev.ticket_number }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>

              {newApt.type === "Service Ticket" && (
                <div className="space-y-2">
                  <Label>Link to Service Ticket *</Label>
                  <Select value={newApt.ticket_id} onValueChange={handleTicketSelect}>
                    <SelectTrigger><SelectValue placeholder="Select ticket" /></SelectTrigger>
                    <SelectContent>{tickets.map((t: any) => <SelectItem key={t.id} value={t.id}>{t.ticket_number} — {t.issue}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Customer *</Label>
                  <Select value={newApt.customer_id} onValueChange={handleCustomerChange}>
                    <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>{customers.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Contact Person</Label>
                  <Input value={newApt.contact_person} onChange={(e) => setNewApt(prev => ({ ...prev, contact_person: e.target.value }))} placeholder="Contact person" />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Engineer</Label>
                <Select value={newApt.dispatcher_name} onValueChange={(v) => setNewApt(prev => ({ ...prev, dispatcher_name: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{dispatchers.map((d: any) => <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label>Date *</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start text-left font-normal text-sm">
                        <CalendarIcon className="mr-2 h-3 w-3" />
                        {newApt.appointment_date ? format(parseISO(newApt.appointment_date), "MMM d") : format(selectedDate, "MMM d")}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar mode="single" selected={newApt.appointment_date ? parseISO(newApt.appointment_date) : selectedDate} onSelect={(d) => d && setNewApt(prev => ({ ...prev, appointment_date: format(d, "yyyy-MM-dd") }))} className={cn("p-3 pointer-events-auto")} />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label>Time</Label>
                  <Select value={newApt.appointment_time} onValueChange={(v) => setNewApt(prev => ({ ...prev, appointment_time: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{timeSlots.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Duration</Label>
                  <Select value={newApt.duration} onValueChange={(v) => setNewApt(prev => ({ ...prev, duration: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{["30m", "1h", "1.5h", "2h", "3h", "4h", "Full day"].map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Location</Label>
                <Input value={newApt.location} onChange={(e) => setNewApt(prev => ({ ...prev, location: e.target.value }))} placeholder="Address (auto-filled from customer)" />
              </div>

              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea value={newApt.notes} onChange={(e) => setNewApt(prev => ({ ...prev, notes: e.target.value }))} placeholder="Optional notes..." rows={2} />
              </div>

              <Button onClick={() => createAppointment.mutate()} className="w-full" disabled={createAppointment.isPending || !newApt.customer_name || (newApt.type === "Service Ticket" && !newApt.ticket_id)}>
                {createAppointment.isPending ? "Creating..." : "Schedule Appointment"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Controls & Filters */}
      <div className="flex flex-col gap-3 mb-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => navigateDay(-1)}><ChevronLeft size={16} /></Button>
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
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => navigateDay(1)}><ChevronRight size={16} /></Button>
            <Button variant="ghost" size="sm" className="text-xs" onClick={() => setSelectedDate(new Date())}>Today</Button>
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

        {/* Filters row */}
        <div className="flex flex-wrap items-center gap-2">
          <Filter size={14} className="text-muted-foreground" />
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="h-8 w-[130px] text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              {STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="h-8 w-[140px] text-xs"><SelectValue placeholder="Type" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              {TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterEngineer} onValueChange={setFilterEngineer}>
            <SelectTrigger className="h-8 w-[150px] text-xs"><SelectValue placeholder="Engineer" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Engineers</SelectItem>
              {uniqueEngineers.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
            </SelectContent>
          </Select>
          {activeFilters > 0 && (
            <Button variant="ghost" size="sm" className="h-8 text-xs gap-1" onClick={() => { setFilterStatus("all"); setFilterType("all"); setFilterEngineer("all"); }}>
              <X size={12} /> Clear ({activeFilters})
            </Button>
          )}
        </div>
      </div>

      {/* Calendar Views */}
      {isLoading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading appointments...</div>
      ) : view === "day" ? (
        /* DAY VIEW */
        <div className="bg-card rounded-lg border">
          <div className="px-5 py-3 border-b">
            <h2 className="font-semibold text-foreground text-sm">
              {format(selectedDate, "EEEE, MMMM d")} — {dayAppointments.length} appointment{dayAppointments.length !== 1 ? "s" : ""}
            </h2>
          </div>
          <div className="divide-y">
            {hourSlots.map((slot) => {
              const slotApts = dayAppointments.filter((a: any) => a.appointment_time === slot || a.appointment_time === timeSlots[timeSlots.indexOf(slot) + 1]);
              return (
                <div key={slot} className="flex min-h-[60px]" onDragOver={handleDragOver} onDrop={(e) => handleDrop(e, selectedDate, slot)}>
                  <div className="w-16 sm:w-20 shrink-0 py-3 px-3 text-xs text-muted-foreground font-medium border-r bg-muted/30">{slot}</div>
                  <div
                    className="flex-1 p-2 flex flex-col gap-1.5 cursor-pointer hover:bg-accent/20 transition-colors"
                    onClick={(e) => {
                      // Only trigger if clicking the empty area, not an appointment
                      if ((e.target as HTMLElement).closest('[data-apt]')) return;
                      handleSlotClick(selectedDate, slot);
                    }}
                  >
                    {slotApts.length === 0 && (
                      <div className="flex items-center justify-center h-full min-h-[36px] text-xs text-muted-foreground/40 select-none">
                        <Plus size={12} className="mr-1" /> Click to schedule
                      </div>
                    )}
                    {slotApts.map((apt: any) => (
                      <HoverableAppointment
                        key={apt.id}
                        apt={apt}
                        navigate={navigate}
                        data-apt
                        draggable
                        onDragStart={(e: React.DragEvent) => handleDragStart(e, apt)}
                        onClick={() => openDetail(apt)}
                        className="flex items-start gap-3 rounded-md bg-accent/50 border border-accent p-2.5 hover:bg-accent transition-colors cursor-pointer"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-sm text-foreground">{apt.title}</span>
                            <span className={`status-badge text-[10px] ${typeColors[apt.type] || "status-open"}`}>{apt.type}</span>
                            <span className={`status-badge text-[10px] ${statusBadgeClass[apt.status] || "status-open"}`}>{apt.status}</span>
                          </div>
                          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 mt-1 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1"><User size={11} /> {apt.dispatcher_name || "Unassigned"}{crewNames(apt).length > 0 && ` +${crewNames(apt).length}`}</span>
                            <span className="flex items-center gap-1"><Clock size={11} /> {apt.appointment_time} · {apt.duration}</span>
                            {apt.location && <span className="flex items-center gap-1 truncate"><MapPin size={11} /> {apt.location}</span>}
                          </div>
                          {apt.ticket_number && (
                            <button onClick={(e) => { e.stopPropagation(); navigate(`/tickets/${apt.ticket_id}`); }} className="flex items-center gap-1 mt-1 text-xs text-primary hover:underline">
                              <Ticket size={11} /> {apt.ticket_number}
                            </button>
                          )}
                        </div>
                      </HoverableAppointment>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* WEEK VIEW with time scale */
        <>
          {!isMobile ? (
            <div className="bg-card rounded-lg border overflow-hidden">
              {/* Day headers */}
              <div className="grid" style={{ gridTemplateColumns: "64px repeat(7, 1fr)" }}>
                <div className="border-r border-b bg-muted/30" />
                {weekDays.map((day) => (
                  <button key={day.toISOString()} onClick={() => { setSelectedDate(day); setView("day"); }}
                    className={cn("py-3 text-center border-r last:border-r-0 border-b hover:bg-muted/50 transition-colors",
                      isSameDay(day, selectedDate) && "bg-accent/50", isToday(day) && "ring-1 ring-inset ring-primary/20")}>
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">{format(day, "EEE")}</div>
                    <div className={cn("text-lg font-semibold mt-0.5", isToday(day) ? "text-primary" : "text-foreground")}>{format(day, "d")}</div>
                  </button>
                ))}
              </div>
              {/* Time grid */}
              <div className="overflow-y-auto max-h-[600px]">
                {hourSlots.map((slot) => (
                  <div key={slot} className="grid min-h-[60px]" style={{ gridTemplateColumns: "64px repeat(7, 1fr)" }}>
                    <div className="border-r border-b bg-muted/30 py-2 px-2 text-[11px] text-muted-foreground font-medium text-right pr-3">{slot}</div>
                    {weekDays.map((day) => {
                      const slotApts = getAppointmentsForDay(day).filter((a: any) => a.appointment_time === slot || a.appointment_time === timeSlots[timeSlots.indexOf(slot) + 1]);
                      return (
                        <div key={day.toISOString()}
                          className="border-r last:border-r-0 border-b p-1 space-y-1 cursor-pointer hover:bg-accent/10 transition-colors"
                          onDragOver={handleDragOver}
                          onDrop={(e) => handleDrop(e, day, slot)}
                          onClick={(e) => {
                            if ((e.target as HTMLElement).closest('[data-apt]')) return;
                            handleSlotClick(day, slot);
                          }}
                        >
                          {slotApts.map((apt: any) => (
                            <HoverableAppointment
                              key={apt.id}
                              apt={apt}
                              navigate={navigate}
                              data-apt
                              draggable
                              onDragStart={(e: React.DragEvent) => handleDragStart(e, apt)}
                              onClick={(e: React.MouseEvent) => { e.stopPropagation(); openDetail(apt); }}
                              className={cn("rounded px-1.5 py-1 cursor-pointer overflow-hidden border-l-2 transition-colors hover:brightness-95",
                                apt.type === "Service Ticket" ? "bg-primary/10 border-l-primary" :
                                apt.type === "Repair" ? "bg-destructive/10 border-l-destructive" :
                                apt.type === "Inspection" ? "bg-warning/10 border-l-warning" :
                                "bg-accent/60 border-l-accent-foreground/30"
                              )}
                            >
                              <div className="text-[11px] font-medium text-foreground truncate leading-tight">{apt.customer_name || apt.title}</div>
                              <div className="text-[10px] text-muted-foreground truncate leading-tight">{apt.dispatcher_name || "Unassigned"}{crewNames(apt).length > 0 && ` +${crewNames(apt).length}`}</div>
                            </HoverableAppointment>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* Mobile week */
            <div className="space-y-3">
              {weekDays.map((day) => {
                const dayApts = getAppointmentsForDay(day);
                return (
                  <div key={day.toISOString()} className="bg-card rounded-lg border">
                    <button onClick={() => { setSelectedDate(day); setView("day"); }}
                      className={cn("w-full flex items-center justify-between px-4 py-3 border-b", isToday(day) && "bg-accent/30")}>
                      <span className={cn("font-semibold text-sm", isToday(day) ? "text-primary" : "text-foreground")}>{format(day, "EEEE, MMM d")}</span>
                      <span className="text-xs text-muted-foreground">{dayApts.length} appt{dayApts.length !== 1 ? "s" : ""}</span>
                    </button>
                    {dayApts.length > 0 ? (
                      <div className="divide-y p-2 space-y-1.5">
                        {dayApts.map((apt: any) => (
                          <div key={apt.id} onClick={() => openDetail(apt)} className="flex items-start gap-3 rounded-md bg-accent/50 border border-accent p-2.5 hover:bg-accent transition-colors cursor-pointer">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-medium text-xs text-foreground">{apt.title}</span>
                                <span className={`status-badge text-[10px] ${typeColors[apt.type] || "status-open"}`}>{apt.type}</span>
                                <span className={`status-badge text-[10px] ${statusBadgeClass[apt.status] || "status-open"}`}>{apt.status}</span>
                              </div>
                              <div className="flex items-center gap-3 mt-1 text-[11px] text-muted-foreground">
                                <span className="flex items-center gap-1"><User size={11} /> {apt.dispatcher_name || "Unassigned"}{crewNames(apt).length > 0 && ` +${crewNames(apt).length}`}</span>
                                <span className="flex items-center gap-1"><Clock size={11} /> {apt.appointment_time} · {apt.duration}</span>
                              </div>
                            </div>
                          </div>
                        ))}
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

      {/* Detail/Edit Dialog */}
      <Dialog open={!!detailApt} onOpenChange={(o) => { if (!o) { setDetailApt(null); setEditMode(false); setDeleteConfirm(false); } }}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editMode ? "Edit Appointment" : "Appointment Details"}</DialogTitle>
          </DialogHeader>
          {detailApt && !editMode && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`status-badge ${typeColors[detailApt.type] || "status-open"}`}>{detailApt.type}</span>
                <span className={`status-badge ${statusBadgeClass[detailApt.status] || "status-open"}`}>{detailApt.status}</span>
              </div>
              <h3 className="text-lg font-semibold text-foreground">{detailApt.title}</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <User size={14} />
                  {(() => {
                    const cust = customers.find((c: any) => c.name === detailApt.customer_name);
                    return cust ? (
                      <a href={`/customers`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1">
                        {detailApt.customer_name} <ExternalLink size={11} />
                      </a>
                    ) : <span className="text-foreground">{detailApt.customer_name}</span>;
                  })()}
                </div>
                {(() => {
                  const cust = customers.find((c: any) => c.name === detailApt.customer_name);
                  return cust?.contact_person ? (
                    <div className="flex items-center gap-2 text-muted-foreground"><User size={14} /> <span className="text-foreground">Contact: {cust.contact_person}</span></div>
                  ) : null;
                })()}
                <div className="flex items-center gap-2 text-muted-foreground"><CalendarIcon size={14} /> <span className="text-foreground">{detailApt.appointment_date}</span></div>
                <div className="flex items-center gap-2 text-muted-foreground"><Clock size={14} /> <span className="text-foreground">{detailApt.appointment_time} · {detailApt.duration}</span></div>
                {detailApt.dispatcher_name && (() => {
                  const disp = dispatchers.find((d: any) => d.name === detailApt.dispatcher_name);
                  return (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <User size={14} />
                      <span className="text-foreground">{crewNames(detailApt).length ? "Lead engineer: " : "Engineer: "}</span>
                      {disp ? (
                        <a href={`/dispatchers/${disp.id}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1">
                          {detailApt.dispatcher_name} <ExternalLink size={11} />
                        </a>
                      ) : <span className="text-foreground">{detailApt.dispatcher_name}</span>}
                    </div>
                  );
                })()}
                {crewNames(detailApt).length > 0 && (
                  <div className="flex items-center gap-2 text-muted-foreground"><User size={14} /> <span className="text-foreground">Crew: {crewNames(detailApt).join(", ")}</span></div>
                )}
                {detailApt.location && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <MapPin size={14} />
                    <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(detailApt.location)}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1">
                      {detailApt.location} <ExternalLink size={11} />
                    </a>
                  </div>
                )}
                {detailApt.notes && <div className="text-muted-foreground text-xs mt-2 bg-muted/50 p-3 rounded">{detailApt.notes}</div>}
                {detailApt.ticket_number && (
                  <a href={`/tickets/${detailApt.ticket_id}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:underline text-sm">
                    <Ticket size={13} /> {detailApt.ticket_number} <ExternalLink size={11} />
                  </a>
                )}
              </div>
              <div className="flex items-center gap-2 pt-2">
                <Select onValueChange={(v) => { updateAppointment.mutate({ id: detailApt.id, status: v }); setDetailApt({ ...detailApt, status: v }); }}>
                  <SelectTrigger className="h-9 flex-1"><SelectValue placeholder={`Status: ${detailApt.status}`} /></SelectTrigger>
                  <SelectContent>{STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
                <Button variant="outline" size="sm" className="gap-1.5" onClick={() => { setEditData({ ...detailApt }); setEditMode(true); }}>
                  <Pencil size={13} /> Edit
                </Button>
                <Button variant="destructive" size="sm" className="gap-1.5" onClick={() => setDeleteConfirm(true)}>
                  <Trash2 size={13} /> Delete
                </Button>
              </div>
            </div>
          )}
          {detailApt && editMode && editData && (
            <div className="space-y-3">
              <div className="space-y-2">
                <Label className="text-xs">Status</Label>
                <Select value={editData.status} onValueChange={(v) => setEditData({ ...editData, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label className="text-xs">Date</Label>
                  <Input type="date" value={editData.appointment_date} onChange={(e) => setEditData({ ...editData, appointment_date: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">Time</Label>
                  <Select value={editData.appointment_time} onValueChange={(v) => setEditData({ ...editData, appointment_time: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{timeSlots.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Duration</Label>
                <Select value={editData.duration || "1h"} onValueChange={(v) => setEditData({ ...editData, duration: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["30m", "1h", "1.5h", "2h", "3h", "4h", "Full day"].map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Engineer</Label>
                <Select value={editData.dispatcher_name || ""} onValueChange={(v) => setEditData({ ...editData, dispatcher_name: v })}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{dispatchers.map((d: any) => <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Location</Label>
                <Input value={editData.location || ""} onChange={(e) => setEditData({ ...editData, location: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Notes</Label>
                <Textarea value={editData.notes || ""} onChange={(e) => setEditData({ ...editData, notes: e.target.value })} rows={2} />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setEditMode(false)}>Cancel</Button>
                <Button onClick={() => updateAppointment.mutate(editData)} disabled={updateAppointment.isPending}>
                  {updateAppointment.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={deleteConfirm} onOpenChange={setDeleteConfirm}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Delete Appointment</DialogTitle></DialogHeader>
          <DialogDescription>Are you sure you want to delete this appointment? This action cannot be undone.</DialogDescription>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => detailApt && deleteAppointment.mutate(detailApt.id)} disabled={deleteAppointment.isPending}>
              {deleteAppointment.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
