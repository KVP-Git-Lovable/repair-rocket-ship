import { useState } from "react";
import { Users, Award, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { coverageLabel } from "@/components/dispatch/CandidatesDialog";
import { jobParts, useDispatchDay, useDispatchSetup } from "@/hooks/useDispatch";
import { findTerritory, rankCandidates } from "@/lib/dispatch";

interface Props {
  assetCategory?: string | null;
  workTypeId?: string | null;
  ticketId?: string;
  location?: string | null;
  customerCity?: string | null;
  /** Visit day; today when the ticket has none. */
  date?: string | null;
  onSelect: (engineerName: string) => void;
}

export default function EngineerRecommendation({ assetCategory, workTypeId, ticketId, location, customerCity, date, onSelect }: Props) {
  const [expanded, setExpanded] = useState(false);
  const on = date || format(new Date(), "yyyy-MM-dd");
  const { data: setup } = useDispatchSetup(expanded);
  const { data: day } = useDispatchDay(on, expanded);

  if (!expanded) {
    return (
      <Button variant="outline" size="sm" onClick={() => setExpanded(true)} className="gap-1.5 w-full mt-2">
        <Users size={14} /> View Recommendations <ChevronDown size={14} />
      </Button>
    );
  }

  const workType = setup?.workTypes.find((w) => w.id === workTypeId);
  const ranked =
    setup && day
      ? rankCandidates({
          engineers: setup.engineers,
          skills: setup.skills,
          visits: day.visits,
          absences: day.absences,
          members: setup.members,
          territoryId: findTerritory(setup.territories, location, customerCity)?.id ?? null,
          date: on,
          startMin: null,
          durationMin: workType?.duration_mins ?? 60,
          requiredSkills: workType?.required_skills ?? [],
          assetCategory,
          parts: jobParts(setup, workType, ticketId),
          bag: setup.bag,
        })
      : [];

  return (
    <div className="mt-2 bg-muted/30 rounded-lg border p-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-foreground flex items-center gap-1"><Award size={12} /> Recommended Engineers for {format(new Date(`${on}T00:00:00`), "d MMM")}</span>
        <Button variant="ghost" size="sm" className="h-6 text-xs" aria-label="Hide recommendations" onClick={() => setExpanded(false)}><ChevronUp size={14} /></Button>
      </div>
      <div className="space-y-1.5 max-h-48 overflow-y-auto">
        {!ranked.length && <p className="text-xs text-muted-foreground">Finding engineers...</p>}
        {ranked.map((c) => (
          <button
            type="button"
            key={c.engineer.id}
            disabled={!c.eligible}
            className="w-full text-left flex items-center gap-2 p-2 rounded-md hover:bg-card transition-colors border border-transparent hover:border-border disabled:opacity-50"
            onClick={() => { onSelect(c.engineer.name); setExpanded(false); }}
          >
            <span className="flex-1 min-w-0">
              <span className="block text-xs font-medium text-foreground">{c.engineer.name}</span>
              <span className="block text-[10px] text-muted-foreground">
                {[c.blockedBy, coverageLabel[c.coverage], `${c.jobsThatDay} visit${c.jobsThatDay === 1 ? "" : "s"}`, c.matchedSkills.join(", "), ...c.warnings.filter((w) => w !== "Outside this territory")].filter(Boolean).join(" · ")}
              </span>
            </span>
            <span className="text-xs font-bold text-primary shrink-0">{c.score}pts</span>
          </button>
        ))}
      </div>
    </div>
  );
}
