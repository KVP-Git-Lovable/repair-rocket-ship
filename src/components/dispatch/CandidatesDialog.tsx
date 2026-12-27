import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { jobParts, useBookVisit, useDispatchDay, useDispatchSetup } from "@/hooks/useDispatch";
import { useRemoteFixPending } from "@/hooks/useFieldRules";
import {
  DURATION_OPTIONS, bookingWarnings, durationLabel, findTerritory, hoursWarning, rankCandidates, toMinutes, toTime,
  type Coverage,
} from "@/lib/dispatch";
import { cn } from "@/lib/utils";

/** A job to staff: a ticket with no visit yet, or an existing visit to move or re-crew. */
export type DispatchJob = {
  ticketId: string | null;
  ticketNumber: string | null;
  appointmentId: string | null;
  customerName: string;
  location: string | null;
  customerCity: string | null;
  workTypeId: string | null;
  assetCategory: string | null;
  date: string;
  time: string;
  duration: number;
  engineerIds: string[];
};

export const coverageLabel: Record<Coverage, string | null> = {
  primary: "Primary territory",
  secondary: "Temporary cover",
  outside: "Outside territory",
  unknown: null,
};

const TIMES = Array.from({ length: 24 }, (_, i) => toTime(480 + i * 30));

export default function CandidatesDialog({ job, onClose }: { job: DispatchJob; onClose: () => void }) {
  const [date, setDate] = useState(job.date);
  const [time, setTime] = useState(job.time);
  const [duration, setDuration] = useState(job.duration);
  const [picked, setPicked] = useState<string[]>(job.engineerIds);

  const { data: setup, error: setupError } = useDispatchSetup();
  const { data: day, error: dayError } = useDispatchDay(date);
  const book = useBookVisit(onClose);

  const workType = setup?.workTypes.find((w) => w.id === job.workTypeId);
  const territory = setup ? findTerritory(setup.territories, job.location, job.customerCity) : null;
  const parts = jobParts(setup, workType, job.ticketId);
  // Moving an existing visit is always allowed; only a new booking can be held back
  const blocked = useRemoteFixPending(job.appointmentId ? null : job.ticketId);
  const crewSize = workType?.crew_size ?? 1;
  const startMin = toMinutes(time);

  const candidates =
    setup && day
      ? rankCandidates({
          engineers: setup.engineers,
          skills: setup.skills,
          visits: day.visits,
          absences: day.absences,
          members: setup.members,
          territoryId: territory?.id ?? null,
          date,
          startMin,
          durationMin: duration,
          requiredSkills: workType?.required_skills ?? [],
          assetCategory: job.assetCategory,
          parts,
          bag: setup.bag,
          ignoreVisitId: job.appointmentId,
        })
      : [];

  const team = picked.filter((id) => candidates.some((c) => c.engineer.id === id));
  const warnings = bookingWarnings({
    picked: team,
    candidates,
    crewSize,
    hours: hoursWarning(territory, date, startMin, duration),
  });

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Get Candidates: {job.ticketNumber || job.customerName}</DialogTitle>
          <DialogDescription>
            {job.customerName}
            {territory ? ` · ${territory.name} territory` : " · no territory matches this site"}
            {workType ? ` · ${workType.name}, ${crewSize} engineer${crewSize > 1 ? "s" : ""}` : ""}
          </DialogDescription>
        </DialogHeader>

        {job.ticketId && (
          <a href={`/tickets/${job.ticketId}`} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline inline-flex items-center gap-1 w-fit">
            Open ticket {job.ticketNumber} <ExternalLink size={11} />
          </a>
        )}

        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1">
            <Label htmlFor="visit-date" className="text-xs">Date</Label>
            <Input id="visit-date" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="h-9" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Start</Label>
            <Select value={time} onValueChange={setTime}>
              <SelectTrigger className="h-9" aria-label="Start time"><SelectValue /></SelectTrigger>
              <SelectContent>
                {[...new Set([...TIMES, job.time])].sort().map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Duration</Label>
            <Select value={String(duration)} onValueChange={(v) => setDuration(Number(v))}>
              <SelectTrigger className="h-9" aria-label="Duration"><SelectValue /></SelectTrigger>
              <SelectContent>
                {[...new Set([...DURATION_OPTIONS, job.duration])].sort((a, b) => a - b).map((d) => (
                  <SelectItem key={d} value={String(d)}>{durationLabel(d)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {blocked && (
          <div role="alert" className="rounded-md border border-[hsl(var(--warning))]/40 bg-[hsl(var(--warning))]/10 p-3 text-xs">
            Your company requires a remote fix attempt before a site visit is booked.{" "}
            <Link to={`/tickets/${job.ticketId}?remote=1`} className="font-medium text-primary hover:underline">Attempt Remote Fix</Link>
          </div>
        )}

        {(setupError || dayError) && <p className="text-sm text-destructive">Couldn't load engineers. {(setupError || dayError)?.message}</p>}
        {!(setupError || dayError) && (!setup || !day) && <p className="text-sm text-muted-foreground">Finding engineers...</p>}

        <ul className="space-y-1.5">
          {candidates.map((c) => {
            const isPicked = picked.includes(c.engineer.id);
            const id = `candidate-${c.engineer.id}`;
            return (
              <li key={c.engineer.id} className={cn("flex items-start gap-3 rounded-md border p-2.5", isPicked && "border-primary bg-primary/5", !c.eligible && !isPicked && "opacity-60")}>
                <Checkbox id={id} checked={isPicked} disabled={!c.eligible && !isPicked} onCheckedChange={() => toggle(c.engineer.id)} className="mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <label htmlFor={id} className="text-sm font-medium text-foreground cursor-pointer">{c.engineer.name}</label>
                    <a href={`/dispatchers/${c.engineer.id}`} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary" aria-label={`Open ${c.engineer.name}'s profile`}>
                      <ExternalLink size={11} />
                    </a>
                    {team[0] === c.engineer.id && <span className="status-badge status-open text-[10px]">Lead</span>}
                    {isPicked && team[0] !== c.engineer.id && (
                      <button type="button" className="text-[11px] text-primary hover:underline" onClick={() => setPicked((p) => [c.engineer.id, ...p.filter((x) => x !== c.engineer.id)])}>
                        Make lead
                      </button>
                    )}
                    {coverageLabel[c.coverage] && (
                      <span className={cn("status-badge text-[10px]", c.coverage === "outside" ? "status-progress" : "status-resolved")}>{coverageLabel[c.coverage]}</span>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {c.jobsThatDay} other visit{c.jobsThatDay === 1 ? "" : "s"} that day
                    {parts.length > 0 && ` · ${c.partsCarried} of ${parts.length} parts in bag`}
                    {c.matchedSkills.length > 0 && ` · ${c.matchedSkills.join(", ")}`}
                  </p>
                  {(c.blockedBy || c.warnings.length > 0) && (
                    <p className={cn("text-[11px]", c.blockedBy ? "text-destructive font-medium" : "text-[hsl(var(--warning))]")}>
                      {c.blockedBy || c.warnings.join(" · ")}
                    </p>
                  )}
                </div>
                <span className="text-xs font-bold text-primary shrink-0">{c.score} pts</span>
              </li>
            );
          })}
        </ul>

        {team.length > 0 && warnings.length > 0 && (
          <div role="alert" className="rounded-md border border-[hsl(var(--warning))]/40 bg-[hsl(var(--warning))]/10 p-3 text-xs space-y-1">
            {warnings.map((w) => (
              <p key={w} className="flex gap-1.5"><AlertTriangle size={13} className="shrink-0 text-[hsl(var(--warning))]" /> {w}</p>
            ))}
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            disabled={!team.length || blocked || book.isPending}
            onClick={() => book.mutate({ ticketId: job.ticketId, appointmentId: job.appointmentId, engineerIds: team, date, time, duration: durationLabel(duration) })}
          >
            {book.isPending ? "Booking..." : warnings.length && team.length ? "Book anyway" : job.appointmentId ? "Save visit" : "Book visit"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
