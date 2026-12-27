import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import ServicePhotos from "@/components/field/ServicePhotos";
import SignaturePad from "@/components/field/SignaturePad";
import { useAuth } from "@/contexts/AuthContext";
import { useFieldRules } from "@/hooks/useFieldRules";
import { supabase } from "@/integrations/supabase/client";
import { fetchTicketParts } from "@/lib/serviceReport";

const closureTypes = ["Resolved", "Workaround", "Cannot Reproduce", "Duplicate", "Customer Withdrew", "No Fix Available"];

type Ticket = { id: string; ticket_number: string; customer_name: string };

type Props = {
  /** Fixes the dialog to one ticket; otherwise the user picks one. */
  ticket?: Ticket;
  onClose: () => void;
  onClosed?: (ticketId: string) => void;
};

export default function CloseCaseDialog({ ticket, onClose, onClosed }: Props) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { allowUnsigned } = useFieldRules();
  const [ticketId, setTicketId] = useState(ticket?.id ?? "");
  const [signature, setSignature] = useState<string | null>(null);
  const [signer, setSigner] = useState("");
  const [form, setForm] = useState({ closure_type: "Resolved", root_cause: "", resolution_summary: "", parts_used: "", labor_hours: "0", follow_up_required: false, follow_up_date: "", follow_up_notes: "" });

  const { data: tickets = [] } = useQuery({
    queryKey: ["tickets-for-closure"],
    enabled: !ticket,
    queryFn: async () => {
      const { data, error } = await supabase.from("tickets").select("id, ticket_number, customer_name").order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      return data;
    },
  });
  const selected = ticket ?? tickets.find((t) => t.id === ticketId);

  const { data: recorded } = useQuery({
    queryKey: ["closure-recorded", ticketId, selected?.ticket_number],
    enabled: !!selected,
    gcTime: 0,
    queryFn: async () => {
      const [parts, items] = await Promise.all([
        fetchTicketParts(ticketId, selected!.ticket_number),
        supabase.from("ticket_checklist_items").select("result, is_required, ticket_checklists!inner(ticket_id)").eq("ticket_checklists.ticket_id", ticketId),
      ]);
      if (items.error) throw items.error;
      return { parts, unchecked: items.data.filter((i) => i.is_required && (!i.result || i.result === "pending")).length };
    },
  });

  const close = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("case_closures").insert({
        ticket_id: ticketId,
        ticket_number: selected!.ticket_number,
        customer_name: selected!.customer_name,
        closure_type: form.closure_type,
        root_cause: form.root_cause || null,
        resolution_summary: form.resolution_summary || null,
        parts_used: form.parts_used || null,
        labor_hours: parseFloat(form.labor_hours) || 0,
        follow_up_required: form.follow_up_required,
        follow_up_date: form.follow_up_date || null,
        follow_up_notes: form.follow_up_notes || null,
        closed_by: user?.id,
        signature_data: signature,
        signed_by_name: signature ? signer.trim() : null,
        signed_at: signature ? new Date().toISOString() : null,
      });
      if (error) throw error;
      const { error: ticketError } = await supabase.from("tickets").update({ status: "Resolved", resolution_notes: form.resolution_summary || null, updated_at: new Date().toISOString() }).eq("id", ticketId);
      if (ticketError) throw ticketError;
    },
    onSuccess: () => {
      for (const key of ["case-closures", "tickets", "ticket", "ticket-closure", "dispatch"]) queryClient.invalidateQueries({ queryKey: [key] });
      toast.success("Case closed");
      onClose();
      onClosed?.(ticketId);
    },
    onError: (e) => toast.error(e.message),
  });

  const needsName = !!signature && !signer.trim();
  const needsSignature = !allowUnsigned && !signature;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[92vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Close Service Case{ticket ? `: ${ticket.ticket_number}` : ""}</DialogTitle></DialogHeader>
        <div className="space-y-3 pt-2">
          {!ticket && (
            <div className="space-y-1.5">
              <Label>Service Ticket *</Label>
              <Select value={ticketId} onValueChange={setTicketId}>
                <SelectTrigger aria-label="Service Ticket"><SelectValue placeholder="Select ticket" /></SelectTrigger>
                <SelectContent>{tickets.map((t) => <SelectItem key={t.id} value={t.id}>{t.ticket_number} — {t.customer_name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Closure Type</Label>
              <Select value={form.closure_type} onValueChange={(v) => setForm({ ...form, closure_type: v })}>
                <SelectTrigger aria-label="Closure Type"><SelectValue /></SelectTrigger>
                <SelectContent>{closureTypes.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label htmlFor="labor-hours">Labor Hours</Label><Input id="labor-hours" type="number" min={0} value={form.labor_hours} onChange={(e) => setForm({ ...form, labor_hours: e.target.value })} /></div>
          </div>
          <div className="space-y-1.5"><Label htmlFor="resolution">Work done / resolution</Label><Textarea id="resolution" value={form.resolution_summary} onChange={(e) => setForm({ ...form, resolution_summary: e.target.value })} placeholder="How was it resolved? The customer sees this." rows={2} /></div>
          <div className="space-y-1.5"><Label htmlFor="root-cause">Root Cause</Label><Textarea id="root-cause" value={form.root_cause} onChange={(e) => setForm({ ...form, root_cause: e.target.value })} placeholder="What caused the issue?" rows={2} /></div>

          {recorded && (
            <div className="rounded-md bg-muted/50 p-2.5 text-xs text-muted-foreground space-y-1">
              <p>Parts recorded on this ticket: {recorded.parts.length ? recorded.parts.map((p) => `${p.name} × ${p.quantity}`).join(", ") : "none"}</p>
              {recorded.unchecked > 0 && <p className="text-[hsl(var(--warning))]">{recorded.unchecked} required checklist item(s) not checked yet.</p>}
            </div>
          )}
          <div className="space-y-1.5"><Label htmlFor="other-parts">Other parts (not recorded above)</Label><Input id="other-parts" value={form.parts_used} onChange={(e) => setForm({ ...form, parts_used: e.target.value })} /></div>

          {ticketId && <ServicePhotos key={ticketId} ticketId={ticketId} />}

          <div className="flex items-center gap-2">
            <Checkbox id="follow-up" checked={form.follow_up_required} onCheckedChange={(c) => setForm({ ...form, follow_up_required: !!c })} />
            <Label htmlFor="follow-up" className="text-sm">Follow-up required</Label>
          </div>
          {form.follow_up_required && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Follow-up Date</Label><Input type="date" min={format(new Date(), "yyyy-MM-dd")} value={form.follow_up_date} onChange={(e) => setForm({ ...form, follow_up_date: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>Follow-up Notes</Label><Input value={form.follow_up_notes} onChange={(e) => setForm({ ...form, follow_up_notes: e.target.value })} /></div>
            </div>
          )}

          <div className="space-y-2 border-t pt-3">
            <p className="text-sm font-medium text-foreground">Customer sign-off {allowUnsigned ? "(can be added later)" : "*"}</p>
            <div className="space-y-1">
              <Label htmlFor="signer" className="text-xs">Signer's name</Label>
              <Input id="signer" value={signer} onChange={(e) => setSigner(e.target.value)} />
            </div>
            <SignaturePad onChange={setSignature} />
          </div>

          {(needsName || needsSignature) && (
            <p className="text-xs text-muted-foreground">{needsSignature ? "Your company requires the customer's signature to close a case." : "Add the signer's name."}</p>
          )}
          <Button onClick={() => close.mutate()} className="w-full" disabled={close.isPending || !selected || needsName || needsSignature}>
            {close.isPending ? "Closing..." : "Close Case"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
