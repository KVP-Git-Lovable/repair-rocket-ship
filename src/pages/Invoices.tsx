import { useState } from "react";
import { Plus, Search, FileText, ArrowLeft, DollarSign, Send, CheckCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Link, useSearchParams } from "react-router-dom";
import { formatRupees, LINE_TYPES } from "@/lib/billing";

const invoiceStatusBadge: Record<string, string> = { Draft: "status-open", Sent: "status-progress", Paid: "status-resolved", Overdue: "status-critical" };

export default function Invoices() {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [searchParams, setSearchParams] = useSearchParams();
  const openInvoice = (id: string | null) =>
    setSearchParams((prev) => {
      if (id) prev.set("invoice", id);
      else prev.delete("invoice");
      return prev;
    }, { replace: true });
  const [newInv, setNewInv] = useState({ customer_name: "", ticket_number: "", amount: 0, tax: 0, notes: "", due_date: "" });

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ["invoices"],
    queryFn: async () => {
      const { data, error } = await supabase.from("invoices").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const createInvoice = useMutation({
    mutationFn: async () => {
      const num = `INV-${new Date().getFullYear()}-${String(invoices.length + 1).padStart(3, "0")}`;
      const total = newInv.amount + newInv.tax;
      const { error } = await supabase.from("invoices").insert({
        invoice_number: num, customer_name: newInv.customer_name, ticket_number: newInv.ticket_number,
        amount: newInv.amount, tax: newInv.tax, total, notes: newInv.notes, due_date: newInv.due_date || null,
        status: "Draft", created_by: user?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      setDialogOpen(false);
      setNewInv({ customer_name: "", ticket_number: "", amount: 0, tax: 0, notes: "", due_date: "" });
      toast.success("Invoice created");
    },
    onError: (e) => toast.error(e.message),
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const update: any = { status, updated_at: new Date().toISOString() };
      if (status === "Paid") update.paid_date = new Date().toISOString().split("T")[0];
      const { error } = await supabase.from("invoices").update(update).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["invoices"] }); toast.success("Invoice updated"); },
  });

  const filtered = invoices.filter((i: any) => {
    const matchStatus = filterStatus === "all" || i.status === filterStatus;
    const matchSearch = !search || i.customer_name?.toLowerCase().includes(search.toLowerCase()) || i.invoice_number?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const viewing = invoices.find((i) => i.id === searchParams.get("invoice"));
  const viewingItems = (Array.isArray(viewing?.items) ? viewing.items : []) as { type: string; description: string; quantity: number; unit_price: number; amount: number }[];
  const ticketLink = (inv: { ticket_id: string | null; ticket_number: string | null }) =>
    inv.ticket_id ? (
      <Link to={`/tickets/${inv.ticket_id}`} target="_blank" className="text-primary hover:underline">{inv.ticket_number}</Link>
    ) : (
      inv.ticket_number || "—"
    );

  const totalOutstanding = invoices.filter((i: any) => i.status !== "Paid").reduce((s: number, i: any) => s + Number(i.total || 0), 0);
  const totalPaid = invoices.filter((i: any) => i.status === "Paid").reduce((s: number, i: any) => s + Number(i.total || 0), 0);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div><h1 className="page-title">Service Invoices</h1><p className="page-subtitle">Create and manage invoices for service visits</p></div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild><Button className="gap-2" size={isMobile ? "sm" : "default"}><Plus size={16} /> {!isMobile && "New Invoice"}</Button></DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader><DialogTitle>Create Invoice</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Customer *</Label><Input value={newInv.customer_name} onChange={(e) => setNewInv({ ...newInv, customer_name: e.target.value })} /></div>
                <div className="space-y-2"><Label>Ticket #</Label><Input value={newInv.ticket_number} onChange={(e) => setNewInv({ ...newInv, ticket_number: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2"><Label>Amount (₹)</Label><Input type="number" value={newInv.amount} onChange={(e) => setNewInv({ ...newInv, amount: parseFloat(e.target.value) || 0 })} /></div>
                <div className="space-y-2"><Label>Tax (₹)</Label><Input type="number" value={newInv.tax} onChange={(e) => setNewInv({ ...newInv, tax: parseFloat(e.target.value) || 0 })} /></div>
                <div className="space-y-2"><Label>Due Date</Label><Input type="date" value={newInv.due_date} onChange={(e) => setNewInv({ ...newInv, due_date: e.target.value })} /></div>
              </div>
              <Button onClick={() => createInvoice.mutate()} className="w-full" disabled={!newInv.customer_name || !newInv.amount || createInvoice.isPending}>Create Invoice</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Total Invoices</div><div className="text-2xl font-bold">{invoices.length}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Outstanding</div><div className="text-2xl font-bold text-[hsl(var(--warning))]">₹{totalOutstanding.toLocaleString()}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Collected</div><div className="text-2xl font-bold text-[hsl(var(--success))]">₹{totalPaid.toLocaleString()}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Draft</div><div className="text-2xl font-bold">{invoices.filter((i: any) => i.status === "Draft").length}</div></div>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
        <div className="flex bg-muted rounded-lg p-1 gap-0.5 overflow-x-auto">
          {["all", "Draft", "Sent", "Paid"].map((s) => (
            <button key={s} onClick={() => setFilterStatus(s)} className={`px-3 py-1.5 text-sm rounded-md transition-colors whitespace-nowrap ${filterStatus === s ? "bg-card text-foreground font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{s === "all" ? "All" : s}</button>
          ))}
        </div>
        <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 sm:ml-auto">
          <Search size={14} className="text-muted-foreground" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search invoices..." className="bg-transparent text-sm outline-none w-full sm:w-40 placeholder:text-muted-foreground" />
        </div>
      </div>

      {isLoading ? <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading...</div> : isMobile ? (
        <div className="space-y-3">
          {filtered.map((inv: any) => (
            <div key={inv.id} className="bg-card rounded-lg border p-4">
              <div className="flex items-center justify-between mb-2">
                <button onClick={() => openInvoice(inv.id)} className="font-mono text-primary text-sm font-medium hover:underline">{inv.invoice_number}</button>
                <span className={`status-badge text-[10px] ${invoiceStatusBadge[inv.status]}`}>{inv.status}</span>
              </div>
              <div className="text-sm font-medium text-foreground">{inv.customer_name}</div>
              <div className="flex items-center justify-between text-xs text-muted-foreground mt-2 pt-2 border-t">
                <span className="text-foreground font-semibold">₹{Number(inv.total).toLocaleString()}</span>
                <div className="flex gap-1">
                  {inv.status === "Draft" && <Button size="sm" variant="outline" className="h-6 text-[10px] gap-1" onClick={() => updateStatus.mutate({ id: inv.id, status: "Sent" })}><Send size={10} />Send</Button>}
                  {inv.status === "Sent" && <Button size="sm" variant="outline" className="h-6 text-[10px] gap-1" onClick={() => updateStatus.mutate({ id: inv.id, status: "Paid" })}><CheckCircle size={10} />Paid</Button>}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-card rounded-lg border overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b bg-muted/50">
              <th className="text-left py-3 px-5 font-medium text-muted-foreground">Invoice #</th>
              <th className="text-left py-3 px-5 font-medium text-muted-foreground">Customer</th>
              <th className="text-left py-3 px-5 font-medium text-muted-foreground">Ticket</th>
              <th className="text-left py-3 px-5 font-medium text-muted-foreground">Amount</th>
              <th className="text-left py-3 px-5 font-medium text-muted-foreground">Status</th>
              <th className="text-left py-3 px-5 font-medium text-muted-foreground">Due</th>
              <th className="text-left py-3 px-5 font-medium text-muted-foreground">Actions</th>
            </tr></thead>
            <tbody>
              {filtered.map((inv: any) => (
                <tr key={inv.id} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="py-3 px-5"><button onClick={() => openInvoice(inv.id)} className="font-mono text-primary font-medium hover:underline">{inv.invoice_number}</button></td>
                  <td className="py-3 px-5">{inv.customer_name}</td>
                  <td className="py-3 px-5 font-mono text-xs text-muted-foreground">{ticketLink(inv)}</td>
                  <td className="py-3 px-5 font-semibold">₹{Number(inv.total).toLocaleString()}</td>
                  <td className="py-3 px-5"><span className={`status-badge ${invoiceStatusBadge[inv.status]}`}>{inv.status}</span></td>
                  <td className="py-3 px-5 text-muted-foreground">{inv.due_date || "—"}</td>
                  <td className="py-3 px-5">
                    {inv.status === "Draft" && <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => updateStatus.mutate({ id: inv.id, status: "Sent" })}><Send size={12} />Send</Button>}
                    {inv.status === "Sent" && <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => updateStatus.mutate({ id: inv.id, status: "Paid" })}><CheckCircle size={12} />Mark Paid</Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={!!viewing} onOpenChange={(open) => !open && openInvoice(null)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          {viewing && (
            <>
              <DialogHeader><DialogTitle>{viewing.invoice_number} · {viewing.customer_name}</DialogTitle></DialogHeader>
              <div className="text-sm space-y-3">
                <div className="flex gap-4 flex-wrap text-xs text-muted-foreground">
                  <span>{viewing.status}</span>
                  {viewing.ticket_number && <span>Ticket {ticketLink(viewing)}</span>}
                  {viewing.due_date && <span>Due {viewing.due_date}</span>}
                </div>
                {viewingItems.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No itemised lines on this invoice.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {viewingItems.map((item, i) => (
                      <li key={i} className="flex justify-between gap-3 rounded bg-muted/50 p-2 text-xs">
                        <span>
                          <span className="font-medium text-foreground">{item.description}</span>
                          <span className="block text-muted-foreground">
                            {LINE_TYPES.find((t) => t.value === item.type)?.label} · {item.quantity} × {formatRupees(item.unit_price)}
                            {item.amount === 0 ? " · covered by contract" : item.amount < item.quantity * item.unit_price && " · partly covered by contract"}
                          </span>
                        </span>
                        <span className="font-semibold">{formatRupees(item.amount)}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="border-t pt-2 space-y-1">
                  <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span>{formatRupees(Number(viewing.amount))}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Tax</span><span>{formatRupees(Number(viewing.tax))}</span></div>
                  <div className="flex justify-between font-semibold"><span>Total</span><span>{formatRupees(Number(viewing.total))}</span></div>
                </div>
                {viewing.notes && <p className="text-xs text-muted-foreground">{viewing.notes}</p>}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
