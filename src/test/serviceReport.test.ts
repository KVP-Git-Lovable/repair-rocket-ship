import { describe, expect, it, vi } from "vitest";
import { reportPartRows } from "@/lib/serviceReport";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

describe("parts on the service report", () => {
  it("shows every part used on the ticket once, whether it came from a bag or was typed as a charge", () => {
    const rows = reportPartRows(
      [{ part_name: "Capacitor", quantity_used: 1 }, { part_name: "capacitor", quantity_used: 2 }],
      [
        // the charge the bag usage created: already counted
        { line_type: "part", description: "Capacitor", quantity: 1, bag_usage_id: "u1" },
        { line_type: "part", description: "Drain pipe", quantity: 2, bag_usage_id: null },
        { line_type: "labour", description: "Labour", quantity: 3, bag_usage_id: null },
      ],
    );
    expect(rows).toEqual([{ name: "Capacitor", quantity: 3 }, { name: "Drain pipe", quantity: 2 }]);
  });
});
