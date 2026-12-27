import { describe, expect, it } from "vitest";
import {
  bookingWarnings, coverageOn, findTerritory, hoursWarning, mergeParts, rankCandidates, visitEngineerIds,
  type CandidateInput, type Membership, type Territory, type Visit,
} from "@/lib/dispatch";

const west: Territory = { id: "west", name: "West", cities: ["Mumbai", "Pune"], working_hours: "9 AM - 6 PM", working_days: "Mon-Sat", is_active: true };
const engineer = (id: string, name: string, competency_score = 50) => ({ id, name, role: "Technician", skills: [], competency_score });
const asha = engineer("a", "Asha");
const bala = engineer("b", "Bala", 90);
const chitra = engineer("c", "Chitra");
const members: Membership[] = [
  { territory_id: "west", engineer_id: "a", membership_type: "Primary", start_date: null, end_date: null },
  { territory_id: "west", engineer_id: "c", membership_type: "Secondary", start_date: "2026-12-28", end_date: "2027-01-03" },
];
const visit: Visit = {
  id: "v1", dispatcher_name: "Asha", appointment_date: "2026-12-29", appointment_time: "10:00",
  duration: "2h", status: "Scheduled", appointment_crew: [{ engineer_id: "c" }],
};
const input: CandidateInput = {
  engineers: [asha, bala, chitra], skills: [], visits: [], absences: [], members,
  territoryId: "west", date: "2026-12-29", startMin: 600, durationMin: 60, requiredSkills: [],
};
const order = (over: Partial<CandidateInput>) => rankCandidates({ ...input, ...over }).map((c) => c.engineer.name);

describe("territories", () => {
  it("finds a job's territory from the site city, then the customer's city", () => {
    expect(findTerritory([west], "IT Park, Hinjewadi, Pune")?.id).toBe("west");
    expect(findTerritory([west], "Tower B", "Mumbai")?.id).toBe("west");
    expect(findTerritory([west], "MG Road", "Bangalore")).toBeNull();
  });

  it("counts temporary cover only between its dates", () => {
    expect(coverageOn(members, "a", "west", "2027-06-01")).toBe("primary");
    expect(coverageOn(members, "c", "west", "2026-12-29")).toBe("secondary");
    expect(coverageOn(members, "c", "west", "2027-01-04")).toBe("outside");
  });

  it("warns outside operating hours and on non-working days", () => {
    expect(hoursWarning(west, "2026-12-28", 600, 60)).toBeNull();
    expect(hoursWarning(west, "2026-12-28", 1050, 60)).toMatch(/Outside operating hours/);
    expect(hoursWarning(west, "2026-12-27", 600, 60)).toMatch(/Not a working day/);
  });
});

describe("Get Candidates", () => {
  it("puts primary cover first, then temporary cover, then outsiders", () => {
    expect(order({})).toEqual(["Asha", "Chitra", "Bala"]);
  });

  it("puts engineers with the required skill above territory", () => {
    expect(order({ requiredSkills: ["HVAC Systems"], skills: [{ dispatcher_id: "b", skill_name: "HVAC Systems" }] })[0]).toBe("Bala");
  });

  it("rules out leave and overlapping visits, for helpers too", () => {
    const ranked = rankCandidates({ ...input, visits: [visit], absences: [{ dispatcher_id: "b", date: "2026-12-29", status: "On Leave" }] });
    expect(ranked.map((c) => c.eligible)).toEqual([false, false, false]);
    expect(ranked.find((c) => c.engineer.id === "c")?.blockedBy).toBe("Booked 10:00–12:00");
    // Back-to-back is not a clash, and a visit being moved does not clash with itself
    expect(rankCandidates({ ...input, visits: [visit], startMin: 720 }).every((c) => c.eligible)).toBe(true);
    expect(rankCandidates({ ...input, visits: [visit], ignoreVisitId: "v1" }).every((c) => c.eligible)).toBe(true);
  });

  it("scores availability 30, workload 20, competency 30 and skills 20", () => {
    const [top] = rankCandidates({
      ...input, engineers: [engineer("a", "Asha", 100)], requiredSkills: ["UPS Systems"],
      skills: [{ dispatcher_id: "a", skill_name: "UPS Systems" }],
    });
    expect(top.score).toBe(100);
  });
});

describe("crews", () => {
  it("lists the lead first and each engineer once", () => {
    expect(visitEngineerIds({ ...visit, appointment_crew: [{ engineer_id: "c" }, { engineer_id: "a" }] }, [asha, chitra])).toEqual(["a", "c"]);
  });

  it("warns when fewer engineers are picked than the work needs", () => {
    const candidates = rankCandidates(input);
    expect(bookingWarnings({ picked: ["a"], candidates, crewSize: 2, hours: null })).toEqual(["This work needs 2 engineers; 1 picked"]);
    expect(bookingWarnings({ picked: ["a", "c"], candidates, crewSize: 2, hours: null })).toEqual([]);
  });
});

it("adds a remote fix's recommended parts to the work type's list without doubling a part", () => {
  const merged = mergeParts(
    [{ name: "Capacitor", sku: "CAP-1", quantity: 1 }],
    [{ name: "Capacitor 25uF", sku: "CAP-1", quantity: 2 }, { name: "Fan motor", sku: null, quantity: 1 }],
  );
  expect(merged).toEqual([
    { name: "Capacitor", sku: "CAP-1", quantity: 2 },
    { name: "Fan motor", sku: null, quantity: 1 },
  ]);
});
