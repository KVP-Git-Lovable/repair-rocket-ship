import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { addDays, format, parseISO } from "date-fns";
import { ChevronLeft, ChevronRight, ExternalLink, GripVertical, Search } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import CandidatesDialog, { type DispatchJob } from "@/components/dispatch/CandidatesDialog";
import Timeline, { type Row } from "@/components/dispatch/Timeline";
import SlaBadge from "@/components/ticket/SlaBadge";
import { jobParts, useBookVisit, useDispatchDay, useDispatchSetup, type Booking, type BoardVisit } from "@/hooks/useDispatch";
import {
  bookingWarnings, coverageOn, durationLabel, durationMinutes, findTerritory, hoursWarning, isActiveVisit,
  isFieldEngineer, rankCandidates, toTime, visitEngineerIds,
} from "@/lib/dispatch";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const OPEN_STATUSES = ["Open", "In Progress", "Escalated"];
const priorityClass: Record<string, string> = { Critical: "status-critical", High: "status-critical", Medium: "status-progress", Low: "status-open" };

type Drag =
  | { kind: "job"; job: DispatchJob }
  | { kind: "visit"; job: DispatchJob; from: string | null; grab: number };

export default function DispatchConsole() {
  const [params, setParams] = useSearchParams();
  const today = format(new Date(), "yyyy-MM-dd");
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get("date") ?? "") ? params.get("date")! : today;
  const territoryId = params.get("territory") ?? "all";
  const setParam = (key: string, value: string | null) =>
    setParams((prev) => {
      if (value) prev.set(key, value);
      else prev.delete(key);
      return prev;
    }, { replace: true });

  const [drag, setDrag] = useState<Drag | null>(null);
  const [open, setOpen] = useState<DispatchJob | null>(null);
  const [confirm, setConfirm] = useState<{ booking: Booking; warnings: string[] } | null>(null);

  const { data: setup, error: setupError } = useDispatchSetup();
  const { data: day, error: dayError } = useDispatchDay(date);
  const book = useBookVisit();

  // Open tickets, their coming visits, and what places them in a territory
  const { data: work, error: workError } = useQuery({
    queryKey: ["dispatch", "work", today],
    queryFn: async () => {
      const [tickets, upcoming, customers, assets] = await Promise.all([
        supabase.from("tickets").select("*").in("status", OPEN_STATUSES).order("resolution_due_at", { ascending: true, nullsFirst: false }),
        supabase.from("appointments").select("*, appointment_crew(engineer_id)").in("status", ["Scheduled", "In Progress"]).gte("appointment_date", today).order("appointment_date"),
        supabase.from("customers").select("id, city"),
        supabase.from("customer_assets").select("customer_id, asset_name, category"),
      ]);
      const failed = [tickets, upcoming, customers, assets].find((r) => r.error);
      if (failed?.error) throw failed.error;
      return { tickets: tickets.data!, upcoming: upcoming.data!, customers: customers.data!, assets: assets.data! };
    },
  });

  const durationFor = (workTypeId: string | null) => setup?.workTypes.find((w) => w.id === workTypeId)?.duration_mins ?? 60;

  /** The job behind a ticket, a visit, or both. */
  const toJob = (ticketId: string | null, visit: BoardVisit | null): DispatchJob => {
    const ticket = work?.tickets.find((t) => t.id === ticketId);
    const customerName = ticket?.customer_name ?? visit?.customer_name ?? "";
    const customer = work?.customers.find((c) => c.id === ticket?.customer_id);
    return {
      ticketId,
      ticketNumber: ticket?.ticket_number ?? visit?.ticket_number ?? null,
      appointmentId: visit?.id ?? null,
      customerName,
      location: visit?.location || ticket?.location_address || null,
      customerCity: customer?.city ?? null,
      workTypeId: ticket?.work_type_id ?? null,
      assetCategory: work?.assets.find((a) => a.customer_id === ticket?.customer_id && a.asset_name === ticket?.asset_name)?.category ?? null,
      date: visit?.appointment_date ?? (date < today ? today : date),
      time: visit?.appointment_time ?? "09:00",
      duration: visit ? durationMinutes(visit.duration) : durationFor(ticket?.work_type_id ?? null),
      engineerIds: visit && setup ? visitEngineerIds(visit, setup.engineers) : [],
    };
  };

  // A ticket still needs a visit until one is booked with an engineer
  const staffed = new Set(
    (work?.upcoming ?? []).filter((v) => setup && visitEngineerIds(v, setup.engineers).length).map((v) => v.ticket_id),
  );
  const selected = setup?.territories.find((t) => t.id === territoryId) ?? null;
  const queue = !work || !setup ? [] : work.tickets
    .filter((t) => !staffed.has(t.id))
    .map((ticket) => {
      // Reuse a coming visit that nobody is on, rather than booking a second one
      const visit = work.upcoming.find((v) => v.ticket_id === ticket.id) ?? null;
      const job = toJob(ticket.id, visit);
      return { ticket, job, area: findTerritory(setup.territories, job.location, job.customerCity) };
    })
    .filter((q) => !selected || q.area?.id === selected.id);

  // Arriving from a ticket (?job=) opens that ticket's candidates
  const jobParam = params.get("job");
  useEffect(() => {
    if (!jobParam || !work || !setup) return;
    if (work.tickets.some((t) => t.id === jobParam)) setOpen(toJob(jobParam, work.upcoming.find((v) => v.ticket_id === jobParam) ?? null));
    else toast.error("That ticket is closed or no longer exists");
    setParam("job", null);
  }, [jobParam, work, setup]); // eslint-disable-line react-hooks/exhaustive-deps

  const visits = (day?.visits ?? []).filter((v) => isActiveVisit(v.status));
  const engineers = (setup?.engineers ?? []).filter(
    (e) =>
      isFieldEngineer(e.role) &&
      (!selected || ["primary", "secondary"].includes(coverageOn(setup!.members, e.id, selected.id, date))),
  );
  const orphans = setup ? visits.filter((v) => visitEngineerIds(v, setup.engineers).length === 0) : [];
  const rows: Row[] = [...engineers, ...(orphans.length ? [{ id: null, name: "Unassigned" } as Row] : [])];

  const drop = (engineerId: string, startMin: number) => {
    if (!drag || !setup || !day) return;
    const { job } = drag;
    setDrag(null);
    let team = [engineerId];
    if (drag.kind === "visit") {
      const current = job.engineerIds;
      // Moving along the same row keeps the team; moving to another row swaps that person
      if (drag.from === engineerId) team = current;
      else if (drag.from) team = [...new Set(current.map((id) => (id === drag.from ? engineerId : id)))];
      else team = [engineerId];
      if (drag.from === engineerId && toTime(startMin) === job.time) return;
    }
    const workType = setup.workTypes.find((w) => w.id === job.workTypeId);
    const area = findTerritory(setup.territories, job.location, job.customerCity);
    const candidates = rankCandidates({
      engineers: setup.engineers,
      skills: setup.skills,
      visits: day.visits,
      absences: day.absences,
      members: setup.members,
      territoryId: area?.id ?? null,
      date,
      startMin,
      durationMin: job.duration,
      requiredSkills: workType?.required_skills ?? [],
      assetCategory: job.assetCategory,
      parts: jobParts(setup, workType, job.ticketId),
      bag: setup.bag,
      ignoreVisitId: job.appointmentId,
    });
    const booking: Booking = {
      ticketId: job.ticketId,
      appointmentId: job.appointmentId,
      engineerIds: team,
      date,
      time: toTime(startMin),
      duration: durationLabel(job.duration),
    };
    const warnings = bookingWarnings({
      picked: team,
      candidates,
      crewSize: workType?.crew_size ?? 1,
      hours: hoursWarning(area, date, startMin, job.duration),
    });
    if (warnings.length) setConfirm({ booking, warnings });
    else book.mutate(booking);
  };

  const error = setupError || dayError || workError;
  const moveDay = (days: number) => setParam("date", format(addDays(parseISO(date), days), "yyyy-MM-dd"));

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dispatch Console</h1>
        <p className="page-subtitle">Drag a job onto an engineer's timeline, or use Get Candidates</p>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-4">
        <Button variant="outline" size="icon" className="h-9 w-9" aria-label="Previous day" onClick={() => moveDay(-1)}><ChevronLeft size={16} /></Button>
        <Input type="date" aria-label="Board date" value={date} onChange={(e) => e.target.value && setParam("date", e.target.value)} className="h-9 w-40" />
        <Button variant="outline" size="icon" className="h-9 w-9" aria-label="Next day" onClick={() => moveDay(1)}><ChevronRight size={16} /></Button>
        <Button variant="ghost" size="sm" onClick={() => setParam("date", null)}>Today</Button>
        <span className="text-sm font-medium text-foreground">{format(parseISO(date), "EEEE, d MMM")}</span>
        <div className="sm:ml-auto">
          <Select value={selected?.id ?? "all"} onValueChange={(v) => setParam("territory", v === "all" ? null : v)}>
            <SelectTrigger className="h-9 w-44" aria-label="Territory"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All territories</SelectItem>
              {setup?.territories.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {error ? (
        <div className="bg-card rounded-lg border p-8 text-center text-sm text-destructive">Couldn't load the board. {error.message}</div>
      ) : !setup || !day || !work ? (
        <div className="bg-card rounded-lg border p-8 text-center text-sm text-muted-foreground">Loading the board...</div>
      ) : (
        <div className="space-y-4">
          <section aria-label="Jobs needing a visit">
            <h2 className="text-sm font-semibold text-foreground mb-2">Needs a visit ({queue.length})</h2>
            {queue.length === 0 ? (
              <p className="bg-card rounded-lg border p-4 text-sm text-muted-foreground">Every open ticket has an engineer booked.</p>
            ) : (
              <ul className="flex gap-3 overflow-x-auto pb-2">
                {queue.map(({ ticket, job, area }) => {
                  const workType = setup.workTypes.find((w) => w.id === ticket.work_type_id);
                  return (
                    <li
                      key={ticket.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", ticket.id);
                        setDrag({ kind: "job", job });
                      }}
                      onDragEnd={() => setDrag(null)}
                      className="w-64 shrink-0 cursor-grab rounded-lg border bg-card p-3 flex flex-col gap-1.5"
                    >
                      <div className="flex items-center gap-1.5">
                        <GripVertical size={13} className="text-muted-foreground" />
                        <a href={`/tickets/${ticket.id}`} target="_blank" rel="noopener noreferrer" className="text-xs font-mono font-bold text-primary hover:underline inline-flex items-center gap-1">
                          {ticket.ticket_number} <ExternalLink size={10} />
                        </a>
                        <span className={`status-badge text-[10px] ml-auto ${priorityClass[ticket.priority] || "status-open"}`}>{ticket.priority}</span>
                      </div>
                      <p className="text-sm font-medium text-foreground line-clamp-1">{ticket.customer_name}</p>
                      <p className="text-xs text-muted-foreground line-clamp-1">{ticket.issue}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {area?.name ?? "No territory"}
                        {workType ? ` · ${workType.name} · ${durationLabel(workType.duration_mins)}` : " · No work type"}
                        {workType && workType.crew_size > 1 ? ` · ${workType.crew_size} engineers` : ""}
                      </p>
                      <div className="flex flex-col items-start gap-2 mt-auto pt-1">
                        <div className="max-w-full"><SlaBadge ticket={ticket} /></div>
                        <Button size="sm" variant="outline" className="h-7 w-full text-xs gap-1" onClick={() => setOpen(job)}>
                          <Search size={12} /> Get Candidates
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {rows.length === 0 ? (
            <p className="bg-card rounded-lg border p-6 text-sm text-muted-foreground">No engineers cover this territory on this day. Add them under Territories.</p>
          ) : (
            <Timeline
              setup={setup}
              rows={rows}
              visits={visits}
              absences={day.absences}
              date={date}
              territory={selected}
              dragging={!!drag}
              grab={drag?.kind === "visit" ? drag.grab : 0}
              onDragVisit={(visit, from, grab) => {
                const job = toJob(visit.ticket_id, visit);
                // A tick later: changing the blocks during dragstart cancels the drag
                setTimeout(() => setDrag({ kind: "visit", job, from, grab }), 0);
              }}
              onDragEnd={() => setDrag(null)}
              onDrop={drop}
              onOpen={(visit) => setOpen(toJob(visit.ticket_id, visit))}
            />
          )}
          <p className="text-[11px] text-muted-foreground">
            Shaded time is outside the territory's operating hours. A dashed block means the engineer is crew, not lead. Cancelled visits are hidden.
          </p>
        </div>
      )}

      {open && <CandidatesDialog job={open} onClose={() => setOpen(null)} />}

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Book this visit anyway?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <ul className="list-disc pl-4 space-y-1">{confirm?.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => confirm && book.mutate(confirm.booking)}>Book anyway</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
