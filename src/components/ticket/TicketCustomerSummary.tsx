import { useState } from "react";
import { Users, Sparkles, RefreshCw, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";

interface Props {
  ticketId: string;
  customerName: string;
  compact?: boolean;
}

export default function TicketCustomerSummary({ ticketId, customerName, compact = false }: Props) {
  const [summary, setSummary] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [stats, setStats] = useState<any>(null);

  const generate = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-ticket-analysis", {
        body: { type: "customer-summary", ticketId },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setSummary(data.summary);
      setStats(data.stats);
      setExpanded(true);
    } catch (e: any) {
      toast.error(e.message || "Failed to generate summary");
    } finally {
      setLoading(false);
    }
  };

  const previewText = summary
    ? summary.split("\n").filter(l => l.trim().length > 0).slice(0, 2).join("\n")
    : "";

  return (
    <div className="bg-card rounded-lg border p-5 mb-4">
      <div className="flex items-center justify-between border-b pb-2 mb-3">
        <h2 className="font-semibold text-sm text-foreground flex items-center gap-2">
          <Users size={14} className="text-primary" /> AI Customer 360° — {customerName}
        </h2>
        <div className="flex items-center gap-2">
          {summary && (
            <button onClick={() => setExpanded(!expanded)} className="text-muted-foreground hover:text-foreground flex items-center gap-1 text-xs">
              {expanded ? <><ChevronUp size={14} /> Collapse</> : <><ChevronDown size={14} /> Expand</>}
            </button>
          )}
          <Button variant="outline" size="sm" onClick={generate} disabled={loading} className="gap-1.5">
            {loading ? <RefreshCw size={14} className="animate-spin" /> : <Sparkles size={14} />}
            {loading ? "Summarizing..." : summary ? "Refresh" : "Generate Summary"}
          </Button>
        </div>
      </div>

      {!summary && !loading && (
        <p className="text-sm text-muted-foreground text-center py-4">
          Click "Generate Summary" to get a 360° AI briefing on this customer.
        </p>
      )}

      {summary && !expanded && (
        <div className="text-sm text-muted-foreground line-clamp-2 cursor-pointer" onClick={() => setExpanded(true)}>
          <ReactMarkdown>{previewText}</ReactMarkdown>
        </div>
      )}

      {summary && expanded && (
        <div className="space-y-3">
          {stats && (
            <div className="flex flex-wrap gap-3 text-xs">
              <span className="bg-muted px-2 py-1 rounded">{stats.totalTickets} Total Tickets</span>
              <span className="bg-destructive/10 text-destructive px-2 py-1 rounded">{stats.openTickets} Open</span>
              <span className="bg-muted px-2 py-1 rounded">{stats.assets} Assets</span>
              {stats.escalations > 0 && <span className="bg-destructive/10 text-destructive px-2 py-1 rounded">{stats.escalations} Escalations</span>}
            </div>
          )}
          <div className="prose prose-sm max-w-none text-foreground [&_h1]:text-base [&_h2]:text-sm [&_h3]:text-sm [&_p]:text-sm [&_li]:text-sm [&_strong]:text-foreground">
            <ReactMarkdown>{summary}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}
