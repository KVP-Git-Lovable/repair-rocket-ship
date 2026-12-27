import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Plus, Video, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { isWebLink, openRemoteCall, recommendedParts } from "@/lib/remoteFix";

type Ticket = { id: string; ticket_number: string; customer_name: string; issue: string; status: string };

const OUTCOMES = [
  { value: "Fixed remotely", help: "Resolves the ticket, closes the case and cancels any booked visit." },
  { value: "Needs site visit", help: "Keeps the ticket open and notes the parts to bring." },
  { value: "Could not connect", help: "The call did not happen. You can try again." },
];

export default function RemoteFixDialog({ ticket, onClose }: { ticket: Ticket; onClose: () => void }) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [expert, setExpert] = useState("");
  const [link, setLink] = useState("");
  const [outcome, setOutcome] = useState("");
  const [notes, setNotes] = useState("");
  const [parts, setParts] = useState<{ spare_part_id: string; name: string; sku: string | null; quantity: number }[]>([]);
  const [partId, setPartId] = useState("");
  const [quantity, setQuantity] = useState("1");

  const calls = useQuery({
    queryKey: ["ticket-remote-fix", ticket.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("escalations")
        .select("*")
        .eq("ticket_id", ticket.id)
        .not("video_call_scheduled_at", "is", null)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const openCall = calls.data?.find((c) => openRemoteCall(c));
  const past = calls.data?.filter((c) => c.triage_outcome) ?? [];

  const { data: spares = [] } = useQuery({
    queryKey: ["spare-parts-for-remote-fix"],
    queryFn: async () => {
      const { data, error } = await supabase.from("spare_parts").select("id, name, sku").order("name");
      if (error) throw error;
      return data;
    },
  });

  const refresh = () => {
    for (const key of ["ticket-remote-fix", "video-calls", "escalations", "dispatch", "ticket", "tickets", "ticket-closure", "case-closures", "appointments", "ticket-appointments"]) {
      queryClient.invalidateQueries({ queryKey: [key] });
    }
  };

  const linkInvalid = !!link.trim() && !isWebLink(link);

  const start = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("escalations").insert({
        ticket_id: ticket.id,
        ticket_number: ticket.ticket_number,
        customer_name: ticket.customer_name,
        escalation_level: "L2",
        reason: "Remote fix attempt",
        description: ticket.issue,
        escalated_to: expert.trim(),
        escalated_by: user?.id,
        video_call_scheduled_at: new Date().toISOString(),
        video_call_url: link.trim() || null,
        status: "In Progress",
      });
      if (error) throw error;
    },
    onSuccess: () => { refresh(); toast.success("Remote fix started"); },
    onError: (e) => toast.error(e.message),
  });

  const finish = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("finish_remote_fix", { _call_id: openCall!.id, _outcome: outcome, _notes: notes, _parts: parts });
      if (error) throw error;
    },
    onSuccess: () => {
      refresh();
      toast.success(outcome === "Fixed remotely" ? "Fixed remotely. Ticket resolved." : "Outcome saved");
      onClose();
    },
    onError: (e) => toast.error(e.message),
  });

  const addPart = () => {
    const spare = spares.find((s) => s.id === partId);
    if (!spare) return;
    const qty = Math.max(1, Math.round(Number(quantity)) || 1);
    setParts((list) => [...list.filter((p) => p.spare_part_id !== spare.id), { spare_part_id: spare.id, name: spare.name, sku: spare.sku, quantity: qty }]);
    setPartId("");
    setQuantity("1");
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Attempt Remote Fix: {ticket.ticket_number}</DialogTitle>
          <DialogDescription>Try solving it on an expert video call before sending someone to site.</DialogDescription>
        </DialogHeader>

        {calls.error && <p className="text-sm text-destructive">{calls.error.message}</p>}
        {calls.isLoading && <p className="text-sm text-muted-foreground">Loading...</p>}

        {calls.data && !openCall && ticket.status !== "Resolved" && (
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="expert">Expert *</Label>
              <Input id="expert" value={expert} onChange={(e) => setExpert(e.target.value)} placeholder="Who is taking the call?" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="meeting-link">Meeting link</Label>
              <Input id="meeting-link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://... (Meet, Zoom, Teams)" />
              {linkInvalid && <p className="text-xs text-destructive">Start the link with https://</p>}
            </div>
            <Button
              className="gap-1.5 w-full"
              disabled={!expert.trim() || linkInvalid || start.isPending}
              onClick={() => {
                // Opened straight from the click so the browser doesn't block it
                if (link.trim()) window.open(link.trim(), "_blank", "noopener,noreferrer");
                start.mutate();
              }}
            >
              <Video size={14} /> {start.isPending ? "Starting..." : "Start video call"}
            </Button>
          </div>
        )}

        {openCall && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-sm">
              <span>
                Call with <span className="font-medium">{openCall.escalated_to || "expert"}</span>
                <span className="block text-xs text-muted-foreground">{format(new Date(openCall.video_call_scheduled_at!), "d MMM, h:mm a")}</span>
              </span>
              {isWebLink(openCall.video_call_url) ? (
                <Button asChild size="sm" variant="outline" className="gap-1.5">
                  <a href={openCall.video_call_url!} target="_blank" rel="noopener noreferrer"><Video size={13} /> Join call</a>
                </Button>
              ) : (
                <span className="text-xs text-muted-foreground">No meeting link saved</span>
              )}
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-foreground mb-1">How did it go?</legend>
              <RadioGroup value={outcome} onValueChange={setOutcome}>
                {OUTCOMES.filter((o) => o.value !== "Fixed remotely" || ticket.status !== "Resolved").map((o) => (
                  <label key={o.value} className="flex cursor-pointer items-start gap-2 rounded-md border p-2.5">
                    <RadioGroupItem value={o.value} aria-label={o.value} className="mt-0.5" />
                    <span>
                      <span className="block text-sm font-medium text-foreground">{o.value}</span>
                      <span className="block text-xs text-muted-foreground">{o.help}</span>
                    </span>
                  </label>
                ))}
              </RadioGroup>
            </fieldset>

            <div className="space-y-1">
              <Label htmlFor="call-notes">{outcome === "Fixed remotely" ? "How was it fixed? * (the customer sees this)" : "Notes"}</Label>
              <Textarea id="call-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
            </div>

            {outcome === "Needs site visit" && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-foreground">Recommended parts for the visit</p>
                <div className="flex gap-2">
                  <Select value={partId} onValueChange={setPartId}>
                    <SelectTrigger className="flex-1" aria-label="Part"><SelectValue placeholder="Choose a part" /></SelectTrigger>
                    <SelectContent>{spares.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                  </Select>
                  <Input type="number" min={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} aria-label="Quantity" className="w-20" />
                  <Button type="button" variant="outline" className="gap-1" onClick={addPart} disabled={!partId}><Plus size={14} /> Add</Button>
                </div>
                {parts.map((p) => (
                  <div key={p.spare_part_id} className="flex items-center justify-between rounded bg-muted px-2 py-1 text-xs">
                    <span>{p.name} × {p.quantity}</span>
                    <button type="button" aria-label={`Remove ${p.name}`} onClick={() => setParts((list) => list.filter((x) => x.spare_part_id !== p.spare_part_id))}><X size={12} /></button>
                  </div>
                ))}
              </div>
            )}

            <Button className="w-full" disabled={!outcome || (outcome === "Fixed remotely" && !notes.trim()) || finish.isPending} onClick={() => finish.mutate()}>
              {finish.isPending ? "Saving..." : "Save outcome"}
            </Button>
          </div>
        )}

        {past.length > 0 && (
          <div className="border-t pt-3 space-y-2">
            <p className="text-xs font-semibold text-muted-foreground">Earlier attempts</p>
            {past.map((c) => (
              <div key={c.id} className="rounded-md bg-muted/50 p-2 text-xs">
                <span className="font-medium text-foreground">{c.triage_outcome}</span>
                <span className="text-muted-foreground"> · {c.escalated_to || "Expert"} · {format(new Date(c.video_call_scheduled_at!), "d MMM")}</span>
                {c.triage_notes && <p className="text-muted-foreground">{c.triage_notes}</p>}
                {recommendedParts(c.recommended_parts).length > 0 && (
                  <p className="text-muted-foreground">Parts: {recommendedParts(c.recommended_parts).map((p) => `${p.name} × ${p.quantity}`).join(", ")}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
