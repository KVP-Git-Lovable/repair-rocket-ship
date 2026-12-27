import { useState, useMemo, useEffect } from "react";
import { Plus, Shield } from "lucide-react";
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
import { formatHours } from "@/lib/sla";
import { useDispatchSetup } from "@/hooks/useDispatch";
import { durationLabel } from "@/lib/dispatch";

interface Props {
  /** Fixes the new ticket to this customer (used from the customer record). */
  customerId?: string;
}

export default function CreateTicketDialog({ customerId }: Props) {
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [form, setForm] = useState({
    customer_id: "",
    customer_name: "",
    asset_name: "",
    location_address: "",
    issue: "",
    description: "",
    priority: "Medium",
    source: "Phone",
    sla: "8h",
    dispatcher_name: "Unassigned",
    engineer_name: "Unassigned",
    contact_phone: "",
    scheduled_date: "",
    ticket_type: "Issue",
    support_mode: "Site Visit",
    ticket_category: "Service Ticket",
    work_type_id: "none",
  });

  const { data: setup } = useDispatchSetup(open);
  const workType = setup?.workTypes.find((w) => w.id === form.work_type_id);

  const { data: customers = [] } = useQuery({
    queryKey: ["customers", "ticket-form"],
    queryFn: async () => {
      const { data, error } = await supabase.from("customers").select("id, name, phone").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: dispatchers = [] } = useQuery({
    queryKey: ["dispatchers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("dispatchers").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: customerAssets = [] } = useQuery({
    queryKey: ["customer-assets", form.customer_id],
    queryFn: async () => {
      const { data, error } = await supabase.from("customer_assets").select("*, contracts:contract_id(id, contract_number, contract_type, coverage_type, sla_response_hours, sla_resolution_hours, pm_frequency, pm_visits_per_year, spares_included, status)").eq("customer_id", form.customer_id).order("asset_name");
      if (error) throw error;
      return data;
    },
    enabled: !!form.customer_id,
  });

  // The contract and targets the ticket will get, decided by the same rule that sets them on save
  const { data: entitlement } = useQuery({
    queryKey: ["ticket-entitlement", form.customer_id, form.asset_name, form.priority],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("ticket_entitlement", {
        _customer_id: form.customer_id, _asset_name: form.asset_name, _priority: form.priority, _at: new Date().toISOString(),
      });
      if (error) throw error;
      const match = data[0];
      if (!match) return null;
      const { data: hours, error: hoursError } = await supabase.from("contracts").select("working_hours, working_days").eq("id", match.contract_id).single();
      if (hoursError) throw hoursError;
      return { ...match, ...hours };
    },
    enabled: open && !!form.customer_id,
  });

  // Unique site addresses from selected customer's assets
  const siteOptions = useMemo(() => {
    return [...new Set(customerAssets.map((a: any) => a.site_address).filter(Boolean))];
  }, [customerAssets]);

  const handleCustomerChange = (customerId: string) => {
    const customer = customers.find((c: any) => c.id === customerId);
    setForm({
      ...form,
      customer_id: customerId,
      customer_name: customer?.name || "",
      contact_phone: customer?.phone || "",
      asset_name: "",
      location_address: "",
      sla: "8h",
    });
  };

  useEffect(() => {
    if (open && customerId && form.customer_id !== customerId && customers.some((c) => c.id === customerId)) {
      handleCustomerChange(customerId);
    }
  }, [open, customerId, customers, form.customer_id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleAssetChange = (assetName: string) => {
    const asset = customerAssets.find((a: any) => a.asset_name === assetName);
    setForm({
      ...form,
      asset_name: assetName,
      location_address: asset?.site_address || form.location_address,
    });
  };

  // Get linked contract for selected asset
  const selectedAssetData = customerAssets.find((a: any) => a.asset_name === form.asset_name);
  const linkedContract = selectedAssetData?.contracts as any;

  const createTicket = useMutation({
    mutationFn: async () => {
      // Number after the highest existing ticket so numbers never repeat
      const { data: last, error: lastError } = await supabase.from("tickets").select("ticket_number").order("ticket_number", { ascending: false }).limit(1).maybeSingle();
      if (lastError) throw lastError;
      const ticketNumber = `TKT-${String((Number(last?.ticket_number.replace(/\D/g, "")) || 1000) + 1).padStart(4, "0")}`;
      const { data: inserted, error } = await supabase.from("tickets").insert({
        ticket_number: ticketNumber,
        customer_id: form.customer_id || null,
        customer_name: form.customer_name,
        issue: form.issue,
        description: form.description || null,
        priority: form.priority,
        source: form.source,
        sla: form.sla,
        dispatcher_name: form.dispatcher_name,
        engineer_name: form.engineer_name === "Unassigned" ? null : form.engineer_name,
        location_address: form.location_address || null,
        asset_name: form.asset_name || null,
        contact_phone: form.contact_phone || null,
        scheduled_date: form.scheduled_date || null,
        status: "Open",
        ticket_type: "Issue",
        support_mode: form.support_mode,
        ticket_category: form.ticket_category,
        work_type_id: workType?.id ?? null,
        created_by: user?.id,
      }).select("id, ticket_number").single();
      if (error) throw error;

      // Auto-create appointment if engineer + scheduled_date are set
      const engineerSet = form.engineer_name && form.engineer_name !== "Unassigned";
      const dateSet = !!form.scheduled_date;
      if (engineerSet && dateSet && inserted) {
        const { error: visitError } = await supabase.from("appointments").insert({
          title: `Service Visit - ${inserted.ticket_number}`,
          customer_name: form.customer_name,
          dispatcher_name: form.engineer_name,
          appointment_date: form.scheduled_date,
          appointment_time: "09:00",
          duration: durationLabel(workType?.duration_mins ?? 60),
          location: form.location_address || null,
          type: form.ticket_category || "Service Ticket",
          status: "Scheduled",
          ticket_id: inserted.id,
          ticket_number: inserted.ticket_number,
          created_by: user?.id,
        });
        if (visitError) toast.error(`Ticket created, but no visit was booked: ${visitError.message}`);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      setOpen(false);
      setForm({ customer_id: "", customer_name: "", asset_name: "", location_address: "", issue: "", description: "", priority: "Medium", source: "Phone", sla: "8h", dispatcher_name: "Unassigned", engineer_name: "Unassigned", contact_phone: "", scheduled_date: "", ticket_type: "Issue", support_mode: "Site Visit", ticket_category: "Service Ticket", work_type_id: "none" });
      toast.success("Ticket created");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {customerId ? (
          <Button size="sm" className="gap-1.5"><Plus size={14} /> Add Ticket</Button>
        ) : (
          <Button className="gap-2" size={isMobile ? "sm" : "default"}>
            <Plus size={16} /> {!isMobile && "New Ticket"}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Create New Service Ticket</DialogTitle></DialogHeader>
        <div className="space-y-4 pt-2">
          {/* Customer & Contact */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Customer *</Label>
              <Select value={form.customer_id} onValueChange={handleCustomerChange} disabled={!!customerId}>
                <SelectTrigger><SelectValue placeholder="Select customer" /></SelectTrigger>
                <SelectContent>
                  {customers.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Contact Phone</Label>
              <Input value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} placeholder="Phone number" />
            </div>
          </div>

          {/* Asset & Location */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Asset / Equipment</Label>
              {customerAssets.length > 0 ? (
                <Select value={form.asset_name} onValueChange={handleAssetChange}>
                  <SelectTrigger><SelectValue placeholder="Select asset" /></SelectTrigger>
                  <SelectContent>
                    {customerAssets.map((a: any) => <SelectItem key={a.id} value={a.asset_name}>{a.asset_name} ({a.model || a.category})</SelectItem>)}
                  </SelectContent>
                </Select>
              ) : (
                <Input value={form.asset_name} onChange={(e) => setForm({ ...form, asset_name: e.target.value })} placeholder={form.customer_id ? "No assets found — type manually" : "Select customer first"} />
              )}
            </div>
            <div className="space-y-2">
              <Label>Site / Location</Label>
              {siteOptions.length > 0 ? (
                <Select value={form.location_address} onValueChange={(v) => setForm({ ...form, location_address: v })}>
                  <SelectTrigger><SelectValue placeholder="Select site" /></SelectTrigger>
                  <SelectContent>
                    {siteOptions.map((s: any) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              ) : (
                <Input value={form.location_address} onChange={(e) => setForm({ ...form, location_address: e.target.value })} placeholder="Site address" />
              )}
            </div>
          </div>

          {/* Contract Entitlements */}
          {linkedContract && (
            <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                <Shield size={14} /> Service Contract: {linkedContract.contract_number}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-muted-foreground">
                <div><span className="font-medium text-foreground">Type:</span> {linkedContract.contract_type}</div>
                <div><span className="font-medium text-foreground">Coverage:</span> {linkedContract.coverage_type}</div>
                {linkedContract.pm_frequency && <div><span className="font-medium text-foreground">PM:</span> {linkedContract.pm_frequency} ({linkedContract.pm_visits_per_year}x/yr)</div>}
                {linkedContract.spares_included && <div className="text-[hsl(var(--success))]">✓ Spares included</div>}
              </div>
            </div>
          )}
          <div className="space-y-2">
            <Label>Issue Summary *</Label>
            <Input value={form.issue} onChange={(e) => setForm({ ...form, issue: e.target.value })} placeholder="Brief issue summary" />
          </div>

          <div className="space-y-2">
            <Label>Detailed Description</Label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe the issue in detail..." rows={3} />
          </div>

          {/* Work type */}
          <div className="space-y-2">
            <Label>Work Type</Label>
            <Select
              value={form.work_type_id}
              onValueChange={(v) => {
                const picked = setup?.workTypes.find((w) => w.id === v);
                setForm({ ...form, work_type_id: v, ticket_category: picked?.ticket_category ?? form.ticket_category });
              }}
            >
              <SelectTrigger aria-label="Work Type"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {setup?.workTypes.filter((w) => w.is_active).map((w) => <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>)}
              </SelectContent>
            </Select>
            {workType && (
              <p className="text-[11px] text-muted-foreground">
                {durationLabel(workType.duration_mins)} · {workType.crew_size} engineer{workType.crew_size > 1 ? "s" : ""}
                {workType.checklist_template_id ? " · its checklist is added to the ticket" : ""}
              </p>
            )}
          </div>

          {/* Priority, Source, SLA */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-2">
              <Label>Priority</Label>
              <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["Critical", "High", "Medium", "Low"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Source</Label>
              <Select value={form.source} onValueChange={(v) => setForm({ ...form, source: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["Phone", "Email", "Walk-in", "Portal", "WhatsApp", "Referral"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>SLA</Label>
              {entitlement ? (
                <p className="text-xs rounded-md border bg-muted/40 px-3 py-2">
                  Respond in {formatHours(entitlement.response_mins)}, fix in {formatHours(entitlement.resolution_mins)}
                  <span className="block text-[11px] text-muted-foreground">
                    {entitlement.contract_number} · {entitlement.working_days || "Mon-Sat"}, {entitlement.working_hours || "9 AM - 6 PM"}
                  </span>
                </p>
              ) : (
                <>
                  <Select value={form.sla} onValueChange={(v) => setForm({ ...form, sla: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["2h", "4h", "8h", "12h", "24h", "48h", "72h"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  {form.customer_id && entitlement === null && <p className="text-[11px] text-muted-foreground">No contract covers this; hours count around the clock.</p>}
                </>
              )}
            </div>
          </div>
          {/* Support Mode & Ticket Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Support Mode</Label>
              <Select value={form.support_mode} onValueChange={(v) => setForm({ ...form, support_mode: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["Phone Support", "Site Visit", "Escalated to OEM", "Repair Center"].map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Ticket Category</Label>
              <Select value={form.ticket_category} onValueChange={(v) => setForm({ ...form, ticket_category: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["Maintenance", "Repair", "Inspection", "Installation", "Service Ticket"].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Assignment & Schedule */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-2">
              <Label>Dispatcher (Coordinator)</Label>
              <Select value={form.dispatcher_name} onValueChange={(v) => setForm({ ...form, dispatcher_name: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Unassigned">Unassigned</SelectItem>
                  {dispatchers.map((d: any) => <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Service Engineer (Field)</Label>
              <Select value={form.engineer_name} onValueChange={(v) => setForm({ ...form, engineer_name: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Unassigned">Unassigned</SelectItem>
                  {dispatchers.map((d: any) => <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Scheduled Date</Label>
              <Input type="date" value={form.scheduled_date} onChange={(e) => setForm({ ...form, scheduled_date: e.target.value })} />
            </div>
          </div>

          <Button onClick={() => createTicket.mutate()} className="w-full" disabled={createTicket.isPending || !form.customer_name || !form.issue}>
            {createTicket.isPending ? "Creating..." : "Create Ticket"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
