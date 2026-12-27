import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { CalendarSearch, CheckCircle, FileText, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import CloseCaseDialog from "@/components/field/CloseCaseDialog";
import RemoteFixDialog from "@/components/field/RemoteFixDialog";
import ServiceReportDialog from "@/components/field/ServiceReportDialog";
import { useFieldRules, useRemoteFixPending } from "@/hooks/useFieldRules";
import { supabase } from "@/integrations/supabase/client";
import { openRemoteCall, recommendedParts } from "@/lib/remoteFix";
import { isActiveVisit } from "@/lib/dispatch";

type Ticket = { id: string; ticket_number: string; customer_name: string; issue: string; status: string };

/** The ticket's field journey in its header: remote fix, then site visit, then sign-off. */
export default function TicketFieldSteps({ ticket }: { ticket: Ticket }) {
  const [params, setParams] = useSearchParams();
  const [closing, setClosing] = useState(false);
  const [reporting, setReporting] = useState(false);
  const remoteOpen = params.get("remote") === "1";
  const setRemoteOpen = (open: boolean) =>
    setParams((prev) => { if (open) prev.set("remote", "1"); else prev.delete("remote"); return prev; }, { replace: true });

  const { requireRemoteFix } = useFieldRules();
  const blocked = useRemoteFixPending(ticket.id);

  const { data: calls = [] } = useQuery({
    queryKey: ["ticket-remote-fix", ticket.id, "status"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("escalations")
        .select("triage_outcome, video_call_completed, status, recommended_parts")
        .eq("ticket_id", ticket.id)
        .not("video_call_scheduled_at", "is", null)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: visits = [] } = useQuery({
    queryKey: ["ticket-appointments", ticket.id, "steps"],
    queryFn: async () => {
      const { data, error } = await supabase.from("appointments").select("appointment_date, status").eq("ticket_id", ticket.id).order("appointment_date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: closed } = useQuery({
    queryKey: ["ticket-closure", ticket.id],
    queryFn: async () => {
      const { count, error } = await supabase.from("case_closures").select("id", { count: "exact", head: true }).eq("ticket_id", ticket.id);
      if (error) throw error;
      return !!count;
    },
  });

  const resolved = ticket.status === "Resolved";
  const inCall = calls.some(openRemoteCall);
  const last = calls.find((c) => c.triage_outcome);
  const partsNeeded = last?.triage_outcome === "Needs site visit" ? recommendedParts(last.recommended_parts) : [];
  const remote = inCall ? "Call in progress" : last?.triage_outcome ?? "Not tried yet";
  const visit = visits.find((v) => isActiveVisit(v.status));
  const step = "flex min-w-0 flex-1 basis-56 flex-wrap items-center justify-between gap-2 rounded-md border p-2";

  return (
    <div role="group" aria-label="Field service steps" className="mt-3 flex flex-wrap gap-2 text-xs">
      <div className={step}>
        <div className="min-w-0">
          <p className="font-semibold text-foreground">1. Remote fix</p>
          <p className="text-muted-foreground">
            {remote}
            {partsNeeded.length > 0 && ` · bring ${partsNeeded.map((p) => `${p.name} × ${p.quantity}`).join(", ")}`}
          </p>
        </div>
        {(!resolved || inCall || last) && (
          <Button size="sm" variant={!resolved && (!last || inCall) ? "default" : "outline"} className="h-7 gap-1 text-xs" onClick={() => setRemoteOpen(true)}>
            <Video size={12} /> {inCall ? "Log outcome" : resolved ? "View" : "Attempt Remote Fix"}
          </Button>
        )}
      </div>

      <div className={step}>
        <div className="min-w-0">
          <p className="font-semibold text-foreground">2. Site visit</p>
          <p className="text-muted-foreground">
            {visit ? `${visit.status} · ${format(parseISO(visit.appointment_date), "d MMM")}` : resolved ? "None" : blocked ? "Try a remote fix first" : "Not booked"}
            {!visit && !resolved && !blocked && !requireRemoteFix && !last && " · try a remote fix first"}
          </p>
        </div>
        {!resolved && !visit && (
          blocked ? (
            <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" disabled><CalendarSearch size={12} /> Find engineer</Button>
          ) : (
            <Button asChild size="sm" variant="outline" className="h-7 gap-1 text-xs">
              <Link to={`/dispatch?job=${ticket.id}`}><CalendarSearch size={12} /> Find engineer</Link>
            </Button>
          )
        )}
      </div>

      <div className={step}>
        <div className="min-w-0">
          <p className="font-semibold text-foreground">3. Sign-off</p>
          <p className="text-muted-foreground">{closed ? "Case closed" : "Case not closed"}</p>
        </div>
        {closed === true && (
          <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => setReporting(true)}><FileText size={12} /> Service Report</Button>
        )}
        {closed === false && (
          <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => setClosing(true)}><CheckCircle size={12} /> Close Case</Button>
        )}
      </div>

      {remoteOpen && <RemoteFixDialog ticket={ticket} onClose={() => setRemoteOpen(false)} />}
      {closing && <CloseCaseDialog ticket={ticket} onClose={() => setClosing(false)} onClosed={() => setReporting(true)} />}
      {reporting && <ServiceReportDialog ticketId={ticket.id} onClose={() => setReporting(false)} />}
    </div>
  );
}
