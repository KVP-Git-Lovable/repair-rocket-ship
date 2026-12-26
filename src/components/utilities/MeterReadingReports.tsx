import { useEffect, useMemo, useState } from "react";
import { Download, Loader2, CalendarDays, Zap, Droplet, Fuel, Activity, TrendingUp, TrendingDown, AlertTriangle, FileSpreadsheet, FileText } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ResponsiveStoreSelect } from "@/components/utilities/ResponsiveStoreSelect";
import { supabase } from "@/integrations/supabase/client";
import { getCached } from "@/lib/offlineDB";
import { getDGMeterKey, getEffectiveReadingParameters } from "@/lib/meterUtils";
import { cn } from "@/lib/utils";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

type Store = { id: string; name: string };

type MeterMaster = {
  id: string;
  name: string;
  reading_parameters: string[];
  reading_parameter_multipliers?: number[] | null;
  details_to_capture: string;
};

type UtilityReading = {
  id: string;
  store: string;
  meter_master_id: string;
  reading_date: string;
  readings: Record<string, number>;
  multiplier_override: number | null;
};

type Props = { stores: Store[] };

// Group definitions matching the HLP sheet exactly.
// Each entry: [groupTitle, columnTitle, key]. groupTitle === "" means part of previous group.
type Col = { group: string; title: string; key: string };

const COLUMNS: Col[] = [
  { group: "", title: "DATE", key: "date" },

  { group: "POWER", title: "MESCOM", key: "mescom" },
  { group: "POWER", title: "Solar", key: "solar" },
  { group: "POWER", title: "D.G", key: "dg_total" },
  { group: "POWER", title: "Total units", key: "power_total" },
  { group: "POWER", title: "LT panel", key: "lt_panel" },
  { group: "POWER", title: "Power loss", key: "power_loss" },

  { group: "WATER KL", title: "Tanker water in kl", key: "tanker" },
  { group: "WATER KL", title: "Borewell", key: "borewell" },
  { group: "WATER KL", title: "Corp", key: "corp" },
  { group: "WATER KL", title: "Tenent", key: "tenant" },
  { group: "WATER KL", title: "Total water recived in KL", key: "water_total" },

  { group: "Diesel Consup in ltrs", title: "", key: "diesel" },

  { group: "D/G RUNNING HRS", title: "DG1", key: "dg1_hrs" },
  { group: "D/G RUNNING HRS", title: "DG2", key: "dg2_hrs" },
  { group: "D/G RUNNING HRS", title: "Total", key: "dg_hrs_total" },

  { group: "CHILLER RUN HRS", title: "CH1", key: "ch1_hrs" },
  { group: "CHILLER RUN HRS", title: "CH2", key: "ch2_hrs" },
  { group: "CHILLER RUN HRS", title: "Total", key: "ch_hrs_total" },

  { group: "Sub meter", title: "Hvac UNITS", key: "hvac" },
  { group: "Sub meter", title: "Total mall units", key: "mall_units" },
  { group: "Sub meter", title: "Tenants EB Units", key: "tenants_eb" },
  { group: "Sub meter", title: "Common area units", key: "common_area" },

  { group: "Unit gained", title: "Solar Export", key: "solar_export" },
  { group: "Unit gained", title: "billing % loss", key: "billing_loss" },
];

// Map a meter master name (lowercased) to the daily-consumption row key it contributes to.
// Multiple masters can target the same key (summed).
const METER_TO_KEYS: Record<string, string[]> = {
  "mescom": ["mescom"],
  "solar": ["solar"],
  "dg 1": ["dg_total", "dg1_consumption"],
  "dg2": ["dg_total", "dg2_consumption"],
  "lt panel": ["lt_panel", "mall_units"],
  "borewell water": ["borewell"],
  "corporation water-1": ["corp"],
  "corporation water-2": ["corp"],
  "corporation water-3": ["corp"],
  "tanker water": ["tanker"],
  "tenant water": ["tenant"],
  "tenants sub meter": ["tenants_eb"],
  "common areas power": ["common_area"],
  "btu": ["hvac"],
};

function getReportKeysForMeter(name: string): string[] | undefined {
  const dgKey = getDGMeterKey(name);
  if (dgKey) return ["dg_total", `${dgKey}_consumption`];
  return METER_TO_KEYS[name.toLowerCase()];
}

function dailyConsumption(reading: UtilityReading, master: MeterMaster | undefined): number {
  if (!master) return 0;
  const param = getEffectiveReadingParameters(master.name, master.reading_parameters)[0];
  const start = Number(reading.readings?.[`${param}_start`] ?? 0);
  const end = Number(reading.readings?.[`${param}_end`] ?? 0);
  const diff = end - start;
  const mf =
    reading.multiplier_override ?? master.reading_parameter_multipliers?.[0] ?? 1;
  return diff * (mf || 1);
}

function daysInMonth(year: number, monthIdx0: number): number {
  return new Date(year, monthIdx0 + 1, 0).getDate();
}

const DECIMAL_KEYS = new Set(["dg1_hrs", "dg2_hrs", "dg_hrs_total"]);

function fmtNumber(
  v: number | null,
  opts?: { percent?: boolean; decimals?: number },
): string {
  if (v === null || Number.isNaN(v)) return "";
  if (opts?.percent) return `${(v * 100).toFixed(2)}%`;
  if (opts?.decimals != null) {
    if (Math.abs(v) < Math.pow(10, -opts.decimals) / 2) return "0";
    return v.toLocaleString(undefined, {
      minimumFractionDigits: opts.decimals,
      maximumFractionDigits: opts.decimals,
    });
  }
  // round to nearest integer for display, like the HLP sheet
  const rounded = Math.round(v);
  return rounded.toLocaleString();
}

function fmtCell(key: string, v: number | null): string {
  if (key === "billing_loss") return fmtNumber(v, { percent: true });
  if (DECIMAL_KEYS.has(key)) return fmtNumber(v, { decimals: 2 });
  return fmtNumber(v);
}

type GridCell = number | null;

function buildHlpReport(
  readings: UtilityReading[],
  masters: MeterMaster[],
  storeName: string,
  year: number,
  monthIdx0: number,
) {
  const mastersById = new Map(masters.map((m) => [m.id, m]));
  const totalDays = daysInMonth(year, monthIdx0);

  // All readings passed in are already scoped to the selected mall + multi-row meters
  // by the data-loading layer. We aggregate every meter's per-day consumption across
  // however many sub-store rows exist (LT Panel, Tenant Water, Tenants sub meter,
  // Common Areas Power, Corporation Water-1/2/3, etc.).

  // Index in-month readings by (day -> meterId -> rows[])
  const inMonth = new Map<number, Map<string, UtilityReading[]>>();
  for (const r of readings) {
    const d = new Date(r.reading_date);
    if (d.getFullYear() !== year || d.getMonth() !== monthIdx0) continue;
    const day = d.getDate();
    if (!inMonth.has(day)) inMonth.set(day, new Map());
    const dayMap = inMonth.get(day)!;
    if (!dayMap.has(r.meter_master_id)) dayMap.set(r.meter_master_id, []);
    dayMap.get(r.meter_master_id)!.push(r);
  }

  const rows: Record<string, GridCell>[] = [];
  let anyDataAtAll = false;

  for (let day = 1; day <= totalDays; day++) {
    const row: Record<string, GridCell> = {};
    for (const c of COLUMNS) row[c.key] = null;
    row.date = day;

    const dayReadings = inMonth.get(day);
    if (dayReadings && dayReadings.size > 0) {
      anyDataAtAll = true;

      const accum: Record<string, number> = {};
      const touched: Record<string, boolean> = {};

      for (const [meterId, rs] of dayReadings) {
        const master = mastersById.get(meterId);
        if (!master) continue;
        // Sum daily consumption across all sub-store rows for this meter
        let meterValue = 0;
        for (const r of rs) meterValue += dailyConsumption(r, master);

        const keys = getReportKeysForMeter(master.name);
        if (keys) {
          for (const k of keys) {
            accum[k] = (accum[k] ?? 0) + meterValue;
            touched[k] = true;
          }
        }

        // Also map "Tenant Water" -> tenant column, "Common Areas Power" -> common_area
        // (already handled via METER_TO_KEYS); plus DG running minutes -> hours.
        const dgKey = getDGMeterKey(master.name);
        if (dgKey) {
          for (const r of rs) {
            const mins = Number(r.readings?.total_run_mins);
            if (!mins || Number.isNaN(mins)) continue;
            const hrs = mins / 60;
            const hKey = dgKey === "dg1" ? "dg1_hrs" : "dg2_hrs";
            accum[hKey] = (accum[hKey] ?? 0) + hrs;
            touched[hKey] = true;
            accum.dg_hrs_total = (accum.dg_hrs_total ?? 0) + hrs;
            touched.dg_hrs_total = true;
          }
        }
      }

      for (const k of Object.keys(touched)) {
        row[k] = accum[k] ?? 0;
      }

      // Derived totals — only when at least one of their inputs was touched
      const hasPower =
        touched.mescom || touched.solar || touched.dg_total;
      if (hasPower) {
        row.power_total =
          (Number(row.mescom ?? 0)) +
          (Number(row.solar ?? 0)) +
          (Number(row.dg_total ?? 0));
      }
      if (row.power_total !== null && touched.lt_panel) {
        row.power_loss = Number(row.power_total) - Number(row.lt_panel ?? 0);
      }
      if (row.power_loss !== null && row.power_total && Number(row.power_total) !== 0) {
        row.billing_loss = Number(row.power_loss) / Number(row.power_total);
      }
      const hasWater =
        touched.borewell || touched.corp || touched.tanker;
      if (hasWater) {
        row.water_total =
          (Number(row.borewell ?? 0)) +
          (Number(row.corp ?? 0)) +
          (Number(row.tanker ?? 0));
      }
    }

    rows.push(row);
  }

  // Totals & Average rows (only over numeric cells that have values)
  const totals: Record<string, GridCell> = {};
  const avgs: Record<string, GridCell> = {};
  for (const c of COLUMNS) {
    if (c.key === "date") {
      totals.date = null;
      avgs.date = null;
      continue;
    }
    let sum = 0;
    let count = 0;
    for (const row of rows) {
      const v = row[c.key];
      if (v !== null && !Number.isNaN(v as number)) {
        sum += v as number;
        count++;
      }
    }
    if (count === 0) {
      totals[c.key] = null;
      avgs[c.key] = null;
    } else if (c.key === "billing_loss") {
      // For percentage column the "Total" doesn't make sense; show average only
      totals[c.key] = null;
      avgs[c.key] = sum / count;
    } else {
      totals[c.key] = sum;
      avgs[c.key] = sum / count;
    }
  }

  return { rows, totals, avgs, anyDataAtAll };
}

const ALL_STORES = "__all__";

export function MeterReadingReports({ stores }: Props) {
  const [selectedStore, setSelectedStore] = useState<string>(ALL_STORES);
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    format(new Date(), "yyyy-MM"),
  );
  const [readings, setReadings] = useState<UtilityReading[]>([]);
  const [masters, setMasters] = useState<MeterMaster[]>([]);
  const [loading, setLoading] = useState(false);

  const isAllStores = selectedStore === ALL_STORES;
  const storeLabel = isAllStores ? "All Locations" : selectedStore;

  // Re-default the store if list changes and current is not present
  useEffect(() => {
    if (!stores.length) return;
    if (isAllStores) return;
    if (!stores.some((s) => s.name === selectedStore)) {
      setSelectedStore(ALL_STORES);
    }
  }, [stores, selectedStore, isAllStores]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!selectedStore || !selectedMonth) return;
      setLoading(true);

      const [yStr, mStr] = selectedMonth.split("-");
      const year = Number(yStr);
      const monthIdx0 = Number(mStr) - 1;
      // Fetch current month + ~10 days padding before for prev-month baseline
      const from = new Date(year, monthIdx0, 1);
      from.setDate(from.getDate() - 10);
      const to = new Date(year, monthIdx0 + 1, 0);

      const isOffline = typeof navigator !== "undefined" && !navigator.onLine;

      try {
        if (isOffline) {
          const [cachedMasters, cachedReadings] = await Promise.all([
            getCached<MeterMaster>("meterMasters"),
            getCached<UtilityReading>("utilityReadings"),
          ]);
          if (cancelled) return;
          setMasters(cachedMasters);
          const multiRowNames = new Set([
            "tenants sub meter",
            "lt panel",
            "tenant water",
            "common areas power",
          ]);
          const multiRowIds = new Set(
            cachedMasters
              .filter((m) => multiRowNames.has(m.name.toLowerCase()))
              .map((m) => m.id),
          );
          setReadings(
            cachedReadings.filter((r) => {
              const d = new Date(r.reading_date);
              if (d < from || d > to) return false;
              if (isAllStores) return true;
              return r.store === selectedStore || multiRowIds.has(r.meter_master_id);
            }),
          );
        } else {
          // First fetch masters so we know the multi-row meter ids
          const mastersRes = await supabase.from("meter_masters").select("*");
          if (cancelled) return;
          const mastersList = (mastersRes.data || []) as MeterMaster[];
          const multiRowNames = new Set([
            "tenants sub meter",
            "lt panel",
            "tenant water",
            "common areas power",
          ]);
          const multiRowIds = mastersList
            .filter((m) => multiRowNames.has(m.name.toLowerCase()))
            .map((m) => m.id);

          const fromStr = format(from, "yyyy-MM-dd");
          const toStr = format(to, "yyyy-MM-dd");

          const queries: any[] = [];
          if (isAllStores) {
            queries.push(
              supabase
                .from("utility_readings")
                .select(
                  "id,store,meter_master_id,reading_date,readings,multiplier_override",
                )
                .gte("reading_date", fromStr)
                .lte("reading_date", toStr)
                .order("reading_date", { ascending: true }),
            );
          } else {
            queries.push(
              supabase
                .from("utility_readings")
                .select(
                  "id,store,meter_master_id,reading_date,readings,multiplier_override",
                )
                .eq("store", selectedStore)
                .gte("reading_date", fromStr)
                .lte("reading_date", toStr)
                .order("reading_date", { ascending: true }),
            );
            for (const id of multiRowIds) {
              queries.push(
                supabase
                  .from("utility_readings")
                  .select(
                    "id,store,meter_master_id,reading_date,readings,multiplier_override",
                  )
                  .eq("meter_master_id", id)
                  .gte("reading_date", fromStr)
                  .lte("reading_date", toStr)
                  .order("reading_date", { ascending: true }),
              );
            }
          }



          const results = await Promise.all(queries);
          if (cancelled) return;

          const merged = new Map<string, any>();
          for (const res of results) {
            for (const row of (res.data || []) as any[]) {
              merged.set(row.id, row);
            }
          }
          setReadings(
            Array.from(merged.values()).map((r) => ({
              ...r,
              readings: (r.readings ?? {}) as Record<string, number>,
            })),
          );
          setMasters(mastersList);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [selectedStore, selectedMonth]);

  const monthOptions = useMemo(() => {
    // 12 months back through 1 month forward
    const opts: { value: string; label: string }[] = [];
    const now = new Date();
    for (let i = -1; i <= 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      opts.push({
        value: format(d, "yyyy-MM"),
        label: format(d, "MMMM yyyy"),
      });
    }
    // De-dupe (current month appears in loop)
    const seen = new Set<string>();
    return opts.filter((o) => (seen.has(o.value) ? false : (seen.add(o.value), true)));
  }, []);

  const [yStr, mStr] = selectedMonth.split("-");
  const year = Number(yStr);
  const monthIdx0 = Number(mStr) - 1;

  const report = useMemo(
    () =>
      buildHlpReport(readings, masters, selectedStore, year, monthIdx0),
    [readings, masters, selectedStore, year, monthIdx0],
  );

  // Build grouped header structure: [{label, span}, ...] for the top row.
  const groupHeader = useMemo(() => {
    const groups: { label: string; span: number }[] = [];
    let i = 0;
    while (i < COLUMNS.length) {
      const g = COLUMNS[i].group;
      let span = 1;
      while (i + span < COLUMNS.length && COLUMNS[i + span].group === g && g !== "") {
        span++;
      }
      groups.push({ label: g, span });
      i += span;
    }
    return groups;
  }, []);

  const monthLabel = format(new Date(year, monthIdx0, 1), "MMMM yyyy");

  const handleExportCsv = () => {
    const monthLabelLocal = format(new Date(year, monthIdx0, 1), "MMM-yyyy").toUpperCase();
    const lines: string[] = [];
    lines.push(`HLP REPORT FOR THE MONTH OF ${monthLabelLocal} - ${storeLabel}`);
    lines.push("");
    lines.push(
      groupHeader
        .flatMap((g) => [g.label, ...Array(g.span - 1).fill("")])
        .map(csvEscape)
        .join(","),
    );
    lines.push(COLUMNS.map((c) => csvEscape(c.title)).join(","));
    for (const row of report.rows) {
      lines.push(
        COLUMNS.map((c) => {
          const v = row[c.key];
          if (v === null) return "";
          if (c.key === "date") return String(v);
          if (c.key === "billing_loss") return `${(Number(v) * 100).toFixed(2)}%`;
          return String(Math.round(Number(v)));
        }).join(","),
      );
    }
    lines.push(
      COLUMNS.map((c, idx) => {
        if (idx === 0) return "Total";
        const v = report.totals[c.key];
        if (v === null) return "";
        return String(Math.round(Number(v)));
      }).join(","),
    );
    lines.push(
      COLUMNS.map((c, idx) => {
        if (idx === 0) return "Av/Pday";
        const v = report.avgs[c.key];
        if (v === null) return "";
        if (c.key === "billing_loss") return `${(Number(v) * 100).toFixed(2)}%`;
        return String(Math.round(Number(v)));
      }).join(","),
    );

    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `HLP_${(isAllStores ? "AllStores" : selectedStore).replace(/[^A-Za-z0-9_-]+/g, "_")}_${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportExcel = () => {
    const monthLabelLocal = format(new Date(year, monthIdx0, 1), "MMM-yyyy").toUpperCase();
    const wb = XLSX.utils.book_new();

    // Detail sheet
    const aoa: (string | number)[][] = [];
    aoa.push([`HLP REPORT FOR THE MONTH OF ${monthLabelLocal} - ${storeLabel}`]);
    aoa.push([]);
    aoa.push(groupHeader.flatMap((g) => [g.label, ...Array(g.span - 1).fill("")]));
    aoa.push(COLUMNS.map((c) => c.title));
    for (const row of report.rows) {
      aoa.push(
        COLUMNS.map((c) => {
          const v = row[c.key];
          if (v === null) return "";
          if (c.key === "date") return Number(v);
          if (c.key === "billing_loss") return `${(Number(v) * 100).toFixed(2)}%`;
          return Math.round(Number(v));
        }),
      );
    }
    aoa.push(
      COLUMNS.map((c, idx) => {
        if (idx === 0) return "Total";
        const v = report.totals[c.key];
        if (v === null) return "";
        return Math.round(Number(v));
      }),
    );
    aoa.push(
      COLUMNS.map((c, idx) => {
        if (idx === 0) return "Av/Pday";
        const v = report.avgs[c.key];
        if (v === null) return "";
        if (c.key === "billing_loss") return `${(Number(v) * 100).toFixed(2)}%`;
        return Math.round(Number(v));
      }),
    );
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    XLSX.utils.book_append_sheet(wb, ws, "HLP Detail");

    // Summary sheet
    const k = computeKpis(report);
    const summary: (string | number)[][] = [
      ["HLP MONTHLY SUMMARY", `${monthLabelLocal} - ${storeLabel}`],
      [],
      ["Metric", "Total", "Daily Average"],
      ["Power (kWh)", Math.round(k.power.total), Math.round(k.power.avg)],
      ["  MESCOM", Math.round(k.mescom.total), Math.round(k.mescom.avg)],
      ["  Solar", Math.round(k.solar.total), Math.round(k.solar.avg)],
      ["  DG", Math.round(k.dg.total), Math.round(k.dg.avg)],
      ["Water (KL)", Math.round(k.water.total), Math.round(k.water.avg)],
      ["Diesel (Ltrs)", Math.round(k.diesel.total), Math.round(k.diesel.avg)],
      ["DG Hours", Number(k.dgHrs.total.toFixed(2)), Number(k.dgHrs.avg.toFixed(2))],
      ["Power Loss %", "", `${(k.lossAvg * 100).toFixed(2)}%`],
      [],
      ["Peak Days"],
      ["Highest Power Day", k.peakPower ? `Day ${k.peakPower.day}` : "—", k.peakPower ? Math.round(k.peakPower.value) : ""],
      ["Highest Diesel Day", k.peakDiesel ? `Day ${k.peakDiesel.day}` : "—", k.peakDiesel ? Math.round(k.peakDiesel.value) : ""],
      ["Highest Water Day", k.peakWater ? `Day ${k.peakWater.day}` : "—", k.peakWater ? Math.round(k.peakWater.value) : ""],
    ];
    const sws = XLSX.utils.aoa_to_sheet(summary);
    XLSX.utils.book_append_sheet(wb, sws, "Summary");

    XLSX.writeFile(wb, `HLP_${(isAllStores ? "AllStores" : selectedStore).replace(/[^A-Za-z0-9_-]+/g, "_")}_${selectedMonth}.xlsx`);
  };

  const handleExportPdf = () => {
    const monthLabelLocal = format(new Date(year, monthIdx0, 1), "MMM-yyyy").toUpperCase();
    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a3" });
    const k = computeKpis(report);

    doc.setFontSize(14);
    doc.text(`HLP REPORT — ${monthLabelLocal} — ${storeLabel}`, 40, 40);

    doc.setFontSize(10);
    autoTable(doc, {
      startY: 60,
      head: [["Metric", "Total", "Daily Average"]],
      body: [
        ["Power (kWh)", fmtNumber(k.power.total), fmtNumber(k.power.avg)],
        ["  MESCOM", fmtNumber(k.mescom.total), fmtNumber(k.mescom.avg)],
        ["  Solar", fmtNumber(k.solar.total), fmtNumber(k.solar.avg)],
        ["  DG", fmtNumber(k.dg.total), fmtNumber(k.dg.avg)],
        ["Water (KL)", fmtNumber(k.water.total), fmtNumber(k.water.avg)],
        ["Diesel (Ltrs)", fmtNumber(k.diesel.total), fmtNumber(k.diesel.avg)],
        ["DG Running Hours", fmtNumber(k.dgHrs.total, { decimals: 2 }), fmtNumber(k.dgHrs.avg, { decimals: 2 })],
        ["Avg Power Loss %", "", `${(k.lossAvg * 100).toFixed(2)}%`],
      ],
      theme: "striped",
      headStyles: { fillColor: [60, 90, 180] },
      styles: { fontSize: 9 },
    });

    const head = [
      COLUMNS.map((c) => c.title),
    ];
    const body = report.rows.map((row) =>
      COLUMNS.map((c) => {
        const v = row[c.key];
        if (v === null) return "";
        if (c.key === "date") return String(v);
        if (c.key === "billing_loss") return `${(Number(v) * 100).toFixed(2)}%`;
        return String(Math.round(Number(v)));
      }),
    );
    body.push(
      COLUMNS.map((c, idx) => {
        if (idx === 0) return "Total";
        const v = report.totals[c.key];
        if (v === null) return "";
        return String(Math.round(Number(v)));
      }),
    );
    body.push(
      COLUMNS.map((c, idx) => {
        if (idx === 0) return "Av/Pday";
        const v = report.avgs[c.key];
        if (v === null) return "";
        if (c.key === "billing_loss") return `${(Number(v) * 100).toFixed(2)}%`;
        return String(Math.round(Number(v)));
      }),
    );

    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 20,
      head,
      body,
      theme: "grid",
      headStyles: { fillColor: [60, 90, 180], fontSize: 7 },
      styles: { fontSize: 6, cellPadding: 2 },
    });

    doc.save(`HLP_${(isAllStores ? "AllStores" : selectedStore).replace(/[^A-Za-z0-9_-]+/g, "_")}_${selectedMonth}.pdf`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={selectedMonth} onValueChange={setSelectedMonth}>
          <SelectTrigger className="w-[200px]">
            <CalendarDays className="h-4 w-4 mr-1 shrink-0" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {monthOptions.map((m) => (
              <SelectItem key={m.value} value={m.value}>
                {m.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <ResponsiveStoreSelect
          options={[
            { value: ALL_STORES, label: "All Locations" },
            ...stores.map((s) => ({ value: s.name, label: s.name })),
          ]}
          value={selectedStore}
          onValueChange={setSelectedStore}
          placeholder="Location"
          searchPlaceholder="Search locations..."
          emptyMessage="No locations"
          className="w-[220px]"
        />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="gap-2" disabled={!report.anyDataAtAll}>
              <Download className="h-4 w-4" />
              Export
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={handleExportCsv}>
              <FileText className="h-4 w-4 mr-2" /> CSV
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleExportExcel}>
              <FileSpreadsheet className="h-4 w-4 mr-2" /> Excel (.xlsx)
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleExportPdf}>
              <FileText className="h-4 w-4 mr-2" /> PDF
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="text-sm font-semibold text-foreground">
        HLP REPORT FOR THE MONTH OF {monthLabel.toUpperCase()} — {storeLabel}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-32">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : !report.anyDataAtAll ? (
        <div className="text-center text-muted-foreground py-8">
          No readings recorded for {monthLabel} at {storeLabel}.
        </div>
      ) : (
        <>
          <DashboardSummary report={report} />

          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground items-center pt-2">
            <span className="font-semibold text-foreground text-sm">Daily Drill-down</span>
            <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded bg-warning/30 border border-warning/50" /> Above 1.5× avg</span>
            <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded bg-destructive/30 border border-destructive/50" /> Above 2× avg / critical</span>
          </div>

          <div className="rounded-lg border overflow-hidden">
            <div className="overflow-x-auto max-h-[70vh]">
              <table className="text-xs border-collapse w-max min-w-full">
                <thead className="sticky top-0 z-10">
                  <tr className="bg-muted">
                    {groupHeader.map((g, i) => (
                      <th
                        key={i}
                        colSpan={g.span}
                        className="px-2 py-1.5 text-center font-semibold text-foreground whitespace-nowrap border-b border-r border-border last:border-r-0"
                      >
                        {g.label}
                      </th>
                    ))}
                  </tr>
                  <tr className="bg-muted">
                    {COLUMNS.map((c, i) => (
                      <th
                        key={c.key}
                        className={`px-2 py-1.5 text-left font-semibold text-foreground whitespace-nowrap border-b border-r border-border last:border-r-0 ${
                          i === 0 ? "sticky left-0 z-20 bg-muted" : ""
                        }`}
                      >
                        {c.title}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((row, ri) => {
                    const stripe = ri % 2 === 0 ? "bg-background" : "bg-muted/30";
                    return (
                      <tr key={ri} className={stripe}>
                        {COLUMNS.map((c, ci) => {
                          const v = row[c.key];
                          const display =
                            c.key === "date"
                              ? v === null
                                ? ""
                                : String(v)
                              : fmtCell(c.key, v as number | null);
                          const sev = getCellSeverity(c.key, v as number | null, report.avgs);
                          const highlight =
                            sev === "critical"
                              ? "bg-destructive/20 text-destructive-foreground"
                              : sev === "warning"
                                ? "bg-warning/20"
                                : "";
                          return (
                            <td
                              key={c.key}
                              className={cn(
                                "px-2 py-1 whitespace-nowrap border-b border-r border-border last:border-r-0 text-foreground",
                                ci === 0
                                  ? `sticky left-0 z-10 ${stripe}`
                                  : "text-right font-mono",
                                ci !== 0 && highlight,
                              )}
                            >
                              {display}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                  {/* Total row */}
                  <tr className="font-bold bg-muted/60">
                    {COLUMNS.map((c, ci) => {
                      if (ci === 0) {
                        return (
                          <td
                            key={c.key}
                            className="px-2 py-1 whitespace-nowrap border-b border-r border-border sticky left-0 z-10 bg-muted/60"
                          >
                            Total
                          </td>
                        );
                      }
                      const v = report.totals[c.key];
                      const display =
                        c.key === "billing_loss"
                          ? ""
                          : fmtCell(c.key, v as number | null);
                      return (
                        <td
                          key={c.key}
                          className="px-2 py-1 whitespace-nowrap border-b border-r border-border last:border-r-0 text-right font-mono"
                        >
                          {display}
                        </td>
                      );
                    })}
                  </tr>
                  {/* Average row */}
                  <tr className="font-bold bg-muted/60">
                    {COLUMNS.map((c, ci) => {
                      if (ci === 0) {
                        return (
                          <td
                            key={c.key}
                            className="px-2 py-1 whitespace-nowrap border-b border-r border-border sticky left-0 z-10 bg-muted/60"
                          >
                            Av/Pday
                          </td>
                        );
                      }
                      const v = report.avgs[c.key];
                      const display =
                        c.key === "billing_loss"
                          ? fmtNumber(v as number | null, { percent: true })
                          : fmtCell(c.key, v as number | null);
                      return (
                        <td
                          key={c.key}
                          className="px-2 py-1 whitespace-nowrap border-b border-r border-border last:border-r-0 text-right font-mono"
                        >
                          {display}
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function csvEscape(v: string): string {
  if (/[",\n]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
  return v;
}

// ---------- Dashboard helpers ----------

type ReportShape = ReturnType<typeof buildHlpReport>;

type Kpis = {
  power: { total: number; avg: number };
  mescom: { total: number; avg: number };
  solar: { total: number; avg: number };
  dg: { total: number; avg: number };
  water: { total: number; avg: number };
  diesel: { total: number; avg: number };
  dgHrs: { total: number; avg: number };
  lossAvg: number;
  peakPower: { day: number; value: number } | null;
  peakDiesel: { day: number; value: number } | null;
  peakWater: { day: number; value: number } | null;
};

function computeKpis(report: ReportShape): Kpis {
  const ta = (k: string) => {
    const t = Number(report.totals[k] ?? 0);
    const a = Number(report.avgs[k] ?? 0);
    return { total: isNaN(t) ? 0 : t, avg: isNaN(a) ? 0 : a };
  };
  const peakOf = (k: string) => {
    let best: { day: number; value: number } | null = null;
    for (const r of report.rows) {
      const v = r[k];
      if (v === null) continue;
      const num = Number(v);
      if (!best || num > best.value) best = { day: Number(r.date), value: num };
    }
    return best;
  };
  return {
    power: ta("power_total"),
    mescom: ta("mescom"),
    solar: ta("solar"),
    dg: ta("dg_total"),
    water: ta("water_total"),
    diesel: ta("diesel"),
    dgHrs: ta("dg_hrs_total"),
    lossAvg: Number(report.avgs.billing_loss ?? 0) || 0,
    peakPower: peakOf("power_total"),
    peakDiesel: peakOf("diesel"),
    peakWater: peakOf("water_total"),
  };
}

function getCellSeverity(
  key: string,
  value: number | null,
  avgs: Record<string, number | null>,
): "warning" | "critical" | null {
  if (value === null) return null;
  if (key === "billing_loss") {
    if (value > 0.1) return "critical";
    if (value > 0.05) return "warning";
    return null;
  }
  const watched = new Set(["diesel", "dg_hrs_total", "dg1_hrs", "dg2_hrs", "water_total", "power_loss"]);
  if (!watched.has(key)) return null;
  const avg = Number(avgs[key] ?? 0);
  if (!avg || avg <= 0) return null;
  if (value > avg * 2) return "critical";
  if (value > avg * 1.5) return "warning";
  return null;
}

// ---------- Dashboard UI ----------

function KpiCard({
  title,
  value,
  sub,
  icon: Icon,
  tone = "default",
}: {
  title: string;
  value: string;
  sub?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "default" | "warning" | "critical" | "success";
}) {
  const toneClasses =
    tone === "critical"
      ? "bg-destructive/10 text-destructive border-destructive/30"
      : tone === "warning"
        ? "bg-warning/10 text-warning-foreground border-warning/30"
        : tone === "success"
          ? "bg-success/10 text-success border-success/30"
          : "bg-primary/10 text-primary border-border";
  return (
    <div className="rounded-xl border border-border bg-card p-3 md:p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground truncate">{title}</p>
          <p className="mt-1 text-lg md:text-2xl font-semibold tracking-tight">{value}</p>
          {sub && <p className="mt-0.5 text-[11px] text-muted-foreground truncate">{sub}</p>}
        </div>
        <div className={cn("rounded-lg p-2 border shrink-0", toneClasses)}>
          <Icon className="h-4 w-4 md:h-5 md:w-5" />
        </div>
      </div>
    </div>
  );
}

function DashboardSummary({ report }: { report: ReportShape }) {
  const k = computeKpis(report);

  const chartData = report.rows.map((r) => ({
    day: r.date as number,
    mescom: Number(r.mescom ?? 0),
    solar: Number(r.solar ?? 0),
    dg: Number(r.dg_total ?? 0),
    borewell: Number(r.borewell ?? 0),
    corp: Number(r.corp ?? 0),
    tenant: Number(r.tenant ?? 0),
    tanker: Number(r.tanker ?? 0),
    diesel: Number(r.diesel ?? 0),
    dg1_hrs: Number(r.dg1_hrs ?? 0),
    dg2_hrs: Number(r.dg2_hrs ?? 0),
  }));

  const lossTone: "default" | "warning" | "critical" | "success" =
    k.lossAvg > 0.1 ? "critical" : k.lossAvg > 0.05 ? "warning" : "success";

  const fmt = (n: number) => Math.round(n).toLocaleString();

  return (
    <div className="space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard
          title="Total Power"
          value={`${fmt(k.power.total)} kWh`}
          sub={`Avg ${fmt(k.power.avg)}/day`}
          icon={Zap}
        />
        <KpiCard
          title="MESCOM / Solar / DG"
          value={`${fmt(k.mescom.total)} / ${fmt(k.solar.total)} / ${fmt(k.dg.total)}`}
          sub="kWh split"
          icon={Activity}
        />
        <KpiCard
          title="Total Water"
          value={`${fmt(k.water.total)} KL`}
          sub={`Avg ${fmt(k.water.avg)}/day`}
          icon={Droplet}
        />
        <KpiCard
          title="Total Diesel"
          value={`${fmt(k.diesel.total)} L`}
          sub={`Avg ${fmt(k.diesel.avg)}/day`}
          icon={Fuel}
        />
        <KpiCard
          title="DG Running Hours"
          value={`${k.dgHrs.total.toFixed(2)} hrs`}
          sub={`Avg ${k.dgHrs.avg.toFixed(2)}/day`}
          icon={Activity}
        />
        <KpiCard
          title="Avg Power Loss"
          value={`${(k.lossAvg * 100).toFixed(2)}%`}
          sub={lossTone === "critical" ? "Critical — investigate" : lossTone === "warning" ? "Above target" : "Healthy"}
          icon={lossTone === "success" ? TrendingDown : AlertTriangle}
          tone={lossTone}
        />
      </div>

      {/* Trend charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Power Trend (kWh / day)">
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Area type="monotone" dataKey="mescom" stackId="1" stroke="hsl(var(--primary))" fill="hsl(var(--primary) / 0.6)" name="MESCOM" />
              <Area type="monotone" dataKey="solar" stackId="1" stroke="hsl(var(--warning))" fill="hsl(var(--warning) / 0.6)" name="Solar" />
              <Area type="monotone" dataKey="dg" stackId="1" stroke="hsl(var(--destructive))" fill="hsl(var(--destructive) / 0.6)" name="DG" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Water Trend (KL / day)">
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Area type="monotone" dataKey="borewell" stackId="1" stroke="hsl(var(--info))" fill="hsl(var(--info) / 0.6)" name="Borewell" />
              <Area type="monotone" dataKey="corp" stackId="1" stroke="hsl(var(--accent))" fill="hsl(var(--accent) / 0.6)" name="Corp" />
              <Area type="monotone" dataKey="tenant" stackId="1" stroke="hsl(var(--primary))" fill="hsl(var(--primary) / 0.5)" name="Tenant" />
              <Area type="monotone" dataKey="tanker" stackId="1" stroke="hsl(var(--warning))" fill="hsl(var(--warning) / 0.5)" name="Tanker" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="DG Running Hours / day">
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="dg1_hrs" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} name="DG1" />
              <Line type="monotone" dataKey="dg2_hrs" stroke="hsl(var(--destructive))" strokeWidth={2} dot={false} name="DG2" />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Diesel Consumption (Ltrs / day)">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", fontSize: 12 }} />
              <Bar dataKey="diesel" fill="hsl(var(--warning))" name="Diesel (L)" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Monthly summary */}
      <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold">Monthly Summary</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <table className="w-full text-xs">
              <thead>
                <tr className="text-muted-foreground border-b border-border">
                  <th className="text-left py-1.5 font-medium">Metric</th>
                  <th className="text-right py-1.5 font-medium">Total</th>
                  <th className="text-right py-1.5 font-medium">Avg/Day</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                <SummaryRow label="Power (kWh)" total={k.power.total} avg={k.power.avg} />
                <SummaryRow label="  MESCOM" total={k.mescom.total} avg={k.mescom.avg} muted />
                <SummaryRow label="  Solar" total={k.solar.total} avg={k.solar.avg} muted />
                <SummaryRow label="  DG" total={k.dg.total} avg={k.dg.avg} muted />
                <SummaryRow label="Water (KL)" total={k.water.total} avg={k.water.avg} />
                <SummaryRow label="Diesel (L)" total={k.diesel.total} avg={k.diesel.avg} />
                <SummaryRow label="DG Hours" total={k.dgHrs.total} avg={k.dgHrs.avg} decimals={2} />
                <tr className="border-t border-border">
                  <td className="py-1.5 font-sans text-foreground">Avg Power Loss</td>
                  <td className="text-right py-1.5">—</td>
                  <td className={cn(
                    "text-right py-1.5",
                    k.lossAvg > 0.1 && "text-destructive font-semibold",
                    k.lossAvg > 0.05 && k.lossAvg <= 0.1 && "text-warning-foreground font-semibold",
                  )}>
                    {(k.lossAvg * 100).toFixed(2)}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Peak Days</p>
            <PeakRow label="Highest Power" peak={k.peakPower} unit="kWh" />
            <PeakRow label="Highest Diesel" peak={k.peakDiesel} unit="L" />
            <PeakRow label="Highest Water" peak={k.peakWater} unit="KL" />
          </div>
        </div>
      </div>
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3 md:p-4 shadow-sm">
      <h3 className="text-sm font-semibold mb-2">{title}</h3>
      {children}
    </div>
  );
}

function SummaryRow({ label, total, avg, muted, decimals }: { label: string; total: number; avg: number; muted?: boolean; decimals?: number }) {
  const fmt = (n: number) =>
    decimals != null
      ? n.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
      : Math.round(n).toLocaleString();
  return (
    <tr className={cn("border-b border-border/50 last:border-0", muted && "text-muted-foreground")}>
      <td className="py-1.5 font-sans">{label}</td>
      <td className="text-right py-1.5">{fmt(total)}</td>
      <td className="text-right py-1.5">{fmt(avg)}</td>
    </tr>
  );
}

function PeakRow({ label, peak, unit }: { label: string; peak: { day: number; value: number } | null; unit: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm font-mono font-semibold">
        {peak ? `Day ${peak.day} — ${Math.round(peak.value).toLocaleString()} ${unit}` : "—"}
      </span>
    </div>
  );
}

