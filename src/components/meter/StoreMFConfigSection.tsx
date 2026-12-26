import { useState, useEffect } from "react";
import { Plus, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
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
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface StoreMFRow {
  id?: string;
  meter_master_id?: string;
  reading_parameter_index: number;
  store_id: string | null; // null = All Locations
  store_name?: string;
  multiplication_factor: number;
  start_date: string;
  end_date: string;
  status: string;
  isNew?: boolean;
}

interface StoreMFConfigSectionProps {
  meterId: string | null; // null when creating new meter
  readingParameters: string[];
  rows: StoreMFRow[];
  onRowsChange: (rows: StoreMFRow[]) => void;
}

export function StoreMFConfigSection({
  meterId,
  readingParameters,
  rows,
  onRowsChange,
}: StoreMFConfigSectionProps) {
  const [stores, setStores] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    supabase
      .from("stores")
      .select("id, name")
      .eq("status", "active")
      .order("name")
      .then(({ data }) => setStores(data || []));
  }, []);

  const addRow = () => {
    onRowsChange([
      ...rows,
      {
        reading_parameter_index: 0,
        store_id: null,
        multiplication_factor: 1,
        start_date: format(new Date(), "yyyy-MM-dd"),
        end_date: "",
        status: "active",
        isNew: true,
      },
    ]);
  };

  const updateRow = (index: number, field: string, value: any) => {
    const updated = [...rows];
    (updated[index] as any)[field] = value;
    onRowsChange(updated);
  };

  const removeRow = (index: number) => {
    onRowsChange(rows.filter((_, i) => i !== index));
  };

  const getStoreName = (storeId: string | null) => {
    if (!storeId) return "All Locations";
    return stores.find((s) => s.id === storeId)?.name || "Unknown";
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">Location-wise MF Configuration</Label>
        <Badge variant="outline" className="text-xs">
          {rows.length} {rows.length === 1 ? "entry" : "entries"}
        </Badge>
      </div>

      <div className="max-h-[300px] overflow-y-auto overflow-x-auto border rounded-md">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-[140px]">Location</TableHead>
              {readingParameters.length > 1 && (
                <TableHead className="min-w-[120px]">Parameter</TableHead>
              )}
              <TableHead className="min-w-[100px]">MF</TableHead>
              <TableHead className="min-w-[130px]">Start Date</TableHead>
              <TableHead className="min-w-[130px]">End Date</TableHead>
              <TableHead className="min-w-[80px]">Status</TableHead>
              <TableHead className="w-12"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={readingParameters.length > 1 ? 7 : 6}
                  className="text-center text-muted-foreground py-6"
                >
                  No location-wise MF configured. Click "+ Add Row" to start.
                </TableCell>
              </TableRow>
            )}
            {rows.map((row, idx) => (
              <TableRow key={idx}>
                <TableCell>
                  <Select
                    value={row.store_id || "__all__"}
                    onValueChange={(v) =>
                      updateRow(idx, "store_id", v === "__all__" ? null : v)
                    }
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__all__">All Locations</SelectItem>
                      {stores.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                {readingParameters.length > 1 && (
                  <TableCell>
                    <Select
                      value={String(row.reading_parameter_index)}
                      onValueChange={(v) =>
                        updateRow(idx, "reading_parameter_index", parseInt(v))
                      }
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {readingParameters.map((p, i) => (
                          <SelectItem key={i} value={String(i)}>
                            {p}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                )}
                <TableCell>
                  <Input
                    type="number"
                    step="any"
                    min="0.001"
                    className="h-8 w-20 text-xs"
                    value={row.multiplication_factor}
                    onChange={(e) =>
                      updateRow(
                        idx,
                        "multiplication_factor",
                        parseFloat(e.target.value) || 1
                      )
                    }
                  />
                </TableCell>
                <TableCell>
                  <Input
                    type="date"
                    className="h-8 text-xs"
                    value={row.start_date}
                    onChange={(e) => updateRow(idx, "start_date", e.target.value)}
                  />
                </TableCell>
                <TableCell>
                  <Input
                    type="date"
                    className="h-8 text-xs"
                    value={row.end_date}
                    onChange={(e) => updateRow(idx, "end_date", e.target.value)}
                  />
                </TableCell>
                <TableCell>
                  <Switch
                    checked={row.status === "active"}
                    onCheckedChange={(checked) =>
                      updateRow(idx, "status", checked ? "active" : "inactive")
                    }
                  />
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => removeRow(idx)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-full sm:w-auto gap-1"
        onClick={addRow}
      >
        <Plus className="h-3.5 w-3.5" />
        Add Row
      </Button>
    </div>
  );
}
