import { useState } from "react";
import { Users, Star, Wrench, MapPin, Ticket, Award, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

interface Props {
  assetName?: string;
  assetCategory?: string;
  onSelect: (engineerName: string) => void;
}

export default function EngineerRecommendation({ assetName, assetCategory, onSelect }: Props) {
  const [expanded, setExpanded] = useState(false);

  const { data: engineers = [] } = useQuery({
    queryKey: ["dispatchers-recommendation"],
    queryFn: async () => {
      const { data, error } = await supabase.from("dispatchers").select("id, name, status, role, location, competency_score, competency_level, skills").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: availability = [] } = useQuery({
    queryKey: ["engineer-availability-today"],
    queryFn: async () => {
      const today = format(new Date(), "yyyy-MM-dd");
      const { data, error } = await supabase.from("engineer_availability").select("*").eq("date", today);
      if (error) throw error;
      return data;
    },
  });

  const { data: openTickets = [] } = useQuery({
    queryKey: ["open-tickets-for-rec"],
    queryFn: async () => {
      const { data, error } = await supabase.from("tickets").select("engineer_name").in("status", ["Open", "In Progress"]);
      if (error) throw error;
      return data;
    },
  });

  const { data: engineerSkills = [] } = useQuery({
    queryKey: ["all-engineer-skills"],
    queryFn: async () => {
      const { data, error } = await supabase.from("engineer_skills").select("dispatcher_id, skill_name, proficiency_level");
      if (error) throw error;
      return data;
    },
  });

  // Calculate recommendation scores
  const scored = engineers.map((eng: any) => {
    const av = availability.find((a: any) => a.dispatcher_id === eng.id);
    const isAvailable = !av || (av as any).status === "Available";
    const ticketCount = openTickets.filter((t: any) => t.engineer_name === eng.name).length;
    const skills = engineerSkills.filter((s: any) => s.dispatcher_id === eng.id);

    // Skill match score
    let skillMatch = 0;
    if (assetCategory || assetName) {
      const searchTerms = [assetCategory, assetName].filter(Boolean).map(s => s!.toLowerCase());
      skills.forEach((s: any) => {
        if (searchTerms.some(term => s.skill_name.toLowerCase().includes(term))) {
          skillMatch += s.proficiency_level * 20;
        }
      });
      // Also check dispatcher skills array
      (eng.skills || []).forEach((s: string) => {
        if (searchTerms.some(term => s.toLowerCase().includes(term))) {
          skillMatch += 20;
        }
      });
    }
    skillMatch = Math.min(100, skillMatch);

    // Combined score
    const availabilityScore = isAvailable ? 30 : 0;
    const workloadScore = Math.max(0, 20 - ticketCount * 5);
    const competencyScore = (Number(eng.competency_score) || 0) * 0.3;
    const totalScore = Math.round(availabilityScore + workloadScore + competencyScore + skillMatch * 0.2);

    return { ...eng, isAvailable, ticketCount, skillMatch, totalScore };
  }).sort((a, b) => b.totalScore - a.totalScore);

  if (!expanded) {
    return (
      <Button variant="outline" size="sm" onClick={() => setExpanded(true)} className="gap-1.5 w-full mt-2">
        <Users size={14} /> View Recommendations <ChevronDown size={14} />
      </Button>
    );
  }

  return (
    <div className="mt-2 bg-muted/30 rounded-lg border p-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-foreground flex items-center gap-1"><Award size={12} /> Recommended Engineers</span>
        <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => setExpanded(false)}><ChevronUp size={14} /></Button>
      </div>
      <div className="space-y-1.5 max-h-48 overflow-y-auto">
        {scored.slice(0, 8).map((eng) => (
          <div
            key={eng.id}
            className="flex items-center gap-2 p-2 rounded-md hover:bg-card cursor-pointer transition-colors border border-transparent hover:border-border"
            onClick={() => { onSelect(eng.name); setExpanded(false); }}
          >
            <div className={`w-2 h-2 rounded-full shrink-0 ${eng.isAvailable ? "bg-[hsl(var(--success))]" : "bg-muted-foreground"}`} />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-foreground">{eng.name}</div>
              <div className="text-[10px] text-muted-foreground flex gap-2">
                <span>{eng.competency_level || "—"} ({eng.competency_score || 0}%)</span>
                <span>· {eng.ticketCount} open</span>
                {eng.skillMatch > 0 && <span className="text-primary">· Skill match {eng.skillMatch}%</span>}
              </div>
            </div>
            <span className="text-xs font-bold text-primary shrink-0">{eng.totalScore}pts</span>
          </div>
        ))}
      </div>
    </div>
  );
}
