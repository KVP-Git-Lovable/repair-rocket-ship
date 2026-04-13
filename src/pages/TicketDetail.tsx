import { useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Edit, Save, Trash2, Upload, FileText, X, Paperclip, Timer, ExternalLink, MapPin, Brain, Users, Plus, Pencil, Sparkles, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";
import TicketAppointments from "@/components/ticket/TicketAppointments";
import TicketSpareRequest from "@/components/ticket/TicketSpareRequest";
import TicketKnowledgeArticles from "@/components/ticket/TicketKnowledgeArticles";
import TicketChecklist from "@/components/ticket/TicketChecklist";
import TicketAIAnalysis from "@/components/ticket/TicketAIAnalysis";
import TicketCustomerSummary from "@/components/ticket/TicketCustomerSummary";
import TicketMilestones from "@/components/ticket/TicketMilestones";
import TicketCheckInOut from "@/components/ticket/TicketCheckInOut";
import EngineerRecommendation from "@/components/ticket/EngineerRecommendation";
const priorityClass: Record<string, string> = { Critical: "status-critical", High: "status-critical", Medium: "status-progress", Low: "status-open" };
const statusClass: Record<string, string> = { Open: "status-open", "In Progress": "status-progress", Escalated: "status-critical", Resolved: "status-resolved" };

// Clickable link component
function ClickableField({ label, value, href }: { label: string; value: string | null; href?: string }) {
  if (!value || value === "—") return <p className="text-sm text-foreground">—</p>;
  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1">
        {value} <ExternalLink size={12} />
      </a>
    );
  }
  return <p className="text-sm font-medium text-foreground">{value}</p>;
}

export default function TicketDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editData, setEditData] = useState<any>(null);

  // Resolution notes state
  const [noteText, setNoteText] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editNoteText, setEditNoteText] = useState("");
  const [enrichingField, setEnrichingField] = useState<string | null>(null);
  // AI refs for top buttons
  const aiAnalysisRef = useRef<{ generate: () => void }>(null);
  const aiCustomerRef = useRef<{ generate: () => void }>(null);

  const { data: ticket, isLoading } = useQuery({
    queryKey: ["ticket", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("tickets").select("*").eq("id", id!).single();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  const { data: dispatchers = [] } = useQuery({
    queryKey: ["dispatchers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("dispatchers").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("customers").select("id, name, phone, contact_person").order("name");
      if (error) throw error;
      return data;
    },
  });

  // Fetch customer assets for asset lookup
  const customerMatch = customers.find((c: any) => c.name === ticket?.customer_name);
  const { data: customerAssets = [] } = useQuery({
    queryKey: ["customer-assets-ticket", customerMatch?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("customer_assets").select("id, asset_name, site_address, model, category, serial_number").eq("customer_id", customerMatch!.id).order("asset_name");
      if (error) throw error;
      return data;
    },
    enabled: !!customerMatch?.id,
  });

  // AI Enrich text function
  const enrichText = async (field: "issue" | "description") => {
    if (!editData) return;
    setEnrichingField(field);
    try {
      const { data, error } = await supabase.functions.invoke("ai-ticket-analysis", {
        body: { type: "enrich-text", field, currentValue: editData[field] || "", ticketData: { customer_name: editData.customer_name, asset_name: editData.asset_name, priority: editData.priority } },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setEditData({ ...editData, [field]: data.enriched });
      toast.success(`${field === "issue" ? "Issue summary" : "Description"} enriched with AI`);
    } catch (e: any) {
      toast.error(e.message || "Failed to enrich");
    } finally {
      setEnrichingField(null);
    }
  };

  // Get asset link
  const getAssetLink = () => {
    if (!ticket?.asset_name) return undefined;
    const asset = customerAssets.find((a: any) => a.asset_name === ticket.asset_name);
    return asset ? `/customer-assets` : undefined;
  };

  const { data: attachments = [], refetch: refetchAttachments } = useQuery({
    queryKey: ["ticket-attachments", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("ticket_attachments").select("*").eq("ticket_id", id!).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  // Ticket notes
  const { data: ticketNotes = [], refetch: refetchNotes } = useQuery({
    queryKey: ["ticket-notes", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("ticket_notes").select("*").eq("ticket_id", id!).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  const addNote = useMutation({
    mutationFn: async (content: string) => {
      const { error } = await supabase.from("ticket_notes").insert({ ticket_id: id!, content });
      if (error) throw error;
    },
    onSuccess: () => {
      refetchNotes();
      setNoteText("");
      toast.success("Note added");
    },
    onError: (e) => toast.error(e.message),
  });

  const updateNote = useMutation({
    mutationFn: async ({ noteId, content }: { noteId: string; content: string }) => {
      const { error } = await supabase.from("ticket_notes").update({ content, updated_at: new Date().toISOString() }).eq("id", noteId);
      if (error) throw error;
    },
    onSuccess: () => {
      refetchNotes();
      setEditingNoteId(null);
      setEditNoteText("");
      toast.success("Note updated");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteNote = useMutation({
    mutationFn: async (noteId: string) => {
      const { error } = await supabase.from("ticket_notes").delete().eq("id", noteId);
      if (error) throw error;
    },
    onSuccess: () => {
      refetchNotes();
      toast.success("Note deleted");
    },
    onError: (e) => toast.error(e.message),
  });

  const updateTicket = useMutation({
    mutationFn: async (updates: any) => {
      const { error } = await supabase.from("tickets").update({ ...updates, updated_at: new Date().toISOString() }).eq("id", id!);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket", id] });
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      setEditing(false);
      toast.success("Ticket updated");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteTicket = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("tickets").delete().eq("id", id!);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      toast.success("Ticket deleted");
      navigate("/tickets");
    },
    onError: (e) => toast.error(e.message),
  });

  const uploadAttachment = useMutation({
    mutationFn: async (file: File) => {
      const filePath = `${id}/${Date.now()}_${file.name}`;
      const { error: uploadError } = await supabase.storage.from("ticket-attachments").upload(filePath, file);
      if (uploadError) throw uploadError;
      const { data: urlData } = supabase.storage.from("ticket-attachments").getPublicUrl(filePath);
      const { error: dbError } = await supabase.from("ticket_attachments").insert({
        ticket_id: id!,
        file_name: file.name,
        file_url: urlData.publicUrl,
        file_size: file.size,
        file_type: file.type,
      });
      if (dbError) throw dbError;
    },
    onSuccess: () => {
      refetchAttachments();
      toast.success("File uploaded");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteAttachment = useMutation({
    mutationFn: async (attachment: any) => {
      const url = new URL(attachment.file_url);
      const pathParts = url.pathname.split("/ticket-attachments/");
      if (pathParts[1]) {
        await supabase.storage.from("ticket-attachments").remove([decodeURIComponent(pathParts[1])]);
      }
      const { error } = await supabase.from("ticket_attachments").delete().eq("id", attachment.id);
      if (error) throw error;
    },
    onSuccess: () => {
      refetchAttachments();
      toast.success("Attachment deleted");
    },
    onError: (e) => toast.error(e.message),
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach((file) => uploadAttachment.mutate(file));
    }
    e.target.value = "";
  };

  const startEdit = () => {
    setEditData({ ...ticket });
    setEditing(true);
  };

  const saveEdit = () => {
    if (!editData) return;
    updateTicket.mutate({
      customer_name: editData.customer_name,
      issue: editData.issue,
      description: editData.description,
      priority: editData.priority,
      status: editData.status,
      source: editData.source,
      sla: editData.sla,
      dispatcher_name: editData.dispatcher_name,
      engineer_name: editData.engineer_name,
      location_address: editData.location_address,
      asset_name: editData.asset_name,
      contact_phone: editData.contact_phone,
      resolution_notes: editData.resolution_notes,
      scheduled_date: editData.scheduled_date,
    });
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Resolve links for clickable fields
  const getCustomerLink = () => {
    const c = customers.find((c: any) => c.name === ticket?.customer_name);
    return c ? `/customers` : undefined;
  };

  const getDispatcherLink = (name: string | null) => {
    if (!name || name === "Unassigned") return undefined;
    const d = dispatchers.find((d: any) => d.name === name);
    return d ? `/engineers/${d.id}` : `/coordinators`;
  };

  const getGoogleMapsLink = (address: string | null) => {
    if (!address) return undefined;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  };

  if (isLoading) {
    return <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading ticket...</div>;
  }

  if (!ticket) {
    return <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Ticket not found</div>;
  }

  const data = editing ? editData : ticket;
  const customerContact = customers.find((c: any) => c.name === ticket.customer_name);

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <button onClick={() => navigate("/tickets")} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft size={16} /> Back
        </button>
        <div className="flex-1" />
        {/* Top AI Buttons */}
        <Button variant="outline" size="sm" className="gap-1.5" onClick={() => document.getElementById('ai-analysis-section')?.scrollIntoView({ behavior: 'smooth' })}>
          <Brain size={14} /> AI Analysis
        </Button>
        <Button variant="outline" size="sm" className="gap-1.5" onClick={() => document.getElementById('ai-customer-section')?.scrollIntoView({ behavior: 'smooth' })}>
          <Users size={14} /> Customer 360°
        </Button>
        {!editing ? (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={startEdit} className="gap-1.5">
              <Edit size={14} /> Edit
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setDeleteOpen(true)} className="gap-1.5">
              <Trash2 size={14} /> Delete
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditing(false)}>Cancel</Button>
            <Button size="sm" onClick={saveEdit} disabled={updateTicket.isPending} className="gap-1.5">
              <Save size={14} /> {updateTicket.isPending ? "Saving..." : "Save"}
            </Button>
          </div>
        )}
      </div>

      {/* Ticket header info */}
      <div className="bg-card rounded-lg border p-5 mb-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
          <span className="font-mono text-primary font-semibold text-lg">{ticket.ticket_number}</span>
          <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${(ticket as any).ticket_type === 'Preventive Maintenance' ? 'bg-[hsl(var(--info))]/10 text-[hsl(var(--info))]' : 'bg-muted text-muted-foreground'}`}>{(ticket as any).ticket_type || 'Issue'}</span>
          <span className={`status-badge ${statusClass[data.status] || ""}`}>{data.status}</span>
          <span className={`status-badge ${priorityClass[data.priority] || ""}`}>{data.priority}</span>
          {data.source && <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{data.source}</span>}
          <span className="text-xs text-muted-foreground sm:ml-auto">Created: {format(new Date(ticket.created_at), "MMM d, yyyy h:mm a")}</span>
        </div>

        {/* Ticket Lifecycle */}
        <div className="flex items-center gap-4 mb-4 p-3 rounded-md bg-muted/50 border">
          <Timer size={16} className="text-muted-foreground" />
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs">
              <span><span className="text-muted-foreground">Opened:</span> <span className="font-medium text-foreground">{format(new Date(ticket.created_at), "MMM d, yyyy h:mm a")}</span></span>
              {(ticket as any).closed_at ? (
                <>
                  <span><span className="text-muted-foreground">Closed:</span> <span className="font-medium text-foreground">{format(new Date((ticket as any).closed_at), "MMM d, yyyy h:mm a")}</span></span>
                  <span><span className="text-muted-foreground">Duration:</span> <span className="font-medium text-[hsl(var(--success))]">{(() => {
                    const ms = new Date((ticket as any).closed_at).getTime() - new Date(ticket.created_at).getTime();
                    const hours = Math.floor(ms / 3600000);
                    const days = Math.floor(hours / 24);
                    const remHours = hours % 24;
                    return days > 0 ? `${days}d ${remHours}h` : `${hours}h ${Math.floor((ms % 3600000) / 60000)}m`;
                  })()}</span></span>
                </>
              ) : (
                <span><span className="text-muted-foreground">Age:</span> <span className="font-medium text-foreground">{(() => {
                  const ms = Date.now() - new Date(ticket.created_at).getTime();
                  const hours = Math.floor(ms / 3600000);
                  const days = Math.floor(hours / 24);
                  const remHours = hours % 24;
                  return days > 0 ? `${days}d ${remHours}h` : `${hours}h ${Math.floor((ms % 3600000) / 60000)}m`;
                })()}</span></span>
              )}
            </div>
          </div>
        </div>

        {editing ? (
          <div className="space-y-1 mb-2">
            <div className="flex items-center gap-2">
              <Input value={editData.issue} onChange={(e) => setEditData({ ...editData, issue: e.target.value })} className="text-base font-semibold flex-1" />
              <Button variant="outline" size="sm" onClick={() => enrichText("issue")} disabled={enrichingField === "issue"} className="gap-1 shrink-0">
                {enrichingField === "issue" ? <RefreshCw size={12} className="animate-spin" /> : <Sparkles size={12} />}
                Enrich
              </Button>
            </div>
          </div>
        ) : (
          <h1 className="text-lg font-semibold text-foreground mb-2">{ticket.issue}</h1>
        )}

        {editing ? (
          <div className="space-y-1">
            <div className="flex items-end gap-2">
              <Textarea value={editData.description || ""} onChange={(e) => setEditData({ ...editData, description: e.target.value })} placeholder="Detailed description..." rows={3} className="flex-1" />
              <Button variant="outline" size="sm" onClick={() => enrichText("description")} disabled={enrichingField === "description"} className="gap-1 shrink-0 self-start mt-0">
                {enrichingField === "description" ? <RefreshCw size={12} className="animate-spin" /> : <Sparkles size={12} />}
                Enrich
              </Button>
            </div>
          </div>
        ) : (
          ticket.description && <p className="text-sm text-muted-foreground">{ticket.description}</p>
        )}
      </div>

      {/* Detail fields */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <div className="bg-card rounded-lg border p-5 space-y-4">
          <h2 className="font-semibold text-sm text-foreground border-b pb-2">Customer & Location</h2>

          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Customer</Label>
            {editing ? (
              <Select value={editData.customer_name} onValueChange={(v) => setEditData({ ...editData, customer_name: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {customers.map((c: any) => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            ) : (
              <ClickableField label="Customer" value={ticket.customer_name} href={getCustomerLink()} />
            )}
          </div>

          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Contact Person</Label>
            <p className="text-sm text-foreground">{customerContact?.contact_person || "—"}</p>
          </div>

          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Contact Phone</Label>
            {editing ? (
              <Input value={editData.contact_phone || ""} onChange={(e) => setEditData({ ...editData, contact_phone: e.target.value })} />
            ) : (
              <p className="text-sm text-foreground">{ticket.contact_phone || customerContact?.phone || "—"}</p>
            )}
          </div>

          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Asset</Label>
            {editing ? (
              customerAssets.length > 0 ? (
                <Select value={editData.asset_name || ""} onValueChange={(v) => {
                  const asset = customerAssets.find((a: any) => a.asset_name === v);
                  setEditData({ ...editData, asset_name: v, location_address: asset?.site_address || editData.location_address });
                }}>
                  <SelectTrigger><SelectValue placeholder="Select asset" /></SelectTrigger>
                  <SelectContent>
                    {customerAssets.map((a: any) => <SelectItem key={a.id} value={a.asset_name}>{a.asset_name} ({a.model || a.category})</SelectItem>)}
                  </SelectContent>
                </Select>
              ) : (
                <Input value={editData.asset_name || ""} onChange={(e) => setEditData({ ...editData, asset_name: e.target.value })} />
              )
            ) : (
              <ClickableField label="Asset" value={ticket.asset_name || "—"} href={getAssetLink()} />
            )}
          </div>

          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Location / Site</Label>
            {editing ? (
              <Input value={editData.location_address || ""} onChange={(e) => setEditData({ ...editData, location_address: e.target.value })} />
            ) : (
              ticket.location_address ? (
                <a href={getGoogleMapsLink(ticket.location_address)} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1">
                  <MapPin size={12} /> {ticket.location_address} <ExternalLink size={12} />
                </a>
              ) : (
                <p className="text-sm text-foreground">—</p>
              )
            )}
          </div>
        </div>

        <div className="bg-card rounded-lg border p-5 space-y-4">
          <h2 className="font-semibold text-sm text-foreground border-b pb-2">Assignment & SLA</h2>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Priority</Label>
              {editing ? (
                <Select value={editData.priority} onValueChange={(v) => setEditData({ ...editData, priority: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["Critical", "High", "Medium", "Low"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              ) : (
                <p className="text-sm font-medium text-foreground">{ticket.priority}</p>
              )}
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Status</Label>
              {editing ? (
                <Select value={editData.status} onValueChange={(v) => setEditData({ ...editData, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["Open", "In Progress", "Escalated", "Resolved"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              ) : (
                <p className="text-sm font-medium text-foreground">{ticket.status}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Source</Label>
              {editing ? (
                <Select value={editData.source || "Phone"} onValueChange={(v) => setEditData({ ...editData, source: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["Phone", "Email", "Walk-in", "Portal", "WhatsApp", "Referral"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              ) : (
                <p className="text-sm text-foreground">{ticket.source || "Phone"}</p>
              )}
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">SLA</Label>
              {editing ? (
                <Input value={editData.sla || ""} onChange={(e) => setEditData({ ...editData, sla: e.target.value })} placeholder="e.g. 4h, 8h, 24h" />
              ) : (
                <p className={`text-sm font-medium ${ticket.sla === "Breached" ? "text-destructive" : "text-foreground"}`}>{ticket.sla || "—"}</p>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Dispatcher (Coordinator)</Label>
            {editing ? (
              <Select value={editData.dispatcher_name || "Unassigned"} onValueChange={(v) => setEditData({ ...editData, dispatcher_name: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Unassigned">Unassigned</SelectItem>
                  {dispatchers.map((d: any) => <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>)}
                </SelectContent>
              </Select>
            ) : (
              <ClickableField label="Dispatcher" value={ticket.dispatcher_name || "Unassigned"} href={getDispatcherLink(ticket.dispatcher_name)} />
            )}
          </div>

          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Service Engineer (Field)</Label>
            {editing ? (
              <>
                <Select value={editData.engineer_name || "Unassigned"} onValueChange={(v) => setEditData({ ...editData, engineer_name: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Unassigned">Unassigned</SelectItem>
                    {dispatchers.map((d: any) => <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <EngineerRecommendation
                  assetName={editData.asset_name}
                  assetCategory={customerAssets.find((a: any) => a.asset_name === editData.asset_name)?.category}
                  onSelect={(name) => setEditData({ ...editData, engineer_name: name })}
                />
              </>
            ) : (
              <ClickableField label="Engineer" value={(ticket as any).engineer_name || "Unassigned"} href={getDispatcherLink((ticket as any).engineer_name)} />
            )}
          </div>

          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Scheduled Date</Label>
            {editing ? (
              <Input type="date" value={editData.scheduled_date || ""} onChange={(e) => setEditData({ ...editData, scheduled_date: e.target.value })} />
            ) : (
              <p className="text-sm text-foreground">{ticket.scheduled_date || "—"}</p>
            )}
          </div>
        </div>
      </div>

      {/* Resolution Notes - Multiple notes with timestamps */}
      <div className="bg-card rounded-lg border p-5 mb-4">
        <h2 className="font-semibold text-sm text-foreground border-b pb-2 mb-3">Resolution Notes</h2>
        
        {/* Add new note */}
        <div className="flex gap-2 mb-4">
          <Textarea
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Add a resolution note..."
            rows={2}
            className="flex-1"
          />
          <Button
            size="sm"
            onClick={() => noteText.trim() && addNote.mutate(noteText.trim())}
            disabled={!noteText.trim() || addNote.isPending}
            className="self-end gap-1"
          >
            <Plus size={14} /> Add
          </Button>
        </div>

        {/* Notes list */}
        {ticketNotes.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">No resolution notes yet.</p>
        ) : (
          <div className="space-y-3">
            {ticketNotes.map((note: any) => (
              <div key={note.id} className="p-3 bg-muted/50 rounded-lg group">
                {editingNoteId === note.id ? (
                  <div className="space-y-2">
                    <Textarea value={editNoteText} onChange={(e) => setEditNoteText(e.target.value)} rows={2} />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => updateNote.mutate({ noteId: note.id, content: editNoteText })} disabled={updateNote.isPending}>Save</Button>
                      <Button size="sm" variant="outline" onClick={() => setEditingNoteId(null)}>Cancel</Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-sm text-foreground whitespace-pre-wrap">{note.content}</p>
                    <div className="flex items-center justify-between mt-2">
                      <div className="text-xs text-muted-foreground">
                        {format(new Date(note.created_at), "MMM d, yyyy h:mm a")}
                        {note.updated_at !== note.created_at && (
                          <span className="ml-2 italic">(edited {format(new Date(note.updated_at), "MMM d, h:mm a")})</span>
                        )}
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setEditingNoteId(note.id); setEditNoteText(note.content); }}>
                          <Pencil size={12} />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => deleteNote.mutate(note.id)}>
                          <X size={12} className="text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Legacy resolution notes (read-only) */}
        {ticket.resolution_notes && (
          <div className="mt-3 pt-3 border-t">
            <p className="text-xs text-muted-foreground mb-1">Legacy Note</p>
            <p className="text-sm text-foreground">{ticket.resolution_notes}</p>
          </div>
        )}
      </div>

      {/* Milestones */}
      <TicketMilestones ticketId={id!} ticketData={ticket} />

      {/* AI Analysis Agents */}
      <div id="ai-analysis-section">
        <TicketAIAnalysis ticketId={id!} />
      </div>
      <div id="ai-customer-section">
        <TicketCustomerSummary ticketId={id!} customerName={ticket.customer_name} />
      </div>

      {/* Check In / Check Out */}
      <TicketCheckInOut ticketId={id!} ticketNumber={ticket.ticket_number} customerName={ticket.customer_name} siteAddress={ticket.location_address} />

      {/* Appointments */}
      <TicketAppointments ticketId={id!} ticketNumber={ticket.ticket_number} customerName={ticket.customer_name} locationAddress={ticket.location_address} dispatcherName={ticket.dispatcher_name} />

      {/* Spare Parts Requests */}
      <TicketSpareRequest ticketId={id!} ticketNumber={ticket.ticket_number} />

      {/* Service Checklists */}
      <TicketChecklist ticketId={id!} assetName={ticket.asset_name} />

      {/* Knowledge Articles */}
      <TicketKnowledgeArticles issue={ticket.issue} assetName={ticket.asset_name} description={ticket.description} />

      {/* Attachments */}
      <div className="bg-card rounded-lg border p-5">
        <div className="flex items-center justify-between border-b pb-2 mb-3">
          <h2 className="font-semibold text-sm text-foreground flex items-center gap-2">
            <Paperclip size={14} /> Attachments ({attachments.length})
          </h2>
          <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} className="gap-1.5" disabled={uploadAttachment.isPending}>
            <Upload size={14} /> {uploadAttachment.isPending ? "Uploading..." : "Upload"}
          </Button>
          <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFileChange} />
        </div>

        {attachments.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No attachments yet. Upload documents, images, or files.</p>
        ) : (
          <div className="space-y-2">
            {attachments.map((att: any) => (
              <div key={att.id} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg group">
                <FileText size={18} className="text-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <a href={att.file_url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-foreground hover:text-primary truncate block">
                    {att.file_name}
                  </a>
                  <div className="text-xs text-muted-foreground">
                    {att.file_size ? formatFileSize(att.file_size) : "—"} · {format(new Date(att.created_at), "MMM d, yyyy")}
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => deleteAttachment.mutate(att)}>
                  <X size={14} className="text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete confirmation */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete Ticket?</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">This will permanently delete ticket <strong>{ticket.ticket_number}</strong> and all its attachments. This cannot be undone.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => deleteTicket.mutate()} disabled={deleteTicket.isPending}>
              {deleteTicket.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
