import { useState, useRef } from "react";
import { ClipboardCheck, Plus, Camera, CheckCircle, XCircle, MinusCircle, Loader2, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const resultIcons: Record<string, any> = {
  pass: <CheckCircle size={16} className="text-[hsl(var(--success))]" />,
  fail: <XCircle size={16} className="text-destructive" />,
  na: <MinusCircle size={16} className="text-muted-foreground" />,
  pending: <div className="w-4 h-4 rounded-full border-2 border-muted-foreground" />,
};

interface TicketChecklistProps {
  ticketId: string;
  assetName?: string | null;
}

export default function TicketChecklist({ ticketId, assetName }: TicketChecklistProps) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [activeItemId, setActiveItemId] = useState<string | null>(null);

  const { data: ticketChecklists = [] } = useQuery({
    queryKey: ["ticket-checklists", ticketId],
    queryFn: async () => {
      const { data, error } = await supabase.from("ticket_checklists").select("*, ticket_checklist_items(*)").eq("ticket_id", ticketId).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: templates = [] } = useQuery({
    queryKey: ["checklist-templates"],
    queryFn: async () => {
      const { data, error } = await supabase.from("checklist_templates").select("*, checklist_template_items(*)").order("name");
      if (error) throw error;
      return data;
    },
  });

  const addChecklist = useMutation({
    mutationFn: async () => {
      const tmpl = templates.find((t: any) => t.id === selectedTemplate);
      if (!tmpl) throw new Error("Template not found");
      const { data: checklist, error } = await supabase.from("ticket_checklists").insert({
        ticket_id: ticketId, template_id: tmpl.id, template_name: tmpl.name,
      }).select().single();
      if (error) throw error;
      const sortedItems = [...(tmpl.checklist_template_items || [])].sort((a: any, b: any) => a.item_order - b.item_order);
      if (sortedItems.length > 0) {
        const { error: itemErr } = await supabase.from("ticket_checklist_items").insert(
          sortedItems.map((i: any) => ({
            checklist_id: checklist.id, item_order: i.item_order, title: i.title, description: i.description, is_required: i.is_required,
          }))
        );
        if (itemErr) throw itemErr;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-checklists", ticketId] });
      setAddOpen(false);
      setSelectedTemplate("");
      toast.success("Checklist added");
    },
    onError: (e) => toast.error(e.message),
  });

  const updateItem = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: any }) => {
      const { error } = await supabase.from("ticket_checklist_items").update({ ...updates, completed_at: updates.result && updates.result !== "pending" ? new Date().toISOString() : null }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["ticket-checklists", ticketId] }),
  });

  const uploadPhoto = useMutation({
    mutationFn: async ({ itemId, file }: { itemId: string; file: File }) => {
      const path = `${ticketId}/${itemId}/${Date.now()}_${file.name}`;
      const { error: uploadErr } = await supabase.storage.from("checklist-photos").upload(path, file);
      if (uploadErr) throw uploadErr;
      const { data: urlData } = supabase.storage.from("checklist-photos").getPublicUrl(path);
      // Get current photos
      const { data: item } = await supabase.from("ticket_checklist_items").select("photo_urls").eq("id", itemId).single();
      const currentPhotos = (item?.photo_urls as string[]) || [];
      const { error } = await supabase.from("ticket_checklist_items").update({ photo_urls: [...currentPhotos, urlData.publicUrl] }).eq("id", itemId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-checklists", ticketId] });
      toast.success("Photo uploaded");
    },
    onError: (e) => toast.error(e.message),
  });

  const markComplete = useMutation({
    mutationFn: async (checklistId: string) => {
      const { error } = await supabase.from("ticket_checklists").update({ status: "Completed", completed_at: new Date().toISOString() }).eq("id", checklistId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-checklists", ticketId] });
      toast.success("Checklist completed");
    },
  });

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && activeItemId) uploadPhoto.mutate({ itemId: activeItemId, file });
    e.target.value = "";
  };

  return (
    <div className="bg-card rounded-lg border p-5 mb-4">
      <div className="flex items-center justify-between border-b pb-2 mb-3">
        <h2 className="font-semibold text-sm text-foreground flex items-center gap-2">
          <ClipboardCheck size={14} /> Service Checklists ({ticketChecklists.length})
        </h2>
        <Button variant="outline" size="sm" onClick={() => setAddOpen(true)} className="gap-1.5 h-7 text-xs">
          <Plus size={12} /> Add Checklist
        </Button>
      </div>

      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />

      {ticketChecklists.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">No checklists attached. Add one from a template.</p>
      ) : (
        <div className="space-y-4">
          {ticketChecklists.map((cl: any) => {
            const sortedItems = [...(cl.ticket_checklist_items || [])].sort((a: any, b: any) => a.item_order - b.item_order);
            const completed = sortedItems.filter((i: any) => i.result && i.result !== "pending").length;
            const total = sortedItems.length;
            return (
              <div key={cl.id} className="border rounded-lg">
                <div className="flex items-center gap-3 p-3 border-b bg-muted/30">
                  <ClipboardCheck size={16} className="text-primary" />
                  <div className="flex-1">
                    <span className="text-sm font-medium text-foreground">{cl.template_name}</span>
                    <span className="text-xs text-muted-foreground ml-2">({completed}/{total} done)</span>
                  </div>
                  <span className={`status-badge text-[10px] ${cl.status === "Completed" ? "status-resolved" : "status-progress"}`}>{cl.status}</span>
                  {cl.status !== "Completed" && completed === total && total > 0 && (
                    <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => markComplete.mutate(cl.id)}>
                      <CheckCircle size={12} /> Complete
                    </Button>
                  )}
                </div>
                <div className="divide-y">
                  {sortedItems.map((item: any) => (
                    <div key={item.id} className="p-3 space-y-2">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5">{resultIcons[item.result || "pending"]}</div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm text-foreground">{item.title}{item.is_required && <span className="text-destructive ml-0.5">*</span>}</div>
                          {item.description && <div className="text-xs text-muted-foreground">{item.description}</div>}
                        </div>
                        <div className="flex items-center gap-1">
                          {["pass", "fail", "na"].map((r) => (
                            <button
                              key={r}
                              onClick={() => updateItem.mutate({ id: item.id, updates: { result: r } })}
                              className={`px-2 py-1 text-[10px] font-medium rounded transition-colors ${item.result === r ? (r === "pass" ? "bg-[hsl(142,50%,90%)] text-[hsl(142,60%,25%)]" : r === "fail" ? "bg-[hsl(0,60%,92%)] text-[hsl(0,60%,35%)]" : "bg-muted text-muted-foreground") : "bg-muted/50 text-muted-foreground hover:bg-muted"}`}
                            >
                              {r.toUpperCase()}
                            </button>
                          ))}
                          <button
                            onClick={() => { setActiveItemId(item.id); fileInputRef.current?.click(); }}
                            className="p-1 rounded hover:bg-muted transition-colors text-muted-foreground"
                            title="Add photo"
                          >
                            <Camera size={14} />
                          </button>
                        </div>
                      </div>
                      {/* Notes */}
                      <Textarea
                        value={item.notes || ""}
                        onChange={(e) => updateItem.mutate({ id: item.id, updates: { notes: e.target.value } })}
                        placeholder="Add notes..."
                        rows={1}
                        className="text-xs h-7 min-h-[28px]"
                      />
                      {/* Photos */}
                      {(item.photo_urls as string[])?.length > 0 && (
                        <div className="flex gap-2 flex-wrap">
                          {(item.photo_urls as string[]).map((url: string, i: number) => (
                            <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="block w-16 h-16 rounded border overflow-hidden hover:opacity-80 transition-opacity">
                              <img src={url} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Checklist Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Service Checklist</DialogTitle></DialogHeader>
          <div>
            <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
              <SelectTrigger><SelectValue placeholder="Select a checklist template" /></SelectTrigger>
              <SelectContent>
                {templates.map((t: any) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name} ({t.asset_category} · {t.service_type})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {templates.length === 0 && <p className="text-xs text-muted-foreground mt-2">No templates available. Create one in Checklist Templates first.</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={() => addChecklist.mutate()} disabled={!selectedTemplate || addChecklist.isPending}>
              {addChecklist.isPending ? "Adding..." : "Add Checklist"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
