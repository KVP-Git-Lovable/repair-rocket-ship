import { useState, useRef, useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { safeReturnTo } from "@/lib/customerRecords";
import { ArrowLeft, Edit, Save, Trash2, Upload, FileText, X, Paperclip, Timer, ExternalLink, MapPin, Brain, Users, Plus, Pencil, Sparkles, RefreshCw, Calendar, ClipboardCheck, Wrench, MessageSquare, LogIn, ChevronDown, ChevronUp, BookOpen, Milestone, IndianRupee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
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
import TicketEntitlement from "@/components/ticket/TicketEntitlement";
import TicketCharges from "@/components/ticket/TicketCharges";
import SlaBadge from "@/components/ticket/SlaBadge";
import TicketWorkType from "@/components/ticket/TicketWorkType";
import TicketFieldSteps from "@/components/field/TicketFieldSteps";
import ServicePhotos from "@/components/field/ServicePhotos";
import { useDispatchSetup } from "@/hooks/useDispatch";
import { durationLabel } from "@/lib/dispatch";

const priorityClass: Record<string, string> = { Critical: "status-critical", High: "status-critical", Medium: "status-progress", Low: "status-open" };
const statusClass: Record<string, string> = { Open: "status-open", "In Progress": "status-progress", Escalated: "status-critical", Resolved: "status-resolved" };
const TICKET_CATEGORIES = ["Maintenance", "Repair", "Inspection", "Installation", "Service Ticket"];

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
  const [noteText, setNoteText] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editNoteText, setEditNoteText] = useState("");
  const [enrichingField, setEnrichingField] = useState<string | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("activity");
  const { data: setup } = useDispatchSetup();

  const { data: ticket, isLoading } = useQuery({
    queryKey: ["ticket", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("tickets").select("*").eq("id", id!).single();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  // Opened from a customer record: ?edit=1 starts editing, returnTo goes back there afterwards
  const [searchParams, setSearchParams] = useSearchParams();
  const returnTo = safeReturnTo(searchParams.get("returnTo"));
  useEffect(() => {
    if (!ticket || searchParams.get("edit") !== "1") return;
    setEditData({ ...ticket });
    setEditing(true);
    setSearchParams((prev) => { prev.delete("edit"); return prev; }, { replace: true });
  }, [ticket, searchParams, setSearchParams]);

  const { data: dispatchers = [] } = useQuery({
    queryKey: ["dispatchers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("dispatchers").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["customers", "ticket-detail"],
    queryFn: async () => {
      const { data, error } = await supabase.from("customers").select("id, name, phone, contact_person, city").order("name");
      if (error) throw error;
      return data;
    },
  });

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

  // Counts for tabs
  const { data: appointmentCount = 0 } = useQuery({
    queryKey: ["ticket-appointments-count", id],
    queryFn: async () => {
      const { count, error } = await supabase.from("appointments").select("*", { count: "exact", head: true }).eq("ticket_id", id!);
      if (error) throw error;
      return count || 0;
    },
    enabled: !!id,
  });

  const { data: spareCount = 0 } = useQuery({
    queryKey: ["ticket-spares-count", id],
    queryFn: async () => {
      const { count, error } = await supabase.from("bag_usage_log").select("*", { count: "exact", head: true }).eq("ticket_id", id!);
      if (error) throw error;
      return count || 0;
    },
    enabled: !!id,
  });

  const { data: chargeCount = 0 } = useQuery({
    queryKey: ["ticket-charges-count", id],
    queryFn: async () => {
      const { count, error } = await supabase.from("ticket_line_items").select("*", { count: "exact", head: true }).eq("ticket_id", id!);
      if (error) throw error;
      return count || 0;
    },
    enabled: !!id,
  });

  const { data: checklistCount = 0 } = useQuery({
    queryKey: ["ticket-checklists-count", id],
    queryFn: async () => {
      const { count, error } = await supabase.from("ticket_checklists").select("*", { count: "exact", head: true }).eq("ticket_id", id!);
      if (error) throw error;
      return count || 0;
    },
    enabled: !!id,
  });

  const { data: milestoneCount = 0 } = useQuery({
    queryKey: ["ticket-milestones-count", id],
    queryFn: async () => {
      const { count, error } = await supabase.from("ticket_milestones").select("*", { count: "exact", head: true }).eq("ticket_id", id!);
      if (error) throw error;
      return count || 0;
    },
    enabled: !!id,
  });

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

  const getAssetLink = () => {
    if (!ticket?.asset_name) return undefined;
    const asset = customerAssets.find((a: any) => a.asset_name === ticket.asset_name);
    return asset ? `/assets?asset=${asset.id}` : undefined;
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
    onSuccess: () => { refetchNotes(); setNoteText(""); toast.success("Note added"); },
    onError: (e) => toast.error(e.message),
  });

  const updateNote = useMutation({
    mutationFn: async ({ noteId, content }: { noteId: string; content: string }) => {
      const { error } = await supabase.from("ticket_notes").update({ content, updated_at: new Date().toISOString() }).eq("id", noteId);
      if (error) throw error;
    },
    onSuccess: () => { refetchNotes(); setEditingNoteId(null); setEditNoteText(""); toast.success("Note updated"); },
    onError: (e) => toast.error(e.message),
  });

  const deleteNote = useMutation({
    mutationFn: async (noteId: string) => {
      const { error } = await supabase.from("ticket_notes").delete().eq("id", noteId);
      if (error) throw error;
    },
    onSuccess: () => { refetchNotes(); toast.success("Note deleted"); },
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
      queryClient.invalidateQueries({ queryKey: ["ticket-charges"] });
      // Picking a work type can attach its checklist
      queryClient.invalidateQueries({ queryKey: ["ticket-checklists", id] });
      queryClient.invalidateQueries({ queryKey: ["ticket-checklists-count", id] });
      queryClient.invalidateQueries({ queryKey: ["dispatch"] });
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
      navigate(returnTo || "/tickets");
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
        ticket_id: id!, file_name: file.name, file_url: urlData.publicUrl, file_size: file.size, file_type: file.type,
      });
      if (dbError) throw dbError;
    },
    onSuccess: () => { refetchAttachments(); toast.success("File uploaded"); },
    onError: (e) => toast.error(e.message),
  });

  const deleteAttachment = useMutation({
    mutationFn: async (attachment: any) => {
      const url = new URL(attachment.file_url);
      const pathParts = url.pathname.split("/ticket-attachments/");
      if (pathParts[1]) await supabase.storage.from("ticket-attachments").remove([decodeURIComponent(pathParts[1])]);
      const { error } = await supabase.from("ticket_attachments").delete().eq("id", attachment.id);
      if (error) throw error;
    },
    onSuccess: () => { refetchAttachments(); toast.success("Attachment deleted"); },
    onError: (e) => toast.error(e.message),
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) Array.from(files).forEach((file) => uploadAttachment.mutate(file));
    e.target.value = "";
  };

  const startEdit = () => { setEditData({ ...ticket }); setEditing(true); };

  const saveEdit = () => {
    if (!editData) return;
    const updates = {
      customer_name: editData.customer_name, issue: editData.issue, description: editData.description,
      priority: editData.priority, status: editData.status, source: editData.source, sla: editData.sla,
      dispatcher_name: editData.dispatcher_name, engineer_name: editData.engineer_name,
      location_address: editData.location_address, asset_name: editData.asset_name,
      contact_phone: editData.contact_phone, resolution_notes: editData.resolution_notes,
      scheduled_date: editData.scheduled_date, support_mode: editData.support_mode,
      ticket_category: editData.ticket_category,
      work_type_id: editData.work_type_id,
    };
    updateTicket.mutate(updates, {
      onSuccess: () => {
        // Auto-create appointment if engineer + scheduled_date are set and weren't before
        const engineerSet = editData.engineer_name && editData.engineer_name !== "Unassigned";
        const dateSet = !!editData.scheduled_date;
        const prevEngineer = ticket?.engineer_name;
        const prevDate = ticket?.scheduled_date;
        const isNew = engineerSet && dateSet && (!prevEngineer || prevEngineer === "Unassigned" || !prevDate || editData.scheduled_date !== prevDate || editData.engineer_name !== prevEngineer);
        if (isNew) {
          supabase.from("appointments").insert({
            title: `Service Visit - ${ticket.ticket_number}`,
            customer_name: editData.customer_name || ticket.customer_name,
            dispatcher_name: editData.engineer_name,
            appointment_date: editData.scheduled_date,
            appointment_time: "09:00",
            duration: durationLabel(setup?.workTypes.find((w) => w.id === editData.work_type_id)?.duration_mins ?? 60),
            location: editData.location_address || ticket.location_address || null,
            type: editData.ticket_category || "Service Ticket",
            status: "Scheduled",
            ticket_id: id!,
            ticket_number: ticket.ticket_number,
          }).then(({ error }) => {
            if (error) toast.error(`Ticket saved, but no visit was booked: ${error.message}`);
            else {
              queryClient.invalidateQueries({ queryKey: ["ticket-appointments", id] });
              queryClient.invalidateQueries({ queryKey: ["ticket-appointments-count", id] });
              queryClient.invalidateQueries({ queryKey: ["appointments"] });
              toast.success("Appointment auto-created for scheduled date");
            }
          });
        }
        if (returnTo) navigate(returnTo);
      }
    });
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getCustomerLink = () => {
    const c = customers.find((c: any) => (ticket?.customer_id ? c.id === ticket.customer_id : c.name === ticket?.customer_name));
    return c ? `/customers/${c.id}` : undefined;
  };

  const getDispatcherLink = (name: string | null) => {
    if (!name || name === "Unassigned") return undefined;
    const d = dispatchers.find((d: any) => d.name === name);
    return d ? `/dispatchers/${d.id}` : `/coordinators`;
  };

  const getGoogleMapsLink = (address: string | null) => {
    if (!address) return undefined;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  };

  const computeAge = (from: string, to?: string) => {
    const ms = (to ? new Date(to).getTime() : Date.now()) - new Date(from).getTime();
    const hours = Math.floor(ms / 3600000);
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return days > 0 ? `${days}d ${remHours}h` : `${hours}h ${Math.floor((ms % 3600000) / 60000)}m`;
  };

  if (isLoading) return <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading ticket...</div>;
  if (!ticket) return <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Ticket not found</div>;

  const data = editing ? editData : ticket;
  const customerContact = customers.find((c: any) => c.name === ticket.customer_name);

  return (
    <div className="space-y-3">
      {/* === COMPACT HEADER BAR === */}
      <div className="bg-card rounded-lg border p-3">
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={() => navigate(returnTo || "/tickets")} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors mr-1">
            <ArrowLeft size={14} /> Back
          </button>

          <span className="font-mono text-primary font-bold text-base">{ticket.ticket_number}</span>

          <span className={`status-badge text-[10px] ${statusClass[data.status] || ""}`}>{data.status}</span>
          <span className={`status-badge text-[10px] ${priorityClass[data.priority] || ""}`}>{data.priority}</span>
          {(ticket as any).ticket_category && (
            <span className="text-[10px] px-1.5 py-0.5 rounded font-medium bg-accent text-accent-foreground">{(ticket as any).ticket_category}</span>
          )}
          {(ticket as any).ticket_type && (ticket as any).ticket_type !== "Issue" && (
            <span className="text-[10px] px-1.5 py-0.5 rounded font-medium bg-[hsl(var(--info))]/10 text-[hsl(var(--info))]">{(ticket as any).ticket_type}</span>
          )}
          {data.support_mode && (
            <span className="text-[10px] px-1.5 py-0.5 rounded font-medium bg-muted text-muted-foreground">{data.support_mode}</span>
          )}

          <div className="flex-1" />

          {/* Lifecycle summary */}
          <div className="hidden sm:flex items-center gap-3 text-[11px] text-muted-foreground mr-2">
            <span><Timer size={11} className="inline mr-0.5" /> {(ticket as any).closed_at ? `Closed in ${computeAge(ticket.created_at, (ticket as any).closed_at)}` : `Age: ${computeAge(ticket.created_at)}`}</span>
            {ticket.resolution_due_at && <span className="flex items-center gap-1">SLA: <SlaBadge ticket={ticket} /></span>}
          </div>

          {!editing ? (
            <>
              <Button variant="outline" size="sm" onClick={startEdit} className="gap-1 h-7 text-xs"><Edit size={12} /> Edit</Button>
              <Button variant="destructive" size="sm" onClick={() => setDeleteOpen(true)} className="gap-1 h-7 text-xs"><Trash2 size={12} /></Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={() => { setEditing(false); if (returnTo) navigate(returnTo); }} className="h-7 text-xs">Cancel</Button>
              <Button size="sm" onClick={saveEdit} disabled={updateTicket.isPending} className="gap-1 h-7 text-xs">
                <Save size={12} /> {updateTicket.isPending ? "Saving..." : "Save"}
              </Button>
            </>
          )}
        </div>

        {/* Issue title inline */}
        <div className="mt-2">
          {editing ? (
            <div className="flex items-center gap-2">
              <Input value={editData.issue} onChange={(e) => setEditData({ ...editData, issue: e.target.value })} className="text-sm font-semibold flex-1 h-8" />
              <Button variant="outline" size="sm" onClick={() => enrichText("issue")} disabled={enrichingField === "issue"} className="gap-1 h-7 text-xs shrink-0">
                {enrichingField === "issue" ? <RefreshCw size={11} className="animate-spin" /> : <Sparkles size={11} />} Enrich
              </Button>
            </div>
          ) : (
            <h1 className="text-sm font-semibold text-foreground">{ticket.issue}</h1>
          )}
          {editing ? (
            <div className="flex items-start gap-2 mt-1">
              <Textarea value={editData.description || ""} onChange={(e) => setEditData({ ...editData, description: e.target.value })} placeholder="Detailed description..." rows={2} className="flex-1 text-xs" />
              <Button variant="outline" size="sm" onClick={() => enrichText("description")} disabled={enrichingField === "description"} className="gap-1 h-7 text-xs shrink-0">
                {enrichingField === "description" ? <RefreshCw size={11} className="animate-spin" /> : <Sparkles size={11} />} Enrich
              </Button>
            </div>
          ) : (
            ticket.description && <p className="text-xs text-muted-foreground mt-0.5">{ticket.description}</p>
          )}
        </div>

        <TicketFieldSteps ticket={ticket} />
      </div>

      {/* === HORIZONTAL CUSTOMER SUMMARY BAR === */}
      <div className="bg-card rounded-lg border p-3">
        <div className="flex items-center gap-4 flex-wrap text-xs">
          <div className="flex items-center gap-1.5">
            <Users size={13} className="text-primary shrink-0" />
            <span className="text-muted-foreground">Customer:</span>
            <ClickableField label="Customer" value={ticket.customer_name} href={getCustomerLink()} />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground">Asset:</span>
            <ClickableField label="Asset" value={ticket.asset_name || "—"} href={getAssetLink()} />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground">Engineer:</span>
            <ClickableField label="Engineer" value={(ticket as any).engineer_name || "Unassigned"} href={getDispatcherLink((ticket as any).engineer_name)} />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground">Location:</span>
            {ticket.location_address ? (
              <a href={getGoogleMapsLink(ticket.location_address)} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1">
                <MapPin size={10} /> {ticket.location_address.substring(0, 25)}{ticket.location_address.length > 25 ? "..." : ""} <ExternalLink size={10} />
              </a>
            ) : <span className="text-foreground">—</span>}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground">Scheduled:</span>
            <span className="text-foreground">{ticket.scheduled_date || "—"}</span>
          </div>

          <div className="flex-1" />

          <Collapsible open={detailsOpen || editing} onOpenChange={setDetailsOpen}>
            <CollapsibleTrigger asChild>
              {!editing && (
                <button className="flex items-center gap-1 text-xs text-primary hover:underline">
                  {detailsOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                  {detailsOpen ? "Hide Details" : "Show All Details"}
                </button>
              )}
            </CollapsibleTrigger>
          </Collapsible>
        </div>

        <Collapsible open={detailsOpen || editing} onOpenChange={setDetailsOpen}>
          <CollapsibleContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 mt-3 border-t text-xs">
              <div>
                <span className="text-muted-foreground">Contact</span>
                <p className="text-sm text-foreground">{ticket.contact_phone || customerContact?.phone || "—"}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Coordinator</span>
                <div><ClickableField label="Dispatcher" value={ticket.dispatcher_name || "Unassigned"} href={getDispatcherLink(ticket.dispatcher_name)} /></div>
              </div>
              <div>
                <span className="text-muted-foreground">Source</span>
                <p className="text-sm text-foreground">{ticket.source || "Phone"}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Contact Person</span>
                <p className="text-sm text-foreground">{customerContact?.contact_person || "—"}</p>
              </div>

              {editing && (
                <>
                  <div className="col-span-2 md:col-span-4 grid grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Customer</Label>
                      <Select value={editData.customer_name} onValueChange={(v) => setEditData({ ...editData, customer_name: v })}>
                        <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>{customers.map((c: any) => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Contact Phone</Label>
                      <Input value={editData.contact_phone || ""} onChange={(e) => setEditData({ ...editData, contact_phone: e.target.value })} className="h-8 text-xs" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Asset</Label>
                      {customerAssets.length > 0 ? (
                        <Select value={editData.asset_name || ""} onValueChange={(v) => {
                          const asset = customerAssets.find((a: any) => a.asset_name === v);
                          setEditData({ ...editData, asset_name: v, location_address: asset?.site_address || editData.location_address });
                        }}>
                          <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Select asset" /></SelectTrigger>
                          <SelectContent>{customerAssets.map((a: any) => <SelectItem key={a.id} value={a.asset_name}>{a.asset_name} ({a.model || a.category})</SelectItem>)}</SelectContent>
                        </Select>
                      ) : (
                        <Input value={editData.asset_name || ""} onChange={(e) => setEditData({ ...editData, asset_name: e.target.value })} className="h-8 text-xs" />
                      )}
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Location / Site</Label>
                      <Input value={editData.location_address || ""} onChange={(e) => setEditData({ ...editData, location_address: e.target.value })} className="h-8 text-xs" />
                    </div>
                  </div>
                  <div className="col-span-2 md:col-span-4 grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Priority</Label>
                      <Select value={editData.priority} onValueChange={(v) => setEditData({ ...editData, priority: v })}>
                        <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>{["Critical", "High", "Medium", "Low"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Status</Label>
                      <Select value={editData.status} onValueChange={(v) => setEditData({ ...editData, status: v })}>
                        <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>{["Open", "In Progress", "Escalated", "Resolved"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Source</Label>
                      <Select value={editData.source || "Phone"} onValueChange={(v) => setEditData({ ...editData, source: v })}>
                        <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>{["Phone", "Email", "Walk-in", "Portal", "WhatsApp", "Referral"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    {!ticket.contract_id && ticket.ticket_type !== "Preventive Maintenance" && (
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">SLA hours (no contract)</Label>
                      <Input value={editData.sla || ""} onChange={(e) => setEditData({ ...editData, sla: e.target.value })} className="h-8 text-xs" placeholder="e.g. 4h, 8h" />
                    </div>
                    )}
                  </div>
                  <div className="col-span-2 md:col-span-4 grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Ticket Category</Label>
                      <Select value={editData.ticket_category || "Service Ticket"} onValueChange={(v) => setEditData({ ...editData, ticket_category: v })}>
                        <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>{TICKET_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Support Mode</Label>
                      <Select value={editData.support_mode || "Site Visit"} onValueChange={(v) => setEditData({ ...editData, support_mode: v })}>
                        <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>{["Phone Support", "Site Visit", "Escalated to OEM", "Repair Center"].map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Coordinator</Label>
                      <Select value={editData.dispatcher_name || "Unassigned"} onValueChange={(v) => setEditData({ ...editData, dispatcher_name: v })}>
                        <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Unassigned">Unassigned</SelectItem>
                          {dispatchers.map((d: any) => <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Scheduled Date</Label>
                      <Input type="date" value={editData.scheduled_date || ""} onChange={(e) => setEditData({ ...editData, scheduled_date: e.target.value })} className="h-8 text-xs" />
                    </div>
                  </div>
                  <div className="col-span-2 md:col-span-4 space-y-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Work Type</Label>
                      <Select
                        value={editData.work_type_id || "none"}
                        onValueChange={(v) => setEditData({ ...editData, work_type_id: v === "none" ? null : v })}
                      >
                        <SelectTrigger className="h-8 text-xs" aria-label="Work Type"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">None</SelectItem>
                          {setup?.workTypes.filter((w) => w.is_active || w.id === editData.work_type_id).map((w) => <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Service Engineer</Label>
                      <Select value={editData.engineer_name || "Unassigned"} onValueChange={(v) => setEditData({ ...editData, engineer_name: v })}>
                        <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Unassigned">Unassigned</SelectItem>
                          {dispatchers.map((d: any) => <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <EngineerRecommendation
                        assetCategory={customerAssets.find((a: any) => a.asset_name === editData.asset_name)?.category}
                        workTypeId={editData.work_type_id}
                        ticketId={ticket.id}
                        location={editData.location_address}
                        customerCity={customerMatch?.city}
                        date={editData.scheduled_date}
                        onSelect={(name) => setEditData({ ...editData, engineer_name: name })}
                      />
                    </div>
                  </div>
                </>
              )}

              {!editing && (
                <div className="col-span-2 md:col-span-4 text-xs text-muted-foreground pt-1 border-t">
                  Created: {format(new Date(ticket.created_at), "MMM d, yyyy h:mm a")}
                </div>
              )}
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>

      <TicketEntitlement ticket={ticket} />

      <TicketWorkType ticket={ticket} />

      {/* === QUICK ACCESS BUTTONS === */}
      <div className="flex gap-2 flex-wrap">
        <Button variant={activeTab === "activity" ? "default" : "outline"} size="sm" className="gap-1.5 h-8 text-xs" onClick={() => setActiveTab("activity")}>
          <MessageSquare size={13} /> Notes ({ticketNotes.length})
        </Button>
        <Button variant={activeTab === "checkin" ? "default" : "outline"} size="sm" className="gap-1.5 h-8 text-xs" onClick={() => setActiveTab("checkin")}>
          <LogIn size={13} /> Check In/Out
        </Button>
        <Button variant={activeTab === "appointments" ? "default" : "outline"} size="sm" className="gap-1.5 h-8 text-xs" onClick={() => setActiveTab("appointments")}>
          <Calendar size={13} /> Appointments ({appointmentCount})
        </Button>
        <Button variant={activeTab === "spares" ? "default" : "outline"} size="sm" className="gap-1.5 h-8 text-xs" onClick={() => setActiveTab("spares")}>
          <Wrench size={13} /> Spare Parts ({spareCount})
        </Button>
        <Button variant={activeTab === "charges" ? "default" : "outline"} size="sm" className="gap-1.5 h-8 text-xs" onClick={() => setActiveTab("charges")}>
          <IndianRupee size={13} /> Charges ({chargeCount})
        </Button>
        <Button variant={activeTab === "checklist" ? "default" : "outline"} size="sm" className="gap-1.5 h-8 text-xs" onClick={() => setActiveTab("checklist")}>
          <ClipboardCheck size={13} /> Checklists ({checklistCount})
        </Button>
        <Button variant={activeTab === "attachments" ? "default" : "outline"} size="sm" className="gap-1.5 h-8 text-xs" onClick={() => setActiveTab("attachments")}>
          <Paperclip size={13} /> Files ({attachments.length})
        </Button>
        <Button variant={activeTab === "milestones" ? "default" : "outline"} size="sm" className="gap-1.5 h-8 text-xs" onClick={() => setActiveTab("milestones")}>
          <Milestone size={13} /> Milestones ({milestoneCount})
        </Button>
        <Button variant={activeTab === "ai" ? "default" : "outline"} size="sm" className="gap-1.5 h-8 text-xs" onClick={() => setActiveTab("ai")}>
          <Brain size={13} /> AI Insights
        </Button>
        <Button variant={activeTab === "kb" ? "default" : "outline"} size="sm" className="gap-1.5 h-8 text-xs" onClick={() => setActiveTab("kb")}>
          <BookOpen size={13} /> Knowledge
        </Button>
      </div>

      {/* === MAIN CONTENT AREA (full width) === */}
      <div>
          {/* === TAB CONTENT === */}
          {activeTab === "activity" && (
            <div className="bg-card rounded-lg border p-4">
              <h2 className="font-semibold text-sm text-foreground border-b pb-2 mb-3 flex items-center gap-2">
                <MessageSquare size={14} /> Resolution Notes
              </h2>
              <div className="flex gap-2 mb-3">
                <Textarea value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Add a resolution note..." rows={2} className="flex-1 text-xs" />
                <Button size="sm" onClick={() => noteText.trim() && addNote.mutate(noteText.trim())} disabled={!noteText.trim() || addNote.isPending} className="self-end gap-1 h-8">
                  <Plus size={12} /> Add
                </Button>
              </div>
              {ticketNotes.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">No resolution notes yet.</p>
              ) : (
                <div className="space-y-2 max-h-[60vh] overflow-y-auto">
                  {ticketNotes.map((note: any) => (
                    <div key={note.id} className="p-2.5 bg-muted/50 rounded-lg group">
                      {editingNoteId === note.id ? (
                        <div className="space-y-2">
                          <Textarea value={editNoteText} onChange={(e) => setEditNoteText(e.target.value)} rows={2} className="text-xs" />
                          <div className="flex gap-2">
                            <Button size="sm" className="h-7 text-xs" onClick={() => updateNote.mutate({ noteId: note.id, content: editNoteText })} disabled={updateNote.isPending}>Save</Button>
                            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setEditingNoteId(null)}>Cancel</Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="text-xs text-foreground whitespace-pre-wrap">{note.content}</p>
                          <div className="flex items-center justify-between mt-1.5">
                            <div className="text-[10px] text-muted-foreground">
                              {format(new Date(note.created_at), "MMM d, yyyy h:mm a")}
                              {note.updated_at !== note.created_at && <span className="ml-1 italic">(edited)</span>}
                            </div>
                            <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => { setEditingNoteId(note.id); setEditNoteText(note.content); }}><Pencil size={10} /></Button>
                              <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => deleteNote.mutate(note.id)}><X size={10} className="text-destructive" /></Button>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {ticket.resolution_notes && (
                <div className="mt-2 pt-2 border-t">
                  <p className="text-[10px] text-muted-foreground mb-0.5">Legacy Note</p>
                  <p className="text-xs text-foreground">{ticket.resolution_notes}</p>
                </div>
              )}
            </div>
          )}

          {activeTab === "checkin" && (
            <>
              <TicketCheckInOut ticketId={id!} ticketNumber={ticket.ticket_number} customerName={ticket.customer_name} siteAddress={ticket.location_address} />
              <div className="bg-card rounded-lg border p-5 mb-4">
                <h2 className="font-semibold text-sm text-foreground border-b pb-2 mb-3">Before &amp; After Photos</h2>
                <ServicePhotos ticketId={id!} />
              </div>
            </>
          )}

          {activeTab === "appointments" && (
            <TicketAppointments ticketId={id!} ticketNumber={ticket.ticket_number} customerName={ticket.customer_name} locationAddress={ticket.location_address} engineerName={ticket.engineer_name} defaultDuration={durationLabel(setup?.workTypes.find((w) => w.id === ticket.work_type_id)?.duration_mins ?? 60)} />
          )}

          {activeTab === "spares" && (
            <TicketSpareRequest ticketId={id!} ticketNumber={ticket.ticket_number} />
          )}

          {activeTab === "charges" && <TicketCharges ticket={ticket} />}

          {activeTab === "checklist" && (
            <TicketChecklist ticketId={id!} assetName={ticket.asset_name} />
          )}

          {activeTab === "attachments" && (
            <div className="bg-card rounded-lg border p-4">
              <div className="flex items-center justify-between border-b pb-2 mb-3">
                <h2 className="font-semibold text-sm text-foreground flex items-center gap-2">
                  <Paperclip size={14} /> Attachments ({attachments.length})
                </h2>
                <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} className="gap-1.5 h-7 text-xs" disabled={uploadAttachment.isPending}>
                  <Upload size={12} /> {uploadAttachment.isPending ? "Uploading..." : "Upload"}
                </Button>
                <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFileChange} />
              </div>
              {attachments.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-6">No attachments yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {attachments.map((att: any) => (
                    <div key={att.id} className="flex items-center gap-2 p-2 bg-muted/50 rounded group">
                      <FileText size={14} className="text-primary shrink-0" />
                      <div className="flex-1 min-w-0">
                        <a href={att.file_url} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-foreground hover:text-primary truncate block">{att.file_name}</a>
                        <div className="text-[10px] text-muted-foreground">{att.file_size ? formatFileSize(att.file_size) : "—"} · {format(new Date(att.created_at), "MMM d, yyyy")}</div>
                      </div>
                      <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100" onClick={() => deleteAttachment.mutate(att)}><X size={12} className="text-destructive" /></Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "milestones" && (
            <TicketMilestones ticketId={id!} ticketData={ticket} />
          )}

          {activeTab === "ai" && (
            <div className="space-y-3">
              <TicketAIAnalysis ticketId={id!} />
              <TicketCustomerSummary ticketId={id!} customerName={ticket.customer_name} />
            </div>
          )}

          {activeTab === "kb" && (
            <TicketKnowledgeArticles issue={ticket.issue} assetName={ticket.asset_name} description={ticket.description} />
          )}
        </div>

      {/* Delete confirmation */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete Ticket?</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">This will permanently delete ticket <strong>{ticket.ticket_number}</strong> and all its data.</p>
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
