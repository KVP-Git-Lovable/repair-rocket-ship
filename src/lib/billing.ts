// What a ticket's charges cost the customer under the contract that applies to it.

export type LineType = "part" | "labour" | "travel" | "callout" | "other";

export const LINE_TYPES: { value: LineType; label: string; unit: string }[] = [
  { value: "part", label: "Part", unit: "qty" },
  { value: "labour", label: "Labour", unit: "hours" },
  { value: "travel", label: "Travel", unit: "km" },
  { value: "callout", label: "Call-out", unit: "visits" },
  { value: "other", label: "Other", unit: "qty" },
];

export type ChargeLine = {
  id: string;
  line_type: string;
  spare_part_id: string | null;
  quantity: number;
  unit_price: number;
  coverage_override: string | null;
  created_at: string;
};

export type CoverageTerms = {
  /** Allowances renew on each anniversary of this date. */
  start_date?: string | null;
  labour_included?: boolean | null;
  labour_hours_included?: number | null;
  travel_included?: boolean | null;
  travel_radius_km?: number | null;
  spares_included?: boolean | null;
  spares_coverage_percent?: number | null;
  spares_max_value?: number | null;
  pricing_model?: string | null;
};

export type Charge = { gross: number; covered: number; billable: number; note: string };

const money = (n: number) => Math.round(n * 100) / 100;

/** Which year of the contract a charge falls in (0 is the first), by the date in India. */
function contractYear(startDate: string | null | undefined, createdAt: string): number {
  if (!startDate) return 0;
  const day = new Date(Date.parse(createdAt) + 330 * 60_000).toISOString().slice(0, 10);
  const years = Number(day.slice(0, 4)) - Number(startDate.slice(0, 4));
  return day.slice(5) < startDate.slice(5, 10) ? years - 1 : years;
}

/**
 * Prices every line under one contract. Pass all the contract's lines, not only one ticket's:
 * each contract year's included labour hours and spares value are used up oldest first.
 */
export function priceLines(
  lines: ChargeLine[],
  terms: CoverageTerms | null,
  excludedPartIds: ReadonlySet<string> = new Set(),
): Record<string, Charge> {
  const result: Record<string, Charge> = {};
  const yearly = new Map<number, { hours: number; spares: number }>();
  const allowanceFor = (year: number) => {
    let left = yearly.get(year);
    if (!left) {
      left = {
        hours: terms?.labour_hours_included ?? Infinity,
        spares: Number(terms?.spares_max_value) > 0 ? Number(terms!.spares_max_value) : Infinity,
      };
      yearly.set(year, left);
    }
    return left;
  };
  const ordered = [...lines].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));

  for (const line of ordered) {
    const quantity = Number(line.quantity);
    const price = Number(line.unit_price);
    const gross = money(quantity * price);
    const left = allowanceFor(contractYear(terms?.start_date, line.created_at));
    const done = (covered: number, note: string) => {
      const c = money(Math.min(covered, gross));
      result[line.id] = { gross, covered: c, billable: money(gross - c), note };
    };

    if (line.coverage_override === "billable") done(0, "Marked chargeable");
    else if (line.coverage_override === "covered") done(gross, "Marked covered");
    else if (!terms) done(0, "No contract");
    else if (line.line_type === "part") {
      if (!terms.spares_included) done(0, "Spares not included");
      else if (line.spare_part_id && excludedPartIds.has(line.spare_part_id)) done(0, "Part excluded from contract");
      else {
        const percent = terms.spares_coverage_percent ?? 100;
        const wanted = (gross * percent) / 100;
        const covered = Math.min(wanted, left.spares);
        left.spares -= covered;
        done(covered, covered < wanted ? "Yearly spares limit reached" : `${percent}% of spares covered`);
      }
    } else if (line.line_type === "labour") {
      if (terms.labour_included === false) done(0, "Labour not included");
      else {
        const hours = Math.min(quantity, left.hours);
        left.hours -= hours;
        done(hours * price, hours < quantity ? "Included labour hours used up" : "Labour covered");
      }
    } else if (line.line_type === "travel") {
      if (terms.travel_included !== true) done(0, "Travel not included");
      else {
        const radius = Number(terms.travel_radius_km) > 0 ? Number(terms.travel_radius_km) : Infinity;
        done(Math.min(quantity, radius) * price, quantity > radius ? `Covered up to ${radius} km` : "Travel covered");
      }
    } else if (line.line_type === "callout") {
      const perCall = terms.pricing_model === "Per Call" || terms.pricing_model === "Time & Material";
      done(perCall ? 0 : gross, perCall ? `Charged per call (${terms.pricing_model})` : "Call-outs covered");
    } else done(0, "Not a contract item");
  }
  return result;
}

export const formatRupees = (n: number) => `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
