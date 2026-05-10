import { useState } from "react";
import { Package, Wrench, Plus, Minus, ArrowRight, ClipboardList, AlertTriangle, CheckCircle, Clock, XCircle, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const reqStatusIcon: Record<string, any> = {
  pending: <Clock size={14} className="text-[hsl(var(--warning))]" />, 
  approved: <CheckCircle size={14} className="text-[hsl(var(--success))]" />,
  rejected: <XCircle size={14} className="text-destructive" />,
  fulfilled: <Package size={14} className="text-primary" />,
};

const conditionColor: Record<string, string> = {
  Good: "status-resolved",
  Fair: "status-progress",
  Poor: "status-critical",
  "Needs Repair": "status-critical",
};

export default function BagInventory() {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [selectedDispatcher, setSelectedDispatcher] = useState<string>("");
  const [reqDialogOpen, setReqDialogOpen] = useState(false);
  const [useDialogOpen, setUseDialogOpen] = useState(false);
  const [toolDialogOpen, setToolDialogOpen] = useState(false);

  const [reqLines, setReqLines] = useState<{ spare_part_id: string; part_name: string; sku: string; quantity_requested: number }[]>([
    { spare_part_id: "", part_name: "", sku: "", quantity_requested: 1 },
  ]);
  const [reqNotes, setReqNotes] = useState("");
  const [usageLines, setUsageLines] = useState<{ bag_inventory_id: string; quantity_used: number }[]>([
    { bag_inventory_id: "", quantity_used: 1 },
  ]);
  const [usageTicketId, setUsageTicketId] = useState("");
  const [usageCustomerId, setUsageCustomerId] = useState("");
  const [newTool, setNewTool] = useState({ tool_name: "", tool_category: "General", serial_number: "", notes: "" });

  const { data: dispatchers = [] } = useQuery({
    queryKey: ["dispatchers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("dispatchers").select("id, name, avatar").order("name");
      if (error) throw error;
      return data;
    },
  });

  const dispatcherId = selectedDispatcher || dispatchers[0]?.id || "";

  const { data: bagItems = [], isLoading: bagLoading } = useQuery({
    queryKey: ["bag_inventory", dispatcherId],
    queryFn: async () => {
      const { data, error } = await supabase.from("bag_inventory").select("*").eq("dispatcher_id", dispatcherId).order("part_name");
      if (error) throw error;
      return data;
    },
    enabled: !!dispatcherId,
  });

  const { data: requisitions = [] } = useQuery({
    queryKey: ["bag_requisitions", dispatcherId],
    queryFn: async () => {
      const { data, error } = await supabase.from("bag_requisitions").select("*").eq("dispatcher_id", dispatcherId).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!dispatcherId,
  });

  const { data: usageLog = [] } = useQuery({
    queryKey: ["bag_usage_log", dispatcherId],
    queryFn: async () => {
      const { data, error } = await supabase.from("bag_usage_log").select("*").eq("dispatcher_id", dispatcherId).order("used_at", { ascending: false }).limit(20);
      if (error) throw error;
      return data;
    },
    enabled: !!dispatcherId,
  });

  const { data: tools = [] } = useQuery({
    queryKey: ["engineer_tools", dispatcherId],
    queryFn: async () => {
      const { data, error } = await supabase.from("engineer_tools").select("*").eq("dispatcher_id", dispatcherId).order("tool_category");
      if (error) throw error;
      return data;
    },
    enabled: !!dispatcherId,
  });

  const { data: sparePartsMaster = [] } = useQuery({
    queryKey: ["spare_parts_master"],
    queryFn: async () => {
      const { data, error } = await supabase.from("spare_parts").select("id, name, sku, category").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["customers_lookup"],
    queryFn: async () => {
      const { data, error } = await supabase.from("customers").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: openTickets = [] } = useQuery({
    queryKey: ["tickets_lookup"],
    queryFn: async () => {
      const { data, error } = await supabase.from("tickets").select("id, ticket_number, customer_name, customer_id").order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return data;
    },
  });

  const createRequisition = useMutation({
    mutationFn: async () => {
      const valid = reqLines.filter(l => l.part_name && l.quantity_requested > 0);
      if (valid.length === 0) throw new Error("Add at least one part");
      const rows = valid.map(l => ({
        dispatcher_id: dispatcherId,
        part_name: l.part_name,
        sku: l.sku || null,
        quantity_requested: l.quantity_requested,
        notes: reqNotes || null,
        requested_by: user?.id,
      }));
      const { error } = await supabase.from("bag_requisitions").insert(rows);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bag_requisitions", dispatcherId] });
      setReqDialogOpen(false);
      setReqLines([{ spare_part_id: "", part_name: "", sku: "", quantity_requested: 1 }]);
      setReqNotes("");
      toast.success("Requisition submitted");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const approveRequisition = useMutation({
    mutationFn: async (reqId: string) => {
      const req = requisitions.find((r: any) => r.id === reqId);
      if (!req) return;

      await supabase.from("bag_requisitions").update({
        status: "fulfilled",
        quantity_approved: (req as any).quantity_requested,
        approved_by: user?.id,
        updated_at: new Date().toISOString(),
      }).eq("id", reqId);

      const existing = bagItems.find((b: any) => b.part_name === (req as any).part_name);
      if (existing) {
        await supabase.from("bag_inventory").update({
          quantity: (existing as any).quantity + (req as any).quantity_requested,
          last_updated: new Date().toISOString(),
        }).eq("id", (existing as any).id);
      } else {
        await supabase.from("bag_inventory").insert({
          dispatcher_id: dispatcherId,
          part_name: (req as any).part_name,
          sku: (req as any).sku,
          quantity: (req as any).quantity_requested,
          min_quantity: 1,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bag_inventory", dispatcherId] });
      queryClient.invalidateQueries({ queryKey: ["bag_requisitions", dispatcherId] });
      toast.success("Requisition approved & bag updated");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const rejectRequisition = useMutation({
    mutationFn: async (reqId: string) => {
      await supabase.from("bag_requisitions").update({
        status: "rejected",
        approved_by: user?.id,
        updated_at: new Date().toISOString(),
      }).eq("id", reqId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bag_requisitions", dispatcherId] });
      toast.success("Requisition rejected");
    },
  });

  const recordUsage = useMutation({
    mutationFn: async () => {
      const valid = usageLines.filter(l => l.bag_inventory_id && l.quantity_used > 0);
      if (valid.length === 0) throw new Error("Select at least one part");

      const ticket = openTickets.find((t: any) => t.id === usageTicketId);
      const customer = customers.find((c: any) => c.id === usageCustomerId) || (ticket ? { id: ticket.customer_id, name: ticket.customer_name } : null);

      for (const line of valid) {
        const item = bagItems.find((b: any) => b.id === line.bag_inventory_id) as any;
        if (!item) throw new Error("Part not found");
        if (item.quantity < line.quantity_used) throw new Error(`Insufficient stock for ${item.part_name}`);

        await supabase.from("bag_inventory").update({
          quantity: item.quantity - line.quantity_used,
          last_updated: new Date().toISOString(),
        }).eq("id", item.id);

        await supabase.from("bag_usage_log").insert({
          bag_inventory_id: item.id,
          dispatcher_id: dispatcherId,
          part_name: item.part_name,
          quantity_used: line.quantity_used,
          ticket_id: ticket?.id || null,
          ticket_number: ticket?.ticket_number || null,
          customer_name: customer?.name || null,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bag_inventory", dispatcherId] });
      queryClient.invalidateQueries({ queryKey: ["bag_usage_log", dispatcherId] });
      setUseDialogOpen(false);
      setUsageLines([{ bag_inventory_id: "", quantity_used: 1 }]);
      setUsageTicketId("");
      setUsageCustomerId("");
      toast.success("Part usage recorded, bag updated");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const addTool = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("engineer_tools").insert({
        dispatcher_id: dispatcherId,
        tool_name: newTool.tool_name,
        tool_category: newTool.tool_category,
        serial_number: newTool.serial_number,
        notes: newTool.notes,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["engineer_tools", dispatcherId] });
      setToolDialogOpen(false);
      setNewTool({ tool_name: "", tool_category: "General", serial_number: "", notes: "" });
      toast.success("Tool provisioned");
    },
    onError: (e) => toast.error(e.message),
  });

  const selectedName = dispatchers.find((d: any) => d.id === dispatcherId)?.name || "Select Engineer";
  const lowStockCount = bagItems.filter((b: any) => b.quantity <= b.min_quantity).length;
  const pendingReqs = requisitions.filter((r: any) => r.status === "pending").length;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div>
          <h1 className="page-title">Bag Inventory</h1>
          <p className="page-subtitle">Manage parts, tools, and requisitions per service engineer</p>
        </div>
      </div>

      {/* Engineer selector */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-6">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Service Engineer</Label>
          <Select value={dispatcherId} onValueChange={setSelectedDispatcher}>
            <SelectTrigger className="w-[220px]"><SelectValue placeholder="Select engineer" /></SelectTrigger>
            <SelectContent>
              {dispatchers.map((d: any) => (
                <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {dispatcherId && (
          <div className="flex gap-3 sm:ml-auto flex-wrap">
            <div className="stat-card flex items-center gap-2 !p-3">
              <Package size={16} className="text-primary" />
              <div>
                <div className="text-lg font-bold text-foreground">{bagItems.length}</div>
                <div className="text-[10px] text-muted-foreground">Parts in Bag</div>
              </div>
            </div>
            <div className="stat-card flex items-center gap-2 !p-3">
              <AlertTriangle size={16} className="text-[hsl(var(--warning))]" />
              <div>
                <div className="text-lg font-bold text-[hsl(var(--warning))]">{lowStockCount}</div>
                <div className="text-[10px] text-muted-foreground">Low Stock</div>
              </div>
            </div>
            <div className="stat-card flex items-center gap-2 !p-3">
              <Wrench size={16} className="text-[hsl(var(--info))]" />
              <div>
                <div className="text-lg font-bold text-foreground">{tools.length}</div>
                <div className="text-[10px] text-muted-foreground">Tools</div>
              </div>
            </div>
            <div className="stat-card flex items-center gap-2 !p-3">
              <ClipboardList size={16} className="text-[hsl(var(--warning))]" />
              <div>
                <div className="text-lg font-bold text-foreground">{pendingReqs}</div>
                <div className="text-[10px] text-muted-foreground">Pending Reqs</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {!dispatcherId ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Select a service engineer to view their bag inventory</div>
      ) : (
        <Tabs defaultValue="parts" className="space-y-4">
          <TabsList>
            <TabsTrigger value="parts">Parts ({bagItems.length})</TabsTrigger>
            <TabsTrigger value="tools">Tools ({tools.length})</TabsTrigger>
            <TabsTrigger value="requisitions">Requisitions ({requisitions.length})</TabsTrigger>
            <TabsTrigger value="usage">Usage Log</TabsTrigger>
          </TabsList>

          {/* PARTS TAB */}
          <TabsContent value="parts">
            <div className="flex flex-wrap gap-2 mb-4">
              <Dialog open={reqDialogOpen} onOpenChange={setReqDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="gap-1.5"><Plus size={14} /> Request Parts</Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-2xl">
                  <DialogHeader><DialogTitle>Requisition Parts for {selectedName}</DialogTitle></DialogHeader>
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold">Parts ({reqLines.length})</Label>
                      <Button type="button" size="sm" variant="outline" className="gap-1 h-7 text-xs"
                        onClick={() => setReqLines([...reqLines, { spare_part_id: "", part_name: "", sku: "", quantity_requested: 1 }])}>
                        <Plus size={12} /> Add Part
                      </Button>
                    </div>
                    <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                      {reqLines.map((line, idx) => (
                        <div key={idx} className="grid grid-cols-12 gap-2 items-end p-2 rounded-md border bg-muted/30">
                          <div className="col-span-7 space-y-1">
                            <Label className="text-[10px]">Spare Part *</Label>
                            <Select value={line.spare_part_id} onValueChange={(v) => {
                              const sp = sparePartsMaster.find((s: any) => s.id === v);
                              const updated = [...reqLines];
                              updated[idx] = { ...updated[idx], spare_part_id: v, part_name: sp?.name || "", sku: sp?.sku || "" };
                              setReqLines(updated);
                            }}>
                              <SelectTrigger className="h-9"><SelectValue placeholder="Lookup spare part" /></SelectTrigger>
                              <SelectContent>
                                {sparePartsMaster.map((sp: any) => (
                                  <SelectItem key={sp.id} value={sp.id}>{sp.name}{sp.sku ? ` (${sp.sku})` : ""} — {sp.category}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="col-span-3 space-y-1">
                            <Label className="text-[10px]">Quantity</Label>
                            <Input type="number" min={1} className="h-9" value={line.quantity_requested}
                              onChange={(e) => {
                                const updated = [...reqLines];
                                updated[idx] = { ...updated[idx], quantity_requested: parseInt(e.target.value) || 1 };
                                setReqLines(updated);
                              }} />
                          </div>
                          <div className="col-span-2 flex justify-end">
                            <Button type="button" variant="ghost" size="sm" className="h-9 px-2 text-destructive"
                              onClick={() => setReqLines(reqLines.filter((_, i) => i !== idx))}
                              disabled={reqLines.length === 1}>
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Notes</Label>
                      <Input value={reqNotes} onChange={(e) => setReqNotes(e.target.value)} placeholder="Reason or context for requisition" />
                    </div>
                    <Button onClick={() => createRequisition.mutate()} className="w-full"
                      disabled={!reqLines.some(l => l.part_name) || createRequisition.isPending}>
                      Submit Requisition ({reqLines.filter(l => l.part_name).length} parts)
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              <Dialog open={useDialogOpen} onOpenChange={setUseDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" variant="outline" className="gap-1.5"><Minus size={14} /> Record Usage</Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-2xl">
                  <DialogHeader><DialogTitle>Record Part Usage</DialogTitle></DialogHeader>
                  <div className="space-y-3 pt-2">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Service Ticket</Label>
                        <Select value={usageTicketId} onValueChange={(v) => {
                          setUsageTicketId(v);
                          const t = openTickets.find((x: any) => x.id === v);
                          if (t?.customer_id) setUsageCustomerId(t.customer_id);
                        }}>
                          <SelectTrigger><SelectValue placeholder="Lookup ticket" /></SelectTrigger>
                          <SelectContent>
                            {openTickets.map((t: any) => (
                              <SelectItem key={t.id} value={t.id}>{t.ticket_number} — {t.customer_name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Customer</Label>
                        <Select value={usageCustomerId} onValueChange={setUsageCustomerId}>
                          <SelectTrigger><SelectValue placeholder="Lookup customer" /></SelectTrigger>
                          <SelectContent>
                            {customers.map((c: any) => (
                              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <Label className="text-xs font-semibold">Parts Used ({usageLines.length})</Label>
                      <Button type="button" size="sm" variant="outline" className="gap-1 h-7 text-xs"
                        onClick={() => setUsageLines([...usageLines, { bag_inventory_id: "", quantity_used: 1 }])}>
                        <Plus size={12} /> Add Part
                      </Button>
                    </div>
                    <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                      {usageLines.map((line, idx) => {
                        const item: any = bagItems.find((b: any) => b.id === line.bag_inventory_id);
                        return (
                          <div key={idx} className="grid grid-cols-12 gap-2 items-end p-2 rounded-md border bg-muted/30">
                            <div className="col-span-8 space-y-1">
                              <Label className="text-[10px]">Part (from bag)</Label>
                              <Select value={line.bag_inventory_id} onValueChange={(v) => {
                                const updated = [...usageLines];
                                updated[idx] = { ...updated[idx], bag_inventory_id: v };
                                setUsageLines(updated);
                              }}>
                                <SelectTrigger className="h-9"><SelectValue placeholder="Choose part from bag" /></SelectTrigger>
                                <SelectContent>
                                  {bagItems.filter((b: any) => b.quantity > 0).map((b: any) => (
                                    <SelectItem key={b.id} value={b.id}>{b.part_name} (Qty avail: {b.quantity})</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="col-span-2 space-y-1">
                              <Label className="text-[10px]">Qty</Label>
                              <Input type="number" min={1} max={item?.quantity ?? undefined} className="h-9" value={line.quantity_used}
                                onChange={(e) => {
                                  const updated = [...usageLines];
                                  updated[idx] = { ...updated[idx], quantity_used: parseInt(e.target.value) || 1 };
                                  setUsageLines(updated);
                                }} />
                            </div>
                            <div className="col-span-2 flex justify-end">
                              <Button type="button" variant="ghost" size="sm" className="h-9 px-2 text-destructive"
                                onClick={() => setUsageLines(usageLines.filter((_, i) => i !== idx))}
                                disabled={usageLines.length === 1}>
                                <Trash2 size={14} />
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <Button onClick={() => recordUsage.mutate()} className="w-full"
                      disabled={!usageLines.some(l => l.bag_inventory_id) || recordUsage.isPending}>
                      Record Usage ({usageLines.filter(l => l.bag_inventory_id).length} parts)
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {bagLoading ? (
              <div className="bg-card rounded-lg border p-8 text-center text-sm text-muted-foreground">Loading...</div>
            ) : bagItems.length === 0 ? (
              <div className="bg-card rounded-lg border p-8 text-center text-sm text-muted-foreground">No parts in bag. Submit a requisition to add parts.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {bagItems.map((item: any) => {
                  const isLow = item.quantity <= item.min_quantity;
                  return (
                    <div key={item.id} className={`bg-card rounded-lg border p-4 ${isLow ? "border-[hsl(var(--warning))]/40" : ""}`}>
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <div className="font-medium text-sm text-foreground">{item.part_name}</div>
                          <div className="text-xs text-muted-foreground">{item.sku}</div>
                        </div>
                        {isLow && <AlertTriangle size={16} className="text-[hsl(var(--warning))]" />}
                      </div>
                      <div className="flex items-center gap-3 mt-3">
                        <div className="flex-1">
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-muted-foreground">Stock</span>
                            <span className={`font-medium ${isLow ? "text-[hsl(var(--warning))]" : "text-foreground"}`}>{item.quantity} / min {item.min_quantity}</span>
                          </div>
                          <div className="h-2 rounded-full bg-muted overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${isLow ? "bg-[hsl(var(--warning))]" : "bg-[hsl(var(--success))]"}`}
                              style={{ width: `${Math.min(100, (item.quantity / Math.max(item.min_quantity * 3, 1)) * 100)}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* TOOLS TAB */}
          <TabsContent value="tools">
            <div className="flex mb-4">
              <Dialog open={toolDialogOpen} onOpenChange={setToolDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="gap-1.5"><Plus size={14} /> Provision Tool</Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader><DialogTitle>Provision Tool to {selectedName}</DialogTitle></DialogHeader>
                  <div className="space-y-4 pt-2">
                    <div className="space-y-2">
                      <Label>Tool Name *</Label>
                      <Input value={newTool.tool_name} onChange={(e) => setNewTool({ ...newTool, tool_name: e.target.value })} placeholder="e.g. Digital Multimeter" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label>Category</Label>
                        <Select value={newTool.tool_category} onValueChange={(v) => setNewTool({ ...newTool, tool_category: v })}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {["General", "Electrical", "HVAC", "Plumbing", "Diagnostic", "Safety", "Power", "Solar", "Elevator", "Automation"].map((c) => (
                              <SelectItem key={c} value={c}>{c}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Serial Number</Label>
                        <Input value={newTool.serial_number} onChange={(e) => setNewTool({ ...newTool, serial_number: e.target.value })} placeholder="S/N" />
                      </div>
                    </div>
                    <Button onClick={() => addTool.mutate()} className="w-full" disabled={!newTool.tool_name || addTool.isPending}>
                      Provision Tool
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {tools.length === 0 ? (
              <div className="bg-card rounded-lg border p-8 text-center text-sm text-muted-foreground">No tools provisioned yet.</div>
            ) : isMobile ? (
              <div className="space-y-3">
                {tools.map((tool: any) => (
                  <div key={tool.id} className="bg-card rounded-lg border p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <div className="font-medium text-sm text-foreground">{tool.tool_name}</div>
                        <div className="text-xs text-muted-foreground">{tool.tool_category}</div>
                      </div>
                      <span className={`status-badge text-[10px] ${conditionColor[tool.condition] || "status-open"}`}>{tool.condition}</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      {tool.serial_number && <span>S/N: {tool.serial_number}</span>}
                      <span>Since: {tool.provisioned_date}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-card rounded-lg border overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="text-left py-3 px-5 font-medium text-muted-foreground">Tool</th>
                      <th className="text-left py-3 px-5 font-medium text-muted-foreground">Category</th>
                      <th className="text-left py-3 px-5 font-medium text-muted-foreground">Serial #</th>
                      <th className="text-left py-3 px-5 font-medium text-muted-foreground">Condition</th>
                      <th className="text-left py-3 px-5 font-medium text-muted-foreground">Provisioned</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tools.map((tool: any) => (
                      <tr key={tool.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-5 font-medium text-foreground">{tool.tool_name}</td>
                        <td className="py-3 px-5 text-muted-foreground">{tool.tool_category}</td>
                        <td className="py-3 px-5 font-mono text-xs text-muted-foreground">{tool.serial_number || "—"}</td>
                        <td className="py-3 px-5"><span className={`status-badge ${conditionColor[tool.condition] || "status-open"}`}>{tool.condition}</span></td>
                        <td className="py-3 px-5 text-muted-foreground">{tool.provisioned_date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>

          {/* REQUISITIONS TAB */}
          <TabsContent value="requisitions">
            {requisitions.length === 0 ? (
              <div className="bg-card rounded-lg border p-8 text-center text-sm text-muted-foreground">No requisitions yet.</div>
            ) : (
              <div className="space-y-3">
                {requisitions.map((req: any) => (
                  <div key={req.id} className="bg-card rounded-lg border p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {reqStatusIcon[req.status]}
                        <span className="font-medium text-sm text-foreground">{req.part_name}</span>
                        {req.sku && <span className="text-xs text-muted-foreground font-mono">{req.sku}</span>}
                      </div>
                      <span className="text-xs text-muted-foreground capitalize">{req.status}</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground mb-2">
                      <span>Qty: {req.quantity_requested}</span>
                      {req.notes && <span>· {req.notes}</span>}
                      <span className="ml-auto">{new Date(req.created_at).toLocaleDateString()}</span>
                    </div>
                    {req.status === "pending" && (
                      <div className="flex gap-2 pt-2 border-t">
                        <Button size="sm" className="gap-1 h-7 text-xs" onClick={() => approveRequisition.mutate(req.id)} disabled={approveRequisition.isPending}>
                          <CheckCircle size={12} /> Approve & Add to Bag
                        </Button>
                        <Button size="sm" variant="outline" className="gap-1 h-7 text-xs" onClick={() => rejectRequisition.mutate(req.id)} disabled={rejectRequisition.isPending}>
                          <XCircle size={12} /> Reject
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* USAGE LOG TAB */}
          <TabsContent value="usage">
            {usageLog.length === 0 ? (
              <div className="bg-card rounded-lg border p-8 text-center text-sm text-muted-foreground">No usage recorded yet.</div>
            ) : isMobile ? (
              <div className="space-y-3">
                {usageLog.map((u: any) => (
                  <div key={u.id} className="bg-card rounded-lg border p-4">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-sm text-foreground">{u.part_name}</span>
                      <span className="text-xs font-medium text-destructive">-{u.quantity_used}</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      {u.ticket_number && <span className="font-mono text-primary">{u.ticket_number}</span>}
                      {u.customer_name && <span>{u.customer_name}</span>}
                      <span className="ml-auto">{new Date(u.used_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-card rounded-lg border overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="text-left py-3 px-5 font-medium text-muted-foreground">Date</th>
                      <th className="text-left py-3 px-5 font-medium text-muted-foreground">Part</th>
                      <th className="text-left py-3 px-5 font-medium text-muted-foreground">Qty Used</th>
                      <th className="text-left py-3 px-5 font-medium text-muted-foreground">Ticket</th>
                      <th className="text-left py-3 px-5 font-medium text-muted-foreground">Customer</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usageLog.map((u: any) => (
                      <tr key={u.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-5 text-muted-foreground">{new Date(u.used_at).toLocaleDateString()}</td>
                        <td className="py-3 px-5 font-medium text-foreground">{u.part_name}</td>
                        <td className="py-3 px-5 text-destructive font-medium">-{u.quantity_used}</td>
                        <td className="py-3 px-5 font-mono text-primary">{u.ticket_number || "—"}</td>
                        <td className="py-3 px-5 text-muted-foreground">{u.customer_name || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}