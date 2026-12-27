import { Link } from "react-router-dom";
import { CalendarSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { jobParts, useDispatchSetup } from "@/hooks/useDispatch";
import { durationLabel } from "@/lib/dispatch";

type Props = {
  ticket: { id: string; status: string; work_type_id: string | null; engineer_name: string | null };
};

/** What the ticket's work type calls for, and whether the engineer's bag has the parts. */
export default function TicketWorkType({ ticket }: Props) {
  const { data: setup } = useDispatchSetup();
  const workType = setup?.workTypes.find((w) => w.id === ticket.work_type_id);
  const engineer = setup?.engineers.find((e) => e.name === ticket.engineer_name);
  const parts = jobParts(setup, workType, ticket.id);
  const held = (need: (typeof parts)[number]) =>
    setup!.bag
      .filter((b) => b.dispatcher_id === engineer?.id && (need.sku && b.sku ? b.sku === need.sku : b.part_name.trim().toLowerCase() === need.name.trim().toLowerCase()))
      .reduce((sum, b) => sum + b.quantity, 0);

  if (!setup) return null;

  return (
    <section aria-label="Work type" className="bg-card rounded-lg border p-3 text-xs flex flex-wrap items-center gap-x-4 gap-y-2">
      {workType ? (
        <>
          <span className="font-medium text-foreground">{workType.name}</span>
          <span className="text-muted-foreground">{durationLabel(workType.duration_mins)} · {workType.crew_size} engineer{workType.crew_size > 1 ? "s" : ""}</span>
          {workType.required_skills.map((s) => <span key={s} className="status-badge status-open text-[10px]">{s}</span>)}
        </>
      ) : (
        <span className="text-muted-foreground">No work type. Edit the ticket to pick one.</span>
      )}
      {parts.map((p) => (
            <span key={p.name} className="rounded bg-muted px-1.5 py-0.5 text-muted-foreground">
              {p.name} × {p.quantity}
              {engineer && (
                <span className={held(p) >= p.quantity ? "text-[hsl(var(--success))]" : "text-[hsl(var(--warning))]"}>
                  {" "}· {held(p)} in {engineer.name}'s bag
                </span>
              )}
            </span>
          ))}
      {ticket.status !== "Resolved" && (
        <Button asChild size="sm" variant="outline" className="ml-auto h-7 text-xs gap-1">
          <Link to={`/dispatch?job=${ticket.id}`}><CalendarSearch size={12} /> Get Candidates</Link>
        </Button>
      )}
    </section>
  );
}
