// How a ticket's response and fix deadlines read on screen. The deadlines themselves are
// set by the database (add_working_minutes); this mirrors its working-hours clock so the
// time left pauses outside the contract's hours.

const IST_MS = 330 * 60_000;
const DAY_MS = 86_400_000;
const DAY_NAMES = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

export type WorkWindow = { startMin: number; endMin: number; days: number[] };

/** Same reading as the database's sla_window. Days are 1 (Monday) to 7 (Sunday). */
export function parseWindow(hours?: string | null, days?: string | null): WorkWindow {
  const h = (hours || "").toLowerCase();
  const d = (days || "").toLowerCase();
  if (/24\s*[x/*]\s*7|24\s*h/.test(h)) return { startMin: 0, endMin: 1440, days: [1, 2, 3, 4, 5, 6, 7] };

  let startMin = 540;
  let endMin = 1080;
  const m = h.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:-|–|—|to)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/);
  if (m) {
    const at = (hour: string, min: string | undefined, half: string | undefined) =>
      (half ? (Number(hour) % 12) + (half === "pm" ? 12 : 0) : Number(hour)) * 60 + Number(min || 0);
    startMin = at(m[1], m[2], m[3]);
    endMin = at(m[4], m[5], m[6]);
    if (endMin <= startMin && !m[6] && Number(m[4]) <= 12) endMin += 720;
    if (endMin <= startMin) endMin += 1440;
  }

  let list: number[] = [];
  if (/all|daily|every/.test(d)) list = [1, 2, 3, 4, 5, 6, 7];
  else {
    for (const part of d.split(/,|&|\sand\s/)) {
      const r = part.match(/(mon|tue|wed|thu|fri|sat|sun)[a-z]*(?:\s*(?:-|–|—|to)\s*(mon|tue|wed|thu|fri|sat|sun))?/);
      if (!r) continue;
      let day = DAY_NAMES.indexOf(r[1]) + 1;
      const last = r[2] ? DAY_NAMES.indexOf(r[2]) + 1 : day;
      list.push(day);
      while (day !== last) {
        day = (day % 7) + 1;
        list.push(day);
      }
    }
    if (list.length === 0) list = [1, 2, 3, 4, 5, 6];
  }
  return { startMin, endMin, days: list };
}

/** Minutes of working time between two moments. */
export function workingMinutesBetween(from: number, to: number, w: WorkWindow): number {
  if (to <= from) return 0;
  const a = from + IST_MS;
  const b = to + IST_MS;
  let total = 0;
  for (let day = Math.floor(a / DAY_MS) - 1; day <= Math.floor(b / DAY_MS); day++) {
    const isoDay = ((new Date(day * DAY_MS).getUTCDay() + 6) % 7) + 1;
    if (!w.days.includes(isoDay)) continue;
    const opens = Math.max(a, day * DAY_MS + w.startMin * 60_000);
    const closes = Math.min(b, day * DAY_MS + w.endMin * 60_000);
    if (closes > opens) total += (closes - opens) / 60_000;
  }
  return total;
}

export const isWorkingNow = (now: number, w: WorkWindow) => workingMinutesBetween(now, now + 60_000, w) > 0;

export function formatMinutes(mins: number): string {
  const total = Math.max(0, Math.round(mins));
  const days = Math.floor(total / 1440);
  const hours = Math.floor((total % 1440) / 60);
  if (days > 0) return hours ? `${days}d ${hours}h` : `${days}d`;
  if (hours > 0) return total % 60 ? `${hours}h ${total % 60}m` : `${hours}h`;
  return `${total}m`;
}

/** "5h 30m" style, without rolling into days: working days are not 24 hours long. */
export function formatHours(mins: number): string {
  const total = Math.max(0, Math.round(mins));
  const hours = Math.floor(total / 60);
  if (hours === 0) return `${total}m`;
  return total % 60 ? `${hours}h ${total % 60}m` : `${hours}h`;
}

export type SlaKind = "breached" | "due-soon" | "on-track" | "met" | "missed" | "none";
export type SlaState = { kind: SlaKind; label: string; paused: boolean };

export type SlaTicket = {
  status: string;
  closed_at?: string | null;
  responded_at?: string | null;
  response_due_at?: string | null;
  resolution_due_at?: string | null;
  sla_working_hours?: string | null;
  sla_working_days?: string | null;
};

const DUE_SOON_MINS = 240;
const none = (label = "—"): SlaState => ({ kind: "none", label, paused: false });

function countdown(t: SlaTicket, due: number, now: number): SlaState {
  if (now > due) return { kind: "breached", label: `Overdue ${formatMinutes((now - due) / 60_000)}`, paused: false };
  const w = t.sla_working_hours ? parseWindow(t.sla_working_hours, t.sla_working_days) : null;
  const left = w ? workingMinutesBetween(now, due, w) : (due - now) / 60_000;
  return {
    kind: left <= DUE_SOON_MINS ? "due-soon" : "on-track",
    label: `${w ? formatHours(left) : formatMinutes(left)} left`,
    paused: !!w && !isWorkingNow(now, w),
  };
}

/** State of the fix deadline. */
export function resolutionState(t: SlaTicket, now = Date.now()): SlaState {
  if (!t.resolution_due_at) return none(t.status === "Resolved" ? "Completed" : "—");
  const due = Date.parse(t.resolution_due_at);
  if (t.status === "Resolved") {
    if (!t.closed_at) return none("Completed");
    return Date.parse(t.closed_at) <= due
      ? { kind: "met", label: "Met", paused: false }
      : { kind: "missed", label: "Missed", paused: false };
  }
  return countdown(t, due, now);
}

/** State of the first-response deadline. */
export function responseState(t: SlaTicket, now = Date.now()): SlaState {
  if (!t.response_due_at) return none();
  const due = Date.parse(t.response_due_at);
  if (t.responded_at) {
    return Date.parse(t.responded_at) <= due
      ? { kind: "met", label: "Met", paused: false }
      : { kind: "missed", label: "Missed", paused: false };
  }
  // Moved past "Open" but nobody recorded when
  if (t.status !== "Open") return none("Responded");
  return countdown(t, due, now);
}
