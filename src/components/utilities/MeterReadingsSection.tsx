import { useState, useEffect, useMemo, useTransition } from "react";
import { Pencil, Loader2, Zap, Sun, CalendarDays, CloudOff, Trash2, ArrowUp, ArrowDown, ArrowUpDown, TrendingUp, TrendingDown } from "lucide-react";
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
import { toast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { ResponsiveStoreSelect } from "@/components/utilities/ResponsiveStoreSelect";
import { useIsMobile } from "@/hooks/use-mobile";
import { getEffectiveReadingParameters, isDGMeter } from "@/lib/meterUtils";
import {
  cacheCollection,
  getCached,
  listPending,
  SYNC_EVENT,
  type PendingReading,
} from "@/lib/offlineDB";
import type { SearchableSelectOption } from "@/components/ui/searchable-select";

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
  last_modified_by?: string;
  last_modified_at?: string;
  meter_master?: MeterMaster;
};

type MeterReadingsSectionProps = {
  onEditReading: (reading: UtilityReading) => void;
  refreshTrigger?: number;
  monthFilter?: string;
  storeFilter?: string;
};

export function MeterReadingsSection({ onEditReading, refreshTrigger, monthFilter, storeFilter }: MeterReadingsSectionProps) {
  const [readings, setReadings] = useState<UtilityReading[]>([]);
  const [pending, setPending] = useState<PendingReading[]>([]);
  const [meterMasters, setMeterMasters] = useState<MeterMaster[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMeterType, setSelectedMeterType] = useState<string>("all");
  const [internalMonth, setInternalMonth] = useState<string>("all");
  const [internalStore, setInternalStore] = useState<string>("all");
  const selectedMonth = monthFilter ?? internalMonth;
  const selectedStore = storeFilter ?? internalStore;
  const monthControlled = monthFilter !== undefined;
  const storeControlled = storeFilter !== undefined;
  const [storeNames, setStoreNames] = useState<string[]>([]);
  const [, startTransition] = useTransition();
  const [sortKey, setSortKey] = useState<"date" | "consumed">("date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const isMobile = useIsMobile();
  const [displayLimit, setDisplayLimit] = useState(60);
  const compactMode = selectedStore !== "all" || selectedMeterType !== "all";
  const singleStore = selectedStore !== "all";
  const singleMeter = selectedMeterType !== "all";

  useEffect(() => {
    fetchData();
  }, [refreshTrigger]);

  useEffect(() => {
    setDisplayLimit(compactMode ? (isMobile ? 60 : 200) : (isMobile ? 14 : 60));
  }, [compactMode, isMobile, selectedStore, selectedMonth, selectedMeterType]);

  // Refresh pending list whenever the offline queue changes
  useEffect(() => {
    const refreshPending = async () => setPending(await listPending());
    refreshPending();
    window.addEventListener(SYNC_EVENT, refreshPending);
    return () => window.removeEventListener(SYNC_EVENT, refreshPending);
  }, []);

  const fetchData = async () => {
    setLoading(true);

    const isOffline = typeof navigator !== "undefined" && !navigator.onLine;

    if (isOffline) {
      try {
        const [cachedMasters, cachedReadings] = await Promise.all([
          getCached<MeterMaster>("meterMasters"),
          getCached<UtilityReading>("utilityReadings"),
        ]);
        const mastersMap = new Map(cachedMasters.map(m => [m.id, m]));
        setMeterMasters(cachedMasters);
        const enriched = cachedReadings.map(r => ({
          ...r,
          meter_master: mastersMap.get(r.meter_master_id),
        }));
        setReadings(enriched);
        setStoreNames([...new Set(enriched.map(r => r.store))].sort());
      } catch (e) {
        console.warn("[meter-readings] offline load failed", e);
      } finally {
        setLoading(false);
      }
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    
    const fetchAllReadings = async () => {
      const pageSize = 1000;
      let from = 0;
      const all: any[] = [];
      while (true) {
        const { data, error } = await supabase
          .from("utility_readings")
          .select("*")
          .order("reading_date", { ascending: false })
          .range(from, from + pageSize - 1);
        if (error) return { data: all, error };
        all.push(...(data ?? []));
        if (!data || data.length < pageSize) break;
        from += pageSize;
      }
      return { data: all, error: null as any };
    };

    const [readingsRes, mastersRes, storesRes] = await Promise.all([
      fetchAllReadings(),
      supabase.from("meter_masters").select("*").order("name"),
      supabase.from("stores").select("id, name, is_restricted").order("name"),
    ]);

    let visibleStores: { id: string; name: string; is_restricted: boolean }[] = storesRes.data || [];
    

    const mastersMap = new Map((mastersRes.data || []).map(m => [m.id, m]));
    setMeterMasters(mastersRes.data || []);
    cacheCollection("meterMasters", mastersRes.data || []);

    const enrichedReadings = (readingsRes.data || [])
      .map(r => ({
        ...r,
        readings: r.readings as Record<string, number>,
        multiplier_override: r.multiplier_override as number | null,
        meter_master: mastersMap.get(r.meter_master_id),
      }));
    
    const visibleStoreNames = new Set(visibleStores.map(s => s.name));
    const allKnownStoreNames = new Set((storesRes.data || []).map(s => s.name));
    const filteredReadings = enrichedReadings.filter(r => {
      if (!allKnownStoreNames.has(r.store)) return true;
      return visibleStoreNames.has(r.store);
    });
    
    const readingStoreNames = new Set(filteredReadings.map(r => r.store));
    const uniqueStores = [...new Set([...visibleStores.map(s => s.name), ...readingStoreNames])].sort();
    setStoreNames(uniqueStores);

    setReadings(filteredReadings);
    // Cache last 90 days
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 90);
    cacheCollection(
      "utilityReadings",
      filteredReadings.filter(r => new Date(r.reading_date) >= cutoff)
    );
    setLoading(false);
  };

  const monthOptions = useMemo(() => {
    const months = new Set<string>();
    readings.forEach(r => {
      const d = new Date(r.reading_date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.add(key);
    });
    return [...months].sort((a, b) => b.localeCompare(a));
  }, [readings]);

  const filteredReadings = useMemo(() => {
    const norm = (s: unknown) => (s ?? "").toString().trim().toLowerCase();
    const selNorm = norm(selectedStore);
    return readings.filter(r => {
      if (selectedStore !== "all" && norm(r.store) !== selNorm) return false;
      if (selectedMonth !== "all") {
        const d = new Date(r.reading_date);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        if (key !== selectedMonth) return false;
      }
      return true;
    });
  }, [readings, selectedStore, selectedMonth]);

  const groupedByDate = filteredReadings.reduce((acc, reading) => {
    const date = reading.reading_date;
    if (!acc[date]) acc[date] = [];
    acc[date].push(reading);
    return acc;
  }, {} as Record<string, UtilityReading[]>);

  const filteredGroupedByDate = Object.entries(groupedByDate).reduce((acc, [date, dateReadings]) => {
    const filtered = dateReadings.filter(r => {
      if (selectedMeterType === "all") return true;
      return r.meter_master_id === selectedMeterType;
    });
    if (filtered.length > 0) acc[date] = filtered;
    return acc;
  }, {} as Record<string, UtilityReading[]>);

  const sortedDates = Object.keys(filteredGroupedByDate).sort((a, b) => 
    new Date(b).getTime() - new Date(a).getTime()
  );

  const getCalculatedValues = (reading: UtilityReading) => {
    const r = reading.readings;
    const master = reading.meter_master;

    // Get the effective multiplier: reading override > meter master > 1
    const mf = reading.multiplier_override ?? master?.reading_parameter_multipliers?.[0] ?? 1;

    // Use the meter's actual parameters (e.g. KWH, KVAH, KL) instead of hardcoding KWH/KVAH
    const params = getEffectiveReadingParameters(master?.name, master?.reading_parameters);
    const primary = params[0];
    const secondary = params[1];

    const primaryStart = Number(r[`${primary}_start`] ?? 0);
    const primaryEnd = Number(r[`${primary}_end`] ?? 0);
    const primaryDiff = primaryEnd - primaryStart;

    const secondaryStart = secondary ? Number(r[`${secondary}_start`] ?? 0) : 0;
    const secondaryEnd = secondary ? Number(r[`${secondary}_end`] ?? 0) : 0;
    const secondaryDiff = secondaryEnd - secondaryStart;

    const consumedUnits = primaryDiff * mf;
    const powerFactor = secondary && secondaryDiff !== 0 ? primaryDiff / secondaryDiff : null;

    return {
      primary,
      secondary,
      primaryStart,
      primaryEnd,
      primaryDiff,
      secondaryStart,
      secondaryEnd,
      secondaryDiff,
      // backward compat aliases
      kwhDiff: primaryDiff,
      kvahDiff: secondaryDiff,
      consumedUnits,
      powerFactor,
      mf,
    };
  };

  const compactRows = useMemo(() => {
    if (!compactMode) return [] as Array<any>;
    const enriched = filteredReadings.map(r => ({
      reading: r,
      calc: getCalculatedValues(r),
    }));
    // delta vs previous day per (store + meter)
    const asc = [...enriched].sort((a, b) =>
      new Date(a.reading.reading_date).getTime() - new Date(b.reading.reading_date).getTime()
    );
    const prevByKey = new Map<string, number>();
    const deltaById = new Map<string, number | null>();
    for (const row of asc) {
      const key = `${row.reading.store}__${row.reading.meter_master_id}`;
      const prev = prevByKey.get(key);
      const cur = row.calc.consumedUnits ?? 0;
      deltaById.set(row.reading.id, prev != null && prev !== 0 ? ((cur - prev) / prev) * 100 : null);
      prevByKey.set(key, cur);
    }
    const rows = enriched.map(e => ({ ...e, deltaPct: deltaById.get(e.reading.id) ?? null }));
    rows.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "date") {
        cmp = new Date(a.reading.reading_date).getTime() - new Date(b.reading.reading_date).getTime();
      } else {
        cmp = (a.calc.consumedUnits ?? 0) - (b.calc.consumedUnits ?? 0);
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return rows;
  }, [compactMode, filteredReadings, sortKey, sortDir]);

  const { maxConsumed, minConsumed } = useMemo(() => {
    if (!compactMode || !singleMeter || compactRows.length < 2) {
      return { maxConsumed: null as number | null, minConsumed: null as number | null };
    }
    const vals = compactRows.map(r => r.calc.consumedUnits ?? 0);
    return { maxConsumed: Math.max(...vals), minConsumed: Math.min(...vals) };
  }, [compactRows, compactMode, singleMeter]);

  const visibleCompactRows = compactRows.slice(0, displayLimit);
  const visibleDates = sortedDates.slice(0, displayLimit);
  const hasMoreRows = compactMode
    ? compactRows.length > visibleCompactRows.length
    : sortedDates.length > visibleDates.length;

  const toggleSort = (key: "date" | "consumed") => {
    if (sortKey === key) {
      setSortDir(d => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const SortIcon = ({ active, dir }: { active: boolean; dir: "asc" | "desc" }) => {
    if (!active) return <ArrowUpDown className="h-3 w-3 inline ml-1 opacity-50" />;
    return dir === "asc"
      ? <ArrowUp className="h-3 w-3 inline ml-1" />
      : <ArrowDown className="h-3 w-3 inline ml-1" />;
  };



  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Meter Readings
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-32">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="space-y-3 pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Meter Readings
          </CardTitle>
        </div>
        <div className="flex flex-wrap gap-2">
          {!monthControlled && (
            <Select value={selectedMonth} onValueChange={(v) => startTransition(() => setInternalMonth(v))}>
              <SelectTrigger className="w-[160px]">
                <CalendarDays className="h-4 w-4 mr-1 shrink-0" />
                <SelectValue placeholder="Month" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Months</SelectItem>
                {monthOptions.map((m) => {
                  const [y, mo] = m.split('-');
                  const label = new Date(Number(y), Number(mo) - 1).toLocaleString('default', { month: 'long', year: 'numeric' });
                  return <SelectItem key={m} value={m}>{label}</SelectItem>;
                })}
              </SelectContent>
            </Select>
          )}
          {!storeControlled && (
            <ResponsiveStoreSelect
              options={[
                { value: "all", label: "All Locations" },
                ...storeNames.map(s => ({ value: s, label: s })),
              ]}
              value={selectedStore}
              onValueChange={(v) => startTransition(() => setInternalStore(v))}
              placeholder="Location"
              searchPlaceholder="Search locations..."
              emptyMessage="No locations found"
              className="w-[200px]"
            />
          )}
          <Select value={selectedMeterType} onValueChange={(v) => startTransition(() => setSelectedMeterType(v))}>
            <SelectTrigger className="w-[160px]">
              <Zap className="h-4 w-4 mr-1 shrink-0" />
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              {meterMasters.map((m) => (
                <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {pending.length > 0 && (
          <div className="rounded-lg border border-warning/40 bg-warning/10 p-3 flex items-start gap-2 text-sm">
            <CloudOff className="h-4 w-4 mt-0.5 shrink-0 text-warning" />
            <div className="flex-1">
              <div className="font-medium">{pending.length} reading{pending.length === 1 ? "" : "s"} pending sync</div>
              <div className="text-xs text-muted-foreground">
                Saved offline. They will sync automatically when you're back online.
              </div>
              <ul className="mt-2 space-y-1 text-xs">
                {pending.slice(0, 5).map(p => {
                  const m = meterMasters.find(mm => mm.id === p.payload.meter_master_id);
                  return (
                    <li key={p.localId} className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px] py-0">Pending</Badge>
                      <span>{p.payload.store}</span>
                      <span className="text-muted-foreground">·</span>
                      <span>{m?.name || "Meter"}</span>
                      <span className="text-muted-foreground">·</span>
                      <span>{p.payload.reading_date}</span>
                    </li>
                  );
                })}
                {pending.length > 5 && (
                  <li className="text-muted-foreground">+{pending.length - 5} more…</li>
                )}
              </ul>
            </div>
          </div>
        )}
        {sortedDates.length === 0 ? (
          <div className="text-center text-muted-foreground py-8">
            No meter readings found.
          </div>
        ) : compactMode ? (
          <div className="rounded-lg border overflow-x-auto max-h-[70vh] overflow-y-auto">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-muted">
                <TableRow>
                  <TableHead
                    className="whitespace-nowrap cursor-pointer select-none"
                    onClick={() => toggleSort("date")}
                  >
                    Date <SortIcon active={sortKey === "date"} dir={sortDir} />
                  </TableHead>
                  {!singleStore && <TableHead className="whitespace-nowrap">Location</TableHead>}
                  {!singleMeter && <TableHead className="whitespace-nowrap">Type</TableHead>}
                  <TableHead className="whitespace-nowrap text-right">Opening</TableHead>
                  <TableHead className="whitespace-nowrap text-right">Closing</TableHead>
                  <TableHead className="whitespace-nowrap text-right">Difference</TableHead>
                  <TableHead className="whitespace-nowrap text-right">MF</TableHead>
                  <TableHead
                    className="whitespace-nowrap text-right cursor-pointer select-none"
                    onClick={() => toggleSort("consumed")}
                  >
                    Consumed Units <SortIcon active={sortKey === "consumed"} dir={sortDir} />
                  </TableHead>
                  <TableHead className="whitespace-nowrap text-right">Power Factor</TableHead>
                  <TableHead className="whitespace-nowrap text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleCompactRows.map(({ reading, calc, deltaPct }, index) => {
                  const isSolar = reading.meter_master?.name?.toLowerCase() === "solar";
                  const isMax = maxConsumed != null && calc.consumedUnits === maxConsumed;
                  const isMin = minConsumed != null && calc.consumedUnits === minConsumed && maxConsumed !== minConsumed;
                  const runMins = reading.readings?.total_run_mins;
                  const isDG = isDGMeter(reading.meter_master?.name);
                  return (
                    <TableRow key={`${reading.id}-${reading.reading_date}-${index}`} className={isMax ? "bg-destructive/5" : isMin ? "bg-emerald-500/5" : ""}>
                      <TableCell className="font-medium whitespace-nowrap">
                        {format(new Date(reading.reading_date), "EEE, MMM d, yyyy")}
                      </TableCell>
                      {!singleStore && (
                        <TableCell className="whitespace-nowrap">{reading.store}</TableCell>
                      )}
                      {!singleMeter && (
                        <TableCell>
                          <Badge
                            variant="secondary"
                            className={`gap-1 ${isSolar ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200" : "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"}`}
                          >
                            {isSolar ? <Sun className="h-3 w-3" /> : <Zap className="h-3 w-3" />}
                            {reading.meter_master?.name || "Unknown"}
                          </Badge>
                        </TableCell>
                      )}
                      <TableCell className="text-right font-mono">
                        <div className="space-y-0.5">
                          <div className="text-xs text-muted-foreground">{calc.primary}: {calc.primaryStart.toLocaleString()}</div>
                          {calc.secondary && (
                            <div className="text-xs text-muted-foreground">{calc.secondary}: {calc.secondaryStart.toLocaleString()}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        <div className="space-y-0.5">
                          <div className="text-xs text-muted-foreground">{calc.primary}: {calc.primaryEnd.toLocaleString()}</div>
                          {calc.secondary && (
                            <div className="text-xs text-muted-foreground">{calc.secondary}: {calc.secondaryEnd.toLocaleString()}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium">
                        <div className="space-y-0.5">
                          <div className="text-xs">{calc.primary}: {calc.primaryDiff?.toLocaleString()}</div>
                          {calc.secondary && calc.secondaryDiff !== 0 && (
                            <div className="text-xs">{calc.secondary}: {calc.secondaryDiff?.toLocaleString()}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {calc.mf.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        <div className="flex items-center justify-end gap-1">
                          <span className={`font-semibold ${isMax ? "text-destructive" : isMin ? "text-emerald-600 dark:text-emerald-400" : "text-primary"}`}>
                            {calc.consumedUnits?.toLocaleString()}
                          </span>
                          {isMax && <TrendingUp className="h-3.5 w-3.5 text-destructive" aria-label="Highest" />}
                          {isMin && <TrendingDown className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-label="Lowest" />}
                        </div>
                        {deltaPct != null && isFinite(deltaPct) && (
                          <div className={`text-[10px] mt-0.5 ${deltaPct > 0 ? "text-destructive" : deltaPct < 0 ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}>
                            {deltaPct > 0 ? "▲" : deltaPct < 0 ? "▼" : ""} {Math.abs(deltaPct).toFixed(1)}% vs prev
                          </div>
                        )}
                        {isDG && runMins != null && (
                          <div className="text-[10px] text-muted-foreground mt-0.5">Run: {Number(runMins).toLocaleString()} min</div>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        <span className="font-medium">
                          {calc.powerFactor !== null ? calc.powerFactor.toFixed(3) : "—"}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Button size="sm" variant="ghost" onClick={() => onEditReading(reading)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete meter reading?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will permanently delete the {reading.meter_master?.name || "meter"} reading for {reading.store} on {format(new Date(reading.reading_date), "MMM d, yyyy")}. This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={async () => {
                                    const { error } = await supabase.from("utility_readings").delete().eq("id", reading.id);
                                    if (error) {
                                      toast({ title: "Failed to delete", description: error.message, variant: "destructive" });
                                    } else {
                                      toast({ title: "Reading deleted" });
                                      setReadings(prev => prev.filter(x => x.id !== reading.id));
                                    }
                                  }}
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
                  );
                })}
              </TableBody>
            </Table>
          </div>
        ) : (
          visibleDates.map(date => (
            <div key={date} className="space-y-3">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-sm font-medium">
                  {format(new Date(date), "EEEE, MMMM d, yyyy")}
                </Badge>
              </div>
              <div className="rounded-lg border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="whitespace-nowrap">Location</TableHead>
                      <TableHead className="whitespace-nowrap">Type</TableHead>
                      <TableHead className="whitespace-nowrap text-right">Opening</TableHead>
                      <TableHead className="whitespace-nowrap text-right">Closing</TableHead>
                      <TableHead className="whitespace-nowrap text-right">Difference</TableHead>
                      <TableHead className="whitespace-nowrap text-right">MF</TableHead>
                      <TableHead className="whitespace-nowrap text-right">Consumed Units</TableHead>
                      <TableHead className="whitespace-nowrap text-right">Power Factor</TableHead>
                      <TableHead className="whitespace-nowrap text-center">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredGroupedByDate[date].map((reading, index) => {
                      const calc = getCalculatedValues(reading);
                      const isSolar = reading.meter_master?.name?.toLowerCase() === "solar";
                      
                      return (
                        <TableRow key={`${reading.id}-${date}-${index}`}>
                          <TableCell className="font-medium whitespace-nowrap">
                            {reading.store}
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant="secondary" 
                              className={`gap-1 ${isSolar ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200" : "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"}`}
                            >
                              {isSolar ? <Sun className="h-3 w-3" /> : <Zap className="h-3 w-3" />}
                              {reading.meter_master?.name || "Unknown"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-mono">
                            <div className="space-y-0.5">
                              <div className="text-xs text-muted-foreground">{calc.primary}: {calc.primaryStart.toLocaleString()}</div>
                              {calc.secondary && (
                                <div className="text-xs text-muted-foreground">{calc.secondary}: {calc.secondaryStart.toLocaleString()}</div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-mono">
                            <div className="space-y-0.5">
                              <div className="text-xs text-muted-foreground">{calc.primary}: {calc.primaryEnd.toLocaleString()}</div>
                              {calc.secondary && (
                                <div className="text-xs text-muted-foreground">{calc.secondary}: {calc.secondaryEnd.toLocaleString()}</div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-mono font-medium">
                            <div className="space-y-0.5">
                              <div className="text-xs">{calc.primary}: {calc.primaryDiff?.toLocaleString()}</div>
                              {calc.secondary && calc.secondaryDiff !== 0 && (
                                <div className="text-xs">{calc.secondary}: {calc.secondaryDiff?.toLocaleString()}</div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {calc.mf.toLocaleString()}
                          </TableCell>
                          <TableCell className="text-right font-mono">
                            <span className="text-primary font-medium">
                              {calc.consumedUnits?.toLocaleString()}
                            </span>
                            {(() => {
                              const runMins = reading.readings?.total_run_mins;
                              if (isDGMeter(reading.meter_master?.name) && runMins != null) {
                                return <div className="text-[10px] text-muted-foreground mt-0.5">Run: {Number(runMins).toLocaleString()} min</div>;
                              }
                              return null;
                            })()}
                          </TableCell>
                          <TableCell className="text-right font-mono">
                            <span className="font-medium">
                              {calc.powerFactor !== null ? calc.powerFactor.toFixed(3) : "—"}
                            </span>
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-1">
                              <Button 
                                size="sm" 
                                variant="ghost"
                                onClick={() => onEditReading(reading)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive">
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete meter reading?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This will permanently delete the {reading.meter_master?.name || "meter"} reading for {reading.store} on {format(new Date(reading.reading_date), "MMM d, yyyy")}. This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={async () => {
                                        const { error } = await supabase.from("utility_readings").delete().eq("id", reading.id);
                                        if (error) {
                                          toast({ title: "Failed to delete", description: error.message, variant: "destructive" });
                                        } else {
                                          toast({ title: "Reading deleted" });
                                          setReadings(prev => prev.filter(x => x.id !== reading.id));
                                        }
                                      }}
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
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>
          ))
        )}
        {hasMoreRows && (
          <div className="flex justify-center pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDisplayLimit((limit) => limit + (compactMode ? 60 : 14))}
            >
              Load more
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
