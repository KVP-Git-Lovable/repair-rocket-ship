import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Plus, Loader2, Pencil, Trash2, Settings, Link } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { StoreMFConfigSection, type StoreMFRow } from "@/components/meter/StoreMFConfigSection";

const meterMasterSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name must be less than 100 characters"),
  readingParameterCount: z.number().min(1, "At least 1 parameter required").max(10, "Maximum 10 parameters allowed"),
  readingParameters: z.array(z.string().trim().min(1, "Parameter name is required")),
  readingParameterMultipliers: z.array(z.coerce.number().min(0.001, "Multiplier must be > 0")),
  detailsToCapture: z.enum(["Start", "End", "Both"]),
});

type MeterMasterFormData = z.infer<typeof meterMasterSchema>;

interface MeterMaster {
  id: string;
  name: string;
  reading_parameter_count: number;
  reading_parameters: string[];
  reading_parameter_multipliers: number[];
  details_to_capture: string;
  store_wise_mf: boolean;
  created_by: string;
  created_at: string;
  last_modified_by: string;
  last_modified_at: string;
}

interface AssetMFEntry {
  id: string;
  asset_id: string;
  meter_master_id: string;
  multiplier: number;
  asset_name?: string;
  asset_number?: string;
}

export default function MeterMaster() {
  const [meters, setMeters] = useState<MeterMaster[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingMeter, setEditingMeter] = useState<MeterMaster | null>(null);
  const [paramCount, setParamCount] = useState(1);
  const [storeWiseMf, setStoreWiseMf] = useState(false);
  const [storeMfRows, setStoreMfRows] = useState<StoreMFRow[]>([]);
  const [showDisableConfirm, setShowDisableConfirm] = useState(false);

  // Asset MF config state
  const [mfDialogOpen, setMfDialogOpen] = useState(false);
  const [mfMeter, setMfMeter] = useState<MeterMaster | null>(null);
  const [mfEntries, setMfEntries] = useState<AssetMFEntry[]>([]);
  const [allAssets, setAllAssets] = useState<{ id: string; name: string; asset_number: string | null }[]>([]);
  const [newAssetId, setNewAssetId] = useState("");
  const [newMultiplier, setNewMultiplier] = useState<number>(1);
  const [mfLoading, setMfLoading] = useState(false);

  const form = useForm<MeterMasterFormData>({
    resolver: zodResolver(meterMasterSchema),
    defaultValues: {
      name: "",
      readingParameterCount: 1,
      readingParameters: [""],
      readingParameterMultipliers: [1],
      detailsToCapture: "Both",
    },
  });

  useEffect(() => {
    fetchMeters();
  }, []);

  useEffect(() => {
    const currentParams = form.getValues("readingParameters");
    const currentMultipliers = form.getValues("readingParameterMultipliers");
    const newParams = Array(paramCount).fill("").map((_, i) => currentParams[i] || "");
    const newMultipliers = Array(paramCount).fill(1).map((_, i) => currentMultipliers[i] ?? 1);
    form.setValue("readingParameters", newParams);
    form.setValue("readingParameterMultipliers", newMultipliers);
    form.setValue("readingParameterCount", paramCount);
  }, [paramCount, form]);

  const fetchMeters = async () => {
    try {
      const { data, error } = await supabase
        .from("meter_masters")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setMeters(data || []);
    } catch (error) {
      console.error("Error fetching meters:", error);
      toast.error("Failed to load meter masters");
    } finally {
      setLoading(false);
    }
  };

  const loadStoreMfRows = async (meterId: string) => {
    const { data } = await supabase
      .from("meter_master_store_mf")
      .select("*, stores(name)")
      .eq("meter_master_id", meterId)
      .order("created_at");
    return (data || []).map((r: any) => ({
      id: r.id,
      meter_master_id: r.meter_master_id,
      reading_parameter_index: r.reading_parameter_index,
      store_id: r.store_id,
      store_name: r.stores?.name,
      multiplication_factor: Number(r.multiplication_factor),
      start_date: r.start_date,
      end_date: r.end_date || "",
      status: r.status,
    }));
  };

  const openMfDialog = async (meter: MeterMaster) => {
    setMfMeter(meter);
    setMfDialogOpen(true);
    setMfLoading(true);
    setNewAssetId("");
    setNewMultiplier(1);
    try {
      const [assetsRes, mfRes] = await Promise.all([
        supabase.from("assets").select("id, name, asset_number").order("name"),
        supabase.from("asset_meter_multipliers").select("*").eq("meter_master_id", meter.id),
      ]);
      setAllAssets(assetsRes.data || []);
      const entries = (mfRes.data || []).map((e: any) => {
        const asset = (assetsRes.data || []).find((a: any) => a.id === e.asset_id);
        return { ...e, asset_name: asset?.name, asset_number: asset?.asset_number };
      });
      setMfEntries(entries);
    } catch {
      toast.error("Failed to load asset multipliers");
    } finally {
      setMfLoading(false);
    }
  };

  const addMfEntry = async () => {
    if (!newAssetId || !mfMeter) return;
    const { data, error } = await supabase
      .from("asset_meter_multipliers")
      .insert({ asset_id: newAssetId, meter_master_id: mfMeter.id, multiplier: newMultiplier })
      .select()
      .single();
    if (error) {
      toast.error(error.message.includes("duplicate") ? "This asset already has a multiplier for this meter" : "Failed to add");
      return;
    }
    const asset = allAssets.find((a) => a.id === newAssetId);
    setMfEntries((prev) => [...prev, { ...data, asset_name: asset?.name, asset_number: asset?.asset_number }]);
    setNewAssetId("");
    setNewMultiplier(1);
    toast.success("Asset multiplier added");
  };

  const deleteMfEntry = async (id: string) => {
    const { error } = await supabase.from("asset_meter_multipliers").delete().eq("id", id);
    if (error) { toast.error("Failed to delete"); return; }
    setMfEntries((prev) => prev.filter((e) => e.id !== id));
    toast.success("Removed");
  };

  const updateMfEntry = async (id: string, multiplier: number) => {
    const { error } = await supabase.from("asset_meter_multipliers").update({ multiplier }).eq("id", id);
    if (error) { toast.error("Failed to update"); return; }
    setMfEntries((prev) => prev.map((e) => (e.id === id ? { ...e, multiplier } : e)));
  };

  const saveStoreMfRows = async (meterId: string, rows: StoreMFRow[]) => {
    // Delete all existing rows for this meter, then insert new ones
    await supabase.from("meter_master_store_mf").delete().eq("meter_master_id", meterId);
    if (rows.length === 0) return;
    const inserts = rows.map((r) => ({
      meter_master_id: meterId,
      reading_parameter_index: r.reading_parameter_index,
      store_id: r.store_id || null,
      multiplication_factor: r.multiplication_factor,
      start_date: r.start_date,
      end_date: r.end_date || null,
      status: r.status,
    }));
    const { error } = await supabase.from("meter_master_store_mf").insert(inserts);
    if (error) {
      console.error("Error saving location MF rows:", error);
      toast.error("Failed to save location-wise MF configurations");
    }
  };

  const onSubmit = async (data: MeterMasterFormData) => {
    try {
      const payload: any = {
        name: data.name,
        reading_parameter_count: data.readingParameterCount,
        reading_parameters: data.readingParameters,
        reading_parameter_multipliers: data.readingParameterMultipliers,
        details_to_capture: data.detailsToCapture,
        store_wise_mf: storeWiseMf,
        last_modified_by: "System",
        last_modified_at: new Date().toISOString(),
      };

      if (editingMeter) {
        const { error } = await supabase
          .from("meter_masters")
          .update(payload)
          .eq("id", editingMeter.id);
        if (error) throw error;

        if (storeWiseMf) {
          await saveStoreMfRows(editingMeter.id, storeMfRows);
        }

        toast.success("Meter master updated successfully");
      } else {
        const { data: inserted, error } = await supabase
          .from("meter_masters")
          .insert([{ ...payload, created_by: "System" }])
          .select()
          .single();
        if (error) throw error;

        if (storeWiseMf && inserted) {
          await saveStoreMfRows(inserted.id, storeMfRows);
        }

        toast.success("Meter master added successfully");
      }

      setOpen(false);
      setEditingMeter(null);
      form.reset();
      setParamCount(1);
      setStoreWiseMf(false);
      setStoreMfRows([]);
      fetchMeters();
    } catch (error) {
      console.error("Error saving meter:", error);
      toast.error("Failed to save meter master");
    }
  };

  const handleEdit = async (meter: MeterMaster) => {
    setEditingMeter(meter);
    setParamCount(meter.reading_parameter_count);
    setStoreWiseMf(meter.store_wise_mf || false);
    const multipliers = meter.reading_parameter_multipliers?.length
      ? meter.reading_parameter_multipliers
      : meter.reading_parameters.map(() => 1);
    form.reset({
      name: meter.name,
      readingParameterCount: meter.reading_parameter_count,
      readingParameters: meter.reading_parameters,
      readingParameterMultipliers: multipliers,
      detailsToCapture: meter.details_to_capture as "Start" | "End" | "Both",
    });

    if (meter.store_wise_mf) {
      const rows = await loadStoreMfRows(meter.id);
      setStoreMfRows(rows);
    } else {
      setStoreMfRows([]);
    }

    setOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from("meter_masters")
        .delete()
        .eq("id", id);
      if (error) throw error;
      toast.success("Meter master deleted successfully");
      fetchMeters();
    } catch (error) {
      console.error("Error deleting meter:", error);
      toast.error("Failed to delete meter master");
    }
  };

  const handleDialogClose = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      setEditingMeter(null);
      form.reset();
      setParamCount(1);
      setStoreWiseMf(false);
      setStoreMfRows([]);
    }
  };

  const handleStoreWiseMfToggle = (checked: boolean) => {
    if (!checked && storeWiseMf && storeMfRows.length > 0) {
      setShowDisableConfirm(true);
    } else {
      setStoreWiseMf(checked);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const currentParams = form.watch("readingParameters") || [];

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl md:text-2xl font-display font-bold text-foreground">Meter Master</h1>
          <p className="text-sm text-muted-foreground">Manage meter configurations</p>
        </div>
        <Dialog open={open} onOpenChange={handleDialogClose}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-2 w-full sm:w-auto">
              <Plus className="h-4 w-4" />
              Add Meter Master
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingMeter ? "Edit" : "Add"} Meter Master</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name of Meter Master</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter meter name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormItem>
                  <FormLabel># of Reading Parameters</FormLabel>
                  <Input
                    type="number"
                    min={1}
                    max={10}
                    value={paramCount}
                    onChange={(e) => setParamCount(Math.max(1, Math.min(10, parseInt(e.target.value) || 1)))}
                  />
                </FormItem>

                {Array.from({ length: paramCount }).map((_, index) => (
                  <div key={index} className="space-y-2">
                    <FormField
                      control={form.control}
                      name={`readingParameters.${index}`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Reading Parameter {index + 1}</FormLabel>
                          <FormControl>
                            <Input placeholder={`Enter parameter ${index + 1}`} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    {!storeWiseMf && (
                      <FormField
                        control={form.control}
                        name={`readingParameterMultipliers.${index}`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Multiplier (Global)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="any"
                                min="0.001"
                                placeholder="1"
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value) || 1)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                  </div>
                ))}

                <FormField
                  control={form.control}
                  name="detailsToCapture"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Details to Capture</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select details to capture" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Start">Start</SelectItem>
                          <SelectItem value="End">End</SelectItem>
                          <SelectItem value="Both">Both</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Store-wise MF Toggle */}
                <div className="border-t pt-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <Label className="font-medium">Location-wise MF</Label>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Configure different multiplication factors per location
                      </p>
                    </div>
                    <Switch
                      checked={storeWiseMf}
                      onCheckedChange={handleStoreWiseMfToggle}
                    />
                  </div>

                  {storeWiseMf && (
                    <StoreMFConfigSection
                      meterId={editingMeter?.id || null}
                      readingParameters={currentParams.filter(Boolean)}
                      rows={storeMfRows}
                      onRowsChange={setStoreMfRows}
                    />
                  )}
                </div>

                <Button type="submit" className="w-full">
                  {editingMeter ? "Update" : "Add"} Meter Master
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Disable Location-wise MF Confirmation */}
      <AlertDialog open={showDisableConfirm} onOpenChange={setShowDisableConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disable Location-wise MF?</AlertDialogTitle>
            <AlertDialogDescription>
              This will disable location-wise MF. The global MF will be used instead. Existing configurations will be saved but not applied.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setStoreWiseMf(false); setShowDisableConfirm(false); }}>
              Disable
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base md:text-lg">
            <Settings className="h-5 w-5 text-primary" />
            Meter Masters
          </CardTitle>
        </CardHeader>
        <CardContent>
          {meters.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No meter masters found. Add one to get started.</p>
          ) : (
            <div className="overflow-x-auto -mx-4 md:mx-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead className="hidden sm:table-cell">MF Mode</TableHead>
                    <TableHead className="hidden sm:table-cell"># Parameters</TableHead>
                    <TableHead className="hidden md:table-cell">Parameters</TableHead>
                    <TableHead className="hidden sm:table-cell">Details</TableHead>
                    <TableHead className="hidden lg:table-cell">Created By</TableHead>
                    <TableHead className="hidden lg:table-cell">Created At</TableHead>
                    <TableHead className="hidden xl:table-cell">Modified By</TableHead>
                    <TableHead className="hidden xl:table-cell">Modified At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {meters.map((meter) => (
                    <TableRow key={meter.id}>
                      <TableCell className="font-medium">{meter.name}</TableCell>
                      <TableCell className="hidden sm:table-cell">
                        {meter.store_wise_mf ? (
                          <Badge variant="secondary" className="text-xs">
                            Location-wise
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs">
                            Global
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">{meter.reading_parameter_count}</TableCell>
                      <TableCell className="hidden md:table-cell">
                        {meter.reading_parameters.map((p, i) => {
                          if (meter.store_wise_mf) return p;
                          const m = meter.reading_parameter_multipliers?.[i];
                          return m && m !== 1 ? `${p} (×${m})` : p;
                        }).join(", ")}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">{meter.details_to_capture}</TableCell>
                      <TableCell className="hidden lg:table-cell">{meter.created_by}</TableCell>
                      <TableCell className="hidden lg:table-cell">
                        {format(new Date(meter.created_at), "MMM dd, yyyy HH:mm")}
                      </TableCell>
                      <TableCell className="hidden xl:table-cell">{meter.last_modified_by}</TableCell>
                      <TableCell className="hidden xl:table-cell">
                        {format(new Date(meter.last_modified_at), "MMM dd, yyyy HH:mm")}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Asset Multipliers"
                            onClick={() => openMfDialog(meter)}
                          >
                            <Link className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(meter)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Meter Master?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This action cannot be undone. This will permanently delete the meter master "{meter.name}".
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDelete(meter.id)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Asset Multiplication Factor Dialog */}
      <Dialog open={mfDialogOpen} onOpenChange={setMfDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Asset Multipliers — {mfMeter?.name}</DialogTitle>
          </DialogHeader>
          {mfLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
          ) : (
            <div className="space-y-4">
              {mfEntries.length > 0 && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Asset</TableHead>
                      <TableHead className="w-28">Multiplier</TableHead>
                      <TableHead className="w-16"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mfEntries.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className="text-sm">
                          {entry.asset_number ? `${entry.asset_number} - ` : ""}{entry.asset_name || entry.asset_id}
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            step="any"
                            min="0.001"
                            className="h-8 w-24"
                            defaultValue={entry.multiplier}
                            onBlur={(e) => {
                              const v = parseFloat(e.target.value);
                              if (v && v !== entry.multiplier) updateMfEntry(entry.id, v);
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" onClick={() => deleteMfEntry(entry.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}

              <div className="border-t pt-4 space-y-3">
                <h4 className="text-sm font-medium">Add Asset Multiplier</h4>
                <div className="grid grid-cols-[1fr_100px_auto] gap-2 items-end">
                  <div className="space-y-1">
                    <Label className="text-xs">Asset</Label>
                    <SearchableSelect
                      options={allAssets
                        .filter((a) => !mfEntries.some((e) => e.asset_id === a.id))
                        .map((a) => ({
                          value: a.id,
                          label: `${a.asset_number ? `${a.asset_number} - ` : ""}${a.name}`,
                        }))}
                      value={newAssetId}
                      onValueChange={setNewAssetId}
                      placeholder="Select asset"
                      searchPlaceholder="Search..."
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">MF</Label>
                    <Input
                      type="number"
                      step="any"
                      min="0.001"
                      value={newMultiplier}
                      onChange={(e) => setNewMultiplier(parseFloat(e.target.value) || 1)}
                    />
                  </div>
                  <Button size="sm" onClick={addMfEntry} disabled={!newAssetId} className="mb-0.5">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
