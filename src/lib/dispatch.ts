// Dispatch rules shared by the Dispatch Console and the ticket's engineer recommendations:
// who can take a visit, in what order to offer them, and what to warn about.
import { parseWindow } from "@/lib/sla";

const COORDINATOR_ROLES = ["Dispatcher", "Coordinator", "Service Coordinator"];
export const isFieldEngineer = (role: string) => !COORDINATOR_ROLES.includes(role);

export const DURATION_OPTIONS = [30, 60, 90, 120, 180, 240, 600];

/** Visits store their length as text such as "90m", "1.5h" or "Full day". */
export function durationMinutes(text?: string | null): number {
  if (!text) return 60;
  if (/full/i.test(text)) return 600;
  const value = parseFloat(text);
  if (!value) return 60;
  return /m\s*$/i.test(text) ? value : value * 60;
}

export function durationLabel(mins: number): string {
  if (mins >= 600) return "Full day";
  return mins < 60 ? `${mins}m` : `${mins / 60}h`;
}

export const toMinutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + (m || 0);
};

export const toTime = (mins: number) =>
  `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;

export type Engineer = {
  id: string;
  name: string;
  role: string;
  skills: string[] | null;
  competency_score: number | null;
};

export type Visit = {
  id: string;
  dispatcher_name: string | null; // the lead engineer
  appointment_date: string;
  appointment_time: string;
  duration: string | null;
  status: string;
  ticket_number?: string | null;
  appointment_crew?: { engineer_id: string }[] | null;
};

export type Territory = {
  id: string;
  name: string;
  cities: string[];
  working_hours: string;
  working_days: string;
  is_active: boolean;
};

export type Membership = {
  territory_id: string;
  engineer_id: string;
  membership_type: string; // "Primary" | "Secondary"
  start_date: string | null;
  end_date: string | null;
};

export type Coverage = "primary" | "secondary" | "unknown" | "outside";

export type PartNeed = { name: string; sku: string | null; quantity: number };
export type BagItem = { dispatcher_id: string; part_name: string; sku: string | null; quantity: number };

/** Parts for a job: the work type's list plus what a remote fix recommended, without doubling up. */
export function mergeParts(base: PartNeed[], extra: PartNeed[]): PartNeed[] {
  const key = (p: PartNeed) => p.sku || p.name.trim().toLowerCase();
  const merged = new Map(base.map((p) => [key(p), p]));
  for (const p of extra) {
    const held = merged.get(key(p));
    merged.set(key(p), held ? { ...held, quantity: Math.max(held.quantity, p.quantity) } : p);
  }
  return [...merged.values()];
}

export const isActiveVisit = (status: string) => status !== "Cancelled" && status !== "No Show";

/** Everyone on a visit, lead first. */
export function visitEngineerIds(visit: Visit, engineers: Pick<Engineer, "id" | "name">[]): string[] {
  const lead = engineers.find((e) => e.name === visit.dispatcher_name)?.id;
  const crew = (visit.appointment_crew ?? []).map((c) => c.engineer_id);
  return [...new Set(lead ? [lead, ...crew] : crew)];
}

const hasWord = (text: string, word: string) =>
  !!word.trim() && new RegExp(`(^|\\W)${word.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|\\W)`, "i").test(text);

/** The territory a job falls in: by the city in its site address, else the customer's city. */
export function findTerritory<T extends Territory>(territories: T[], ...places: (string | null | undefined)[]): T | null {
  for (const place of places) {
    if (!place) continue;
    const match = territories.find((t) => t.is_active && t.cities.some((city) => hasWord(place, city)));
    if (match) return match;
  }
  return null;
}

const coversOn = (m: Membership, date: string) =>
  m.membership_type === "Primary" || (!!m.start_date && !!m.end_date && m.start_date <= date && date <= m.end_date);

/** How an engineer covers a territory on a given day. Temporary cover only counts between its dates. */
export function coverageOn(members: Membership[], engineerId: string, territoryId: string | null | undefined, date: string): Coverage {
  if (!territoryId) return "unknown";
  const mine = members.filter((m) => m.engineer_id === engineerId && m.territory_id === territoryId && coversOn(m, date));
  if (mine.some((m) => m.membership_type === "Primary")) return "primary";
  return mine.length ? "secondary" : "outside";
}

/** A warning when a visit falls outside the territory's operating days or hours. */
export function hoursWarning(territory: Territory | null, date: string, startMin: number, durationMin: number): string | null {
  if (!territory) return null;
  const w = parseWindow(territory.working_hours, territory.working_days);
  const isoDay = ((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7) + 1;
  const hours = `${territory.name} works ${territory.working_days}, ${territory.working_hours}`;
  if (!w.days.includes(isoDay)) return `Not a working day: ${hours}`;
  if (startMin < w.startMin || startMin + durationMin > w.endMin) return `Outside operating hours: ${hours}`;
  return null;
}

export type CandidateInput = {
  engineers: Engineer[];
  skills: { dispatcher_id: string; skill_name: string }[];
  visits: Visit[];
  absences: { dispatcher_id: string; date: string; status: string }[];
  members: Membership[];
  territoryId: string | null;
  date: string;
  /** Leave out to rank for a day without a chosen time. */
  startMin: number | null;
  durationMin: number;
  requiredSkills: string[];
  assetCategory?: string | null;
  parts?: PartNeed[];
  bag?: BagItem[];
  /** The visit being moved, so it does not clash with itself. */
  ignoreVisitId?: string | null;
};

export type Candidate = {
  engineer: Engineer;
  eligible: boolean;
  blockedBy: string | null;
  coverage: Coverage;
  qualified: boolean;
  matchedSkills: string[];
  missingSkills: string[];
  jobsThatDay: number;
  partsCarried: number;
  score: number;
  warnings: string[];
};

const COVERAGE_RANK: Record<Coverage, number> = { primary: 0, secondary: 1, unknown: 2, outside: 3 };

/**
 * Ranks field engineers for a visit. Leave and double booking rule someone out. The rest are
 * ordered by: has every required skill, then territory cover, then a 100-point score
 * (availability 30, workload 20, competency 30, skills 20), then parts already in their bag.
 */
export function rankCandidates(input: CandidateInput): Candidate[] {
  const { visits, absences, date, startMin, durationMin, requiredSkills, assetCategory, parts = [], bag = [] } = input;
  const field = input.engineers.filter((e) => isFieldEngineer(e.role));
  const dayVisits = visits.filter((v) => v.appointment_date === date && v.id !== input.ignoreVisitId && isActiveVisit(v.status));

  return field
    .map((engineer): Candidate => {
      const listed = input.skills.filter((s) => s.dispatcher_id === engineer.id).map((s) => s.skill_name);
      const tags = engineer.skills ?? [];
      const has = (skill: string) =>
        listed.some((s) => s.trim().toLowerCase() === skill.trim().toLowerCase()) || tags.some((tag) => hasWord(skill, tag));
      const matchedSkills = requiredSkills.filter(has);
      const missingSkills = requiredSkills.filter((s) => !has(s));

      const mine = dayVisits.filter((v) => visitEngineerIds(v, input.engineers).includes(engineer.id));
      const clash =
        startMin === null
          ? undefined
          : mine.find((v) => {
              const from = toMinutes(v.appointment_time);
              return from < startMin + durationMin && startMin < from + durationMinutes(v.duration);
            });
      const marked = absences.find((a) => a.dispatcher_id === engineer.id && a.date === date)?.status;

      let blockedBy: string | null = null;
      if (marked === "On Leave") blockedBy = "On leave";
      else if (clash) {
        const from = toMinutes(clash.appointment_time);
        blockedBy = `Booked ${toTime(from)}–${toTime(from + durationMinutes(clash.duration))}${clash.ticket_number ? ` (${clash.ticket_number})` : ""}`;
      }
      const busy = marked === "Busy" || marked === "On Site";
      const coverage = coverageOn(input.members, engineer.id, input.territoryId, date);

      const availability = blockedBy ? 0 : busy ? 10 : 30;
      const workload = Math.max(0, 20 - mine.length * 5);
      const competency = (Number(engineer.competency_score) || 0) * 0.3;
      const categoryMatch = !!assetCategory && [...listed, ...tags].some((s) => hasWord(s, assetCategory));
      const skill = requiredSkills.length ? (matchedSkills.length / requiredSkills.length) * 20 : categoryMatch ? 20 : 0;

      const partsCarried = parts.filter((need) => {
        const held = bag
          .filter(
            (b) =>
              b.dispatcher_id === engineer.id &&
              (need.sku && b.sku ? b.sku === need.sku : b.part_name.trim().toLowerCase() === need.name.trim().toLowerCase()),
          )
          .reduce((sum, b) => sum + b.quantity, 0);
        return held >= need.quantity;
      }).length;

      const warnings: string[] = [];
      if (coverage === "outside") warnings.push("Outside this territory");
      if (busy) warnings.push(`Marked ${marked} that day`);
      if (missingSkills.length) warnings.push(`Missing skill: ${missingSkills.join(", ")}`);

      return {
        engineer,
        eligible: !blockedBy,
        blockedBy,
        coverage,
        qualified: missingSkills.length === 0,
        matchedSkills,
        missingSkills,
        jobsThatDay: mine.length,
        partsCarried,
        score: Math.round(availability + workload + competency + skill),
        warnings,
      };
    })
    .sort(
      (a, b) =>
        Number(b.eligible) - Number(a.eligible) ||
        Number(b.qualified) - Number(a.qualified) ||
        COVERAGE_RANK[a.coverage] - COVERAGE_RANK[b.coverage] ||
        b.score - a.score ||
        b.partsCarried - a.partsCarried ||
        a.engineer.name.localeCompare(b.engineer.name),
    );
}

/** Everything worth confirming before booking these engineers (lead first). */
export function bookingWarnings(options: {
  picked: string[];
  candidates: Candidate[];
  crewSize: number;
  hours: string | null;
}): string[] {
  const { picked, candidates, crewSize, hours } = options;
  const warnings: string[] = [];
  const team = picked.map((id) => candidates.find((c) => c.engineer.id === id)).filter((c): c is Candidate => !!c);
  for (const c of team) {
    if (c.blockedBy) warnings.push(`${c.engineer.name}: ${c.blockedBy}`);
    for (const w of c.warnings) {
      // A helper only needs the skills the team as a whole is missing
      if (w.startsWith("Missing skill")) continue;
      warnings.push(`${c.engineer.name}: ${w.charAt(0).toLowerCase()}${w.slice(1)}`);
    }
  }
  const uncovered = team[0]?.missingSkills.filter((skill) => team.every((c) => !c.matchedSkills.includes(skill))) ?? [];
  if (uncovered.length) warnings.push(`Nobody picked has: ${uncovered.join(", ")}`);
  if (team.length < crewSize) warnings.push(`This work needs ${crewSize} engineers; ${team.length} picked`);
  if (hours) warnings.push(hours);
  return warnings;
}
