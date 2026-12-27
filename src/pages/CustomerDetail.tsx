import { useState, type FormEvent } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Building, Edit, Mail, MapPin, Phone, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import ContactsTab from "@/components/customer/ContactsTab";
import ContractsTab from "@/components/customer/ContractsTab";
import AssetsTab from "@/components/customer/AssetsTab";
import TicketsTab from "@/components/customer/TicketsTab";
import PmCalendarTab from "@/components/customer/PmCalendarTab";

const tabs = ["contacts", "contracts", "assets", "tickets", "pm"];

export default function CustomerDetail() {
  const { id = "" } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = tabs.includes(searchParams.get("tab") ?? "") ? searchParams.get("tab")! : "contacts";
  const [ticketLimit, setTicketLimit] = useState(50);
  const [editForm, setEditForm] = useState<{ name: string; address: string; city: string } | null>(null);

  const customerQuery = useQuery({
    queryKey: ["customer", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("customers").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const contacts = useQuery({
    queryKey: ["customer-contacts", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("customer_contacts").select("*").eq("customer_id", id).order("is_primary", { ascending: false }).order("name");
      if (error) throw error;
      return data;
    },
  });

  const contracts = useQuery({
    queryKey: ["contracts", "customer", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("contracts")
        .select("id, contract_number, contract_type, coverage_type, start_date, end_date, value, status")
        .eq("customer_id", id).order("end_date", { ascending: false }).order("id");
      if (error) throw error;
      return data;
    },
  });

  const contractIds = (contracts.data ?? []).map((c) => c.id);
  const covered = useQuery({
    queryKey: ["contract-assets", "customer", id, contractIds],
    queryFn: async () => {
      const { data, error } = await supabase.from("contract_covered_assets").select("contract_id, customer_asset_id, asset_name").in("contract_id", contractIds);
      if (error) throw error;
      return data;
    },
    enabled: contractIds.length > 0,
  });

  const assets = useQuery({
    queryKey: ["customer-record-assets", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("customer_assets").select("*").eq("customer_id", id).order("asset_name").order("id");
      if (error) throw error;
      return data;
    },
  });

  const tickets = useQuery({
    queryKey: ["tickets", "customer", id, ticketLimit],
    queryFn: async () => {
      const { data, error, count } = await supabase.from("tickets")
        .select("id, ticket_number, issue, status, priority, asset_name, engineer_name, created_at", { count: "exact" })
        .eq("customer_id", id).order("created_at", { ascending: false }).order("id").limit(ticketLimit);
      if (error) throw error;
      return { rows: data, total: count ?? data.length };
    },
    placeholderData: keepPreviousData,
  });

  const saveCustomer = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("customers")
        .update({ name: editForm!.name.trim(), address: editForm!.address || null, city: editForm!.city || null })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      // A new name shows on every related record
      queryClient.invalidateQueries();
      setEditForm(null);
      toast.success("Customer updated");
    },
    onError: (e) => toast.error(e.message),
  });

  const back = (
    <Link to="/customers" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
      <ArrowLeft size={16} /> Back to Customers
    </Link>
  );

  const customer = customerQuery.data;
  if (customerQuery.isLoading) return <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading...</div>;
  if (!customer) {
    return (
      <div>
        {back}
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">
          {customerQuery.error && (customerQuery.error as { code?: string }).code !== "22P02" ? `Could not load: ${customerQuery.error.message}` : "Customer not found"}
        </div>
      </div>
    );
  }

  const count = (n: number | undefined) => (n === undefined ? "" : ` (${n})`);

  return (
    <div>
      {back}
      <div className="bg-card rounded-lg border p-4 md:p-5 mb-4">
        <div className="flex flex-wrap items-start gap-3">
          <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center shrink-0"><Building size={24} className="text-primary" /></div>
          <div className="flex-1 min-w-[180px]">
            <h1 className="page-title">{customer.name}</h1>
            <p className="text-sm text-muted-foreground inline-flex items-center gap-1.5">
              <MapPin size={13} /> {[customer.address, customer.city].filter(Boolean).join(", ") || "No address"}
            </p>
          </div>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setEditForm({ name: customer.name, address: customer.address ?? "", city: customer.city ?? "" })}>
            <Edit size={14} /> Edit Customer
          </Button>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-1 mt-3 pt-3 border-t text-sm text-foreground">
          <span className="inline-flex items-center gap-1.5"><User size={13} className="text-muted-foreground" /> {customer.contact_person || "—"}</span>
          <span className="inline-flex items-center gap-1.5 min-w-0 break-all"><Mail size={13} className="text-muted-foreground" /> {customer.email || "—"}</span>
          <span className="inline-flex items-center gap-1.5"><Phone size={13} className="text-muted-foreground" /> {customer.phone || "—"}</span>
        </div>
      </div>

      <Tabs value={tab} onValueChange={(v) => setSearchParams({ tab: v }, { replace: true })}>
        <TabsList className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="contacts">Contacts{count(contacts.data?.length)}</TabsTrigger>
          <TabsTrigger value="contracts">Contracts{count(contracts.data?.length)}</TabsTrigger>
          <TabsTrigger value="assets">Assets{count(assets.data?.length)}</TabsTrigger>
          <TabsTrigger value="tickets">Tickets{count(tickets.data?.total)}</TabsTrigger>
          <TabsTrigger value="pm">PM Calendar</TabsTrigger>
        </TabsList>
        <TabsContent value="contacts"><ContactsTab customerId={id} query={contacts} /></TabsContent>
        <TabsContent value="contracts"><ContractsTab customerId={id} query={contracts} /></TabsContent>
        <TabsContent value="assets"><AssetsTab customer={customer} query={assets} contracts={contracts.data ?? []} covered={covered.data ?? []} /></TabsContent>
        <TabsContent value="tickets"><TicketsTab customerId={id} query={tickets} onShowMore={() => setTicketLimit((n) => n + 50)} /></TabsContent>
        <TabsContent value="pm"><PmCalendarTab customer={customer} assets={assets.data ?? []} /></TabsContent>
      </Tabs>

      <Dialog open={!!editForm} onOpenChange={(open) => !open && setEditForm(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Edit Customer</DialogTitle></DialogHeader>
          {editForm && (
            <form className="space-y-3" onSubmit={(e: FormEvent) => { e.preventDefault(); if (editForm.name.trim()) saveCustomer.mutate(); }}>
              <div><Label htmlFor="customer-name" className="text-xs">Company Name *</Label><Input id="customer-name" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} /></div>
              <div><Label htmlFor="customer-address" className="text-xs">Address</Label><Input id="customer-address" value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} /></div>
              <div><Label htmlFor="customer-city" className="text-xs">City</Label><Input id="customer-city" value={editForm.city} onChange={(e) => setEditForm({ ...editForm, city: e.target.value })} /></div>
              <p className="text-xs text-muted-foreground">Contact name, email and phone come from the primary contact on the Contacts tab.</p>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditForm(null)}>Cancel</Button>
                <Button type="submit" disabled={!editForm.name.trim() || saveCustomer.isPending}>{saveCustomer.isPending ? "Saving..." : "Save"}</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
