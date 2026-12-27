import { Link } from "react-router-dom";
import type { UseQueryResult } from "@tanstack/react-query";
import { Eye, Edit, Plus, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Tables } from "@/integrations/supabase/types";
import RelatedSection, { formatDate } from "./RelatedSection";

export type CustomerContract = Pick<Tables<"contracts">, "id" | "contract_number" | "contract_type" | "coverage_type" | "start_date" | "end_date" | "value" | "status">;

const statusClass: Record<string, string> = { Active: "status-resolved", Expired: "status-critical", "Pending Renewal": "status-progress", Draft: "status-open", Suspended: "status-critical", Cancelled: "status-critical" };

export default function ContractsTab({ customerId, query }: { customerId: string; query: UseQueryResult<CustomerContract[]> }) {
  const contracts = query.data ?? [];
  const returnTo = encodeURIComponent(`/customers/${customerId}?tab=contracts`);

  return (
    <RelatedSection
      title="Service Contracts"
      action={
        <Button asChild size="sm" className="gap-1.5">
          <Link to={`/service-contracts/new?customer=${customerId}&returnTo=${returnTo}`}><Plus size={14} /> Add Contract</Link>
        </Button>
      }
      query={query}
      isEmpty={contracts.length === 0}
      emptyText="No service contracts yet"
    >
      <div className="divide-y">
        {contracts.map((c) => (
          <div key={c.id} data-testid="contract-row" className="px-4 py-3 flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[220px]">
              <div className="flex flex-wrap items-center gap-2">
                <Link to={`/service-contracts/${c.id}`} target="_blank" className="font-mono text-sm font-medium text-primary hover:underline inline-flex items-center gap-1">{c.contract_number} <ExternalLink size={11} /></Link>
                <span className={`status-badge text-[10px] ${statusClass[c.status] ?? "status-open"}`}>{c.status}</span>
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                {c.contract_type}{c.coverage_type && ` · ${c.coverage_type}`} · {formatDate(c.start_date)} to {formatDate(c.end_date)} · ₹{Number(c.value ?? 0).toLocaleString("en-IN")} a year
              </div>
            </div>
            <Button asChild variant="outline" size="sm" className="h-7 text-xs gap-1">
              <Link to={`/service-contracts/${c.id}`} target="_blank"><Eye size={12} /> View</Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="h-7 text-xs gap-1">
              <Link to={`/service-contracts/${c.id}?edit=1&returnTo=${returnTo}`}><Edit size={12} /> Edit</Link>
            </Button>
          </div>
        ))}
      </div>
    </RelatedSection>
  );
}
