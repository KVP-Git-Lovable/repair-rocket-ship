import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { format } from "date-fns";
import { Plus, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface Props {
  requisitionId: string;
  requisitionNumber: string;
  storeId: string;
  requisitionItems: RequisitionItemInfo[];
  onGrnCreated?: () => void;
}

export interface RequisitionItemInfo {
  id: string;
  item_id: string;
  item_name: string;
  quantity_requested: number;
  unit: string;
}

interface GRNRecord {
  id: string;
  grn_number: string;
  status: string;
  received_by: string;
  received_at: string;
  notes: string | null;
  line_items?: GRNLineItem[];
}

interface GRNLineItem {
  id: string;
  inventory_item_id: string | null;
  item_name: string;
  expected_quantity: number;
  received_quantity: number;
}

interface UserProfile {
  id: string;
  username: string;
}

interface GrnItemEntry {
  inventory_item_id: string | null;
  item_name: string;
  expected_quantity: number;
  received_quantity: number;
}

const GRN_STATUSES = ["pending", "verified", "delivered", "rejected"];

export function RequisitionGRNSection({ requisitionId, requisitionNumber, storeId, requisitionItems, onGrnCreated }: Props) {
  const { user } = useAuth();
  const [grns, setGrns] = useState<GRNRecord[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [receivedByUserId, setReceivedByUserId] = useState("");
  const [grnStatus, setGrnStatus] = useState("pending");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [grnLineItems, setGrnLineItems] = useState<GrnItemEntry[]>([]);

  useEffect(() => {
    fetchGrns();
    fetchUsers();
  }, [requisitionId]);

  useEffect(() => {
    if (user?.id) setReceivedByUserId(user.id);
  }, [user?.id]);

  // Initialize line items from requisition items when opening create form
  useEffect(() => {
    if (showCreateForm && requisitionItems.length > 0) {
      setGrnLineItems(
        requisitionItems.map((ri) => ({
          inventory_item_id: ri.item_id,
          item_name: ri.item_name,
          expected_quantity: ri.quantity_requested,
          received_quantity: 0,
        }))
      );
    }
  }, [showCreateForm, requisitionItems]);

  const fetchGrns = async () => {
    try {
      const { data, error } = await (supabase.from("grn") as any)
        .select("id, grn_number, status, received_by, received_at, notes")
        .eq("requisition_id", requisitionId)
        .order("created_at", { ascending: false });
      if (error) throw error;

      // Fetch line items for each GRN
      const grnsWithItems: GRNRecord[] = [];
      for (const grn of (data || [])) {
        const { data: lineItems } = await (supabase.from("grn_line_items") as any)
          .select("id, inventory_item_id, item_name, expected_quantity, received_quantity")
          .eq("grn_id", grn.id);
        grnsWithItems.push({ ...grn, line_items: lineItems || [] });
      }
      setGrns(grnsWithItems);
    } catch (e) {
      console.error("Error fetching GRNs:", e);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    const { data } = await supabase.from("profiles").select("id, username").eq("status", "active");
    setUsers((data || []) as UserProfile[]);
  };

  const updateRequisitionStatus = async () => {
    try {
      // Fetch all GRN line items for this requisition
      const { data: allGrns } = await (supabase.from("grn") as any)
        .select("id, status")
        .eq("requisition_id", requisitionId);

      if (!allGrns || allGrns.length === 0) return;

      // Only consider delivered GRNs
      const deliveredGrnIds = allGrns.filter((g: any) => g.status === "delivered" || g.status === "completed").map((g: any) => g.id);
      
      if (deliveredGrnIds.length === 0) return;

      const { data: allLineItems } = await (supabase.from("grn_line_items") as any)
        .select("inventory_item_id, received_quantity")
        .in("grn_id", deliveredGrnIds);

      // Sum received quantities per item
      const receivedMap: Record<string, number> = {};
      for (const li of (allLineItems || [])) {
        const key = li.inventory_item_id || "unknown";
        receivedMap[key] = (receivedMap[key] || 0) + (li.received_quantity || 0);
      }

      // Compare with requisition items
      let allMatch = true;
      let anyReceived = false;
      for (const ri of requisitionItems) {
        const received = receivedMap[ri.item_id] || 0;
        if (received > 0) anyReceived = true;
        if (received < ri.quantity_requested) allMatch = false;
      }

      let newStatus: string;
      if (allMatch && anyReceived) {
        newStatus = "delivered";
      } else if (anyReceived) {
        newStatus = "partially_delivered";
      } else {
        return; // no change
      }

      await supabase.from("requisitions").update({ status: newStatus }).eq("id", requisitionId);
    } catch (e) {
      console.error("Error updating requisition status:", e);
    }
  };

  const createGrn = async () => {
    if (!receivedByUserId) {
      toast.error("Select who received the goods");
      return;
    }
    setSubmitting(true);
    try {
      const selectedUser = users.find(u => u.id === receivedByUserId);
      const date = new Date();
      const grnNumber = `GRN-${date.getFullYear().toString().slice(-2)}${(date.getMonth() + 1).toString().padStart(2, '0')}${date.getDate().toString().padStart(2, '0')}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;

      const { data: grnData, error } = await (supabase.from("grn") as any).insert([{
        grn_number: grnNumber,
        store_id: storeId,
        requisition_id: requisitionId,
        received_by: selectedUser?.username || "Unknown",
        received_by_user_id: receivedByUserId,
        status: grnStatus,
        notes: notes || null,
      }]).select().single();
      if (error) throw error;

      // Insert line items
      if (grnLineItems.length > 0) {
        const { error: liError } = await (supabase.from("grn_line_items") as any).insert(
          grnLineItems.map(li => ({
            grn_id: grnData.id,
            inventory_item_id: li.inventory_item_id,
            item_name: li.item_name,
            expected_quantity: li.expected_quantity,
            received_quantity: li.received_quantity,
            accepted_quantity: li.received_quantity,
            rejected_quantity: 0,
            qa_status: "pending",
          }))
        );
        if (liError) throw liError;
      }

      // Auto-update requisition status
      await updateRequisitionStatus();

      toast.success("GRN created successfully");
      setShowCreateForm(false);
      setNotes("");
      setGrnStatus("pending");
      fetchGrns();
      onGrnCreated?.();
    } catch (e) {
      console.error("Error creating GRN:", e);
      toast.error("Failed to create GRN");
    } finally {
      setSubmitting(false);
    }
  };

  const updateGrnStatus = async (grnId: string, newStatus: string) => {
    try {
      const { error } = await (supabase.from("grn") as any)
        .update({ status: newStatus })
        .eq("id", grnId);
      if (error) throw error;

      toast.success(`GRN status updated to ${newStatus}`);
      await updateRequisitionStatus();
      fetchGrns();
      onGrnCreated?.();
    } catch (e) {
      console.error("Error updating GRN status:", e);
      toast.error("Failed to update status");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "bg-yellow-500 text-white";
      case "verified": return "bg-blue-500 text-white";
      case "delivered": return "bg-green-500 text-white";
      case "rejected": return "bg-red-500 text-white";
      default: return "bg-muted text-muted-foreground";
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium flex items-center gap-2">
          <Package className="h-4 w-4" /> Goods Receipt Notes
        </h4>
        <Button size="sm" variant="outline" onClick={() => setShowCreateForm(true)}>
          <Plus className="h-3 w-3 mr-1" /> Create GRN
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : grns.length === 0 ? (
        <p className="text-sm text-muted-foreground py-2 text-center border rounded-md">
          No GRNs created yet for this requisition.
        </p>
      ) : (
        <div className="space-y-3">
          {grns.map((grn) => (
            <div key={grn.id} className="rounded-md border">
              <div className="flex items-center justify-between px-3 py-2 text-sm bg-muted/30">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-medium">{grn.grn_number}</span>
                  <span className="text-muted-foreground">
                    by {grn.received_by} · {format(new Date(grn.received_at), "dd MMM yyyy")}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    value={grn.status}
                    onValueChange={(val) => updateGrnStatus(grn.id, val)}
                  >
                    <SelectTrigger className="h-7 w-28 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {GRN_STATUSES.map(s => (
                        <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {grn.line_items && grn.line_items.length > 0 && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Item</TableHead>
                      <TableHead className="text-xs text-right">Req. Qty</TableHead>
                      <TableHead className="text-xs text-right">Delivered Qty</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {grn.line_items.map((li) => (
                      <TableRow key={li.id}>
                        <TableCell className="text-sm">{li.item_name}</TableCell>
                        <TableCell className="text-sm text-right text-muted-foreground">{li.expected_quantity}</TableCell>
                        <TableCell className="text-sm text-right font-medium">{li.received_quantity}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          ))}
        </div>
      )}

      <Dialog open={showCreateForm} onOpenChange={setShowCreateForm}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create GRN for {requisitionNumber}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium mb-1 block">Received By</label>
                <Select value={receivedByUserId} onValueChange={setReceivedByUserId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select user" />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.username}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Status</label>
                <Select value={grnStatus} onValueChange={setGrnStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {GRN_STATUSES.map(s => (
                      <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Line Items from Requisition */}
            <div>
              <label className="text-sm font-medium mb-2 block">Items</label>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Item</TableHead>
                      <TableHead className="text-xs text-right">Req. Qty</TableHead>
                      <TableHead className="text-xs text-right">Qty Delivered</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {grnLineItems.map((li, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="text-sm">{li.item_name}</TableCell>
                        <TableCell className="text-sm text-right text-muted-foreground">{li.expected_quantity}</TableCell>
                        <TableCell className="text-right">
                          <Input
                            type="number"
                            min={0}
                            className="h-8 w-20 text-sm ml-auto"
                            value={li.received_quantity}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => {
                              const val = Number(e.target.value) || 0;
                              setGrnLineItems(prev =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, received_quantity: val } : item
                                )
                              );
                            }}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">Notes</label>
              <Textarea
                placeholder="Any observations..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <Button className="w-full" onClick={createGrn} disabled={submitting}>
              {submitting ? "Creating..." : "Create GRN"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
