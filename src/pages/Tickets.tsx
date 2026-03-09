import { useState } from "react";
import { Plus, Filter, Search } from "lucide-react";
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

const priorityClass: Record<string, string> = { Critical: "status-critical", High: "status-critical", Medium: "status-progress", Low: "status-open" };
const statusClass: Record<string, string> = { Open: "status-open", "In Progress": "status-progress", Escalated: "status-critical", Resolved: "status-resolved" };

const tabs = ["All", "Open", "In Progress", "Escalated", "Resolved"];

export default function Tickets() {
  const [activeTab, setActiveTab] = useState("All");
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [newTicket, setNewTicket] = useState({
    customer_name: "", issue: "", priority: "Medium", dispatcher_name: "Unassigned",
  });

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ["tickets"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tickets")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const createTicket = useMutation({
    mutationFn: async () => {
      const ticketNumber = `TKT-${String(tickets.length + 1001).padStart(4, "0")}`;
      const { error } = await supabase.from("tickets").insert({
        ticket_number: ticketNumber,
        customer_name: newTicket.customer_name,
        issue: newTicket.issue,
        priority: newTicket.priority,
        dispatcher_name: newTicket.dispatcher_name,
        status: "Open",
        sla: "8h left",
        created_by: user?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      setDialogOpen(false);
      setNewTicket({ customer_name: "", issue: "", priority: "Medium", dispatcher_name: "Unassigned" });
      toast.success("Ticket created");
    },
    onError: (e) => toast.error(e.message),
  });

  const filtered = tickets.filter((t: any) => {
    const matchTab = activeTab === "All" || t.status === activeTab;
    const matchSearch = !search || t.issue?.toLowerCase().includes(search.toLowerCase()) || t.customer_name?.toLowerCase().includes(search.toLowerCase()) || t.ticket_number?.toLowerCase().includes(search.toLowerCase());
    return matchTab && matchSearch;
  });

  return (
    <div>
      <div className="flex items-center justify-between page-header">
        <div>
          <h1 className="page-title">Service Tickets</h1>
          <p className="page-subtitle">Manage and track all service requests</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" size={isMobile ? "sm" : "default"}>
              <Plus size={16} /> {!isMobile && "New Ticket"}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader><DialogTitle>Create New Ticket</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>Customer *</Label>
                <Input value={newTicket.customer_name} onChange={(e) => setNewTicket({ ...newTicket, customer_name: e.target.value })} placeholder="Customer name" />
              </div>
              <div className="space-y-2">
                <Label>Issue *</Label>
                <Input value={newTicket.issue} onChange={(e) => setNewTicket({ ...newTicket, issue: e.target.value })} placeholder="Describe the issue" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Priority</Label>
                  <Select value={newTicket.priority} onValueChange={(v) => setNewTicket({ ...newTicket, priority: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["Critical", "High", "Medium", "Low"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Assign To</Label>
                  <Input value={newTicket.dispatcher_name} onChange={(e) => setNewTicket({ ...newTicket, dispatcher_name: e.target.value })} placeholder="Dispatcher name" />
                </div>
              </div>
              <Button onClick={() => createTicket.mutate()} className="w-full" disabled={createTicket.isPending || !newTicket.customer_name || !newTicket.issue}>
                {createTicket.isPending ? "Creating..." : "Create Ticket"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
        <div className="flex bg-muted rounded-lg p-1 gap-0.5 overflow-x-auto w-full sm:w-auto">
          {tabs.map((tab) => (
            <button key={tab} onClick={() => setActiveTab(tab)} className={`px-3 py-1.5 text-sm rounded-md transition-colors whitespace-nowrap ${activeTab === tab ? "bg-card text-foreground font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
              {tab}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto sm:ml-auto">
          <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 flex-1 sm:flex-initial">
            <Search size={14} className="text-muted-foreground" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tickets..." className="bg-transparent text-sm outline-none w-full sm:w-40 placeholder:text-muted-foreground" />
          </div>
          <Button variant="outline" size="sm" className="gap-2 shrink-0">
            <Filter size={14} /> {!isMobile && "Filters"}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading tickets...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">
          {tickets.length === 0 ? "No tickets yet. Create your first ticket!" : "No tickets match your filters."}
        </div>
      ) : isMobile ? (
        <div className="space-y-3">
          {filtered.map((t: any) => (
            <div key={t.id} className="bg-card rounded-lg border p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-primary font-medium text-sm">{t.ticket_number}</span>
                <span className={t.sla === "Breached" ? "text-destructive text-xs font-medium" : "text-muted-foreground text-xs"}>{t.sla}</span>
              </div>
              <div>
                <div className="font-medium text-foreground text-sm">{t.issue}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{t.customer_name}</div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`status-badge ${priorityClass[t.priority] || ""}`}>{t.priority}</span>
                <span className={`status-badge ${statusClass[t.status] || ""}`}>{t.status}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
                <span>{t.dispatcher_name}</span>
                <span>{new Date(t.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-card rounded-lg border overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="text-left py-3 px-5 font-medium text-muted-foreground">Ticket</th>
                <th className="text-left py-3 px-5 font-medium text-muted-foreground">Customer</th>
                <th className="text-left py-3 px-5 font-medium text-muted-foreground">Issue</th>
                <th className="text-left py-3 px-5 font-medium text-muted-foreground">Priority</th>
                <th className="text-left py-3 px-5 font-medium text-muted-foreground">Status</th>
                <th className="text-left py-3 px-5 font-medium text-muted-foreground">Dispatcher</th>
                <th className="text-left py-3 px-5 font-medium text-muted-foreground">Created</th>
                <th className="text-left py-3 px-5 font-medium text-muted-foreground">SLA</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t: any) => (
                <tr key={t.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors cursor-pointer">
                  <td className="py-3 px-5 font-mono text-primary font-medium">{t.ticket_number}</td>
                  <td className="py-3 px-5">{t.customer_name}</td>
                  <td className="py-3 px-5">{t.issue}</td>
                  <td className="py-3 px-5"><span className={`status-badge ${priorityClass[t.priority] || ""}`}>{t.priority}</span></td>
                  <td className="py-3 px-5"><span className={`status-badge ${statusClass[t.status] || ""}`}>{t.status}</span></td>
                  <td className="py-3 px-5 text-muted-foreground">{t.dispatcher_name}</td>
                  <td className="py-3 px-5 text-muted-foreground">{new Date(t.created_at).toLocaleDateString()}</td>
                  <td className="py-3 px-5"><span className={t.sla === "Breached" ? "text-destructive font-medium" : "text-muted-foreground"}>{t.sla}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}