import { useState } from "react";
import { Video, Plus, Search, ExternalLink, Calendar, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { format } from "date-fns";
import { Link } from "react-router-dom";
import { isWebLink, openRemoteCall } from "@/lib/remoteFix";

const callStatuses = ["Scheduled", "In Progress", "Completed", "Cancelled"];
const statusColor: Record<string, string> = {
  Scheduled: "bg-primary/15 text-primary",
  "In Progress": "bg-[hsl(var(--warning))]/15 text-[hsl(var(--warning))]",
  Completed: "bg-[hsl(var(--success))]/15 text-[hsl(var(--success))]",
  Cancelled: "bg-muted text-muted-foreground",
};

export default function ExpertVideoCall() {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [form, setForm] = useState({
    ticket_id: "",
    engineer_id: "",
    expert_name: "",
    scheduled_at: "",
    meeting_link: "",
    topic: "",
    notes: "",
  });

  // Reuse escalations table to store video call sessions (records with video_call_scheduled_at).
  const { data: calls = [] } = useQuery({
    queryKey: ["video-calls"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("escalations")
        .select("*")
        .not("video_call_scheduled_at", "is", null)
        .order("video_call_scheduled_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: tickets = [] } = useQuery({
    queryKey: ["tickets-for-video-call"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tickets")
        .select("id, ticket_number, customer_name, engineer_name, engineer_id")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });

  const { data: engineers = [] } = useQuery({
    queryKey: ["engineers-for-video-call"],
    queryFn: async () => {
      const { data, error } = await supabase.from("dispatchers").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const scheduleCall = useMutation({
    mutationFn: async () => {
      const ticket = tickets.find((t: any) => t.id === form.ticket_id);
      const engineer = engineers.find((e: any) => e.id === form.engineer_id);
      const { error } = await supabase.from("escalations").insert({
        ticket_id: form.ticket_id,
        ticket_number: ticket?.ticket_number,
        customer_name: ticket?.customer_name || "Unknown",
        escalation_level: "L2",
        reason: form.topic || "Expert video consultation",
        description: `Video consultation${engineer ? ` with engineer ${engineer.name}` : ""}${form.notes ? `\n\n${form.notes}` : ""}`,
        escalated_to: form.expert_name || null,
        escalated_by: user?.id,
        video_call_scheduled_at: form.scheduled_at || null,
        video_call_url: form.meeting_link.trim() || null,
        status: "Open",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["video-calls"] });
      setAddOpen(false);
      setForm({ ticket_id: "", engineer_id: "", expert_name: "", scheduled_at: "", meeting_link: "", topic: "", notes: "" });
      toast.success("Video call scheduled");
    },
    onError: (e) => toast.error(e.message),
  });

  const deriveStatus = (c: any): string => {
    if (c.video_call_completed) return "Completed";
    if (c.status === "Cancelled" || c.status === "Closed") return "Cancelled";
    if (c.video_call_scheduled_at && new Date(c.video_call_scheduled_at) < new Date()) return "In Progress";
    return "Scheduled";
  };

  const filtered = calls.filter((c: any) => {
    const matchSearch =
      !search ||
      (c.customer_name || "").toLowerCase().includes(search.toLowerCase()) ||
      (c.ticket_number || "").toLowerCase().includes(search.toLowerCase()) ||
      (c.escalated_to || "").toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === "All" || deriveStatus(c) === filterStatus;
    return matchSearch && matchStatus;
  });

  const upcoming = calls.filter((c: any) => !c.video_call_completed && c.video_call_scheduled_at && new Date(c.video_call_scheduled_at) > new Date()).length;
  const completed = calls.filter((c: any) => c.video_call_completed).length;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div>
          <h1 className="page-title">Expert Video Call</h1>
          <p className="page-subtitle">Schedule and manage video consultations with experts</p>
        </div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" size={isMobile ? "sm" : "default"}>
              <Plus size={16} /> Schedule Call
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Schedule Expert Video Call</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 pt-2">
              <div className="space-y-1.5">
                <Label>Service Ticket *</Label>
                <Select value={form.ticket_id} onValueChange={(v) => {
                  const t = tickets.find((x: any) => x.id === v);
                  setForm({ ...form, ticket_id: v, engineer_id: t?.engineer_id || form.engineer_id });
                }}>
                  <SelectTrigger><SelectValue placeholder="Select ticket" /></SelectTrigger>
                  <SelectContent>
                    {tickets.map((t: any) => (
                      <SelectItem key={t.id} value={t.id}>{t.ticket_number} — {t.customer_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Service Engineer</Label>
                  <Select value={form.engineer_id} onValueChange={(v) => setForm({ ...form, engineer_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      {engineers.map((e: any) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Expert *</Label>
                  <Input value={form.expert_name} onChange={(e) => setForm({ ...form, expert_name: e.target.value })} placeholder="Expert name" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Topic *</Label>
                <Input value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} placeholder="Consultation topic" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Scheduled At *</Label>
                  <Input type="datetime-local" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Meeting Link</Label>
                  <Input value={form.meeting_link} onChange={(e) => setForm({ ...form, meeting_link: e.target.value })} placeholder="https://..." />
                  {!!form.meeting_link.trim() && !isWebLink(form.meeting_link) && <p className="text-xs text-destructive">Start the link with https://</p>}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Notes</Label>
                <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} placeholder="Agenda / context..." />
              </div>
              <Button
                onClick={() => scheduleCall.mutate()}
                className="w-full"
                disabled={scheduleCall.isPending || (!!form.meeting_link.trim() && !isWebLink(form.meeting_link)) || !form.ticket_id || !form.expert_name || !form.topic || !form.scheduled_at}
              >
                {scheduleCall.isPending ? "Scheduling..." : "Schedule Call"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Total Calls</div><div className="text-2xl font-bold text-foreground">{calls.length}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Upcoming</div><div className="text-2xl font-bold text-primary">{upcoming}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Completed</div><div className="text-2xl font-bold text-[hsl(var(--success))]">{completed}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">This Week</div><div className="text-2xl font-bold text-foreground">{calls.filter((c: any) => { const d = c.video_call_scheduled_at && new Date(c.video_call_scheduled_at); return d && d > new Date() && d < new Date(Date.now() + 7 * 86400000); }).length}</div></div>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
        <div className="flex bg-muted rounded-lg p-1 gap-0.5">
          {["All", ...callStatuses].map(s => (
            <button key={s} onClick={() => setFilterStatus(s)} className={`px-3 py-1.5 text-sm rounded-md transition-colors whitespace-nowrap ${filterStatus === s ? "bg-card text-foreground font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{s}</button>
          ))}
        </div>
        <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 sm:ml-auto w-full sm:w-auto">
          <Search size={14} className="text-muted-foreground" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." className="bg-transparent text-sm outline-none w-full sm:w-40 placeholder:text-muted-foreground" />
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((c: any) => {
          const status = deriveStatus(c);
          return (
            <div key={c.id} className="bg-card rounded-lg border p-4">
              <div className="flex items-start justify-between mb-2 gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${statusColor[status]}`}>{status}</span>
                    <span className="font-medium text-foreground">{c.reason}</span>
                    {c.triage_outcome && <span className="status-badge status-open text-[10px]">{c.triage_outcome}</span>}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1 flex items-center gap-2 flex-wrap">
                    <a href={`/tickets/${c.ticket_id}`} target="_blank" rel="noopener noreferrer" className="font-mono text-primary hover:underline inline-flex items-center gap-1">
                      {c.ticket_number} <ExternalLink size={10} />
                    </a>
                    <span>· {c.customer_name}</span>
                    {c.escalated_to && <span>· Expert: <span className="text-foreground">{c.escalated_to}</span></span>}
                    {c.video_call_scheduled_at && (
                      <span className="inline-flex items-center gap-1"><Calendar size={12} /> {format(new Date(c.video_call_scheduled_at), "MMM d, yyyy HH:mm")}</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isWebLink(c.video_call_url) ? (
                    <Button asChild size="sm" variant="outline" className="gap-1.5 h-7">
                      <a href={c.video_call_url!} target="_blank" rel="noopener noreferrer"><Video size={12} /> Join</a>
                    </Button>
                  ) : (
                    <Button size="sm" variant="outline" className="gap-1.5 h-7" disabled title="No meeting link saved">
                      <Video size={12} /> Join
                    </Button>
                  )}
                  {openRemoteCall(c) && (
                    <Button asChild size="sm" variant="outline" className="h-7">
                      <Link to={`/tickets/${c.ticket_id}?remote=1`}><CheckCircle size={12} className="mr-1.5" /> Log outcome</Link>
                    </Button>
                  )}
                </div>
              </div>
              {c.description && <p className="text-sm text-muted-foreground whitespace-pre-line">{c.description}</p>}
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="bg-card rounded-lg border p-12 text-center">
            <Video size={40} className="text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No video calls scheduled yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
