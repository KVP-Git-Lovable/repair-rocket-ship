import { ExternalLink, Users } from "lucide-react";
import type { BoardVisit, DispatchSetup } from "@/hooks/useDispatch";
import { coverageOn, durationMinutes, toMinutes, toTime, visitEngineerIds, type Territory } from "@/lib/dispatch";
import { parseWindow } from "@/lib/sla";
import { cn } from "@/lib/utils";

export const DAY_START = 8 * 60;
export const DAY_END = 20 * 60;
const SPAN = DAY_END - DAY_START;
const LANE = 44;
const pct = (mins: number) => (Math.min(Math.max(mins, DAY_START), DAY_END) - DAY_START) / SPAN * 100;

export type Row = DispatchSetup["engineers"][number] | { id: null; name: "Unassigned" };

const blockStyle: Record<string, string> = {
  Scheduled: "bg-primary/10 border-primary",
  "In Progress": "bg-[hsl(var(--warning))]/15 border-[hsl(var(--warning))]",
  Completed: "bg-[hsl(var(--success))]/15 border-[hsl(var(--success))]",
};

/** Start time under the pointer, snapped to half hours. `grab` is where inside the block it was picked up. */
function dropTime(e: React.DragEvent<HTMLDivElement>, grab: number) {
  const box = e.currentTarget.getBoundingClientRect();
  const minute = DAY_START + ((e.clientX - box.left) / box.width) * SPAN - grab;
  return Math.min(Math.max(Math.round(minute / 30) * 30, DAY_START), DAY_END - 30);
}

type Props = {
  setup: DispatchSetup;
  rows: Row[];
  visits: BoardVisit[];
  absences: { dispatcher_id: string; status: string }[];
  date: string;
  /** Territory being viewed; otherwise each row shows its engineer's primary territory. */
  territory: Territory | null;
  dragging: boolean;
  onDragVisit: (visit: BoardVisit, engineerId: string | null, grabMinutes: number) => void;
  onDragEnd: () => void;
  grab: number;
  onDrop: (engineerId: string, startMin: number) => void;
  onOpen: (visit: BoardVisit) => void;
};

export default function Timeline({ setup, rows, visits, absences, date, territory, dragging, onDragVisit, onDragEnd, grab, onDrop, onOpen }: Props) {
  const hours = Array.from({ length: SPAN / 60 }, (_, i) => DAY_START + i * 60);
  const isoDay = ((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7) + 1;

  return (
    <div className="bg-card rounded-lg border overflow-x-auto" data-testid="timeline">
      <div className="min-w-[860px]">
        <div className="flex border-b bg-muted/30">
          <div className="w-40 shrink-0 border-r px-3 py-2 text-[11px] font-medium text-muted-foreground sticky left-0 bg-muted z-20">Engineer</div>
          <div className="flex flex-1">
            {hours.map((h) => <div key={h} className="flex-1 border-r last:border-r-0 px-1 py-2 text-[11px] text-muted-foreground">{toTime(h)}</div>)}
          </div>
        </div>

        {rows.map((row) => {
          const mine = visits
            .filter((v) => {
              const ids = visitEngineerIds(v, setup.engineers);
              return row.id ? ids.includes(row.id) : ids.length === 0;
            })
            .sort((a, b) => a.appointment_time.localeCompare(b.appointment_time));

          const laneEnds: number[] = [];
          const placed = mine.map((visit) => {
            const from = toMinutes(visit.appointment_time);
            const to = from + durationMinutes(visit.duration);
            let lane = laneEnds.findIndex((end) => end <= from);
            if (lane < 0) lane = laneEnds.length;
            laneEnds[lane] = to;
            return { visit, from, to, lane };
          });

          const primary = setup.members.find((m) => m.engineer_id === row.id && m.membership_type === "Primary");
          const area = territory ?? setup.territories.find((t) => t.id === primary?.territory_id) ?? null;
          const open = area ? parseWindow(area.working_hours, area.working_days) : null;
          const closed = open && !open.days.includes(isoDay);
          const marked = absences.find((a) => a.dispatcher_id === row.id)?.status;
          const covering = territory && row.id && coverageOn(setup.members, row.id, territory.id, date) === "secondary";

          return (
            <div key={row.id ?? "unassigned"} className="flex border-b last:border-b-0" data-testid={`row-${row.name}`}>
              <div className="w-40 shrink-0 border-r px-3 py-2 sticky left-0 bg-card z-20">
                {row.id ? (
                  <a href={`/dispatchers/${row.id}`} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-foreground hover:text-primary inline-flex items-center gap-1">
                    {row.name} <ExternalLink size={10} />
                  </a>
                ) : (
                  <span className="text-xs font-medium text-muted-foreground">Unassigned</span>
                )}
                <div className="text-[10px] text-muted-foreground">
                  {marked && marked !== "Available" ? <span className="text-[hsl(var(--warning))] font-medium">{marked}</span> : covering ? "Temporary cover" : area?.name}
                </div>
              </div>
              <div
                className={cn("relative flex-1", dragging && row.id && "bg-primary/5")}
                style={{ height: Math.max(1, laneEnds.length) * LANE + 8 }}
                onDragOver={(e) => { if (row.id) e.preventDefault(); }}
                onDrop={(e) => { e.preventDefault(); if (row.id) onDrop(row.id, dropTime(e, grab)); }}
              >
                {hours.slice(1).map((h) => <div key={h} className="absolute inset-y-0 border-l border-border/60" style={{ left: `${pct(h)}%` }} />)}
                {/* Shaded: outside the territory's operating hours, or on leave */}
                {(closed || marked === "On Leave") ? (
                  <div className="absolute inset-0 bg-muted/70" />
                ) : open && (
                  <>
                    <div className="absolute inset-y-0 left-0 bg-muted/70" style={{ width: `${pct(open.startMin)}%` }} />
                    <div className="absolute inset-y-0 right-0 bg-muted/70" style={{ width: `${100 - pct(open.endMin)}%` }} />
                  </>
                )}
                {placed.map(({ visit, from, to, lane }) => {
                  const ids = visitEngineerIds(visit, setup.engineers);
                  const helper = !!row.id && ids[0] !== row.id;
                  const movable = visit.status !== "Completed";
                  const range = `${toTime(from)}–${toTime(to)}`;
                  return (
                    <button
                      type="button"
                      key={visit.id}
                      draggable={movable}
                      onDragStart={(e) => {
                        const box = e.currentTarget.getBoundingClientRect();
                        const track = e.currentTarget.parentElement!.getBoundingClientRect();
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", visit.id);
                        onDragVisit(visit, row.id, ((e.clientX - box.left) / track.width) * SPAN);
                      }}
                      onDragEnd={onDragEnd}
                      onClick={() => onOpen(visit)}
                      title={`${visit.ticket_number || visit.title} · ${visit.customer_name} · ${range}${helper ? " · crew member" : ""}`}
                      className={cn(
                        "absolute z-10 overflow-hidden rounded border-l-4 border px-1.5 text-left hover:shadow-md",
                        blockStyle[visit.status] || "bg-muted border-muted-foreground",
                        helper && "border-dashed",
                        movable ? "cursor-grab" : "cursor-pointer",
                        dragging && "pointer-events-none",
                      )}
                      style={{ left: `${pct(from)}%`, width: `${Math.max(pct(to) - pct(from), 4)}%`, top: lane * LANE + 4, height: LANE - 4 }}
                    >
                      <span className="block truncate text-[11px] font-medium text-foreground">{visit.customer_name}</span>
                      <span className="flex items-center gap-1 truncate text-[10px] text-muted-foreground">
                        {ids.length > 1 && <span className="flex shrink-0 items-center gap-0.5"><Users size={10} />{ids.length}</span>}
                        <span className="truncate">{visit.ticket_number || visit.type} · {range}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
