import { useState } from "react";
import { Plus, Trash2, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface LocalSparePart {
  spare_part_id: string;
  coverage_status: string;
  name: string;
  sku: string | null;
  category: string;
}

interface Props {
  value: LocalSparePart[];
  onChange: (parts: LocalSparePart[]) => void;
}

export default function SparePartsPickerLocal({ value, onChange }: Props) {
  const [addingPartId, setAddingPartId] = useState("");
  const [addingStatus, setAddingStatus] = useState("Covered");

  const { data: spareParts = [] } = useQuery({
    queryKey: ["spare-parts-master"],
    queryFn: async () => {
      const { data, error } = await supabase.from("spare_parts").select("id, name, sku, category, unit_price").order("name");
      if (error) throw error;
      return data;
    },
  });

  const alreadyLinked = new Set(value.map(p => p.spare_part_id));
  const availableParts = spareParts.filter((sp: any) => !alreadyLinked.has(sp.id));

  const addPart = () => {
    const sp = spareParts.find((s: any) => s.id === addingPartId);
    if (!sp) return;
    onChange([...value, {
      spare_part_id: sp.id,
      coverage_status: addingStatus,
      name: sp.name,
      sku: sp.sku,
      category: sp.category,
    }]);
    setAddingPartId("");
  };

  const removePart = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  const toggleStatus = (index: number, status: string) => {
    const updated = [...value];
    updated[index] = { ...updated[index], coverage_status: status };
    onChange(updated);
  };

  const covered = value.filter(p => p.coverage_status === "Covered");
  const notCovered = value.filter(p => p.coverage_status !== "Covered");

  return (
    <div className="space-y-3">
      <Label className="text-xs font-semibold">Linked Spare Parts ({value.length})</Label>

      <div className="flex items-center gap-2">
        <Select value={addingPartId} onValueChange={setAddingPartId}>
          <SelectTrigger className="h-8 text-xs flex-1"><SelectValue placeholder="Select spare part to add" /></SelectTrigger>
          <SelectContent>
            {availableParts.map((sp: any) => (
              <SelectItem key={sp.id} value={sp.id}>{sp.name} {sp.sku ? `(${sp.sku})` : ""} — {sp.category}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={addingStatus} onValueChange={setAddingStatus}>
          <SelectTrigger className="h-8 text-xs w-[130px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="Covered">Covered</SelectItem>
            <SelectItem value="Not Covered">Not Covered</SelectItem>
          </SelectContent>
        </Select>
        <Button size="sm" className="h-8 gap-1 text-xs" onClick={addPart} disabled={!addingPartId}>
          <Plus size={12} /> Add
        </Button>
      </div>

      {value.length === 0 ? (
        <p className="text-xs text-muted-foreground py-2">No spare parts linked yet.</p>
      ) : (
        <div className="space-y-2">
          {covered.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-[hsl(var(--success))] mb-1"><CheckCircle2 size={12} /> Covered ({covered.length})</div>
              <div className="divide-y rounded-lg border bg-[hsl(var(--success))]/5">
                {covered.map((p) => {
                  const idx = value.indexOf(p);
                  return (
                    <div key={p.spare_part_id} className="flex items-center gap-3 px-3 py-2 text-xs">
                      <div className="flex-1 min-w-0">
                        <span className="font-medium text-foreground">{p.name}</span>
                        {p.sku && <span className="text-muted-foreground ml-2">({p.sku})</span>}
                        <span className="text-muted-foreground ml-2">{p.category}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="sm" className="h-6 text-[10px] px-2" onClick={() => toggleStatus(idx, "Not Covered")}>Mark Not Covered</Button>
                        <Button variant="ghost" size="sm" className="h-6 px-1 text-destructive hover:text-destructive" onClick={() => removePart(idx)}><Trash2 size={12} /></Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {notCovered.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-destructive mb-1"><XCircle size={12} /> Not Covered ({notCovered.length})</div>
              <div className="divide-y rounded-lg border bg-destructive/5">
                {notCovered.map((p) => {
                  const idx = value.indexOf(p);
                  return (
                    <div key={p.spare_part_id} className="flex items-center gap-3 px-3 py-2 text-xs">
                      <div className="flex-1 min-w-0">
                        <span className="font-medium text-foreground">{p.name}</span>
                        {p.sku && <span className="text-muted-foreground ml-2">({p.sku})</span>}
                        <span className="text-muted-foreground ml-2">{p.category}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="sm" className="h-6 text-[10px] px-2" onClick={() => toggleStatus(idx, "Covered")}>Mark Covered</Button>
                        <Button variant="ghost" size="sm" className="h-6 px-1 text-destructive hover:text-destructive" onClick={() => removePart(idx)}><Trash2 size={12} /></Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
