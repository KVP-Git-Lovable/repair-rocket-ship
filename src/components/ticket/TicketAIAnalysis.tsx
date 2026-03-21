import { useState } from "react";
import { Brain, Sparkles, RefreshCw, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";

interface Props {
  ticketId: string;
  compact?: boolean;
}

export default function TicketAIAnalysis({ ticketId, compact = false }: Props) {
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [pastCount, setPastCount] = useState(0);

  const generate = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-ticket-analysis", {
        body: { type: "ticket-analysis", ticketId },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setAnalysis(data.analysis);
      setPastCount(data.pastTicketCount || 0);
      setExpanded(true);
    } catch (e: any) {
      toast.error(e.message || "Failed to generate analysis");
    } finally {
      setLoading(false);
    }
  };

  // Get first ~2 lines for collapsed preview
  const previewText = analysis
    ? analysis.split("\n").filter(l => l.trim().length > 0).slice(0, 2).join("\n")
    : "";

  return (
    <div className="bg-card rounded-lg border p-5 mb-4">
      <div className="flex items-center justify-between border-b pb-2 mb-3">
        <h2 className="font-semibold text-sm text-foreground flex items-center gap-2">
          <Brain size={14} className="text-primary" /> AI Ticket Analysis
        </h2>
        <div className="flex items-center gap-2">
          {analysis && (
            <button onClick={() => setExpanded(!expanded)} className="text-muted-foreground hover:text-foreground flex items-center gap-1 text-xs">
              {expanded ? <><ChevronUp size={14} /> Collapse</> : <><ChevronDown size={14} /> Expand</>}
            </button>
          )}
          <Button variant="outline" size="sm" onClick={generate} disabled={loading} className="gap-1.5">
            {loading ? <RefreshCw size={14} className="animate-spin" /> : <Sparkles size={14} />}
            {loading ? "Analyzing..." : analysis ? "Refresh" : "Generate Analysis"}
          </Button>
        </div>
      </div>

      {!analysis && !loading && (
        <p className="text-sm text-muted-foreground text-center py-4">
          Click "Generate Analysis" to get AI-powered insights based on asset history and knowledge base.
        </p>
      )}

      {analysis && !expanded && (
        <div className="text-sm text-muted-foreground line-clamp-2 cursor-pointer" onClick={() => setExpanded(true)}>
          <ReactMarkdown>{previewText}</ReactMarkdown>
        </div>
      )}

      {analysis && expanded && (
        <div className="space-y-2">
          {pastCount > 0 && (
            <p className="text-xs text-muted-foreground">Based on {pastCount} past ticket(s) on this asset</p>
          )}
          <div className="prose prose-sm max-w-none text-foreground [&_h1]:text-base [&_h2]:text-sm [&_h3]:text-sm [&_p]:text-sm [&_li]:text-sm [&_strong]:text-foreground">
            <ReactMarkdown>{analysis}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}
