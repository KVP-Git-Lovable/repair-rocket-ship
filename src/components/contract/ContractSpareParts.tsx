import { useState } from "react";
import { Plus, Trash2, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Props {
  contractId: string;
  readOnly?: boolean;
}

export default function ContractSpareParts({ contractId, readOnly }: Props) {
  const queryClient = useQueryClient();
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

  const { data: linkedParts = [], isLoading } = useQuery({
    queryKey: ["contract-spare-parts", contractId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contract_spare_parts")
        .select("*, spare_parts:spare_part_id(id, name, sku, category, unit_price)")
        .eq("contract_id", contractId)
        .order("created_at");
      if (error) throw error;
      return data;
    },
    enabled: !!contractId,
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("contract_spare_parts").insert({
        contract_id: contractId,
        spare_part_id: addingPartId,
        coverage_status: addingStatus,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contract-spare-parts", contractId] });
      setAddingPartId("");
      toast.success("Spare part linked");
    },
    onError: (e) => toast.error(e.message),
  });

  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("contract_spare_parts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contract-spare-parts", contractId] });
      toast.success("Spare part removed");
    },
    onError: (e) => toast.error(e.message),
  });

  const toggleStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("contract_spare_parts").update({ coverage_status: status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contract-spare-parts", contractId] });
    },
    onError: (e) => toast.error(e.message),
  });

  const alreadyLinked = new Set(linkedParts.map((lp: any) => lp.spare_part_id));
  const availableParts = spareParts.filter((sp: any) => !alreadyLinked.has(sp.id));

  const covered = linkedParts.filter((lp: any) => lp.coverage_status === "Covered");
  const notCovered = linkedParts.filter((lp: any) => lp.coverage_status !== "Covered");

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-xs font-semibold">Linked Spare Parts ({linkedParts.length})</Label>
      </div>

      {!readOnly && (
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
          <Button size="sm" className="h-8 gap-1 text-xs" onClick={() => addMutation.mutate()} disabled={!addingPartId || addMutation.isPending}>
            <Plus size={12} /> Add
          </Button>
        </div>
      )}

      {linkedParts.length === 0 ? (
        <p className="text-xs text-muted-foreground py-2">No spare parts linked to this contract yet.</p>
      ) : (
        <div className="space-y-2">
          {covered.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-[hsl(var(--success))] mb-1"><CheckCircle2 size={12} /> Covered ({covered.length})</div>
              <div className="divide-y rounded-lg border bg-[hsl(var(--success))]/5">
                {covered.map((lp: any) => {
                  const sp = lp.spare_parts;
                  return (
                    <div key={lp.id} className="flex items-center gap-3 px-3 py-2 text-xs">
                      <div className="flex-1 min-w-0">
                        <span className="font-medium text-foreground">{sp?.name || "Unknown"}</span>
                        {sp?.sku && <span className="text-muted-foreground ml-2">({sp.sku})</span>}
                        <span className="text-muted-foreground ml-2">{sp?.category}</span>
                        {sp?.unit_price > 0 && <span className="text-muted-foreground ml-2">₹{Number(sp.unit_price).toLocaleString()}</span>}
                      </div>
                      {!readOnly && (
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="sm" className="h-6 text-[10px] px-2" onClick={() => toggleStatus.mutate({ id: lp.id, status: "Not Covered" })}>Mark Not Covered</Button>
                          <Button variant="ghost" size="sm" className="h-6 px-1 text-destructive hover:text-destructive" onClick={() => removeMutation.mutate(lp.id)}><Trash2 size={12} /></Button>
                        </div>
                      )}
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
                {notCovered.map((lp: any) => {
                  const sp = lp.spare_parts;
                  return (
                    <div key={lp.id} className="flex items-center gap-3 px-3 py-2 text-xs">
                      <div className="flex-1 min-w-0">
                        <span className="font-medium text-foreground">{sp?.name || "Unknown"}</span>
                        {sp?.sku && <span className="text-muted-foreground ml-2">({sp.sku})</span>}
                        <span className="text-muted-foreground ml-2">{sp?.category}</span>
                      </div>
                      {!readOnly && (
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="sm" className="h-6 text-[10px] px-2" onClick={() => toggleStatus.mutate({ id: lp.id, status: "Covered" })}>Mark Covered</Button>
                          <Button variant="ghost" size="sm" className="h-6 px-1 text-destructive hover:text-destructive" onClick={() => removeMutation.mutate(lp.id)}><Trash2 size={12} /></Button>
                        </div>
                      )}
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
