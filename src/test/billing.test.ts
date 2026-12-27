import { describe, expect, it } from "vitest";
import { priceLines, type ChargeLine } from "@/lib/billing";

const line = (id: string, line_type: string, quantity: number, unit_price: number, extra: Partial<ChargeLine> = {}): ChargeLine => ({
  id, line_type, quantity, unit_price, spare_part_id: null, coverage_override: null, created_at: `2026-12-2${id}`, ...extra,
});

const terms = { labour_included: true, labour_hours_included: 3, travel_included: true, travel_radius_km: 50, spares_included: true, spares_coverage_percent: 80, spares_max_value: 0, pricing_model: "Hybrid" };

describe("ticket charges follow the contract", () => {
  it("bills only what the contract does not cover", () => {
    const result = priceLines(
      [line("1", "part", 1, 1000), line("2", "labour", 2, 600), line("3", "labour", 2, 600), line("4", "travel", 70, 15), line("5", "callout", 1, 1500), line("6", "other", 1, 200)],
      terms,
    );
    expect(result["1"].billable).toBe(200); // 80% of spares covered
    expect(result["2"].billable).toBe(0);
    expect(result["3"].billable).toBe(600); // only 1 of the 3 included hours was left
    expect(result["4"].billable).toBe(300); // 20 km beyond the 50 km radius
    expect(result["5"].billable).toBe(0);
    expect(result["6"].billable).toBe(200);
  });

  it("charges excluded parts, per-call visits and everything without a contract", () => {
    const part = line("1", "part", 2, 500, { spare_part_id: "x" });
    expect(priceLines([part], terms, new Set(["x"]))["1"].billable).toBe(1000);
    expect(priceLines([line("2", "callout", 1, 1500)], { ...terms, pricing_model: "Per Call" })["2"].billable).toBe(1500);
    expect(priceLines([part], null)["1"].billable).toBe(1000);
  });

  it("renews included hours and spares value on each contract anniversary", () => {
    const yearly = { ...terms, start_date: "2025-06-01", spares_max_value: 800, spares_coverage_percent: 100 };
    const lines = [
      line("1", "labour", 3, 600, { created_at: "2025-07-10T10:00:00+00:00" }),
      line("2", "part", 1, 800, { created_at: "2025-07-10T10:00:00+00:00" }),
      line("3", "labour", 1, 600, { created_at: "2026-05-30T10:00:00+00:00" }),
      line("4", "labour", 3, 600, { created_at: "2026-06-02T10:00:00+00:00" }),
      line("5", "part", 1, 800, { created_at: "2026-06-02T10:00:00+00:00" }),
    ];
    const result = priceLines(lines, yearly);
    expect(result["3"].billable).toBe(600); // first year's 3 hours already used
    expect(result["4"].billable).toBe(0);
    expect(result["5"].billable).toBe(0);
  });

  it("lets a person override coverage", () => {
    expect(priceLines([line("1", "labour", 1, 600, { coverage_override: "billable" })], terms)["1"].billable).toBe(600);
  });
});
