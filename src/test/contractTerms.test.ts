import { describe, it, expect } from "vitest";
import { buildMilestones, contractFieldsFromTemplate, pmProgramPatch, proposePMVisits } from "@/lib/contractTerms";

describe("contract rules", () => {
  it("a new contract inherits the template's enhanced terms", () => {
    const template = {
      billing_frequency: "Quarterly",
      annual_value: 120000,
      renewal_notice_days: 45,
      service_types: ["Preventive Maintenance", "Remote Support"],
      labour_included: false,
      travel_radius_km: 0,
      penalty_applicable: true,
      penalty_max_percent: 10,
      priority_sla: { p1: { response_mins: 15, resolution_hrs: 4 } },
      target_uptime_percent: 98.5,
      pm_program: [
        { frequency: "Quarterly", task_type: "Preventive Maintenance" },
        { frequency: "Annual", task_type: "Calibration" },
      ],
      pricing_model: "Hybrid",
      payment_terms_days: 30,
    };
    const result = contractFieldsFromTemplate(template, { service_value: 0, billing_frequency: "Monthly" });
    const { annual_value, ...inherited } = template;
    expect(result).toMatchObject(inherited);
    expect(result.service_value).toBe(30000);
    expect(result.pm_visits_per_year).toBe(5);
  });

  it("schedules every task of a multi-task maintenance program", () => {
    const program = [
      { frequency: "Half-Yearly", task_type: "Preventive Maintenance" },
      { frequency: "Annual", task_type: "Calibration" },
    ];
    expect(pmProgramPatch(program).pm_visits_per_year).toBe(3);
    const visits = proposePMVisits("2026-01-15", "2027-01-15", program);
    expect(visits.map((v) => `${v.date} ${v.task_type}`)).toEqual([
      "2026-07-15 Preventive Maintenance",
      "2027-01-15 Preventive Maintenance",
      "2027-01-15 Calibration",
    ]);
  });

  it("bills once for one-time and on-completion contracts", () => {
    const due = (f: string) => buildMilestones("c", f, 100, "2026-01-15", "2026-12-15").map((m) => m.due_date);
    expect(due("One-Time")).toEqual(["2026-01-15"]);
    expect(due("On Completion")).toEqual(["2026-12-15"]);
    expect(due("Quarterly")).toEqual(["2026-01-15", "2026-04-15", "2026-07-15", "2026-10-15"]);
  });
});
