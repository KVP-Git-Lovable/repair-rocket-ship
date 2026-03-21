import { useState } from "react";
import { Milestone, Sparkles, RefreshCw, Plus, Trash2, Check, X, Pencil, CalendarIcon, Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";

interface Props {
  ticketId: string;
  ticketData?: any;
}

interface MilestoneItem {
  id?: string;
  title: string;
  description: string;
  target_date: string;
  status: string;
  milestone_order: number;
}

export default function TicketMilestones({ ticketId, ticketData }: Props) {
  const queryClient = useQueryClient();
  const [aiProposed, setAiProposed] = useState<MilestoneItem[]>([]);
  const [showProposed, setShowProposed] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [addingManual, setAddingManual] = useState(false);
  const [manualForm, setManualForm] = useState({ title: "", description: "", target_date: "" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ title: "", description: "", target_date: "", status: "" });

  const { data: milestones = [] } = useQuery({
    queryKey: ["ticket-milestones", ticketId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ticket_milestones")
        .select("*")
        .eq("ticket_id", ticketId)
        .order("milestone_order", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const saveMilestone = useMutation({
    mutationFn: async (m: any) => {
      const { error } = await supabase.from("ticket_milestones").insert(m);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-milestones", ticketId] });
      toast.success("Milestone added");
    },
  });

  const updateMilestone = useMutation({
    mutationFn: async ({ id, ...updates }: any) => {
      const { error } = await supabase.from("ticket_milestones").update(updates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-milestones", ticketId] });
      setEditingId(null);
      toast.success("Milestone updated");
    },
  });

  const deleteMilestone = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("ticket_milestones").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-milestones", ticketId] });
      toast.success("Milestone deleted");
    },
  });

  const generateWithAI = async () => {
    setGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-ticket-analysis", {
        body: { type: "generate-milestones", ticketId },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setAiProposed(data.milestones || []);
      setShowProposed(true);
    } catch (e: any) {
      toast.error(e.message || "Failed to generate milestones");
    } finally {
      setGenerating(false);
    }
  };

  const approveAll = async () => {
    const records = aiProposed.map((m, i) => ({
      ticket_id: ticketId,
      title: m.title,
      description: m.description,
      target_date: m.target_date || null,
      status: "Pending",
      milestone_order: (milestones.length || 0) + i,
    }));
    try {
      const { error } = await supabase.from("ticket_milestones").insert(records);
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ["ticket-milestones", ticketId] });
      setAiProposed([]);
      setShowProposed(false);
      toast.success(`${records.length} milestones created`);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const removeProposed = (idx: number) => setAiProposed(prev => prev.filter((_, i) => i !== idx));

  const updateProposed = (idx: number, field: string, value: string) => {
    setAiProposed(prev => prev.map((m, i) => i === idx ? { ...m, [field]: value } : m));
  };

  const addManual = () => {
    if (!manualForm.title.trim()) return toast.error("Title is required");
    saveMilestone.mutate({
      ticket_id: ticketId,
      title: manualForm.title,
      description: manualForm.description || null,
      target_date: manualForm.target_date || null,
      status: "Pending",
      milestone_order: milestones.length,
    });
    setManualForm({ title: "", description: "", target_date: "" });
    setAddingManual(false);
  };

  const startEdit = (m: any) => {
    setEditingId(m.id);
    setEditForm({ title: m.title, description: m.description || "", target_date: m.target_date || "", status: m.status });
  };

  const saveEdit = () => {
    if (!editForm.title.trim()) return;
    updateMilestone.mutate({
      id: editingId,
      title: editForm.title,
      description: editForm.description || null,
      target_date: editForm.target_date || null,
      status: editForm.status,
      completed_date: editForm.status === "Completed" ? new Date().toISOString().split("T")[0] : null,
    });
  };

  const toggleComplete = (m: any) => {
    const newStatus = m.status === "Completed" ? "Pending" : "Completed";
    updateMilestone.mutate({
      id: m.id,
      status: newStatus,
      completed_date: newStatus === "Completed" ? new Date().toISOString().split("T")[0] : null,
    });
  };

  const statusColor: Record<string, string> = {
    Pending: "bg-muted text-muted-foreground",
    "In Progress": "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
    Completed: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    Skipped: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
  };

  return (
    <div className="bg-card rounded-lg border p-5 mb-4">
      <div className="flex items-center justify-between border-b pb-2 mb-3">
        <h2 className="font-semibold text-sm text-foreground flex items-center gap-2">
          <Flag size={14} className="text-primary" /> Milestones
        </h2>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setAddingManual(true)} className="gap-1.5">
            <Plus size={14} /> Add
          </Button>
          <Button variant="outline" size="sm" onClick={generateWithAI} disabled={generating} className="gap-1.5">
            {generating ? <RefreshCw size={14} className="animate-spin" /> : <Sparkles size={14} />}
            {generating ? "Generating..." : "AI Generate"}
          </Button>
        </div>
      </div>

      {/* Manual add form */}
      {addingManual && (
        <div className="border rounded-lg p-3 mb-3 space-y-2 bg-muted/30">
          <Input placeholder="Milestone title *" value={manualForm.title} onChange={e => setManualForm(f => ({ ...f, title: e.target.value }))} />
          <Textarea placeholder="Description" value={manualForm.description} onChange={e => setManualForm(f => ({ ...f, description: e.target.value }))} rows={2} />
          <Input type="date" value={manualForm.target_date} onChange={e => setManualForm(f => ({ ...f, target_date: e.target.value }))} />
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" size="sm" onClick={() => setAddingManual(false)}>Cancel</Button>
            <Button size="sm" onClick={addManual} disabled={saveMilestone.isPending}>Save</Button>
          </div>
        </div>
      )}

      {/* AI Proposed milestones - review panel */}
      {showProposed && aiProposed.length > 0 && (
        <div className="border-2 border-primary/30 rounded-lg p-4 mb-3 bg-primary/5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Sparkles size={14} className="text-primary" /> AI Proposed Milestones ({aiProposed.length})
            </h3>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => { setShowProposed(false); setAiProposed([]); }}>
                <X size={14} className="mr-1" /> Dismiss
              </Button>
              <Button size="sm" onClick={approveAll} className="gap-1.5">
                <Check size={14} /> Approve All
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            {aiProposed.map((m, idx) => (
              <div key={idx} className="border rounded-lg p-3 bg-card space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <Input value={m.title} onChange={e => updateProposed(idx, "title", e.target.value)} className="text-sm font-medium" />
                  <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => removeProposed(idx)}>
                    <Trash2 size={14} className="text-destructive" />
                  </Button>
                </div>
                <Textarea value={m.description} onChange={e => updateProposed(idx, "description", e.target.value)} rows={2} className="text-sm" />
                <Input type="date" value={m.target_date || ""} onChange={e => updateProposed(idx, "target_date", e.target.value)} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Existing milestones */}
      {milestones.length === 0 && !showProposed && (
        <p className="text-sm text-muted-foreground text-center py-4">No milestones yet. Add manually or use AI to generate.</p>
      )}

      {milestones.length > 0 && (
        <div className="space-y-2">
          {milestones.map((m: any, idx: number) => (
            <div key={m.id} className="border rounded-lg p-3 group">
              {editingId === m.id ? (
                <div className="space-y-2">
                  <Input value={editForm.title} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} />
                  <Textarea value={editForm.description} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} rows={2} />
                  <div className="flex gap-2">
                    <Input type="date" value={editForm.target_date} onChange={e => setEditForm(f => ({ ...f, target_date: e.target.value }))} />
                    <select value={editForm.status} onChange={e => setEditForm(f => ({ ...f, status: e.target.value }))} className="border rounded-md px-2 text-sm bg-background">
                      <option>Pending</option>
                      <option>In Progress</option>
                      <option>Completed</option>
                      <option>Skipped</option>
                    </select>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button variant="ghost" size="sm" onClick={() => setEditingId(null)}>Cancel</Button>
                    <Button size="sm" onClick={saveEdit}>Save</Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3">
                  <button onClick={() => toggleComplete(m)} className={`mt-0.5 h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${m.status === "Completed" ? "bg-primary border-primary text-primary-foreground" : "border-muted-foreground/40 hover:border-primary"}`}>
                    {m.status === "Completed" && <Check size={12} />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className={`text-sm font-medium ${m.status === "Completed" ? "line-through text-muted-foreground" : "text-foreground"}`}>{m.title}</span>
                      <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 ${statusColor[m.status] || ""}`}>{m.status}</Badge>
                    </div>
                    {m.description && <p className="text-xs text-muted-foreground mb-1">{m.description}</p>}
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      {m.target_date && (
                        <span className="flex items-center gap-1"><CalendarIcon size={10} /> Target: {format(new Date(m.target_date), "MMM d, yyyy")}</span>
                      )}
                      {m.completed_date && (
                        <span className="flex items-center gap-1"><Check size={10} /> Done: {format(new Date(m.completed_date), "MMM d, yyyy")}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => startEdit(m)}>
                      <Pencil size={12} />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteMilestone.mutate(m.id)}>
                      <Trash2 size={12} className="text-destructive" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
