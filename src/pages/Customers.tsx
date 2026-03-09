import { useState } from "react";
import { Plus, Search, Building, Phone, Mail, MapPin, ArrowLeft, ChevronRight, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export default function Customers() {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newCustomer, setNewCustomer] = useState({ name: "", contact_person: "", email: "", phone: "", address: "", city: "" });

  const { data: customers = [], isLoading } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("customers").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: customerTickets = [] } = useQuery({
    queryKey: ["customer_tickets", selectedId],
    queryFn: async () => {
      const cust = customers.find((c: any) => c.id === selectedId) as any;
      if (!cust) return [];
      const { data, error } = await supabase.from("tickets").select("*").eq("customer_name", cust.name).order("created_at", { ascending: false }).limit(10);
      if (error) throw error;
      return data;
    },
    enabled: !!selectedId,
  });

  const createCustomer = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("customers").insert({ ...newCustomer, created_by: user?.id });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      setDialogOpen(false);
      setNewCustomer({ name: "", contact_person: "", email: "", phone: "", address: "", city: "" });
      toast.success("Customer added");
    },
    onError: (e) => toast.error(e.message),
  });

  const filtered = customers.filter((c: any) => !search || c.name?.toLowerCase().includes(search.toLowerCase()) || c.city?.toLowerCase().includes(search.toLowerCase()) || c.contact_person?.toLowerCase().includes(search.toLowerCase()));

  // Detail view
  if (selectedId) {
    const customer = customers.find((c: any) => c.id === selectedId) as any;
    if (!customer) return null;

    return (
      <div>
        <button onClick={() => setSelectedId(null)} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft size={16} /> Back to Customers
        </button>
        <div className="page-header">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
              <Building size={24} className="text-primary" />
            </div>
            <div>
              <h1 className="page-title">{customer.name}</h1>
              <p className="page-subtitle">{customer.city}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="stat-card">
            <div className="text-xs text-muted-foreground mb-1">Contact Person</div>
            <div className="text-sm font-medium text-foreground">{customer.contact_person || "—"}</div>
          </div>
          <div className="stat-card">
            <div className="text-xs text-muted-foreground mb-1">Email</div>
            <div className="text-sm font-medium text-foreground truncate">{customer.email || "—"}</div>
          </div>
          <div className="stat-card">
            <div className="text-xs text-muted-foreground mb-1">Phone</div>
            <div className="text-sm font-medium text-foreground">{customer.phone || "—"}</div>
          </div>
          <div className="stat-card">
            <div className="text-xs text-muted-foreground mb-1">Address</div>
            <div className="text-sm font-medium text-foreground">{customer.address || "—"}</div>
          </div>
        </div>

        <div className="bg-card rounded-lg border">
          <div className="px-5 py-4 border-b"><h2 className="font-semibold text-foreground">Recent Tickets</h2></div>
          {customerTickets.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">No tickets for this customer</div>
          ) : (
            <div className="divide-y">
              {customerTickets.map((t: any) => (
                <div key={t.id} className="px-5 py-3 flex items-center gap-3">
                  <Ticket size={14} className="text-muted-foreground" />
                  <span className="font-mono text-primary text-sm">{t.ticket_number}</span>
                  <span className="text-sm text-foreground flex-1 truncate">{t.issue}</span>
                  <span className="status-badge text-[10px]">{t.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div>
          <h1 className="page-title">Customers</h1>
          <p className="page-subtitle">Manage customer accounts and site details</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" size={isMobile ? "sm" : "default"}><Plus size={16} /> {!isMobile && "Add Customer"}</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader><DialogTitle>Add Customer</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Company Name *</Label><Input value={newCustomer.name} onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })} /></div>
                <div className="space-y-2"><Label>Contact Person</Label><Input value={newCustomer.contact_person} onChange={(e) => setNewCustomer({ ...newCustomer, contact_person: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Email</Label><Input type="email" value={newCustomer.email} onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })} /></div>
                <div className="space-y-2"><Label>Phone</Label><Input value={newCustomer.phone} onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Address</Label><Input value={newCustomer.address} onChange={(e) => setNewCustomer({ ...newCustomer, address: e.target.value })} /></div>
                <div className="space-y-2"><Label>City</Label><Input value={newCustomer.city} onChange={(e) => setNewCustomer({ ...newCustomer, city: e.target.value })} /></div>
              </div>
              <Button onClick={() => createCustomer.mutate()} className="w-full" disabled={!newCustomer.name || createCustomer.isPending}>Add Customer</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 mb-4 max-w-sm">
        <Search size={14} className="text-muted-foreground" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search customers..." className="bg-transparent text-sm outline-none w-full placeholder:text-muted-foreground" />
      </div>

      {isLoading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">No customers found.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((c: any) => (
            <div key={c.id} onClick={() => setSelectedId(c.id)} className="bg-card rounded-lg border p-4 md:p-5 hover:shadow-md transition-shadow cursor-pointer group">
              <div className="flex items-start gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center"><Building size={20} className="text-primary" /></div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-foreground text-sm">{c.name}</div>
                  <div className="text-xs text-muted-foreground">{c.contact_person}</div>
                </div>
                <ChevronRight size={14} className="text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <div className="space-y-1.5 text-xs text-muted-foreground">
                {c.city && <div className="flex items-center gap-2"><MapPin size={12} /> {c.city}{c.address && ` · ${c.address}`}</div>}
                {c.phone && <div className="flex items-center gap-2"><Phone size={12} /> {c.phone}</div>}
                {c.email && <div className="flex items-center gap-2"><Mail size={12} /> {c.email}</div>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}