import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useStoreAccess } from "@/hooks/useStoreAccess";
import { useAuth } from "@/hooks/useAuth";
import { Plus, Search, Package, CheckCircle, AlertTriangle, FileCheck, ScanLine, ClipboardCheck, ShieldAlert, Undo2 } from "lucide-react";
import { format } from "date-fns";
import { BarcodeScanner } from "@/components/inventory/BarcodeScanner";
import { GRNQualityCheckDialog } from "@/components/inventory/GRNQualityCheckDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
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

const grnSchema = z.object({
  store_id: z.string().min(1, "Location is required"),
  requisition_id: z.string().min(1, "Requisition is required"),
  received_by_user_id: z.string().min(1, "Received by is required"),
  notes: z.string().optional(),
});

type GRNFormData = z.infer<typeof grnSchema>;

interface Store {
  id: string;
  name: string;
}

interface Requisition {
  id: string;
  requisition_number: string;
  status: string;
  store_id: string;
}

interface UserProfile {
  id: string;
  username: string;
}

interface GRN {
  id: string;
  grn_number: string;
  store_id: string;
  requisition_id: string | null;
  received_by: string;
  received_by_user_id: string | null;
  verified_by: string | null;
  status: string;
  notes: string | null;
  received_at: string;
  verified_at: string | null;
  qa_status: string;
  qa_overall_result: string | null;
  qa_performed_by: string | null;
  qa_notes: string | null;
  requires_manager_review: boolean;
  manager_decision: string | null;
  manager_decision_by: string | null;
  manager_comments: string | null;
  return_to_vendor_flagged: boolean;
  return_to_vendor_reason: string | null;
  stores?: { name: string };
  requisitions?: { requisition_number: string; status: string } | null;
  profiles?: { username: string } | null;
}

export default function GoodsReceipt() {
  const [grns, setGrns] = useState<GRN[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [requisitions, setRequisitions] = useState<Requisition[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [qaGrn, setQaGrn] = useState<GRN | null>(null);
  const [qaDialogOpen, setQaDialogOpen] = useState(false);
  const { accessibleStoreIds, isAdmin, loading: accessLoading } = useStoreAccess();
  const { user } = useAuth();

  const form = useForm<GRNFormData>({
    resolver: zodResolver(grnSchema),
    defaultValues: {
      store_id: "",
      requisition_id: "",
      received_by_user_id: "",
      notes: "",
    },
  });

  useEffect(() => {
    if (!accessLoading) {
      fetchData();
    }
  }, [accessLoading, accessibleStoreIds]);

  // Set current user as default received_by when user loads
  useEffect(() => {
    if (user?.id) {
      form.setValue("received_by_user_id", user.id);
    }
  }, [user?.id]);

  const fetchData = async () => {
    try {
      const storeIds = Array.from(accessibleStoreIds);
      
      let grnQuery = (supabase
        .from("grn") as any)
        .select("*, stores(name), requisitions(requisition_number, status)")
        .order("created_at", { ascending: false });
      
      if (!isAdmin && storeIds.length > 0) {
        grnQuery = grnQuery.in("store_id", storeIds);
      }
      
      const [grnRes, storeRes, reqRes, usersRes] = await Promise.all([
        grnQuery,
        supabase.from("stores").select("id, name").eq("status", "active"),
        supabase.from("requisitions").select("id, requisition_number, status, store_id")
          .in("status", ["approved", "pending"]),
        supabase.from("profiles").select("id, username").eq("status", "active"),
      ]);

      if (grnRes.error) throw grnRes.error;
      if (storeRes.error) throw storeRes.error;
      if (reqRes.error) throw reqRes.error;

      // Fetch user names for received_by_user_id
      const grnData = grnRes.data || [];
      const userIds = [...new Set(grnData.filter(g => g.received_by_user_id).map(g => g.received_by_user_id))];
      let profilesMap: Record<string, string> = {};
      if (userIds.length > 0) {
        const { data: profilesData } = await supabase
          .from("profiles")
          .select("id, username")
          .in("id", userIds as string[]);
        (profilesData || []).forEach(p => { profilesMap[p.id] = p.username; });
      }

      // Attach profile username to each GRN
      const enrichedGrns = grnData.map(g => ({
        ...g,
        profiles: g.received_by_user_id && profilesMap[g.received_by_user_id]
          ? { username: profilesMap[g.received_by_user_id] }
          : null,
      }));

      setGrns(enrichedGrns as GRN[]);
      const allStores = storeRes.data || [];
      setStores(isAdmin ? allStores : allStores.filter(s => accessibleStoreIds.has(s.id)));
      setRequisitions(reqRes.data || []);
      setUsers((usersRes.data || []) as UserProfile[]);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Failed to fetch data");
    } finally {
      setLoading(false);
    }
  };

  const generateGrnNumber = () => {
    const date = new Date();
    const prefix = "GRN";
    const timestamp = date.getFullYear().toString().slice(-2) +
      (date.getMonth() + 1).toString().padStart(2, '0') +
      date.getDate().toString().padStart(2, '0');
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `${prefix}-${timestamp}-${random}`;
  };

  const onSubmit = async (data: GRNFormData) => {
    try {
      // Get the selected user's name for the received_by text field
      const selectedUser = users.find(u => u.id === data.received_by_user_id);
      
      const insertData: any = {
        grn_number: generateGrnNumber(),
        store_id: data.store_id,
        received_by: selectedUser?.username || "Unknown",
        received_by_user_id: data.received_by_user_id,
        requisition_id: data.requisition_id,
        notes: data.notes || null,
      };

      const { error } = await (supabase.from("grn") as any).insert([insertData]);
      if (error) throw error;
      toast.success("GRN created successfully");
      form.reset();
      if (user?.id) form.setValue("received_by_user_id", user.id);
      setIsDialogOpen(false);
      fetchData();
    } catch (error) {
      console.error("Error creating GRN:", error);
      toast.error("Failed to create GRN");
    }
  };

  const completeGrn = async (id: string) => {
    try {
      // Get the GRN with its line items to add to inventory
      const grn = grns.find(g => g.id === id);
      if (!grn) throw new Error("GRN not found");

      // Update GRN status
      const { error } = await supabase
        .from("grn")
        .update({ status: "completed" })
        .eq("id", id);
      if (error) throw error;

      // The database adds the accepted quantities to stock when the status changes

      // Also update the requisition status to "received" if linked
      if (grn.requisition_id) {
        await supabase
          .from("requisitions")
          .update({ status: "received" })
          .eq("id", grn.requisition_id);
      }

      toast.success("GRN completed — Inventory updated");
      fetchData();
    } catch (error) {
      console.error("Error completing GRN:", error);
      toast.error("Failed to complete GRN");
    }
  };

  const filteredGrns = grns.filter(grn =>
    grn.grn_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    grn.received_by.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleBarcodeScan = async (barcode: string) => {
    const { data, error } = await supabase
      .from("inventory_items")
      .select("id, name, barcode, sku")
      .or(`barcode.eq.${barcode},sku.eq.${barcode}`)
      .single();

    if (error || !data) {
      toast.error(`No item found with barcode: ${barcode}`);
      return;
    }
    toast.success(`Verified: ${data.name}`);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "bg-yellow-500 text-white";
      case "verified": return "bg-blue-500 text-white";
      case "completed": return "bg-green-500 text-white";
      case "qa_hold": return "bg-orange-500 text-white";
      case "return_to_vendor": return "bg-red-500 text-white";
      case "rejected": return "bg-red-700 text-white";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const getQAStatusColor = (status: string) => {
    switch (status) {
      case "not_started": return "bg-muted text-muted-foreground";
      case "in_progress": return "bg-blue-400 text-white";
      case "completed": return "bg-green-500 text-white";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const getReqStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "bg-yellow-100 text-yellow-800 border-yellow-300";
      case "approved": return "bg-green-100 text-green-800 border-green-300";
      case "received": return "bg-blue-100 text-blue-800 border-blue-300";
      case "rejected": return "bg-red-100 text-red-800 border-red-300";
      default: return "bg-muted text-muted-foreground";
    }
  };

  // Filter requisitions by selected store
  const selectedStoreId = form.watch("store_id");
  const filteredRequisitions = selectedStoreId
    ? requisitions.filter(r => r.store_id === selectedStoreId)
    : requisitions;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Goods Receipt Notes</h1>
          <p className="text-muted-foreground">Receive and verify incoming shipments</p>
        </div>
        <div className="flex gap-2">
          <BarcodeScanner
            onScan={handleBarcodeScan}
            trigger={
              <Button variant="outline">
                <ScanLine className="mr-2 h-4 w-4" /> Scan Item
              </Button>
            }
          />
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" /> Create GRN
              </Button>
            </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create Goods Receipt Note</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="store_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Receiving Location</FormLabel>
                      <Select onValueChange={(v) => { field.onChange(v); form.setValue("requisition_id", ""); }} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select location" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {stores.map(store => (
                            <SelectItem key={store.id} value={store.id}>{store.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="requisition_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Linked Requisition</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select requisition" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {filteredRequisitions.length === 0 ? (
                            <SelectItem value="__none" disabled>No requisitions for this location</SelectItem>
                          ) : (
                            filteredRequisitions.map(req => (
                              <SelectItem key={req.id} value={req.id}>
                                {req.requisition_number} ({req.status})
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="received_by_user_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Received By</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select user" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {users.map(u => (
                            <SelectItem key={u.id} value={u.id}>{u.username}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Any observations..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full">Create GRN</Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total GRNs</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{grns.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {grns.filter(g => g.status === 'pending').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">QA Hold</CardTitle>
            <ShieldAlert className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {grns.filter(g => g.status === 'qa_hold').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Verified</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {grns.filter(g => g.status === 'verified').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <FileCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {grns.filter(g => g.status === 'completed').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Return to Vendor</CardTitle>
            <Undo2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {grns.filter(g => g.status === 'return_to_vendor').length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search GRNs..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>GRN Number</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Requisition</TableHead>
                <TableHead>Req. Status</TableHead>
                <TableHead>Received By</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>QA Status</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8">Loading...</TableCell>
                </TableRow>
              ) : filteredGrns.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    No GRNs found.
                  </TableCell>
                </TableRow>
              ) : (
                filteredGrns.map((grn) => (
                  <TableRow key={grn.id}>
                    <TableCell className="font-mono font-medium">{grn.grn_number}</TableCell>
                    <TableCell>{grn.stores?.name || '-'}</TableCell>
                    <TableCell>{grn.requisitions?.requisition_number || 'Direct Receipt'}</TableCell>
                    <TableCell>
                      {grn.requisitions?.status ? (
                        <Badge variant="outline" className={getReqStatusColor(grn.requisitions.status)}>
                          {grn.requisitions.status}
                        </Badge>
                      ) : '-'}
                    </TableCell>
                    <TableCell>{grn.profiles?.username || grn.received_by}</TableCell>
                    <TableCell>{format(new Date(grn.received_at), 'dd MMM yyyy HH:mm')}</TableCell>
                    <TableCell>
                      <Badge className={getQAStatusColor(grn.qa_status)}>
                        {grn.qa_status.replace(/_/g, " ")}
                      </Badge>
                      {grn.qa_overall_result && (
                        <Badge variant="outline" className="ml-1 text-xs">
                          {grn.qa_overall_result}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(grn.status)}>
                        {grn.status.replace(/_/g, " ")}
                      </Badge>
                      {grn.return_to_vendor_flagged && (
                        <Badge variant="outline" className="ml-1 text-xs text-red-600 border-red-300">
                          <Undo2 className="h-3 w-3 mr-1" /> RTV
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        {grn.status === 'pending' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => { setQaGrn(grn); setQaDialogOpen(true); }}
                          >
                            <ClipboardCheck className="mr-1 h-3 w-3" /> QA Check
                          </Button>
                        )}
                        {grn.status === 'qa_hold' && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-orange-400 text-orange-600"
                            onClick={() => { setQaGrn(grn); setQaDialogOpen(true); }}
                          >
                            <ShieldAlert className="mr-1 h-3 w-3" /> Review
                          </Button>
                        )}
                        {grn.status === 'verified' && (
                          <Button size="sm" variant="outline" onClick={() => completeGrn(grn.id)}>
                            Complete
                          </Button>
                        )}
                        {['completed', 'return_to_vendor', 'rejected'].includes(grn.status) && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => { setQaGrn(grn); setQaDialogOpen(true); }}
                          >
                            View QA
                          </Button>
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

      {/* QA Dialog */}
      {qaGrn && (
        <GRNQualityCheckDialog
          grn={qaGrn}
          open={qaDialogOpen}
          onOpenChange={setQaDialogOpen}
          onComplete={fetchData}
        />
      )}
    </div>
  );
}
