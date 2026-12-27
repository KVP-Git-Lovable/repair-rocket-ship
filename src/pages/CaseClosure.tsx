import { useState } from "react";
import { CheckCircle, FileText, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import CloseCaseDialog from "@/components/field/CloseCaseDialog";
import ServiceReportDialog from "@/components/field/ServiceReportDialog";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

export default function CaseClosure() {
  const isMobile = useIsMobile();
  const [addOpen, setAddOpen] = useState(false);
  const [reportFor, setReportFor] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const { data: closures = [] } = useQuery({
    queryKey: ["case-closures"],
    queryFn: async () => {
      const { data, error } = await supabase.from("case_closures").select("*").order("closed_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filtered = closures.filter((c: any) => !search || (c.customer_name || "").toLowerCase().includes(search.toLowerCase()) || (c.ticket_number || "").toLowerCase().includes(search.toLowerCase()));
  const followUpCount = closures.filter((c: any) => c.follow_up_required && !c.follow_up_date).length;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div><h1 className="page-title">Case Closure</h1><p className="page-subtitle">Close service tickets with root cause and resolution details</p></div>
        <Button className="gap-2" size={isMobile ? "sm" : "default"} onClick={() => setAddOpen(true)}><Plus size={16} /> Close Case</Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Total Closed</div><div className="text-2xl font-bold text-foreground">{closures.length}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Pending Follow-ups</div><div className="text-2xl font-bold text-[hsl(var(--warning))]">{followUpCount}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Avg Labor Hours</div><div className="text-2xl font-bold text-foreground">{closures.length ? (closures.reduce((s: number, c: any) => s + Number(c.labor_hours || 0), 0) / closures.length).toFixed(1) : "—"}</div></div>
      </div>

      <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 mb-4 w-full sm:w-72">
        <Search size={14} className="text-muted-foreground" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search closures..." className="bg-transparent text-sm outline-none w-full placeholder:text-muted-foreground" />
      </div>

      <div className="bg-card rounded-lg border overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b bg-muted/50">
            <th className="text-left py-3 px-5 font-medium text-muted-foreground">Ticket</th>
            <th className="text-left py-3 px-5 font-medium text-muted-foreground">Customer</th>
            <th className="text-left py-3 px-5 font-medium text-muted-foreground">Type</th>
            <th className="text-left py-3 px-5 font-medium text-muted-foreground">Root Cause</th>
            <th className="text-left py-3 px-5 font-medium text-muted-foreground">Hours</th>
            <th className="text-left py-3 px-5 font-medium text-muted-foreground">Follow-up</th>
            <th className="text-left py-3 px-5 font-medium text-muted-foreground">Closed</th>
            <th className="text-left py-3 px-5 font-medium text-muted-foreground">Sign-off</th>
          </tr></thead>
          <tbody>
            {filtered.map((c: any) => (
              <tr key={c.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                <td className="py-3 px-5 font-mono text-primary text-xs">{c.ticket_number}</td>
                <td className="py-3 px-5 text-foreground">{c.customer_name}</td>
                <td className="py-3 px-5"><span className="status-badge status-resolved">{c.closure_type}</span></td>
                <td className="py-3 px-5 text-muted-foreground max-w-[200px] truncate">{c.root_cause || "—"}</td>
                <td className="py-3 px-5 text-muted-foreground">{c.labor_hours}h</td>
                <td className="py-3 px-5">{c.follow_up_required ? <span className="status-badge status-progress">Yes</span> : <span className="text-muted-foreground">—</span>}</td>
                <td className="py-3 px-5 text-muted-foreground text-xs">{format(new Date(c.closed_at), "MMM d, yyyy")}</td>
                <td className="py-2 px-5">
                  <div className="flex items-center gap-2 whitespace-nowrap">
                    <span className={`status-badge ${c.signature_data ? "status-resolved" : "status-open"}`}>{c.signature_data ? "Signed" : c.closed_remotely ? "Remote" : "Unsigned"}</span>
                    <Button variant="outline" size="sm" className="h-7 gap-1 text-xs" aria-label={`Service report for ${c.ticket_number}`} onClick={() => setReportFor(c.ticket_id)}>
                      <FileText size={12} /> Report
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filtered.length === 0 && (
        <div className="bg-card rounded-lg border p-12 text-center mt-4">
          <CheckCircle size={40} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">No case closures yet.</p>
        </div>
      )}

      {addOpen && <CloseCaseDialog onClose={() => setAddOpen(false)} onClosed={setReportFor} />}
      {reportFor && <ServiceReportDialog ticketId={reportFor} onClose={() => setReportFor(null)} />}
    </div>
  );
}
