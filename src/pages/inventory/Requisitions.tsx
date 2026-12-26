import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useStoreAccess } from "@/hooks/useStoreAccess";
import { Plus, Search, ClipboardList, CheckCircle2, Clock, Truck, Trash2, Pencil, PlusCircle, Eye } from "lucide-react";
import { RequisitionGRNSection, type RequisitionItemInfo } from "@/components/inventory/RequisitionGRNSection";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { SearchableSelect, type SearchableSelectOption } from "@/components/ui/searchable-select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const requisitionSchema = z.object({
  store_id: z.string().min(1, "Location is required"),
  requested_by: z.string().min(1, "Requester is required"),
  required_by: z.string().optional(),
  notes: z.string().optional(),
});

type RequisitionFormData = z.infer<typeof requisitionSchema>;

interface Store {
  id: string;
  name: string;
}

interface InventoryItem {
  id: string;
  name: string;
  sku: string | null;
  category: string;
  unit: string;
}

interface RequisitionItemEntry {
  item_id: string;
  item_name: string;
  quantity: number;
  unit: string;
}

interface RequisitionItemRelation {
  id: string;
  item_id: string;
  quantity_requested: number;
  inventory_items: {
    name: string;
    unit: string;
  } | null;
}

interface Requisition {
  id: string;
  requisition_number: string;
  store_id: string;
  source_warehouse_id: string | null;
  requested_by: string;
  approved_by: string | null;
  status: string;
  priority: string;
  required_by: string | null;
  notes: string | null;
  requested_at: string;
  approved_at: string | null;
  stores?: { name: string };
  requisition_items?: RequisitionItemRelation[];
}

interface Profile {
  id: string;
  username: string;
  email: string;
}

const EMPTY_FORM_VALUES: RequisitionFormData = {
  store_id: "",
  requested_by: "",
  required_by: "",
  notes: "",
};

export default function Requisitions() {
  const [requisitions, setRequisitions] = useState<Requisition[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const { accessibleStoreIds, isAdmin, loading: accessLoading } = useStoreAccess();

  const [selectedItems, setSelectedItems] = useState<RequisitionItemEntry[]>([]);
  const [newRowItemId, setNewRowItemId] = useState("");
  const [newRowQuantity, setNewRowQuantity] = useState("0");
  const [showNewRow, setShowNewRow] = useState(true);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editQuantity, setEditQuantity] = useState("0");

  const [editingRequisition, setEditingRequisition] = useState<Requisition | null>(null);
  const [viewingRequisition, setViewingRequisition] = useState<Requisition | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const form = useForm<RequisitionFormData>({
    resolver: zodResolver(requisitionSchema),
    defaultValues: EMPTY_FORM_VALUES,
  });

  useEffect(() => {
    if (!accessLoading) {
      fetchData();
    }
  }, [accessLoading, accessibleStoreIds]);

  const parseQuantity = (value: string) => {
    if (!value.trim()) return 0;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const getPendingInlineItem = (): RequisitionItemEntry | null => {
    if (!newRowItemId) return null;

    const item = inventoryItems.find((inventoryItem) => inventoryItem.id === newRowItemId);
    if (!item) return null;

    return {
      item_id: item.id,
      item_name: item.name,
      quantity: parseQuantity(newRowQuantity),
      unit: item.unit,
    };
  };

  const fetchData = async () => {
    try {
      const storeIds = Array.from(accessibleStoreIds);

      let reqQuery = supabase
        .from("requisitions")
        .select("*, stores!requisitions_store_id_fkey(name), requisition_items(id, item_id, quantity_requested, inventory_items(name, unit))")
        .order("created_at", { ascending: false });

      if (!isAdmin && storeIds.length > 0) {
        reqQuery = reqQuery.in("store_id", storeIds);
      }

      const [reqRes, storeRes, itemsRes, profilesRes] = await Promise.all([
        reqQuery,
        supabase.from("stores").select("id, name").eq("status", "active"),
        supabase.from("inventory_items").select("id, name, sku, category, unit").eq("status", "active"),
        supabase.from("profiles").select("id, username, email"),
      ]);

      if (reqRes.error) throw reqRes.error;
      if (storeRes.error) throw storeRes.error;
      if (itemsRes.error) throw itemsRes.error;
      if (profilesRes.error) throw profilesRes.error;

      setRequisitions((reqRes.data as Requisition[]) || []);
      const allStores = storeRes.data || [];
      setStores(isAdmin ? allStores : allStores.filter((store) => accessibleStoreIds.has(store.id)));
      setInventoryItems(itemsRes.data || []);
      setProfiles(profilesRes.data || []);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Failed to fetch data");
    } finally {
      setLoading(false);
    }
  };

  const generateReqNumber = () => {
    const date = new Date();
    const timestamp =
      date.getFullYear().toString().slice(-2) +
      (date.getMonth() + 1).toString().padStart(2, "0") +
      date.getDate().toString().padStart(2, "0");

    return `REQ-${timestamp}-${Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, "0")}`;
  };

  const addItemToRequisition = () => {
    const pendingItem = getPendingInlineItem();

    if (!pendingItem) {
      toast.error("Please select an item");
      return;
    }

    if (pendingItem.quantity < 1) {
      toast.error("Quantity must be greater than 0");
      return;
    }

    if (selectedItems.some((item) => item.item_id === pendingItem.item_id)) {
      toast.error("Item already added");
      return;
    }

    setSelectedItems((prev) => [...prev, pendingItem]);
    setNewRowItemId("");
    setNewRowQuantity("0");
  };

  const removeItemFromRequisition = (itemId: string) => {
    setSelectedItems((prev) => prev.filter((item) => item.item_id !== itemId));
    if (editingItemId === itemId) setEditingItemId(null);
  };

  const startEditItem = (item: RequisitionItemEntry) => {
    setEditingItemId(item.item_id);
    setEditQuantity(String(item.quantity));
  };

  const saveEditItem = (itemId: string) => {
    const parsedQuantity = parseQuantity(editQuantity);

    if (parsedQuantity < 1) {
      toast.error("Quantity must be greater than 0");
      return;
    }

    setSelectedItems((prev) =>
      prev.map((item) =>
        item.item_id === itemId ? { ...item, quantity: parsedQuantity } : item,
      ),
    );
    setEditingItemId(null);
    setEditQuantity("0");
  };

  const cancelEdit = () => {
    setEditingItemId(null);
    setEditQuantity("0");
  };

  const resetFormState = () => {
    setSelectedItems([]);
    setNewRowItemId("");
    setNewRowQuantity("0");
    setEditingItemId(null);
    setEditQuantity("0");
    setShowNewRow(true);
    setEditingRequisition(null);
    form.reset(EMPTY_FORM_VALUES);
  };

  const onSubmit = async (data: RequisitionFormData) => {
    const pendingInlineItem = getPendingInlineItem();
    const itemsToSave =
      pendingInlineItem &&
      pendingInlineItem.quantity > 0 &&
      !selectedItems.some((item) => item.item_id === pendingInlineItem.item_id)
        ? [...selectedItems, pendingInlineItem]
        : selectedItems;

    if (itemsToSave.length === 0) {
      toast.error("Please add at least one item");
      return;
    }

    try {
      if (editingRequisition) {
        const { error: requisitionError } = await supabase
          .from("requisitions")
          .update({
            store_id: data.store_id,
            requested_by: data.requested_by,
            required_by: data.required_by || null,
            notes: data.notes || null,
          })
          .eq("id", editingRequisition.id);

        if (requisitionError) throw requisitionError;

        const { error: deleteItemsError } = await supabase
          .from("requisition_items")
          .delete()
          .eq("requisition_id", editingRequisition.id);

        if (deleteItemsError) throw deleteItemsError;

        const { error: itemsError } = await supabase.from("requisition_items").insert(
          itemsToSave.map((item) => ({
            requisition_id: editingRequisition.id,
            item_id: item.item_id,
            quantity_requested: item.quantity,
          })),
        );

        if (itemsError) throw itemsError;

        toast.success("Requisition updated successfully");
      } else {
        const { data: requisitionData, error: requisitionError } = await supabase
          .from("requisitions")
          .insert([
            {
              requisition_number: generateReqNumber(),
              store_id: data.store_id,
              source_warehouse_id: null,
              requested_by: data.requested_by,
              priority: "normal",
              required_by: data.required_by || null,
              notes: data.notes || null,
            },
          ])
          .select()
          .single();

        if (requisitionError) throw requisitionError;

        const { error: itemsError } = await supabase.from("requisition_items").insert(
          itemsToSave.map((item) => ({
            requisition_id: requisitionData.id,
            item_id: item.item_id,
            quantity_requested: item.quantity,
          })),
        );

        if (itemsError) throw itemsError;

        toast.success("Requisition created successfully");
      }

      resetFormState();
      setIsDialogOpen(false);
      fetchData();
    } catch (error) {
      console.error("Error saving requisition:", error);
      toast.error("Failed to save requisition");
    }
  };

  const openEditDialog = (requisition: Requisition) => {
    setEditingRequisition(requisition);
    form.reset({
      store_id: requisition.store_id,
      requested_by: requisition.requested_by,
      required_by: requisition.required_by || "",
      notes: requisition.notes || "",
    });
    setSelectedItems(
      (requisition.requisition_items || []).map((item) => ({
        item_id: item.item_id,
        item_name: item.inventory_items?.name || "",
        quantity: item.quantity_requested,
        unit: item.inventory_items?.unit || "units",
      })),
    );
    setNewRowItemId("");
    setNewRowQuantity("0");
    setIsDialogOpen(true);
  };

  const deleteRequisition = async (id: string) => {
    try {
      const { error: deleteItemsError } = await supabase
        .from("requisition_items")
        .delete()
        .eq("requisition_id", id);

      if (deleteItemsError) throw deleteItemsError;

      const { error } = await supabase.from("requisitions").delete().eq("id", id);
      if (error) throw error;

      toast.success("Requisition deleted");
      setDeleteConfirmId(null);
      fetchData();
    } catch (error) {
      console.error("Error deleting requisition:", error);
      toast.error("Failed to delete requisition");
    }
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      const updates: Record<string, unknown> = { status };

      if (status === "approved") {
        updates.approved_by = "Admin";
        updates.approved_at = new Date().toISOString();
      }

      const { error } = await supabase.from("requisitions").update(updates).eq("id", id);
      if (error) throw error;

      toast.success(`Requisition ${status}`);
      fetchData();
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Failed to update status");
    }
  };

  const filteredRequisitions = requisitions.filter((requisition) => {
    const matchesSearch =
      requisition.requisition_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      requisition.requested_by.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || requisition.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-500 text-white";
      case "approved":
        return "bg-green-500 text-white";
      case "rejected":
        return "bg-red-500 text-white";
      case "partially_delivered":
        return "bg-orange-500 text-white";
      case "delivered":
        return "bg-primary text-primary-foreground";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "pending": return "Requisition Raised";
      case "approved": return "Approved";
      case "partially_delivered": return "Partially Delivered";
      case "delivered": return "Delivered";
      case "rejected": return "Rejected";
      default: return status;
    }
  };

  const profileOptions: SearchableSelectOption[] = profiles.map((profile) => ({
    value: profile.username || profile.email || profile.id,
    label: profile.username || profile.email || "Unknown",
    subtitle: profile.email || undefined,
  }));

  const storeOptions: SearchableSelectOption[] = stores.map((store) => ({
    value: store.id,
    label: store.name,
  }));

  const inventoryItemOptions: SearchableSelectOption[] = inventoryItems
    .filter((item) => !selectedItems.some((selectedItem) => selectedItem.item_id === item.id))
    .map((item) => ({
      value: item.id,
      label: item.name,
      subtitle: [item.sku, item.category].filter(Boolean).join(" · "),
    }));

  const pendingInlineItem = getPendingInlineItem();
  const canUsePendingInlineItem =
    !!pendingInlineItem &&
    pendingInlineItem.quantity > 0 &&
    !selectedItems.some((item) => item.item_id === pendingInlineItem.item_id);
  const totalItemsForSubmit = selectedItems.length + (canUsePendingInlineItem ? 1 : 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Requisitions</h1>
          <p className="text-muted-foreground">Stock requests from locations</p>
        </div>

        <Dialog
          open={isDialogOpen}
          onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) resetFormState();
          }}
        >
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> Create Requisition
            </Button>
          </DialogTrigger>

          <DialogContent className="flex max-h-[90vh] max-w-2xl flex-col overflow-hidden">
            <DialogHeader className="flex-shrink-0">
              <DialogTitle>
                {editingRequisition ? "Edit Requisition" : "Create Stock Requisition"}
              </DialogTitle>
              <DialogDescription>
                {editingRequisition
                  ? "Update the requisition details below."
                  : "Fill in the details to create a new stock requisition."}
              </DialogDescription>
            </DialogHeader>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-1 flex-col overflow-hidden">
                <div className="flex-1 space-y-4 overflow-y-auto pb-2 pr-1">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="store_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Requesting Location</FormLabel>
                          <FormControl>
                            <SearchableSelect
                              options={storeOptions}
                              value={field.value}
                              onValueChange={field.onChange}
                              placeholder="Select location"
                              searchPlaceholder="Search locations..."
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="requested_by"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Requested By</FormLabel>
                          <FormControl>
                            <SearchableSelect
                              options={profileOptions}
                              value={field.value}
                              onValueChange={field.onChange}
                              placeholder="Select user"
                              searchPlaceholder="Search users..."
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="required_by"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Required By</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} className="w-48" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="space-y-3 rounded-lg border p-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-medium">Requisition Items</h4>
                      {selectedItems.length > 0 && (
                        <span className="text-xs text-muted-foreground">
                          {selectedItems.length} item(s)
                        </span>
                      )}
                    </div>

                    {selectedItems.length > 0 && (
                      <div className="divide-y rounded-md border">
                        {selectedItems.map((item) => (
                          <div key={item.item_id} className="flex items-center gap-2 px-3 py-2">
                            {editingItemId === item.item_id ? (
                              <>
                                <div className="flex-1 text-sm font-medium">{item.item_name}</div>
                                <Input
                                  type="number"
                                  min={0}
                                  className="h-8 w-20 text-sm"
                                  value={editQuantity}
                                  onFocus={(event) => event.target.select()}
                                  onChange={(event) => setEditQuantity(event.target.value)}
                                  onBlur={() => {
                                    if (!editQuantity.trim()) setEditQuantity("0");
                                  }}
                                  autoFocus
                                />
                                <span className="w-10 text-xs text-muted-foreground">{item.unit}</span>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="default"
                                  className="h-7 px-2 text-xs"
                                  onClick={() => saveEditItem(item.item_id)}
                                >
                                  Save
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 px-2 text-xs"
                                  onClick={cancelEdit}
                                >
                                  Cancel
                                </Button>
                              </>
                            ) : (
                              <>
                                <div className="flex-1 text-sm">{item.item_name}</div>
                                <span className="w-20 text-center text-sm font-medium">
                                  {item.quantity} {item.unit}
                                </span>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => startEditItem(item)}
                                >
                                  <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => removeItemFromRequisition(item.item_id)}
                                >
                                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                                </Button>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {showNewRow && (
                      <div className="flex items-end gap-2">
                        <div className="flex-1">
                          <label className="mb-1 block text-xs text-muted-foreground">Item</label>
                          <SearchableSelect
                            options={inventoryItemOptions}
                            value={newRowItemId}
                            onValueChange={setNewRowItemId}
                            placeholder="Select item..."
                            searchPlaceholder="Search inventory..."
                            emptyMessage="No items available."
                          />
                        </div>
                        <div className="w-20">
                          <label className="mb-1 block text-xs text-muted-foreground">Qty</label>
                          <Input
                            type="number"
                            min={0}
                            className="h-10"
                            value={newRowQuantity}
                            onFocus={(event) => event.target.select()}
                            onChange={(event) => setNewRowQuantity(event.target.value)}
                            onBlur={() => {
                              if (!newRowQuantity.trim()) setNewRowQuantity("0");
                            }}
                          />
                        </div>
                        <Button
                          type="button"
                          variant="secondary"
                          size="icon"
                          className="h-10 w-10 shrink-0"
                          onClick={addItemToRequisition}
                          title="Add item"
                        >
                          <PlusCircle className="h-5 w-5" />
                        </Button>
                      </div>
                    )}

                    {selectedItems.length === 0 && !newRowItemId && (
                      <p className="py-2 text-center text-xs text-muted-foreground">
                        Select an item and quantity above. You can click + or save directly.
                      </p>
                    )}
                  </div>

                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Notes</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Additional notes..." {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="mt-2 flex-shrink-0 border-t pt-4">
                  <Button type="submit" className="w-full" disabled={totalItemsForSubmit === 0}>
                    {editingRequisition
                      ? `Update Requisition (${totalItemsForSubmit} items)`
                      : `Create Requisition (${totalItemsForSubmit} items)`}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Requisitions</CardTitle>
            <ClipboardList className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{requisitions.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Approval</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {requisitions.filter((requisition) => requisition.status === "pending").length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Approved</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {requisitions.filter((requisition) => requisition.status === "approved").length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Partially Delivered</CardTitle>
            <Truck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {requisitions.filter((requisition) => requisition.status === "partially_delivered").length}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search requisitions..."
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            className="pl-10"
          />
        </div>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Requisition Raised</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
            <SelectItem value="partially_delivered">Partially Delivered</SelectItem>
            <SelectItem value="delivered">Delivered</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Requisition #</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Requested By</TableHead>
                <TableHead>Required By</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-8 text-center">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : filteredRequisitions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                    No requisitions found.
                  </TableCell>
                </TableRow>
              ) : (
                filteredRequisitions.map((requisition) => (
                  <TableRow key={requisition.id}>
                    <TableCell>
                      <button
                        className="font-mono font-medium text-primary hover:underline cursor-pointer"
                        onClick={() => setViewingRequisition(requisition)}
                      >
                        {requisition.requisition_number}
                      </button>
                    </TableCell>
                    <TableCell>{requisition.stores?.name || "-"}</TableCell>
                    <TableCell>
                      {requisition.requisition_items && requisition.requisition_items.length > 0 ? (
                        <div className="text-sm">
                          <span className="font-medium">
                            {requisition.requisition_items.length} items
                          </span>
                          <div className="max-w-64 truncate text-xs text-muted-foreground">
                            {requisition.requisition_items
                              .slice(0, 2)
                              .map(
                                (item) =>
                                  `${item.inventory_items?.name} (${item.quantity_requested} ${item.inventory_items?.unit || "units"})`,
                              )
                              .join(", ")}
                            {requisition.requisition_items.length > 2 && "..."}
                          </div>
                        </div>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>{requisition.requested_by}</TableCell>
                    <TableCell>
                      {requisition.required_by
                        ? format(new Date(requisition.required_by), "dd MMM yyyy")
                        : "-"}
                    </TableCell>
                    <TableCell>{format(new Date(requisition.requested_at), "dd MMM yyyy")}</TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(requisition.status)}>
                        {getStatusLabel(requisition.status)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0"
                          onClick={() => setViewingRequisition(requisition)}
                          title="View"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>

                        {requisition.status === "pending" && (
                          <>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0"
                              onClick={() => openEditDialog(requisition)}
                              title="Edit"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0"
                              onClick={() => setDeleteConfirmId(requisition.id)}
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateStatus(requisition.id, "approved")}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => updateStatus(requisition.id, "rejected")}
                            >
                              Reject
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog
        open={!!viewingRequisition}
        onOpenChange={(open) => {
          if (!open) setViewingRequisition(null);
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Requisition Details</DialogTitle>
            <DialogDescription>
              Viewing requisition {viewingRequisition?.requisition_number}
            </DialogDescription>
          </DialogHeader>

          {viewingRequisition && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-muted-foreground">Requisition #:</span>
                  <p className="font-mono font-medium">{viewingRequisition.requisition_number}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Location:</span>
                  <p className="font-medium">{viewingRequisition.stores?.name || "-"}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Requested By:</span>
                  <p className="font-medium">{viewingRequisition.requested_by}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Status:</span>
                  <p>
                    <Badge className={getStatusColor(viewingRequisition.status)}>
                      {getStatusLabel(viewingRequisition.status)}
                    </Badge>
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Required By:</span>
                  <p className="font-medium">
                    {viewingRequisition.required_by
                      ? format(new Date(viewingRequisition.required_by), "dd MMM yyyy")
                      : "-"}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Requested On:</span>
                  <p className="font-medium">
                    {format(new Date(viewingRequisition.requested_at), "dd MMM yyyy")}
                  </p>
                </div>
              </div>

              {viewingRequisition.notes && (
                <div className="text-sm">
                  <span className="text-muted-foreground">Notes:</span>
                  <p>{viewingRequisition.notes}</p>
                </div>
              )}

              <div>
                <h4 className="mb-2 text-sm font-medium">Items</h4>
                <div className="divide-y rounded-md border">
                  {(viewingRequisition.requisition_items || []).map((item, index) => (
                    <div
                      key={item.id || index}
                      className="flex items-center justify-between px-3 py-2 text-sm"
                    >
                      <span>{item.inventory_items?.name}</span>
                      <span className="font-medium">
                        {item.quantity_requested} {item.inventory_items?.unit || "units"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t pt-4">
                <RequisitionGRNSection
                  requisitionId={viewingRequisition.id}
                  requisitionNumber={viewingRequisition.requisition_number}
                  storeId={viewingRequisition.store_id}
                  requisitionItems={(viewingRequisition.requisition_items || []).map((item) => ({
                    id: item.id,
                    item_id: item.item_id,
                    item_name: item.inventory_items?.name || "Unknown",
                    quantity_requested: item.quantity_requested,
                    unit: item.inventory_items?.unit || "units",
                  } as RequisitionItemInfo))}
                  onGrnCreated={fetchData}
                />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!deleteConfirmId}
        onOpenChange={(open) => {
          if (!open) setDeleteConfirmId(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Requisition?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The requisition and all its items will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteConfirmId && deleteRequisition(deleteConfirmId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
