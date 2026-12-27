import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, IndianRupee, Pencil, Plus, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTicketContract } from "@/hooks/useTicketContract";
import { formatRupees, LINE_TYPES, priceLines, type LineType } from "@/lib/billing";

type Line = Tables<"ticket_line_items">;
type Form = { id: string | null; fromBag: boolean; type: LineType; description: string; quantity: string; unitPrice: string; coverage: string; engineerId: string; bagItemId: string };

const typeInfo = (type: string) => LINE_TYPES.find((t) => t.value === type) ?? LINE_TYPES[4];
const PAGE = 1000;

/** Every line under the contract (they share its included hours and spares value), else this ticket's. */
async function fetchLines(ticketId: string, contractId: string | null) {
  const rows: Line[] = [];
  for (;;) {
    let query = supabase.from("ticket_line_items").select("*, tickets!inner(contract_id)");
    query = contractId ? query.eq("tickets.contract_id", contractId) : query.eq("ticket_id", ticketId);
    const { data, error } = await query.order("created_at").order("id").range(rows.length, rows.length + PAGE - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length === 0) return rows;
  }
}

export default function TicketCharges({ ticket }: { ticket: Tables<"tickets"> }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<Form | null>(null);
  const [invoice, setInvoice] = useState<{ tax: string; due: string } | null>(null);
  const contractQuery = useTicketContract(ticket.contract_id);
  const contract = contractQuery.data;

  const linesQuery = useQuery({
    queryKey: ["ticket-charges", ticket.id, ticket.contract_id],
    queryFn: () => fetchLines(ticket.id, ticket.contract_id),
  });

  const excluded = useQuery({
    queryKey: ["contract-excluded-parts", ticket.contract_id],
    queryFn: async () => {
      const { data, error } = await supabase.from("contract_spare_parts").select("spare_part_id").eq("contract_id", ticket.contract_id!).neq("coverage_status", "Covered");
      if (error) throw error;
      return data.map((d) => d.spare_part_id);
    },
    enabled: !!ticket.contract_id,
  });

  const { data: invoices = [] } = useQuery({
    queryKey: ["ticket-invoices", ticket.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("invoices").select("id, invoice_number, total, status").or(`ticket_id.eq.${ticket.id},ticket_number.eq.${ticket.ticket_number}`).order("created_at");
      if (error) throw error;
      return data;
    },
  });

  const { data: engineers = [] } = useQuery({
    queryKey: ["dispatchers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("dispatchers").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const addingPart = form !== null && !form.id && form.type === "part";
  const { data: bag = [] } = useQuery({
    queryKey: ["bag_inventory", form?.engineerId],
    queryFn: async () => {
      const { data, error } = await supabase.from("bag_inventory").select("*").eq("dispatcher_id", form!.engineerId).order("part_name");
      if (error) throw error;
      return data;
    },
    enabled: addingPart && !!form.engineerId,
  });

  // A covered ticket must never be priced without its contract's terms: that would charge covered work in full
  const ready = !!linesQuery.data && (!ticket.contract_id || (!!contract && !!excluded.data));
  const loadError = linesQuery.error || excluded.error || (ready ? null : contractQuery.error);
  const loading = !ready && !loadError;
  const prices = priceLines(linesQuery.data ?? [], contract ?? null, new Set(excluded.data ?? []));
  const lines = (linesQuery.data ?? []).filter((l) => l.ticket_id === ticket.id);
  const charge = (l: Line) => {
    const price = prices[l.id];
    if (!l.invoice_id) return price;
    const billed = Number(l.billed_amount ?? 0);
    return { ...price, billable: billed, covered: price.gross - billed };
  };
  const unbilled = lines.filter((l) => !l.invoice_id);
  const toBill = unbilled.reduce((s, l) => s + prices[l.id].billable, 0);
  const totalCovered = lines.reduce((s, l) => s + charge(l).covered, 0);
  const totalBilled = lines.filter((l) => l.invoice_id).reduce((s, l) => s + charge(l).billable, 0);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["ticket-charges"] });
    queryClient.invalidateQueries({ queryKey: ["ticket-charges-count", ticket.id] });
    queryClient.invalidateQueries({ queryKey: ["ticket-invoices", ticket.id] });
  };

  const defaults = (type: LineType): Pick<Form, "description" | "unitPrice" | "quantity"> => ({
    description: type === "labour" ? "Labour" : type === "travel" ? "Travel" : type === "callout" ? "Call-out fee" : "",
    unitPrice: String(
      (type === "labour" ? contract?.labour_rate_per_hour : type === "travel" ? contract?.travel_rate_per_km : type === "callout" ? contract?.visit_charge : "") ?? "",
    ),
    quantity: "1",
  });

  const openNew = () => setForm({ id: null, fromBag: false, type: "labour", coverage: "auto", engineerId: ticket.engineer_id ?? engineers.find((e) => e.name === ticket.engineer_name)?.id ?? "", bagItemId: "", ...defaults("labour") });
  const openEdit = (l: Line) => setForm({ id: l.id, fromBag: !!l.bag_usage_id, type: l.line_type as LineType, description: l.description, quantity: String(l.quantity), unitPrice: String(l.unit_price), coverage: l.coverage_override ?? "auto", engineerId: "", bagItemId: "" });

  const save = useMutation({
    mutationFn: async (f: Form) => {
      const quantity = Number(f.quantity);
      if (!(quantity > 0)) throw new Error("Enter a quantity above zero");
      if (!f.id && f.type === "part") {
        if (!f.bagItemId) throw new Error("Choose a part from the engineer's bag");
        const { error } = await supabase.rpc("record_ticket_part_usage", { _ticket_id: ticket.id, _bag_inventory_id: f.bagItemId, _quantity: quantity });
        if (error) throw error;
        return;
      }
      const unit_price = Number(f.unitPrice);
      if (f.unitPrice === "" || !(unit_price >= 0)) throw new Error("Enter a rate");
      if (!f.description.trim()) throw new Error("Enter a description");
      const values = { description: f.description.trim(), quantity, unit_price, coverage_override: f.coverage === "auto" ? null : f.coverage };
      if (f.id) {
        const { data, error } = await supabase.from("ticket_line_items").update({ ...values, updated_at: new Date().toISOString() }).eq("id", f.id).select("id");
        if (error) throw error;
        if (!data.length) throw new Error("This charge was already billed");
      } else {
        const { error } = await supabase.from("ticket_line_items").insert({ ...values, ticket_id: ticket.id, line_type: f.type });
        if (error) throw error;
      }
    },
    onSuccess: (_d, f) => {
      refresh();
      if (!f.id && f.type === "part") {
        queryClient.invalidateQueries({ queryKey: ["bag_inventory"] });
        queryClient.invalidateQueries({ queryKey: ["bag_usage_log"] });
        queryClient.invalidateQueries({ queryKey: ["ticket-usage-logs", ticket.id] });
        queryClient.invalidateQueries({ queryKey: ["ticket-spares-count", ticket.id] });
      }
      setForm(null);
      toast.success("Charge saved");
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.from("ticket_line_items").delete().eq("id", id).select("id");
      if (error) throw error;
      if (!data.length) throw new Error("This charge can't be deleted");
    },
    onSuccess: () => { refresh(); toast.success("Charge removed"); },
    onError: (e) => toast.error(e.message),
  });

  const createInvoice = useMutation({
    mutationFn: async ({ tax, due }: { tax: string; due: string }) => {
      if (!ready) throw new Error("The contract terms could not be loaded. Refresh and try again.");
      const { error } = await supabase.rpc("create_ticket_invoice", {
        _ticket_id: ticket.id,
        _lines: unbilled.map((l) => ({ id: l.id, billable: prices[l.id].billable })),
        _tax_percent: Number(tax) || 0,
        _due_date: due,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      refresh();
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      setInvoice(null);
      toast.success("Draft invoice created");
    },
    onError: (e) => toast.error(e.message),
  });

  const openInvoice = () => {
    const due = new Date();
    due.setDate(due.getDate() + (contract?.payment_terms_days ?? 30));
    setInvoice({ tax: "18", due: format(due, "yyyy-MM-dd") });
  };
  const tax = Math.round(toBill * (Number(invoice?.tax) || 0)) / 100;

  return (
    <div className="bg-card rounded-lg border p-4">
      <div className="flex items-center justify-between gap-2 border-b pb-2 mb-3 flex-wrap">
        <h2 className="font-semibold text-sm text-foreground flex items-center gap-2"><IndianRupee size={14} /> Charges ({lines.length})</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-1.5 h-7 text-xs" onClick={openNew} disabled={!ready}><Plus size={12} /> Add charge</Button>
          <Button size="sm" className="gap-1.5 h-7 text-xs" onClick={openInvoice} disabled={!ready || !!loadError || toBill <= 0}><FileText size={12} /> Create invoice</Button>
        </div>
      </div>

      {loadError ? (
        <p className="text-xs text-destructive py-4 text-center">Could not load charges: {loadError.message}</p>
      ) : loading ? (
        <p className="text-xs text-muted-foreground py-4 text-center">Loading...</p>
      ) : lines.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-4">No charges yet. Add labour, travel or a call-out fee; parts used on this ticket appear here automatically.</p>
      ) : (
        <>
          <div className="space-y-1.5">
            {lines.map((l) => {
              const c = charge(l);
              const billedOn = invoices.find((i) => i.id === l.invoice_id)?.invoice_number;
              return (
                <div key={l.id} className="flex items-center gap-x-4 gap-y-1 flex-wrap rounded-lg bg-muted/50 p-2.5 text-xs">
                  <div className="flex-1 min-w-[10rem]">
                    <div className="font-medium text-foreground text-sm">{l.description}</div>
                    <div className="text-muted-foreground">
                      {typeInfo(l.line_type).label} · {Number(l.quantity)} {typeInfo(l.line_type).unit} × {formatRupees(Number(l.unit_price))} = {formatRupees(c.gross)}
                    </div>
                  </div>
                  <div className="text-muted-foreground w-44">
                    <div>Covered {formatRupees(c.covered)}</div>
                    <div>{l.invoice_id ? `Billed on ${billedOn ?? "an invoice"}` : c.note}</div>
                  </div>
                  <div className="w-28 text-right">
                    <div className="text-sm font-semibold text-foreground">{formatRupees(c.billable)}</div>
                    <div className="text-muted-foreground">{l.invoice_id ? "billed" : "to bill"}</div>
                  </div>
                  <div className="w-14 flex justify-end">
                    {!l.invoice_id && (
                      <>
                        <Button variant="ghost" size="icon" className="h-6 w-6" aria-label={`Edit ${l.description}`} onClick={() => openEdit(l)}><Pencil size={11} /></Button>
                        {!l.bag_usage_id && (
                          <Button variant="ghost" size="icon" className="h-6 w-6" aria-label={`Delete ${l.description}`} onClick={() => remove.mutate(l.id)}><Trash2 size={11} className="text-destructive" /></Button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <dl className="flex justify-end gap-6 text-xs mt-3 pt-3 border-t flex-wrap">
            <div><dt className="text-muted-foreground">Covered by contract</dt><dd className="font-semibold">{formatRupees(totalCovered)}</dd></div>
            <div><dt className="text-muted-foreground">Already billed</dt><dd className="font-semibold">{formatRupees(totalBilled)}</dd></div>
            <div><dt className="text-muted-foreground">To bill (before tax)</dt><dd className="font-semibold text-sm">{formatRupees(toBill)}</dd></div>
          </dl>
        </>
      )}

      {invoices.length > 0 && (
        <div className="mt-3 pt-3 border-t text-xs space-y-1">
          <h3 className="font-semibold text-muted-foreground">Invoices for this ticket</h3>
          {invoices.map((i) => (
            <a key={i.id} href={`/invoices?invoice=${i.id}`} target="_blank" rel="noopener noreferrer" className="flex gap-3 text-primary hover:underline">
              <span className="font-mono">{i.invoice_number}</span><span>{formatRupees(Number(i.total))}</span><span>{i.status}</span>
            </a>
          ))}
        </div>
      )}

      <Dialog open={!!form} onOpenChange={(open) => !open && setForm(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{form?.id ? "Edit charge" : `Add charge to ${ticket.ticket_number}`}</DialogTitle></DialogHeader>
          {form && (
            <div className="space-y-3">
              {!form.id && (
                <div className="space-y-1">
                  <Label className="text-xs">Type</Label>
                  <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as LineType, ...defaults(v as LineType) })}>
                    <SelectTrigger aria-label="Type"><SelectValue /></SelectTrigger>
                    <SelectContent>{LINE_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}
              {!form.id && form.type === "part" ? (
                <>
                  <div className="space-y-1">
                    <Label className="text-xs">Engineer's bag</Label>
                    <Select value={form.engineerId} onValueChange={(v) => setForm({ ...form, engineerId: v, bagItemId: "" })}>
                      <SelectTrigger aria-label="Engineer's bag"><SelectValue placeholder="Select engineer" /></SelectTrigger>
                      <SelectContent>{engineers.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Part</Label>
                    <Select value={form.bagItemId} onValueChange={(v) => setForm({ ...form, bagItemId: v })} disabled={!form.engineerId}>
                      <SelectTrigger aria-label="Part"><SelectValue placeholder={form.engineerId && !bag.some((b) => b.quantity > 0) ? "This bag is empty" : "Select part"} /></SelectTrigger>
                      <SelectContent>{bag.filter((b) => b.quantity > 0).map((b) => <SelectItem key={b.id} value={b.id}>{b.part_name} ({b.quantity} in bag)</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs" htmlFor="charge-qty">Quantity</Label>
                    <Input id="charge-qty" type="number" min={1} step={1} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
                  </div>
                  <p className="text-xs text-muted-foreground">This also records the usage in Bag Inventory. The price comes from the spare part.</p>
                </>
              ) : (
                <>
                  <div className="space-y-1">
                    <Label className="text-xs" htmlFor="charge-desc">Description</Label>
                    <Input id="charge-desc" value={form.description} disabled={form.fromBag} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs" htmlFor="charge-qty">Quantity ({typeInfo(form.type).unit})</Label>
                      <Input id="charge-qty" type="number" min={0} step="any" value={form.quantity} disabled={form.fromBag} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs" htmlFor="charge-rate">Rate (₹)</Label>
                      <Input id="charge-rate" type="number" min={0} step="any" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: e.target.value })} />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Coverage</Label>
                    <Select value={form.coverage} onValueChange={(v) => setForm({ ...form, coverage: v })}>
                      <SelectTrigger aria-label="Coverage"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto">As per contract</SelectItem>
                        <SelectItem value="covered">Covered (free to customer)</SelectItem>
                        <SelectItem value="billable">Chargeable</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}
              <DialogFooter>
                <Button variant="outline" onClick={() => setForm(null)}>Cancel</Button>
                <Button onClick={() => save.mutate(form)} disabled={save.isPending}>{save.isPending ? "Saving..." : "Save"}</Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!invoice} onOpenChange={(open) => !open && setInvoice(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Create invoice for {ticket.ticket_number}</DialogTitle></DialogHeader>
          {invoice && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs" htmlFor="inv-tax">GST (%)</Label>
                  <Input id="inv-tax" type="number" min={0} value={invoice.tax} onChange={(e) => setInvoice({ ...invoice, tax: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs" htmlFor="inv-due">Due date</Label>
                  <Input id="inv-due" type="date" value={invoice.due} onChange={(e) => setInvoice({ ...invoice, due: e.target.value })} />
                </div>
              </div>
              <div className="text-sm space-y-1">
                <div className="flex justify-between"><span className="text-muted-foreground">Charges</span><span>{formatRupees(toBill)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">GST</span><span>{formatRupees(tax)}</span></div>
                <div className="flex justify-between font-semibold border-t pt-1"><span>Total</span><span>{formatRupees(toBill + tax)}</span></div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setInvoice(null)}>Cancel</Button>
                <Button onClick={() => createInvoice.mutate(invoice)} disabled={!invoice.due || createInvoice.isPending}>{createInvoice.isPending ? "Creating..." : "Create draft"}</Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
