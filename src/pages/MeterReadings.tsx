import { useState, useEffect, useCallback, useMemo } from "react";
import { Gauge, Zap, Droplets, Fuel, Loader2, Pencil, Trash2, Save, X, FileSpreadsheet, Activity } from "lucide-react";
import { AddReadingDialog } from "@/components/utilities/AddReadingDialog";
import { MeterReadingsSection } from "@/components/utilities/MeterReadingsSection";
import { BulkUploadReadings } from "@/components/utilities/BulkUploadReadings";
import { MeterReadingReports } from "@/components/utilities/MeterReadingReports";
import { ResponsiveStoreSelect } from "@/components/utilities/ResponsiveStoreSelect";
import { StatCard } from "@/components/dashboard/StatCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { cacheCollection, getCached } from "@/lib/offlineDB";
import { getEffectiveReadingParameters, isDGMeter } from "@/lib/meterUtils";
import { ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { cn } from "@/lib/utils";
import {
  format,
  startOfDay, endOfDay,
  startOfWeek, endOfWeek,
  startOfMonth, endOfMonth,
  subDays, subMonths,
  differenceInCalendarDays,
} from "date-fns";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import type { DateRange } from "react-day-picker";

type Store = {
  id: string;
  name: string;
};

type Asset = {
  id: string;
  name: string;
  asset_number: string | null;
};

type MeterMaster = {
  id: string;
  name: string;
  reading_parameter_count: number;
  reading_parameters: string[];
  reading_parameter_multipliers?: number[];
  details_to_capture: string;
};

type UtilityReading = {
  id: string;
  store: string;
  meter_master_id: string;
  asset_id: string | null;
  reading_date: string;
  readings: Record<string, number>;
  multiplier_override: number | null;
  created_by: string;
  created_at: string;
  last_modified_by: string;
  last_modified_at: string;
  meter_master?: MeterMaster;
};

export default function Utilities() {
  const [readings, setReadings] = useState<UtilityReading[]>([]);
  const [meterMasters, setMeterMasters] = useState<MeterMaster[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedReading, setSelectedReading] = useState<UtilityReading | null>(null);
  const [viewOpen, setViewOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [reportsOpen, setReportsOpen] = useState(false);
  const { toast } = useToast();

  // Form state
  const [formData, setFormData] = useState({
    store: "",
    meter_master_id: "",
    asset_id: "",
    reading_date: format(new Date(), "yyyy-MM-dd"),
    readings: {} as Record<string, number>,
  });

  const [selectedMeterMaster, setSelectedMeterMaster] = useState<MeterMaster | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);

    const isOffline = typeof navigator !== "undefined" && !navigator.onLine;

    // Offline path: hydrate from IndexedDB
    if (isOffline) {
      try {
        const [cachedStores, cachedMasters, cachedReadings] = await Promise.all([
          getCached<Store>("stores"),
          getCached<MeterMaster>("meterMasters"),
          getCached<UtilityReading>("utilityReadings"),
        ]);
        const mastersMap = new Map(cachedMasters.map(m => [m.id, m]));
        const enriched = cachedReadings.map(r => ({
          ...r,
          meter_master: mastersMap.get(r.meter_master_id),
        }));
        setStores(cachedStores);
        setMeterMasters(cachedMasters);
        setReadings(enriched);
        setAssets([]);
      } catch (e) {
        console.warn("[utilities] offline load failed", e);
      } finally {
        setLoading(false);
      }
      return;
    }

    // Get current user first
    const { data: { user } } = await supabase.auth.getUser();
    
    const [readingsRes, mastersRes, storesRes, assetsRes] = await Promise.all([
      supabase.from("utility_readings").select("*").order("created_at", { ascending: false }),
      supabase.from("meter_masters").select("*").order("name"),
      supabase.from("stores").select("id, name, is_restricted").order("name"),
      supabase.from("assets").select("id, name, asset_number").order("name"),
    ]);

    // Calculate visible stores first (needed for filtering readings too)
    let visibleStores: { id: string; name: string; is_restricted: boolean }[] = [];
    
    if (storesRes.error) {
      toast({ title: "Error", description: "Failed to load locations", variant: "destructive" });
    } else {
      visibleStores = storesRes.data || [];
      
      
      // Pin "Bharath Mall" to top of the list
      const pinnedStores = [...visibleStores].sort((a, b) => {
        if (a.name === "Bharath Mall") return -1;
        if (b.name === "Bharath Mall") return 1;
        return a.name.localeCompare(b.name);
      });
      setStores(pinnedStores);
      // Mirror to IndexedDB for offline access
      cacheCollection("stores", pinnedStores.map(s => ({ id: s.id, name: s.name })));
    }

    setAssets(assetsRes.data || []);

    if (readingsRes.error) {
      toast({ title: "Error", description: "Failed to load readings", variant: "destructive" });
    } else {
      // Map meter masters to readings
      const mastersMap = new Map((mastersRes.data || []).map(m => [m.id, m]));
      const enrichedReadings = (readingsRes.data || []).map(r => ({
        ...r,
        readings: r.readings as Record<string, number>,
        meter_master: mastersMap.get(r.meter_master_id),
      }));
      
      // Filter readings to only show stores the user has access to
      const visibleStoreNames = new Set(visibleStores.map(s => s.name));
      const filteredReadings = enrichedReadings.filter(r => visibleStoreNames.has(r.store));
      
      setReadings(filteredReadings);
      // Cache last 90 days for offline view
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - 90);
      const recent = filteredReadings.filter(r => new Date(r.reading_date) >= cutoff);
      cacheCollection("utilityReadings", recent);
    }

    if (mastersRes.error) {
      toast({ title: "Error", description: "Failed to load meter masters", variant: "destructive" });
    } else {
      setMeterMasters(mastersRes.data || []);
      cacheCollection("meterMasters", mastersRes.data || []);
    }
    setLoading(false);
  };

  // Fetch previous closing readings and auto-populate opening fields
  const fetchPreviousClosing = async (store: string, meterMasterId: string, readingDate: string, master: MeterMaster | null) => {
    if (!store || !meterMasterId || !master) return {};

    const { data } = await supabase
      .from("utility_readings")
      .select("readings, reading_date")
      .eq("store", store)
      .eq("meter_master_id", meterMasterId)
      .lt("reading_date", readingDate)
      .order("reading_date", { ascending: false })
      .limit(1);

    if (!data || data.length === 0) return {};

    const prevReadings = data[0].readings as Record<string, number>;
    const autoFilled: Record<string, number> = {};

    // Map closing (_end) values from previous reading to opening (_start) values
    const params = getEffectiveReadingParameters(master.name, master.reading_parameters);
    params.forEach((param) => {
      const endKey = `${param}_end`;
      const startKey = `${param}_start`;
      if (prevReadings[endKey] !== undefined) {
        autoFilled[startKey] = prevReadings[endKey];
      }
    });

    return autoFilled;
  };

  const handleMeterMasterChange = async (id: string) => {
    let master: MeterMaster | null = null;
    if (id === "solar_custom") {
      master = {
        id: "solar_custom",
        name: "Solar",
        reading_parameter_count: 1,
        reading_parameters: ["KWH"],
        details_to_capture: "Both",
      };
    } else {
      master = meterMasters.find(m => m.id === id) || null;
    }
    setSelectedMeterMaster(master);

    // Auto-populate opening from previous closing
    const autoFilled = await fetchPreviousClosing(formData.store, id, formData.reading_date, master);
    setFormData(prev => ({
      ...prev,
      meter_master_id: id,
      readings: { ...autoFilled },
    }));
  };

  const getReadingFields = (master: MeterMaster | null) => {
    if (!master) return [];
    
    const fields: { key: string; label: string }[] = [];
    
    // Custom Solar fields with Opening/Closing labels
    if (master.id === "solar_custom") {
      fields.push({ key: "KWH_start", label: "KWH Opening Reading" });
      fields.push({ key: "KWH_end", label: "KWH Closing Reading" });
      return fields;
    }
    
    getEffectiveReadingParameters(master.name, master.reading_parameters).forEach((param) => {
      if (master.details_to_capture === "Start") {
        fields.push({ key: `${param}_start`, label: `${param} Day Start Reading` });
      } else if (master.details_to_capture === "End") {
        fields.push({ key: `${param}_end`, label: `${param} Day End Reading` });
      } else if (master.details_to_capture === "Both") {
        fields.push({ key: `${param}_start`, label: `${param} Day Start Reading` });
        fields.push({ key: `${param}_end`, label: `${param} Day End Reading` });
      }
    });
    
    return fields;
  };

  const calculateConsumption = (readings: Record<string, number>, master: MeterMaster | null) => {
    if (!master || master.details_to_capture !== "Both") return null;
    
    const consumptions: { param: string; value: number }[] = [];
    getEffectiveReadingParameters(master.name, master.reading_parameters).forEach((param) => {
      const start = readings[`${param}_start`] || 0;
      const end = readings[`${param}_end`] || 0;
      consumptions.push({ param, value: end - start });
    });
    
    return consumptions;
  };

  const validateDate = (dateStr: string): boolean => {
    const selectedDate = new Date(dateStr);
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    return selectedDate <= today;
  };


  const handleUpdate = async () => {
    if (!selectedReading) return;

    if (!validateDate(formData.reading_date)) {
      toast({ title: "Error", description: "Future dates are not allowed", variant: "destructive" });
      return;
    }
    if (isDGMeter(selectedMeterMaster?.name)) {
      const runMins = formData.readings.total_run_mins;
      if (runMins != null && (!Number.isFinite(Number(runMins)) || Number(runMins) <= 0)) {
        toast({ title: "Error", description: "Total Run (mins) must be a positive number", variant: "destructive" });
        return;
      }
    }

    const { error } = await supabase.from("utility_readings")
      .update({
        store: formData.store,
        meter_master_id: formData.meter_master_id,
        asset_id: formData.asset_id || null,
        reading_date: formData.reading_date,
        readings: formData.readings,
        last_modified_by: "Current User",
        last_modified_at: new Date().toISOString(),
      })
      .eq("id", selectedReading.id);

    if (error) {
      const isDuplicate = error.code === "23505" || /duplicate|unique/i.test(error.message);
      toast({
        title: "Error",
        description: isDuplicate
          ? "A reading already exists for this location, meter, and date."
          : "Failed to update reading",
        variant: "destructive",
      });
    } else {
      toast({ title: "Reading updated", description: `Utility reading has been updated.` });
      setIsEditing(false);
      setViewOpen(false);
      fetchData();
      setRefreshTrigger(prev => prev + 1);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    const { error } = await supabase.from("utility_readings").delete().eq("id", deleteId);

    if (error) {
      toast({ title: "Error", description: "Failed to delete reading", variant: "destructive" });
    } else {
      toast({ title: "Reading deleted", description: "Utility reading has been deleted." });
      setDeleteId(null);
      setViewOpen(false);
      fetchData();
      setRefreshTrigger(prev => prev + 1);
    }
  };

  const resetForm = () => {
    setFormData({
      store: "",
      meter_master_id: "",
      asset_id: "",
      reading_date: format(new Date(), "yyyy-MM-dd"),
      readings: {},
    });
    setSelectedMeterMaster(null);
  };

  const openViewDialog = useCallback((reading: UtilityReading) => {
    setSelectedReading(reading);
    setFormData({
      store: reading.store,
      meter_master_id: reading.meter_master_id,
      asset_id: reading.asset_id || "",
      reading_date: reading.reading_date,
      readings: reading.readings,
    });
    const master = meterMasters.find(m => m.id === reading.meter_master_id);
    // Handle solar_custom case
    if (reading.meter_master_id === "solar_custom") {
      setSelectedMeterMaster({
        id: "solar_custom",
        name: "Solar",
        reading_parameter_count: 1,
        reading_parameters: ["KWH"],
        details_to_capture: "Both",
      });
    } else {
      setSelectedMeterMaster(master || null);
    }
    setIsEditing(true);
    setViewOpen(true);
  }, [meterMasters]);

  const handleMeterReadingEdit = useCallback((reading: UtilityReading) => {
    openViewDialog(reading);
  }, [openViewDialog]);

  // Global filters for KPIs, chart, and Meter Readings section
  const [globalMonth, setGlobalMonth] = useState<string>("all");
  const [globalStore, setGlobalStore] = useState<string>("all");

  const monthOptions = useMemo(() => {
    const months = new Set<string>();
    readings.forEach(r => {
      const d = new Date(r.reading_date);
      months.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    });
    return [...months].sort((a, b) => b.localeCompare(a));
  }, [readings]);

  const consumptionFor = (reading: UtilityReading) => {
    const master = reading.meter_master;
    if (!master) return 0;
    const param = getEffectiveReadingParameters(master.name, master.reading_parameters)[0];
    const start = Number(reading.readings?.[`${param}_start`] ?? 0);
    const end = Number(reading.readings?.[`${param}_end`] ?? 0);
    const mf = reading.multiplier_override ?? master.reading_parameter_multipliers?.[0] ?? 1;
    return (end - start) * (mf || 1);
  };

  type MeterClass = "grid" | "solar" | "dg" | "lt_panel" | "water" | "tenant_power" | "btu" | "other";
  const classifyMeter = (name: string): MeterClass => {
    const n = name.toLowerCase().trim();
    if (n === "mescom") return "grid";
    if (n === "solar") return "solar";
    if (isDGMeter(name) || n.startsWith("dg")) return "dg";
    if (n.includes("lt panel")) return "lt_panel";
    if (n === "tenants sub meter" || n.includes("common areas power")) return "tenant_power";
    if (n.includes("water") || n.includes("borewell")) return "water";
    if (n === "btu") return "btu";
    return "other";
  };

  const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

  // Time range filter for KPIs + Trends
  type TimeRange =
    | "today" | "yesterday" | "this_week" | "last_week"
    | "this_month" | "last_month" | "last_3_months" | "last_6_months"
    | "custom";
  const [timeRange, setTimeRange] = useState<TimeRange>("this_month");
  const [customFrom, setCustomFrom] = useState<Date | undefined>();
  const [customTo, setCustomTo] = useState<Date | undefined>();
  const [customOpen, setCustomOpen] = useState(false);
  const [draftRange, setDraftRange] = useState<DateRange | undefined>();
  const isMobile = useIsMobile();

  const [visibleSeries, setVisibleSeries] = useState<Record<"gridPower" | "dgPower" | "water", boolean>>({
    gridPower: true,
    dgPower: true,
    water: true,
  });

  const resolveRange = (range: TimeRange): { from: Date; to: Date } | null => {
    const now = new Date();
    switch (range) {
      case "today": return { from: startOfDay(now), to: endOfDay(now) };
      case "yesterday": {
        const y = subDays(now, 1);
        return { from: startOfDay(y), to: endOfDay(y) };
      }
      case "this_week": return { from: startOfWeek(now, { weekStartsOn: 1 }), to: endOfWeek(now, { weekStartsOn: 1 }) };
      case "last_week": {
        const lw = subDays(now, 7);
        return { from: startOfWeek(lw, { weekStartsOn: 1 }), to: endOfWeek(lw, { weekStartsOn: 1 }) };
      }
      case "this_month": return { from: startOfMonth(now), to: endOfMonth(now) };
      case "last_month": {
        const lm = subMonths(now, 1);
        return { from: startOfMonth(lm), to: endOfMonth(lm) };
      }
      case "last_3_months": return { from: startOfMonth(subMonths(now, 2)), to: endOfMonth(now) };
      case "last_6_months": return { from: startOfMonth(subMonths(now, 5)), to: endOfMonth(now) };
      case "custom":
        if (customFrom && customTo) return { from: startOfDay(customFrom), to: endOfDay(customTo) };
        return null;
    }
  };

  const emptyTotals = () => ({
    grid: 0, solar: 0, dg: 0, ltPanel: 0, water: 0,
    counts: { grid: 0, solar: 0, dg: 0, ltPanel: 0, water: 0 },
  });

  const { kpiStats, chartData, rangeLabel, prevRangeLabel } = useMemo(() => {
    const range = resolveRange(timeRange);

    // Location filter
    const storeFiltered = globalStore === "all"
      ? readings
      : readings.filter(r => r.store === globalStore);

    // Fallback when custom range is incomplete
    if (!range) {
      return {
        kpiStats: [
          { title: "Grid Power (kWh)", value: "—", change: "Pick a date range", changeType: "neutral" as const, icon: Zap, iconColor: "bg-warning/10 text-warning" },
          { title: "Water (KL)", value: "—", change: "Pick a date range", changeType: "neutral" as const, icon: Droplets, iconColor: "bg-info/10 text-info" },
          { title: "DG Power (kWh)", value: "—", change: "Pick a date range", changeType: "neutral" as const, icon: Fuel, iconColor: "bg-destructive/10 text-destructive" },
          { title: "Power Loss (kWh)", value: "—", change: "Pick a date range", changeType: "neutral" as const, icon: Activity, iconColor: "bg-primary/10 text-primary" },
        ],
        chartData: [] as any[],
        rangeLabel: "Custom range",
        prevRangeLabel: "",
      };
    }

    const { from, to } = range;
    const spanDays = Math.max(1, differenceInCalendarDays(to, from) + 1);
    const prevTo = endOfDay(subDays(from, 1));
    const prevFrom = startOfDay(subDays(prevTo, spanDays - 1));

    const totals = { current: emptyTotals(), previous: emptyTotals() };

    // Decide bucketing: daily for short windows, monthly otherwise
    const bucketBy: "day" | "month" = spanDays <= 62 ? "day" : "month";
    const buckets: Record<string, { key: string; month: string; gridPower: number; dgPower: number; water: number; ltPanel: number }> = {};

    const bucketKey = (d: Date) => bucketBy === "day"
      ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
      : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const bucketLabel = (d: Date) => bucketBy === "day"
      ? d.toLocaleString("default", { month: "short", day: "numeric" })
      : d.toLocaleString("default", { month: "short", year: "2-digit" });

    // Seed empty buckets across the range
    if (bucketBy === "day") {
      for (let i = 0; i < spanDays; i++) {
        const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
        buckets[bucketKey(d)] = { key: bucketKey(d), month: bucketLabel(d), gridPower: 0, dgPower: 0, water: 0, ltPanel: 0 };
      }
    } else {
      const start = startOfMonth(from);
      const end = startOfMonth(to);
      const cur = new Date(start);
      while (cur <= end) {
        buckets[bucketKey(cur)] = { key: bucketKey(cur), month: bucketLabel(cur), gridPower: 0, dgPower: 0, water: 0, ltPanel: 0 };
        cur.setMonth(cur.getMonth() + 1);
      }
    }

    storeFiltered.forEach((r) => {
      if (!r.meter_master) return;
      const d = new Date(r.reading_date);
      const value = consumptionFor(r);
      if (!Number.isFinite(value)) return;
      const cls = classifyMeter(r.meter_master.name);

      const addTo = (bucket: ReturnType<typeof emptyTotals>) => {
        if (cls === "grid") { bucket.grid += value; bucket.counts.grid++; }
        else if (cls === "solar") { bucket.solar += value; bucket.counts.solar++; }
        else if (cls === "dg") { bucket.dg += value; bucket.counts.dg++; }
        else if (cls === "lt_panel") { bucket.ltPanel += value; bucket.counts.ltPanel++; }
        else if (cls === "water") { bucket.water += value; bucket.counts.water++; }
      };

      if (d >= from && d <= to) {
        addTo(totals.current);
        const bk = bucketKey(d);
        if (buckets[bk]) {
          if (cls === "grid" || cls === "solar") buckets[bk].gridPower += value;
          else if (cls === "dg") buckets[bk].dgPower += value;
          else if (cls === "water") buckets[bk].water += value;
          else if (cls === "lt_panel") buckets[bk].ltPanel += value;
        }
      } else if (d >= prevFrom && d <= prevTo) {
        addTo(totals.previous);
      }
    });

    const fmt = (n: number) => Math.round(n).toLocaleString();
    const pct = (cur: number, prv: number, prvCount: number): { label: string; type: "positive" | "negative" | "neutral" } => {
      if (prvCount === 0) return { label: "No prior data", type: "neutral" };
      if (!prv) return { label: cur ? "New activity vs prior" : "No change", type: "neutral" };
      const change = ((cur - prv) / prv) * 100;
      const sign = change >= 0 ? "+" : "";
      return {
        label: `${sign}${change.toFixed(1)}% vs prev period`,
        type: change <= 0 ? "positive" : "negative",
      };
    };

    const gridCur = totals.current.grid + totals.current.solar;
    const gridPrv = totals.previous.grid + totals.previous.solar;
    const gridPrvCount = totals.previous.counts.grid + totals.previous.counts.solar;

    const totalPowerCur = gridCur + totals.current.dg;
    const ltPanelCur = totals.current.ltPanel;
    const totalPowerPrv = gridPrv + totals.previous.dg;
    const ltPanelPrv = totals.previous.ltPanel;

    const lossCur = totalPowerCur > 0 && ltPanelCur > 0 ? Math.max(0, totalPowerCur - ltPanelCur) : 0;
    const lossPrv = totalPowerPrv > 0 && ltPanelPrv > 0 ? Math.max(0, totalPowerPrv - ltPanelPrv) : 0;
    const lossPrvCount = totals.previous.counts.ltPanel && (totals.previous.counts.grid + totals.previous.counts.solar + totals.previous.counts.dg) ? 1 : 0;
    const lossAvailable = totalPowerCur > 0 && ltPanelCur > 0;

    const gridChange = pct(gridCur, gridPrv, gridPrvCount);
    const waterChange = pct(totals.current.water, totals.previous.water, totals.previous.counts.water);
    const dgChange = pct(totals.current.dg, totals.previous.dg, totals.previous.counts.dg);
    const lossChange = pct(lossCur, lossPrv, lossPrvCount);

    const kpiStats = [
      { title: "Grid Power (kWh)", value: fmt(gridCur), change: gridChange.label, changeType: gridChange.type, icon: Zap, iconColor: "bg-warning/10 text-warning" },
      { title: "Water (KL)", value: fmt(totals.current.water), change: waterChange.label, changeType: waterChange.type, icon: Droplets, iconColor: "bg-info/10 text-info" },
      { title: "DG Power (kWh)", value: fmt(totals.current.dg), change: dgChange.label, changeType: dgChange.type, icon: Fuel, iconColor: "bg-destructive/10 text-destructive" },
      { title: "Power Loss (kWh)", value: lossAvailable ? fmt(lossCur) : "—", change: lossAvailable ? lossChange.label : "Needs source + LT Panel", changeType: lossAvailable ? lossChange.type : "neutral", icon: Activity, iconColor: "bg-primary/10 text-primary" },
    ];

    const chartData = Object.values(buckets).map((b) => ({
      ...b,
      gridPower: Math.round(b.gridPower),
      dgPower: Math.round(b.dgPower),
      water: Math.round(b.water),
    }));

    const fmtDate = (d: Date) => format(d, "dd MMM yyyy");
    const rangeLabel = `${fmtDate(from)} → ${fmtDate(to)}`;
    const prevRangeLabel = `${fmtDate(prevFrom)} → ${fmtDate(prevTo)}`;

    return { kpiStats, chartData, rangeLabel, prevRangeLabel };
  }, [readings, globalStore, timeRange, customFrom, customTo]);

  const fmtTick = (n: number) => {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${Math.round(n / 1000)}k`;
    return `${n}`;
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    const seriesMeta: Record<string, { label: string; unit: string; color: string }> = {
      gridPower: { label: "Grid Power", unit: "kWh", color: "hsl(var(--warning))" },
      dgPower: { label: "DG Power", unit: "kWh", color: "hsl(var(--destructive))" },
      water: { label: "Water", unit: "KL", color: "hsl(var(--info))" },
    };
    const idx = chartData.findIndex(d => d.month === label);
    const prev = idx > 0 ? chartData[idx - 1] : null;
    return (
      <div className="rounded-lg border bg-card/95 backdrop-blur shadow-lg px-3 py-2 text-xs min-w-[180px]">
        <div className="font-medium mb-1.5">{label}</div>
        <div className="space-y-1">
          {payload.map((p: any) => {
            const meta = seriesMeta[p.dataKey];
            if (!meta) return null;
            const prevVal = prev ? (prev as any)[p.dataKey] : null;
            let delta: { sign: string; pct: string; type: "positive" | "negative" | "neutral" } | null = null;
            if (prev && prevVal != null) {
              if (prevVal === 0) {
                delta = p.value ? { sign: "▲", pct: "new", type: "neutral" } : null;
              } else {
                const change = ((p.value - prevVal) / prevVal) * 100;
                delta = {
                  sign: change >= 0 ? "▲" : "▼",
                  pct: `${Math.abs(change).toFixed(1)}%`,
                  type: change <= 0 ? "positive" : "negative",
                };
              }
            }
            return (
              <div key={p.dataKey} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ background: meta.color }} />
                  <span className="text-muted-foreground">{meta.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-medium tabular-nums">{Number(p.value).toLocaleString()} {meta.unit}</span>
                  {delta && (
                    <span className={cn(
                      "text-[10px] tabular-nums",
                      delta.type === "positive" && "text-success",
                      delta.type === "negative" && "text-destructive",
                      delta.type === "neutral" && "text-muted-foreground",
                    )}>
                      {delta.sign}{delta.pct !== "new" ? ` ${delta.pct}` : ""}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const hasChartData = chartData.some(d => d.gridPower || d.dgPower || d.water);
  const visibleLatestReadings = readings.slice(0, isMobile ? 20 : 100);


  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Meter Readings</h1>
          <p className="text-muted-foreground">Record and track meter readings for your locations and assets</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <BulkUploadReadings
            meterMasters={meterMasters}
            onUploadComplete={() => { fetchData(); setRefreshTrigger(prev => prev + 1); }}
          />
          <AddReadingDialog
            stores={stores}
            meterMasters={meterMasters}
            assets={assets}
            onSuccess={() => { fetchData(); setRefreshTrigger(prev => prev + 1); }}
          />
          <Dialog open={reportsOpen} onOpenChange={setReportsOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2">
                <FileSpreadsheet className="h-4 w-4" />
                Reports
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[95vw] max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Monthly Reports</DialogTitle>
              </DialogHeader>
              <MeterReadingReports stores={stores} />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select value={globalMonth} onValueChange={setGlobalMonth}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Month" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Current Month</SelectItem>
            {monthOptions.map((m) => {
              const [y, mo] = m.split('-');
              const label = new Date(Number(y), Number(mo) - 1).toLocaleString('default', { month: 'long', year: 'numeric' });
              return <SelectItem key={m} value={m}>{label}</SelectItem>;
            })}
          </SelectContent>
        </Select>
        <ResponsiveStoreSelect
          className="w-[200px]"
          placeholder="Location"
          searchPlaceholder="Search Location..."
          value={globalStore}
          onValueChange={setGlobalStore}
          options={[
            { value: "all", label: "All Locations" },
            ...stores.map((s) => ({ value: s.name, label: s.name })),
          ]}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {kpiStats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </div>

      <div className="stat-card">
        <div className="flex flex-col gap-3 mb-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <h3 className="font-semibold">Consumption Trends</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {rangeLabel}
                {prevRangeLabel ? <span className="hidden sm:inline"> · compared with {prevRangeLabel}</span> : null}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {([
                { key: "gridPower" as const, label: "Grid", color: "hsl(var(--warning))" },
                { key: "dgPower" as const, label: "DG", color: "hsl(var(--destructive))" },
                { key: "water" as const, label: "Water", color: "hsl(var(--info))" },
              ]).map(s => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setVisibleSeries(prev => ({ ...prev, [s.key]: !prev[s.key] }))}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-xs transition-colors",
                    visibleSeries[s.key] ? "bg-muted/60" : "opacity-50 hover:opacity-80"
                  )}
                  aria-pressed={visibleSeries[s.key]}
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Time range presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            {([
              { key: "today", label: "Today" },
              { key: "yesterday", label: "Yesterday" },
              { key: "this_week", label: "This Week" },
              { key: "last_week", label: "Last Week" },
              { key: "this_month", label: "This Month" },
              { key: "last_month", label: "Last Month" },
              { key: "last_3_months", label: "Last 3 Months" },
              { key: "last_6_months", label: "Last 6 Months" },
            ] as const).map(p => (
              <button
                key={p.key}
                type="button"
                onClick={() => setTimeRange(p.key)}
                className={cn(
                  "px-2.5 py-1 rounded-full border text-xs transition-colors",
                  timeRange === p.key
                    ? "bg-primary text-primary-foreground border-primary shadow-sm font-medium"
                    : "bg-card hover:bg-muted/60 text-muted-foreground hover:text-foreground"
                )}
              >
                {p.label}
              </button>
            ))}
            <Popover
              open={customOpen}
              onOpenChange={(open) => {
                setCustomOpen(open);
                if (open) {
                  setDraftRange(
                    customFrom && customTo ? { from: customFrom, to: customTo } : undefined
                  );
                }
              }}
            >
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs transition-colors",
                    timeRange === "custom"
                      ? "bg-primary text-primary-foreground border-primary shadow-sm font-medium"
                      : "bg-card hover:bg-muted/60 text-muted-foreground hover:text-foreground"
                  )}
                >
                  <CalendarIcon className="h-3 w-3" />
                  {timeRange === "custom" && customFrom && customTo
                    ? `${format(customFrom, "dd MMM")} → ${format(customTo, "dd MMM")}`
                    : "Custom Range"}
                </button>
              </PopoverTrigger>
              <PopoverContent
                align={isMobile ? "center" : "end"}
                side={isMobile ? "bottom" : "bottom"}
                sideOffset={8}
                collisionPadding={12}
                className="w-[min(96vw,640px)] p-0 overflow-hidden"
              >
                <div className="flex items-center justify-between px-3 py-2 border-b bg-muted/30">
                  <div className="text-xs font-medium">Select date range</div>
                  <div className="text-[11px] text-muted-foreground tabular-nums">
                    {draftRange?.from ? format(draftRange.from, "dd MMM yyyy") : "Start"}
                    {" → "}
                    {draftRange?.to ? format(draftRange.to, "dd MMM yyyy") : "End"}
                  </div>
                </div>
                <div className="p-2 max-h-[70vh] overflow-y-auto">
                  <Calendar
                    mode="range"
                    selected={draftRange}
                    onSelect={setDraftRange}
                    numberOfMonths={isMobile ? 1 : 2}
                    defaultMonth={draftRange?.from ?? customFrom ?? new Date()}
                    disabled={(d) => d > new Date()}
                    className={cn("p-0 pointer-events-auto")}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2 border-t bg-muted/20">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 px-2 text-xs"
                    onClick={() => setDraftRange(undefined)}
                  >
                    Clear
                  </Button>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 px-3 text-xs"
                      onClick={() => setCustomOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      className="h-8 px-3 text-xs"
                      disabled={!draftRange?.from || !draftRange?.to}
                      onClick={() => {
                        if (draftRange?.from && draftRange?.to) {
                          setCustomFrom(draftRange.from);
                          setCustomTo(draftRange.to);
                          setTimeRange("custom");
                          setCustomOpen(false);
                        }
                      }}
                    >
                      Apply
                    </Button>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
        <div className="h-[260px] md:h-[360px]">
          {hasChartData ? (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="grad-grid" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--warning))" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="hsl(var(--warning))" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="grad-dg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--destructive))" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="hsl(var(--destructive))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted-foreground))" strokeOpacity={0.15} vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tickFormatter={fmtTick} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} width={48} />
                <YAxis yAxisId="right" orientation="right" tickFormatter={fmtTick} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} width={40} />
                <Tooltip content={<CustomTooltip />} cursor={{ stroke: "hsl(var(--muted-foreground))", strokeOpacity: 0.2, strokeWidth: 1 }} />
                {visibleSeries.gridPower && (
                  <Area yAxisId="left" type="monotone" dataKey="gridPower" stroke="hsl(var(--warning))" strokeWidth={2.5} fill="url(#grad-grid)" activeDot={{ r: 5, strokeWidth: 2, stroke: "hsl(var(--card))" }} />
                )}
                {visibleSeries.dgPower && (
                  <Area yAxisId="left" type="monotone" dataKey="dgPower" stroke="hsl(var(--destructive))" strokeWidth={2.5} fill="url(#grad-dg)" activeDot={{ r: 5, strokeWidth: 2, stroke: "hsl(var(--card))" }} />
                )}
                {visibleSeries.water && (
                  <Line yAxisId="right" type="monotone" dataKey="water" stroke="hsl(var(--info))" strokeWidth={2.5} dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: "hsl(var(--card))" }} />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
              No consumption data for the selected period.
            </div>
          )}
        </div>
      </div>


      {/* Meter Readings Section - Date-wise for Electricity & Solar */}
      <MeterReadingsSection 
        onEditReading={handleMeterReadingEdit}
        refreshTrigger={refreshTrigger}
        monthFilter={globalMonth}
        storeFilter={globalStore}
      />



      <div className="rounded-xl border bg-card">
        <div className="p-4 border-b">
          <h3 className="font-semibold">Latest Readings</h3>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Location</TableHead>
                <TableHead>Meter Type</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {readings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                    No readings found. Add a reading to get started.
                  </TableCell>
                </TableRow>
              ) : (
                visibleLatestReadings.map((reading, index) => (
                  <TableRow key={`${reading.id}-${reading.reading_date}-${index}`} className="cursor-pointer hover:bg-muted/50" onClick={() => openViewDialog(reading)}>
                    <TableCell className="font-medium">{reading.store}</TableCell>
                    <TableCell>{reading.meter_master?.name || "Unknown"}</TableCell>
                    <TableCell>{new Date(reading.reading_date).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); openViewDialog(reading); setIsEditing(true); }}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="ghost" className="text-destructive" onClick={(e) => { e.stopPropagation(); setDeleteId(reading.id); }}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* View/Edit Dialog */}
      <Dialog open={viewOpen} onOpenChange={(o) => { setViewOpen(o); if (!o) { setIsEditing(false); setSelectedReading(null); } }}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isEditing ? "Edit Utility Reading" : "View Utility Reading"}</DialogTitle>
          </DialogHeader>
          
          {selectedReading && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Location</Label>
                  {isEditing ? (
                    <ResponsiveStoreSelect
                      options={stores.map((store) => ({ value: store.name, label: store.name }))}
                      value={formData.store}
                      onValueChange={(v) => setFormData(prev => ({ ...prev, store: v }))}
                      placeholder="Select location"
                      searchPlaceholder="Search Location..."
                      emptyMessage="No locations found"
                    />
                  ) : (
                    <p className="text-sm p-2 bg-muted rounded">{formData.store}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Utility Type (Meter Master)</Label>
                  {isEditing ? (
                    <Select value={formData.meter_master_id} onValueChange={handleMeterMasterChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select meter type" />
                      </SelectTrigger>
                      <SelectContent>
                        {meterMasters.map((master) => (
                          <SelectItem key={master.id} value={master.id}>{master.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="text-sm p-2 bg-muted rounded">{selectedReading.meter_master?.name || "Unknown"}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Reading Date</Label>
                {isEditing ? (
                  <Input
                    type="date"
                    value={formData.reading_date}
                    max={format(new Date(), "yyyy-MM-dd")}
                    onChange={(e) => setFormData(prev => ({ ...prev, reading_date: e.target.value }))}
                  />
                ) : (
                  <p className="text-sm p-2 bg-muted rounded">{new Date(formData.reading_date).toLocaleDateString()}</p>
                )}
              </div>

              {selectedMeterMaster && (
                <div className="space-y-4 pt-4 border-t">
                  <h4 className="font-medium">Reading Parameters</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {getReadingFields(selectedMeterMaster).map((field) => (
                      <div key={field.key} className="space-y-2">
                        <Label>{field.label}</Label>
                        {isEditing ? (
                          <Input
                            type="number"
                            placeholder="Enter reading"
                            value={formData.readings[field.key] || ""}
                            onChange={(e) => setFormData(prev => ({
                              ...prev,
                              readings: { ...prev.readings, [field.key]: parseFloat(e.target.value) || 0 }
                            }))}
                          />
                        ) : (
                          <p className="text-sm p-2 bg-muted rounded">{formData.readings[field.key] || 0}</p>
                        )}
                      </div>
                    ))}
                  </div>
                  {(() => {
                    if (!isDGMeter(selectedMeterMaster?.name)) return null;
                    return (
                      <div className="space-y-2">
                        <Label>Total Run (mins)</Label>
                        {isEditing ? (
                          <Input
                            type="number"
                            min="1"
                            step="1"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            placeholder="Enter minutes"
                            value={formData.readings.total_run_mins ?? ""}
                            onChange={(e) => {
                              const v = e.target.value;
                              setFormData(prev => ({
                                ...prev,
                                readings: {
                                  ...prev.readings,
                                  total_run_mins: v === "" ? (undefined as any) : parseFloat(v),
                                },
                              }));
                            }}
                          />
                        ) : (
                          <p className="text-sm p-2 bg-muted rounded">
                            {formData.readings.total_run_mins != null ? `${formData.readings.total_run_mins} min` : "—"}
                          </p>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Consumption Calculation */}
              {selectedMeterMaster && selectedMeterMaster.details_to_capture === "Both" && !isEditing && (
                <div className="space-y-2 pt-4 border-t">
                  <h4 className="font-medium">Consumption (End - Start)</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {calculateConsumption(formData.readings, selectedMeterMaster)?.map((c) => (
                      <div key={c.param} className="p-3 bg-primary/10 rounded-lg">
                        <span className="text-sm text-muted-foreground">{c.param} Consumption</span>
                        <p className="text-lg font-semibold">{c.value.toLocaleString()}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Audit Fields */}
              <div className="pt-4 border-t space-y-2">
                <h4 className="font-medium text-sm text-muted-foreground">Audit Information</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Created By:</span>
                    <p>{selectedReading.created_by}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Created At:</span>
                    <p>{new Date(selectedReading.created_at).toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Last Modified By:</span>
                    <p>{selectedReading.last_modified_by}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Last Modified At:</span>
                    <p>{new Date(selectedReading.last_modified_at).toLocaleString()}</p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-2 pt-4">
                {isEditing ? (
                  <>
                    <Button variant="outline" onClick={() => setIsEditing(false)}>
                      <X className="h-4 w-4 mr-2" />
                      Cancel
                    </Button>
                    <Button onClick={handleUpdate}>
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="outline" className="text-destructive" onClick={() => setDeleteId(selectedReading.id)}>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </Button>
                    <Button onClick={() => setIsEditing(true)}>
                      <Pencil className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                  </>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Reading</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this utility reading? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
