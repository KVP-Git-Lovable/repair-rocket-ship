import { useRef } from "react";
import { Upload, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

type BulkUploadReadingsProps = {
  meterMasters: { id: string; name: string }[];
  onUploadComplete: () => void;
};

const CSV_HEADERS = "store,type,kwh_opening,kvah_opening,kwh_closing,kvah_closing,units,power_factor,date";

export function BulkUploadReadings({ meterMasters, onUploadComplete }: BulkUploadReadingsProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const downloadTemplate = () => {
    const blob = new Blob([CSV_HEADERS + "\n"], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "meter_readings_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const parseCsv = (text: string) => {
    const lines = text.trim().split("\n");
    if (lines.length < 2) return [];

    const headers = lines[0].split(",").map(h => h.trim().toLowerCase());
    const rows: Record<string, string>[] = [];

    for (let i = 1; i < lines.length; i++) {
      const vals = lines[i].split(",").map(v => v.trim());
      if (vals.length < 2 || vals.every(v => !v)) continue;
      const row: Record<string, string> = {};
      headers.forEach((h, idx) => { row[h] = vals[idx] || ""; });
      rows.push(row);
    }
    return rows;
  };

  const resolveMeterMasterId = (typeName: string): string => {
    const lower = typeName.toLowerCase().trim();
    // Try exact match first, then partial/contains match
    const exact = meterMasters.find(m => m.name.toLowerCase() === lower);
    if (exact) return exact.id;
    const partial = meterMasters.find(m => 
      m.name.toLowerCase().includes(lower) || lower.includes(m.name.toLowerCase())
    );
    if (partial) return partial.id;
    // Return empty string instead of falling back to first meter (which causes wrong mapping)
    return "";
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const text = await file.text();
    const rows = parseCsv(text);

    if (rows.length === 0) {
      toast({ title: "No data found in file" });
      if (fileRef.current) fileRef.current.value = "";
      return;
    }

    let inserted = 0;

    for (const row of rows) {
      try {
        const store = row["store"] || "";
        const type = row["type"] || "";
        const kwhOpen = parseFloat(row["kwh_opening"]) || 0;
        const kvahOpen = parseFloat(row["kvah_opening"]) || 0;
        const kwhClose = parseFloat(row["kwh_closing"]) || 0;
        const kvahClose = parseFloat(row["kvah_closing"]) || 0;
        const date = row["date"] || new Date().toISOString().slice(0, 10);
        const meterId = resolveMeterMasterId(type);

        if (!store || !meterId) continue;

        const readings: Record<string, number> = {
          KWH_start: kwhOpen,
          KWH_end: kwhClose,
        };

        readings.KVAH_start = kvahOpen;
        readings.KVAH_end = kvahClose;

        const { error } = await supabase.from("utility_readings").insert({
          store,
          meter_master_id: meterId,
          asset_id: null,
          reading_date: date,
          readings,
          created_by: "Bulk Upload",
          last_modified_by: "Bulk Upload",
        });

        if (!error) inserted++;
      } catch {
        // silently skip
      }
    }

    toast({ title: `${inserted} readings uploaded` });
    if (fileRef.current) fileRef.current.value = "";
    onUploadComplete();
  };

  return (
    <div className="flex gap-2">
      <input
        ref={fileRef}
        type="file"
        accept=".csv"
        className="hidden"
        onChange={handleFile}
      />
      <Button variant="outline" size="sm" className="gap-2" onClick={downloadTemplate}>
        <Download className="h-4 w-4" />
        Download Template
      </Button>
      <Button variant="outline" className="gap-2" onClick={() => fileRef.current?.click()}>
        <Upload className="h-4 w-4" />
        Upload Readings
      </Button>
    </div>
  );
}
