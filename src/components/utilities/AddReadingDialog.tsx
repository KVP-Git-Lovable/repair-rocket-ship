import { useState, useCallback, useMemo, useEffect } from "react";
import { Plus, Save } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { ResponsiveStoreSelect } from "@/components/utilities/ResponsiveStoreSelect";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { enqueueReading, getCached } from "@/lib/offlineDB";
import { getEffectiveReadingParameters, isDGMeter } from "@/lib/meterUtils";

type MeterMaster = {
  id: string;
  name: string;
  reading_parameter_count: number;
  reading_parameters: string[];
  reading_parameter_multipliers?: number[];
  details_to_capture: string;
  store_wise_mf?: boolean;
};

type Store = {
  id: string;
  name: string;
};

type Asset = {
  id: string;
  name: string;
  asset_number: string | null;
};

type AddReadingDialogProps = {
  stores: Store[];
  meterMasters: MeterMaster[];
  assets: Asset[];
  onSuccess: () => void;
};

function ReadingFields({
  fields,
  readings,
  onChange,
}: {
  fields: { key: string; label: string }[];
  readings: Record<string, number>;
  onChange: (key: string, value: number) => void;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {fields.map((field) => (
        <div key={field.key} className="space-y-2">
          <Label>{field.label}</Label>
          <Input
            type="number"
            placeholder="Enter reading"
            value={readings[field.key] ?? ""}
            onChange={(e) => onChange(field.key, parseFloat(e.target.value) || 0)}
          />
        </div>
      ))}
    </div>
  );
}

function ConsumptionPreview({
  readings,
  master,
  multiplierOverride,
}: {
  readings: Record<string, number>;
  master: MeterMaster;
  multiplierOverride: number;
}) {
  if (master.details_to_capture !== "Both") return null;

  const params = getEffectiveReadingParameters(master.name, master.reading_parameters);
  const consumptions = params.map((param, idx) => {
    const rawValue = (readings[`${param}_end`] || 0) - (readings[`${param}_start`] || 0);
    const multiplier = idx === 0 ? multiplierOverride : (master.reading_parameter_multipliers?.[idx] ?? 1);
    return {
      param,
      rawValue,
      multiplier,
      value: rawValue * multiplier,
    };
  });

  const kwhConsumption = consumptions.find(c => c.param === "KWH")?.value ?? 0;
  const kvahConsumption = consumptions.find(c => c.param === "KVAH")?.value ?? 0;

  return (
    <div className="pt-4 space-y-3">
      <h4 className="font-medium text-sm">Consumption Preview</h4>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {consumptions.map((c) => (
          <div key={c.param} className="p-3 bg-primary/10 rounded-lg">
            <div className="text-xs text-muted-foreground">
              {c.param} Diff
            </div>
            <div className="text-lg font-semibold">{c.rawValue.toLocaleString()}</div>
          </div>
        ))}
        <div className="p-3 bg-warning/10 rounded-lg">
          <div className="text-xs text-muted-foreground">Consumed Units (×{multiplierOverride})</div>
          <div className="text-lg font-semibold">{kwhConsumption.toLocaleString()}</div>
        </div>
        {params.includes("KWH") && params.includes("KVAH") && (
          <div className="p-3 bg-accent/10 rounded-lg">
            <div className="text-xs text-muted-foreground">Power Factor</div>
            <div className="text-lg font-semibold">
              {kvahConsumption === 0 ? "—" : (kwhConsumption / kvahConsumption).toFixed(3)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function AddReadingDialog({ stores, meterMasters, assets, onSuccess }: AddReadingDialogProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  // Offline fallback: if props are empty (e.g. parent fetched while offline and got nothing),
  // hydrate stores / meter masters directly from IndexedDB so the dropdowns are still usable.
  const [fallbackStores, setFallbackStores] = useState<Store[]>([]);
  const [fallbackMasters, setFallbackMasters] = useState<MeterMaster[]>([]);

  useEffect(() => {
    let cancelled = false;
    const needStores = !stores || stores.length === 0;
    const needMasters = !meterMasters || meterMasters.length === 0;
    if (!needStores && !needMasters) return;
    (async () => {
      try {
        const [s, m] = await Promise.all([
          needStores ? getCached<Store>("stores") : Promise.resolve([] as Store[]),
          needMasters ? getCached<MeterMaster>("meterMasters") : Promise.resolve([] as MeterMaster[]),
        ]);
        if (cancelled) return;
        if (needStores) setFallbackStores(s);
        if (needMasters) setFallbackMasters(m);
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [stores, meterMasters, open]);

  const effectiveStores = stores.length > 0 ? stores : fallbackStores;
  const effectiveMasters = meterMasters.length > 0 ? meterMasters : fallbackMasters;

  const [store, setStore] = useState("");
  const [meterMasterId, setMeterMasterId] = useState("");
  const [assetId, setAssetId] = useState("");
  const [readingDate, setReadingDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [readings, setReadings] = useState<Record<string, number>>({});
  const [selectedMaster, setSelectedMaster] = useState<MeterMaster | null>(null);
  const [multiplierOverride, setMultiplierOverride] = useState<number>(1);
  const [mfSource, setMfSource] = useState<string>(""); // track MF source for display

  const storeOptions = useMemo(
    () => effectiveStores.map((s) => ({ value: s.name, label: s.name })),
    [effectiveStores]
  );

  const assetOptions = useMemo(
    () => assets.map((a) => ({
      value: a.id,
      label: `${a.asset_number ? `${a.asset_number} - ` : ""}${a.name}`,
    })),
    [assets]
  );

  const meterOptions = useMemo(
    () => effectiveMasters.map((m) => ({ value: m.id, label: m.name })),
    [effectiveMasters]
  );

  const readingFields = useMemo(() => {
    if (!selectedMaster) return [];
    const fields: { key: string; label: string }[] = [];
    getEffectiveReadingParameters(selectedMaster.name, selectedMaster.reading_parameters).forEach((param) => {
      if (selectedMaster.details_to_capture === "Start" || selectedMaster.details_to_capture === "Both") {
        fields.push({ key: `${param}_start`, label: `${param} Day Start Reading` });
      }
      if (selectedMaster.details_to_capture === "End" || selectedMaster.details_to_capture === "Both") {
        fields.push({ key: `${param}_end`, label: `${param} Day End Reading` });
      }
    });
    return fields;
  }, [selectedMaster]);

  const fetchPreviousClosing = useCallback(
    async (storeName: string, meterId: string, date: string, master: MeterMaster | null, asset: string) => {
      if (!storeName || !meterId || !master) return {};
      const base = supabase
        .from("utility_readings")
        .select("readings")
        .eq("store", storeName)
        .eq("meter_master_id", meterId);
      const { data } = await (asset ? base.eq("asset_id", asset) : base.is("asset_id", null))
        .lt("reading_date", date)
        .order("reading_date", { ascending: false })
        .limit(1);
      if (!data || data.length === 0) return {};
      const prev = data[0].readings as Record<string, number>;
      const autoFilled: Record<string, number> = {};
      getEffectiveReadingParameters(master.name, master.reading_parameters).forEach((param) => {
        if (prev[`${param}_end`] !== undefined) {
          autoFilled[`${param}_start`] = prev[`${param}_end`];
        }
      });
      return autoFilled;
    },
    []
  );

  // Resolve MF based on priority: asset > store-wise > global > 1
  const resolveMF = useCallback(
    async (
      aId: string,
      meterId: string,
      master: MeterMaster | null,
      storeName: string,
      date: string
    ) => {
      if (!master || !meterId) return;

      // Priority 1: Asset-specific MF
      if (aId) {
        const { data } = await supabase
          .from("asset_meter_multipliers")
          .select("multiplier")
          .eq("asset_id", aId)
          .eq("meter_master_id", meterId)
          .maybeSingle();
        if (data?.multiplier != null) {
          setMultiplierOverride(Number(data.multiplier));
          setMfSource("Asset-specific");
          return;
        }
      }

      // Priority 2: Store-wise MF (if enabled)
      if (master.store_wise_mf && storeName) {
        const storeObj = stores.find((s) => s.name === storeName);
        const storeId = storeObj?.id;
        const readingDateStr = date || format(new Date(), "yyyy-MM-dd");

        // Query: match store_id OR null (All Stores), active, date within range
        let query = supabase
          .from("meter_master_store_mf")
          .select("multiplication_factor, store_id")
          .eq("meter_master_id", meterId)
          .eq("status", "active")
          .eq("reading_parameter_index", 0)
          .lte("start_date", readingDateStr);

        const { data: mfRows } = await query;

        if (mfRows && mfRows.length > 0) {
          // Filter: end_date is null (open-ended) or >= readingDate
          const validRows = mfRows.filter(
            (r: any) => !r.end_date || r.end_date >= readingDateStr
          );

          // Prefer store-specific match over "All Locations" (null)
          const storeMatch = storeId
            ? validRows.find((r: any) => r.store_id === storeId)
            : null;
          const allStoresMatch = validRows.find((r: any) => r.store_id === null);

          const match = storeMatch || allStoresMatch;
          if (match) {
            setMultiplierOverride(Number(match.multiplication_factor));
            setMfSource(storeMatch ? "Location-wise" : "All Locations");
            return;
          }
        }

        // Store-wise is ON but no matching config found
        toast({
          title: "Warning",
          description: "No active MF configured for this location and meter. Please update Meter Master.",
          variant: "destructive",
        });
        setMultiplierOverride(1);
        setMfSource("");
        return;
      }

      // Priority 3: Global MF from meter master
      const globalMF = master.reading_parameter_multipliers?.[0] ?? 1;
      setMultiplierOverride(globalMF);
      setMfSource("Global");
    },
    [stores, toast]
  );

  const handleStoreChange = useCallback((v: string) => {
    setStore(v);
    setMeterMasterId("");
    setReadings({});
    setSelectedMaster(null);
    setMultiplierOverride(1);
    setMfSource("");
  }, []);

  const handleMeterChange = useCallback(
    (id: string) => {
      const master = effectiveMasters.find((m) => m.id === id) || null;
      setMeterMasterId(id);
      setSelectedMaster(master);
      setReadings({});
      setMfSource("");
      const defaultMF = master?.reading_parameter_multipliers?.[0] ?? 1;
      setMultiplierOverride(defaultMF);

      if (store && master) {
        fetchPreviousClosing(store, id, readingDate, master, assetId).then((autoFilled) => {
          setReadings(autoFilled);
        });
        // Resolve MF with current asset selection
        resolveMF(assetId, id, master, store, readingDate);
      }
    },
    [store, readingDate, effectiveMasters, fetchPreviousClosing, assetId, resolveMF]
  );

  const handleReadingFieldChange = useCallback((key: string, value: number) => {
    setReadings((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleAssetChange = useCallback(
    (v: string) => {
      const newAssetId = v === "none" ? "" : v;
      setAssetId(newAssetId);
      if (meterMasterId && selectedMaster) {
        resolveMF(newAssetId, meterMasterId, selectedMaster, store, readingDate);
        if (store) {
          fetchPreviousClosing(store, meterMasterId, readingDate, selectedMaster, newAssetId).then(setReadings);
        }
      }
    },
    [meterMasterId, selectedMaster, store, readingDate, resolveMF, fetchPreviousClosing]
  );

  const handleDateChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newDate = e.target.value;
      setReadingDate(newDate);
      if (store && meterMasterId && selectedMaster) {
        fetchPreviousClosing(store, meterMasterId, newDate, selectedMaster, assetId).then((autoFilled) => {
          setReadings((prev) => ({
            ...autoFilled,
            ...Object.fromEntries(Object.entries(prev).filter(([k]) => k.endsWith("_end"))),
          }));
        });
        // Re-resolve MF for new date (store-wise may change)
        resolveMF(assetId, meterMasterId, selectedMaster, store, newDate);
      }
    },
    [store, meterMasterId, selectedMaster, fetchPreviousClosing, assetId, resolveMF]
  );

  const resetForm = useCallback(() => {
    setStore("");
    setMeterMasterId("");
    setAssetId("");
    setReadingDate(format(new Date(), "yyyy-MM-dd"));
    setReadings({});
    setSelectedMaster(null);
    setMultiplierOverride(1);
    setMfSource("");
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store || !meterMasterId || !readingDate) {
      toast({ title: "Error", description: "Please fill all required fields", variant: "destructive" });
      return;
    }
    const selectedDate = new Date(readingDate);
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    if (selectedDate > today) {
      toast({ title: "Error", description: "Future dates are not allowed", variant: "destructive" });
      return;
    }
    if (isDGMeter(selectedMaster?.name)) {
      const runMins = readings.total_run_mins;
      if (runMins != null && (!Number.isFinite(Number(runMins)) || Number(runMins) <= 0)) {
        toast({ title: "Error", description: "Total Run (mins) must be a positive number", variant: "destructive" });
        return;
      }
    }

    const payload = {
      store,
      meter_master_id: meterMasterId,
      asset_id: assetId || null,
      reading_date: readingDate,
      readings,
      multiplier_override: multiplierOverride,
      created_by: "Current User",
      last_modified_by: "Current User",
    };

    const isOffline = typeof navigator !== "undefined" && !navigator.onLine;

    const queueOffline = async (reason?: string) => {
      try {
        await enqueueReading(payload);
        toast({
          title: "Saved offline",
          description: reason
            ? `${reason} Will sync automatically when online.`
            : "Reading queued. Will sync automatically when online.",
        });
        resetForm();
        setOpen(false);
        onSuccess();
      } catch (err) {
        toast({
          title: "Error",
          description: (err as Error).message ?? "Failed to save offline",
          variant: "destructive",
        });
      }
    };

    if (isOffline) {
      await queueOffline();
      return;
    }

    try {
      const { error } = await supabase.from("utility_readings").insert(payload);

      if (error) {
        const isDuplicate = error.code === "23505" || /duplicate|unique/i.test(error.message);
        const isNetwork = /failed to fetch|network|load failed|timeout/i.test(error.message ?? "");
        if (isNetwork) {
          await queueOffline("You appear to be offline.");
          return;
        }
        toast({
          title: "Error",
          description: isDuplicate
            ? "A reading already exists for this location, meter, and date."
            : "Failed to save reading",
          variant: "destructive",
        });
      } else {
        toast({ title: "Reading recorded", description: "Utility reading has been saved." });
        resetForm();
        setOpen(false);
        onSuccess();
      }
    } catch (err) {
      // Likely a network failure thrown by fetch
      await queueOffline("Network unreachable.");
    }
  };

  const handleDialogOpenChange = useCallback((o: boolean) => {
    setOpen(o);
    if (!o) resetForm();
  }, [resetForm]);

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          Add Reading
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Record Utility Reading</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Location *</Label>
              <ResponsiveStoreSelect
                options={storeOptions}
                value={store}
                onValueChange={handleStoreChange}
                placeholder="Select location"
                searchPlaceholder="Search Location..."
              />
            </div>
            <div className="space-y-2">
              <Label>Utility Type (Meter Master) *</Label>
              <Select value={meterMasterId} onValueChange={handleMeterChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Select meter type" />
                </SelectTrigger>
                <SelectContent>
                  {meterOptions.map((m) => (
                    <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Asset (Optional)</Label>
              <SearchableSelect
                options={assetOptions}
                value={assetId || "none"}
                onValueChange={handleAssetChange}
                placeholder="Select asset"
                searchPlaceholder="Search assets..."
                allowNone
                noneLabel="None"
              />
            </div>
            <div className="space-y-2">
              <Label>Reading Date *</Label>
              <Input
                type="date"
                value={readingDate}
                max={format(new Date(), "yyyy-MM-dd")}
                onChange={handleDateChange}
              />
            </div>
          </div>

          {selectedMaster && (
            <div className="space-y-4 pt-4 border-t">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <h4 className="font-medium">Reading Parameters</h4>
                  {mfSource && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                      MF: {mfSource}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Label className="text-sm whitespace-nowrap">Multiplication Factor</Label>
                  <Input
                    type="number"
                    step="any"
                    min="0.001"
                    className="w-24"
                    value={multiplierOverride}
                    onChange={(e) => setMultiplierOverride(parseFloat(e.target.value) || 1)}
                  />
                </div>
              </div>
              <ReadingFields
                fields={readingFields}
                readings={readings}
                onChange={handleReadingFieldChange}
              />
              {isDGMeter(selectedMaster?.name) && (
                <div className="space-y-2">
                  <Label>Total Run (mins)</Label>
                  <Input
                    type="number"
                    min="1"
                    step="1"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="Enter minutes"
                    value={readings.total_run_mins ?? ""}
                    onChange={(e) => {
                      const v = e.target.value;
                      handleReadingFieldChange("total_run_mins", v === "" ? (undefined as any) : parseFloat(v));
                    }}
                  />
                </div>
              )}
              <ConsumptionPreview readings={readings} master={selectedMaster} multiplierOverride={multiplierOverride} />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => { setOpen(false); resetForm(); }}>
              Cancel
            </Button>
            <Button type="submit">
              <Save className="h-4 w-4 mr-2" />
              Save Reading
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
