import { ExternalLink, Shield } from "lucide-react";
import { format } from "date-fns";
import type { Tables } from "@/integrations/supabase/types";
import { useTicketContract } from "@/hooks/useTicketContract";
import { parseWindow, isWorkingNow, resolutionState, responseState } from "@/lib/sla";
import { formatRupees } from "@/lib/billing";
import { SlaPill, useNow } from "@/components/ticket/SlaBadge";

const when = (iso: string) => format(new Date(iso), "EEE d MMM, h:mm a");

/** Deadlines and what the customer's contract covers, shown at the top of a ticket. */
export default function TicketEntitlement({ ticket }: { ticket: Tables<"tickets"> }) {
  const now = useNow();
  const { data: contract } = useTicketContract(ticket.contract_id);
  const response = responseState(ticket, now);
  const resolution = resolutionState(ticket, now);
  const window = ticket.sla_working_hours ? parseWindow(ticket.sla_working_hours, ticket.sla_working_days) : null;
  const roundTheClock = window && window.startMin === 0 && window.endMin === 1440 && window.days.length === 7;

  const coverage = contract
    ? [
        contract.labour_included === false
          ? "Labour chargeable"
          : `Labour covered${contract.labour_hours_included ? ` (up to ${contract.labour_hours_included} h)` : ""}`,
        contract.travel_included === true
          ? `Travel covered${contract.travel_radius_km ? ` (up to ${contract.travel_radius_km} km)` : ""}`
          : "Travel chargeable",
        contract.spares_included
          ? `Spares ${contract.spares_coverage_percent ?? 100}% covered${Number(contract.spares_max_value) > 0 ? ` (up to ${formatRupees(Number(contract.spares_max_value))})` : ""}`
          : "Spares chargeable",
        contract.pricing_model === "Per Call" || contract.pricing_model === "Time & Material"
          ? "Call-outs charged"
          : "Call-outs covered",
      ]
    : [];

  return (
    <section aria-label="SLA and coverage" className="bg-card rounded-lg border p-3 text-xs space-y-2">
      <div className="flex items-center gap-x-5 gap-y-2 flex-wrap">
        <span className="flex items-center gap-1.5 font-medium text-foreground">
          <Shield size={13} className="text-primary" />
          {ticket.contract_id ? (
            <a href={`/service-contracts/${ticket.contract_id}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
              {contract?.contract_number || "Contract"} <ExternalLink size={10} />
            </a>
          ) : (
            "No contract covers this ticket"
          )}
          {contract && <span className="text-muted-foreground font-normal">{contract.contract_type} · {contract.coverage_type}</span>}
        </span>
        {ticket.response_due_at && (
          <span className="flex items-center gap-1.5">
            <span className="text-muted-foreground">Respond by {when(ticket.response_due_at)}</span>
            <SlaPill state={response} />
          </span>
        )}
        {ticket.resolution_due_at ? (
          <span className="flex items-center gap-1.5">
            <span className="text-muted-foreground">Fix by {when(ticket.resolution_due_at)}</span>
            <SlaPill state={resolution} />
          </span>
        ) : (
          <span className="text-muted-foreground">No deadline</span>
        )}
      </div>
      <div className="flex items-center gap-2 flex-wrap text-muted-foreground">
        {coverage.map((c) => (
          <span key={c} className="rounded bg-muted px-1.5 py-0.5">{c}</span>
        ))}
        <span>
          {ticket.sla_source === "pm" && "Planned visit: due by the end of the scheduled day."}
          {window && !roundTheClock && `Timers count ${ticket.sla_working_days}, ${ticket.sla_working_hours}${isWorkingNow(now, window) ? "." : " (paused now)."}`}
          {roundTheClock && "Timers count around the clock."}
          {ticket.sla_source === "manual" && "Deadline from the SLA hours typed on the ticket."}
        </span>
      </div>
    </section>
  );
}
