import { Link } from "react-router-dom";
import type { UseQueryResult } from "@tanstack/react-query";
import { Eye, Edit, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import CreateTicketDialog from "@/components/CreateTicketDialog";
import type { Tables } from "@/integrations/supabase/types";
import RelatedSection, { formatDate } from "./RelatedSection";

export type CustomerTicket = Pick<Tables<"tickets">, "id" | "ticket_number" | "issue" | "status" | "priority" | "asset_name" | "engineer_name" | "created_at">;

const priorityClass: Record<string, string> = { Critical: "status-critical", High: "status-critical", Medium: "status-progress", Low: "status-open" };
const statusClass: Record<string, string> = { Open: "status-open", "In Progress": "status-progress", Escalated: "status-critical", Resolved: "status-resolved" };

interface Props {
  customerId: string;
  query: UseQueryResult<{ rows: CustomerTicket[]; total: number }>;
  onShowMore: () => void;
}

export default function TicketsTab({ customerId, query, onShowMore }: Props) {
  const tickets = query.data?.rows ?? [];
  const total = query.data?.total ?? 0;
  const returnTo = encodeURIComponent(`/customers/${customerId}?tab=tickets`);

  return (
    <RelatedSection
      title="Service Tickets"
      action={<CreateTicketDialog customerId={customerId} />}
      query={query}
      isEmpty={tickets.length === 0}
      emptyText="No tickets for this customer"
    >
      <div className="divide-y">
        {tickets.map((t) => (
          <div key={t.id} data-testid="ticket-row" className="px-4 py-3 flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[220px]">
              <div className="flex flex-wrap items-center gap-2">
                <Link to={`/tickets/${t.id}`} target="_blank" className="font-mono text-sm font-medium text-primary hover:underline inline-flex items-center gap-1">{t.ticket_number} <ExternalLink size={11} /></Link>
                <span className={`status-badge text-[10px] ${priorityClass[t.priority] ?? ""}`}>{t.priority}</span>
                <span className={`status-badge text-[10px] ${statusClass[t.status] ?? ""}`}>{t.status}</span>
              </div>
              <div className="text-sm text-foreground mt-0.5">{t.issue}</div>
              <div className="text-xs text-muted-foreground">{[t.asset_name, t.engineer_name || "Unassigned", formatDate(t.created_at)].filter(Boolean).join(" · ")}</div>
            </div>
            <Button asChild variant="outline" size="sm" className="h-7 text-xs gap-1">
              <Link to={`/tickets/${t.id}`} target="_blank"><Eye size={12} /> View</Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="h-7 text-xs gap-1">
              <Link to={`/tickets/${t.id}?edit=1&returnTo=${returnTo}`}><Edit size={12} /> Edit</Link>
            </Button>
          </div>
        ))}
        {total > tickets.length && (
          <div className="px-4 py-3 text-center">
            <Button variant="ghost" size="sm" onClick={onShowMore}>Show more ({tickets.length} of {total})</Button>
          </div>
        )}
      </div>
    </RelatedSection>
  );
}
