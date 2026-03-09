import { useState, useMemo } from "react";
import { format, addDays, startOfWeek, isSameDay, isToday, parseISO } from "date-fns";
import { Calendar as CalendarIcon, Plus, Clock, MapPin, User, ChevronLeft, ChevronRight, List, LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
import { toast } from "sonner";

interface Appointment {
  id: string;
  title: string;
  customer: string;
  dispatcher: string;
  date: string;
  time: string;
  duration: string;
  location: string;
  type: "Maintenance" | "Repair" | "Inspection" | "Installation";
  status: "Scheduled" | "In Progress" | "Completed" | "Cancelled";
}

const initialAppointments: Appointment[] = [
  { id: "APT-001", title: "HVAC Quarterly Service", customer: "Acme Corp", dispatcher: "Raj Kumar", date: "2026-03-09", time: "09:00", duration: "2h", location: "Acme Corp HQ, Mumbai", type: "Maintenance", status: "In Progress" },
  { id: "APT-002", title: "UPS Battery Check", customer: "TechNova Ltd", dispatcher: "Priya Singh", date: "2026-03-09", time: "11:00", duration: "1h", location: "TechNova Office, Pune", type: "Inspection", status: "Scheduled" },
  { id: "APT-003", title: "Chiller Repair", customer: "City Hospital", dispatcher: "Amit Patel", date: "2026-03-09", time: "14:00", duration: "3h", location: "City Hospital, Delhi", type: "Repair", status: "Scheduled" },
  { id: "APT-004", title: "Fire Alarm Install", customer: "Metro Mall", dispatcher: "Sanjay Verma", date: "2026-03-10", time: "10:00", duration: "4h", location: "Metro Mall, Bangalore", type: "Installation", status: "Scheduled" },
  { id: "APT-005", title: "Generator Service", customer: "Global Mfg", dispatcher: "Priya Singh", date: "2026-03-10", time: "09:00", duration: "2h", location: "Global Mfg Plant, Chennai", type: "Maintenance", status: "Scheduled" },
  { id: "APT-006", title: "Elevator Inspection", customer: "Pine Residences", dispatcher: "Meera Joshi", date: "2026-03-11", time: "08:30", duration: "1.5h", location: "Pine Residences, Hyderabad", type: "Inspection", status: "Scheduled" },
  { id: "APT-007", title: "Solar Panel Check", customer: "Sunrise Hotel", dispatcher: "Priya Singh", date: "2026-03-11", time: "13:00", duration: "2h", location: "Sunrise Hotel, Goa", type: "Maintenance", status: "Scheduled" },
  { id: "APT-008", title: "BMS Configuration", customer: "Acme Corp", dispatcher: "Amit Patel", date: "2026-03-12", time: "10:00", duration: "3h", location: "Acme Corp HQ, Mumbai", type: "Installation", status: "Scheduled" },
];

const typeColors: Record<string, string> = {
  Maintenance: "status-open",
  Repair: "status-critical",
  Inspection: "status-progress",
  Installation: "status-resolved",
};

const statusColors: Record<string, string> = {
  Scheduled: "text-primary",
  "In Progress": "text-[hsl(var(--warning))]",
  Completed: "text-[hsl(var(--success))]",
  Cancelled: "text-muted-foreground",
};

const timeSlots = [
  "08:00", "08:30", "09:00", "09:30", "10:00", "10:30",
  "11:00", "11:30", "12:00", "12:30", "13:00", "13:30",
  "14:00", "14:30", "15:00", "15:30", "16:00", "16:30",
  "17:00", "17:30", "18:00",
];

const dispatchers = ["Raj Kumar", "Priya Singh", "Amit Patel", "Sanjay Verma", "Meera Joshi"];

export default function Appointments() {
  const isMobile = useIsMobile();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date(2026, 2, 9));
  const [view, setView] = useState<"day" | "week">(isMobile ? "day" : "week");
  const [appointments, setAppointments] = useState(initialAppointments);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newApt, setNewApt] = useState({
    title: "", customer: "", dispatcher: "", time: "09:00", duration: "1h", location: "", type: "Maintenance" as Appointment["type"],
  });

  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const dayAppointments = useMemo(() => {
    if (view === "day") {
      return appointments.filter((a) => isSameDay(parseISO(a.date), selectedDate));
    }
    return appointments;
  }, [appointments, selectedDate, view]);

  const getAppointmentsForDay = (day: Date) =>
    appointments.filter((a) => isSameDay(parseISO(a.date), day));

  const handleCreateAppointment = () => {
    if (!newApt.title || !newApt.customer || !newApt.dispatcher) {
      toast.error("Please fill in all required fields");
      return;
    }
    const apt: Appointment = {
      id: `APT-${String(appointments.length + 1).padStart(3, "0")}`,
      ...newApt,
      date: format(selectedDate, "yyyy-MM-dd"),
      status: "Scheduled",
    };
    setAppointments((prev) => [...prev, apt]);
    setDialogOpen(false);
    setNewApt({ title: "", customer: "", dispatcher: "", time: "09:00", duration: "1h", location: "", type: "Maintenance" });
    toast.success("Appointment created successfully");
  };

  const navigateDay = (dir: number) => {
    setSelectedDate((d) => addDays(d, view === "week" ? 7 * dir : dir));
  };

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
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Schedule Appointment</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>Title *</Label>
                <Input value={newApt.title} onChange={(e) => setNewApt({ ...newApt, title: e.target.value })} placeholder="e.g. HVAC Quarterly Service" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Customer *</Label>
                  <Input value={newApt.customer} onChange={(e) => setNewApt({ ...newApt, customer: e.target.value })} placeholder="Customer name" />
                </div>
                <div className="space-y-2">
                  <Label>Dispatcher *</Label>
                  <Select value={newApt.dispatcher} onValueChange={(v) => setNewApt({ ...newApt, dispatcher: v })}>
                    <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      {dispatchers.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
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
                  <Select value={newApt.time} onValueChange={(v) => setNewApt({ ...newApt, time: v })}>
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
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select value={newApt.type} onValueChange={(v) => setNewApt({ ...newApt, type: v as Appointment["type"] })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["Maintenance", "Repair", "Inspection", "Installation"].map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Location</Label>
                  <Input value={newApt.location} onChange={(e) => setNewApt({ ...newApt, location: e.target.value })} placeholder="Address" />
                </div>
              </div>
              <Button onClick={handleCreateAppointment} className="w-full">Schedule Appointment</Button>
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
          <Button variant="ghost" size="sm" className="text-xs" onClick={() => setSelectedDate(new Date(2026, 2, 9))}>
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

      {/* Day View */}
      {view === "day" && (
        <div className="space-y-3">
          {/* Time slot grid */}
          <div className="bg-card rounded-lg border">
            <div className="px-5 py-3 border-b">
              <h2 className="font-semibold text-foreground text-sm">
                {format(selectedDate, "EEEE, MMMM d")} — {dayAppointments.length} appointment{dayAppointments.length !== 1 ? "s" : ""}
              </h2>
            </div>
            <div className="divide-y">
              {timeSlots.filter((_, i) => i % 2 === 0).map((slot) => {
                const slotApts = dayAppointments.filter((a) => a.time === slot || a.time === timeSlots[timeSlots.indexOf(slot) + 1]);
                return (
                  <div key={slot} className="flex min-h-[60px]">
                    <div className="w-16 sm:w-20 shrink-0 py-3 px-3 text-xs text-muted-foreground font-medium border-r bg-muted/30">
                      {slot}
                    </div>
                    <div className="flex-1 p-2 flex flex-col gap-1.5">
                      {slotApts.map((apt) => (
                        <div key={apt.id} className="flex items-start gap-3 rounded-md bg-accent/50 border border-accent p-2.5 cursor-pointer hover:bg-accent transition-colors">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-medium text-sm text-foreground">{apt.title}</span>
                              <span className={`status-badge ${typeColors[apt.type]}`}>{apt.type}</span>
                            </div>
                            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 mt-1.5 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1"><User size={11} /> {apt.dispatcher}</span>
                              <span className="flex items-center gap-1"><Clock size={11} /> {apt.time} · {apt.duration}</span>
                              {apt.location && <span className="flex items-center gap-1 truncate"><MapPin size={11} /> {apt.location}</span>}
                            </div>
                          </div>
                          <span className={`text-xs font-medium whitespace-nowrap ${statusColors[apt.status]}`}>{apt.status}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Week View */}
      {view === "week" && (
        <>
          {/* Desktop week grid */}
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
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                      {format(day, "EEE")}
                    </div>
                    <div className={cn(
                      "text-lg font-semibold mt-0.5",
                      isToday(day) ? "text-primary" : "text-foreground"
                    )}>
                      {format(day, "d")}
                    </div>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-7 min-h-[400px]">
                {weekDays.map((day) => {
                  const dayApts = getAppointmentsForDay(day);
                  return (
                    <div key={day.toISOString()} className="border-r last:border-r-0 p-2 space-y-1.5">
                      {dayApts.map((apt) => (
                        <div
                          key={apt.id}
                          className="rounded-md bg-accent/50 border border-accent p-2 cursor-pointer hover:bg-accent transition-colors"
                        >
                          <div className="text-xs font-medium text-foreground truncate">{apt.title}</div>
                          <div className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-1">
                            <Clock size={10} /> {apt.time} · {apt.duration}
                          </div>
                          <div className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                            <User size={10} /> {apt.dispatcher}
                          </div>
                          <div className="mt-1.5">
                            <span className={`status-badge text-[10px] ${typeColors[apt.type]}`}>{apt.type}</span>
                          </div>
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
            /* Mobile week: stacked day cards */
            <div className="space-y-3">
              {weekDays.map((day) => {
                const dayApts = getAppointmentsForDay(day);
                return (
                  <div key={day.toISOString()} className="bg-card rounded-lg border">
                    <button
                      onClick={() => { setSelectedDate(day); setView("day"); }}
                      className={cn(
                        "w-full flex items-center justify-between px-4 py-3 border-b",
                        isToday(day) && "bg-accent/30"
                      )}
                    >
                      <span className={cn("font-semibold text-sm", isToday(day) ? "text-primary" : "text-foreground")}>
                        {format(day, "EEEE, MMM d")}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {dayApts.length} appt{dayApts.length !== 1 ? "s" : ""}
                      </span>
                    </button>
                    {dayApts.length > 0 ? (
                      <div className="divide-y">
                        {dayApts.map((apt) => (
                          <div key={apt.id} className="px-4 py-3 flex items-start gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-sm text-foreground">{apt.title}</div>
                              <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1"><Clock size={11} /> {apt.time} · {apt.duration}</span>
                                <span className="flex items-center gap-1"><User size={11} /> {apt.dispatcher}</span>
                              </div>
                            </div>
                            <span className={`status-badge ${typeColors[apt.type]}`}>{apt.type}</span>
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
    </div>
  );
}