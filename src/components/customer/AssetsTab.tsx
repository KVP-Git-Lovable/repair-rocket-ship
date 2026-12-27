import { useState } from "react";
import { Link } from "react-router-dom";
import type { UseQueryResult } from "@tanstack/react-query";
import { Eye, Edit, Plus, ExternalLink, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import AssetFormDialog from "@/components/asset/AssetFormDialog";
import { linkedContractsForAsset } from "@/lib/customerRecords";
import type { Tables } from "@/integrations/supabase/types";
import RelatedSection, { formatDate } from "./RelatedSection";
import type { CustomerContract } from "./ContractsTab";

const statusClass: Record<string, string> = { Operational: "status-resolved", "Needs Repair": "status-critical", "Under Maintenance": "status-progress", Decommissioned: "status-open" };

interface Props {
  customer: { id: string; address: string | null };
  query: UseQueryResult<Tables<"customer_assets">[]>;
  contracts: CustomerContract[];
  covered: { contract_id: string; customer_asset_id: string | null; asset_name: string }[];
}

export default function AssetsTab({ customer, query, contracts, covered }: Props) {
  const assets = query.data ?? [];
  const [dialog, setDialog] = useState<{ asset?: Tables<"customer_assets"> } | null>(null);

  return (
    <>
    <RelatedSection
      title="Assets and Linked Contracts"
      action={<Button size="sm" onClick={() => setDialog({})} className="gap-1.5"><Plus size={14} /> Add Asset</Button>}
      query={query}
      isEmpty={assets.length === 0}
      emptyText="No assets registered for this customer"
    >
      <div className="divide-y">
        {assets.map((a) => {
          const linked = linkedContractsForAsset(a, contracts, covered);
          return (
            <div key={a.id} data-testid="asset-row" className="px-4 py-3 flex flex-wrap items-start gap-3">
              <div className="flex-1 min-w-[220px]">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/assets?asset=${a.id}`} target="_blank" className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1">{a.asset_name} <ExternalLink size={11} /></Link>
                  <span className={`status-badge text-[10px] ${statusClass[a.status] ?? "status-open"}`}>{a.status}</span>
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {[a.category, a.model, a.serial_number, a.site_address].filter(Boolean).join(" · ")} · Warranty to {formatDate(a.warranty_expiry)}
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs">
                  <FileText size={12} className="text-muted-foreground" />
                  {linked.length === 0 ? (
                    <span className="text-muted-foreground">No linked contract</span>
                  ) : linked.map((c) => (
                    <Link key={c.id} to={`/service-contracts/${c.id}`} target="_blank" className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 hover:bg-muted">
                      <span className="font-mono text-primary">{c.contract_number}</span>
                      <span className="text-muted-foreground">{c.status}</span>
                    </Link>
                  ))}
                </div>
              </div>
              <Button asChild variant="outline" size="sm" className="h-7 text-xs gap-1">
                <Link to={`/assets?asset=${a.id}`} target="_blank"><Eye size={12} /> View</Link>
              </Button>
              <Button variant="outline" size="sm" onClick={() => setDialog({ asset: a })} className="h-7 text-xs gap-1"><Edit size={12} /> Edit</Button>
            </div>
          );
        })}
      </div>
    </RelatedSection>

      <AssetFormDialog open={!!dialog} onOpenChange={(open) => !open && setDialog(null)} asset={dialog?.asset} customer={customer} />
    </>
  );
}
