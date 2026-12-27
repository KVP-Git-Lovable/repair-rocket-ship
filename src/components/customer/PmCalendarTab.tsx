import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getMonth, parseISO } from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight, Edit, Eye, List, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { groupVisitsByAsset } from "@/lib/customerRecords";
import RelatedSection, { formatDate } from "./RelatedSection";
import PmVisitDialog, { type PmDialogState } from "./PmVisitDialog";

const statusClass: Record<string, string> = { Scheduled: "status-open", "In Progress": "status-progress", Completed: "status-resolved", Missed: "status-critical", Cancelled: "status-critical" };
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

interface Props {
  customer: { id: string; name: string };
  assets: Tables<"customer_assets">[];
}

export default function PmCalendarTab({ customer, assets }: Props) {
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [view, setView] = useState<"calendar" | "list">("calendar");
  const [dialog, setDialog] = useState<PmDialogState | null>(null);

  const query = useQuery({
    queryKey: ["pm-schedules", "customer", customer.id, year],
    queryFn: async () => {
      const { data, error } = await supabase.from("pm_schedules").select("*").eq("customer_id", customer.id)
        .gte("scheduled_date", `${year}-01-01`).lte("scheduled_date", `${year}-12-31`).order("scheduled_date").order("id");
      if (error) throw error;
      return data;
    },
  });
  const visits = query.data ?? [];
  const groups = groupVisitsByAsset(assets, visits);

  return (
    <>
      <RelatedSection
        title="PM Calendar by Asset"
        action={
          <>
            <div className="flex items-center">
              <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Previous year" onClick={() => setYear(year - 1)}><ChevronLeft size={16} /></Button>
              <span className="text-sm font-medium text-foreground w-11 text-center">{year}</span>
              <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Next year" onClick={() => setYear(year + 1)}><ChevronRight size={16} /></Button>
            </div>
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setView(view === "calendar" ? "list" : "calendar")}>
              {view === "calendar" ? <><List size={14} /> List</> : <><CalendarDays size={14} /> Calendar</>}
            </Button>
            <Button size="sm" className="gap-1.5" onClick={() => setDialog({ mode: "form" })}><Plus size={14} /> Schedule PM</Button>
          </>
        }
        query={query}
        isEmpty={view === "list" ? visits.length === 0 : groups.length === 0}
        emptyText={view === "list" ? `No PM visits in ${year}` : "No assets or PM visits yet"}
      >
        {view === "calendar" ? (
          <div className="divide-y">
            {groups.map((g) => (
              <div key={g.key} data-testid="pm-asset-row" className="px-4 py-3">
                <div className="flex items-center justify-between gap-2 mb-2">
                  {g.assetId ? (
                    <Link to={`/assets?asset=${g.assetId}`} target="_blank" className="text-sm font-medium text-primary hover:underline">{g.name}</Link>
                  ) : (
                    <span className="text-sm font-medium text-foreground">{g.name}</span>
                  )}
                  {g.assetId && (
                    <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" aria-label={`Add PM visit for ${g.name}`} onClick={() => setDialog({ mode: "form", assetId: g.assetId! })}>
                      <Plus size={12} /> Add
                    </Button>
                  )}
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-6 xl:grid-cols-12 gap-1">
                  {months.map((month, i) => (
                    <div key={month} className="rounded border bg-muted/30 p-1 min-h-[52px]">
                      <div className="text-[10px] text-muted-foreground text-center">{month}</div>
                      <div className="flex flex-wrap justify-center gap-0.5 mt-0.5">
                        {g.visits.filter((v) => getMonth(parseISO(v.scheduled_date)) === i).map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            title={`${formatDate(v.scheduled_date)} · ${v.pm_type} · ${v.status}`}
                            aria-label={`PM visit ${formatDate(v.scheduled_date)}, ${g.name}, ${v.status}`}
                            onClick={() => setDialog({ mode: "view", visit: v })}
                            className={`status-badge text-[10px] px-1.5 cursor-pointer hover:ring-1 ring-ring ${statusClass[v.status] ?? "status-open"}`}
                          >
                            {parseISO(v.scheduled_date).getDate()}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <div className="px-4 py-2 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
              Select a date to view or edit the visit.
              {Object.entries(statusClass).map(([status, cls]) => <span key={status} className={`status-badge text-[10px] ${cls}`}>{status}</span>)}
            </div>
          </div>
        ) : (
          <div className="divide-y">
            {groups.filter((g) => g.visits.length > 0).map((g) => (
              <div key={g.key}>
                <div className="px-4 py-2 bg-muted/40 text-xs font-semibold text-foreground">{g.name}</div>
                {g.visits.map((v) => (
                  <div key={v.id} data-testid="pm-visit-row" className="px-4 py-2 flex flex-wrap items-center gap-3">
                    <div className="flex-1 min-w-[200px] text-sm text-foreground">
                      {formatDate(v.scheduled_date)} <span className="text-xs text-muted-foreground">· {v.pm_type} · {v.dispatcher_name || "Unassigned"}</span>
                    </div>
                    <span className={`status-badge text-[10px] ${statusClass[v.status] ?? "status-open"}`}>{v.status}</span>
                    <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => setDialog({ mode: "view", visit: v })}><Eye size={12} /> View</Button>
                    <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => setDialog({ mode: "form", visit: v })}><Edit size={12} /> Edit</Button>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </RelatedSection>

      {dialog && <PmVisitDialog key={`${dialog.mode}-${dialog.visit?.id ?? dialog.assetId ?? "new"}`} customer={customer} assets={assets} state={dialog} onChange={setDialog} />}
    </>
  );
}
