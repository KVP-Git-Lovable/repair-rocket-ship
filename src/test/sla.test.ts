import { describe, expect, it } from "vitest";
import { parseWindow, resolutionState, workingMinutesBetween } from "@/lib/sla";

const at = (ist: string) => Date.parse(`${ist}+05:30`);
const office = parseWindow("9 AM - 6 PM", "Mon-Sat");

describe("SLA timers count only contract working hours", () => {
  it("reads the contract's hours and days", () => {
    expect(office).toEqual({ startMin: 540, endMin: 1080, days: [1, 2, 3, 4, 5, 6] });
    expect(parseWindow("24x7", "All Days")).toEqual({ startMin: 0, endMin: 1440, days: [1, 2, 3, 4, 5, 6, 7] });
  });

  it("pauses overnight and on Sunday", () => {
    // Saturday 5 PM to Monday 12 noon is one hour on Saturday plus three on Monday
    expect(workingMinutesBetween(at("2026-12-26T17:00:00"), at("2026-12-28T12:00:00"), office)).toBe(240);
  });

  it("shows the working time left and that the timer is paused", () => {
    const ticket = { status: "Open", resolution_due_at: "2026-12-28T12:00:00+05:30", sla_working_hours: "9 AM - 6 PM", sla_working_days: "Mon-Sat" };
    expect(resolutionState(ticket, at("2026-12-27T10:00:00"))).toEqual({ kind: "due-soon", label: "3h left", paused: true });
    expect(resolutionState(ticket, at("2026-12-28T13:00:00")).kind).toBe("breached");
    expect(resolutionState({ ...ticket, status: "Resolved", closed_at: "2026-12-28T11:00:00+05:30" }).kind).toBe("met");
  });
});
