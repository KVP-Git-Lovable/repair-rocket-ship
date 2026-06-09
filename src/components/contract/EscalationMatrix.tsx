import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type EscalationLevel = {
  level: number;
  name: string;
  phone: string;
  email: string;
};

interface Props {
  value: EscalationLevel[];
  onChange: (levels: EscalationLevel[]) => void;
  readOnly?: boolean;
}

export default function EscalationMatrix({ value, onChange, readOnly = false }: Props) {
  const levels = Array.isArray(value) ? value : [];

  const update = (idx: number, field: keyof EscalationLevel, v: string) => {
    const next = levels.map((l, i) => (i === idx ? { ...l, [field]: v } : l));
    onChange(next);
  };

  const add = () => {
    const nextLevel = (levels[levels.length - 1]?.level || 0) + 1;
    onChange([...levels, { level: nextLevel, name: "", phone: "", email: "" }]);
  };

  const remove = (idx: number) => {
    onChange(levels.filter((_, i) => i !== idx).map((l, i) => ({ ...l, level: i + 1 })));
  };

  if (readOnly) {
    if (levels.length === 0) return <p className="text-xs text-muted-foreground">No escalation matrix defined.</p>;
    return (
      <div className="space-y-2">
        {levels.map((l) => (
          <div key={l.level} className="grid grid-cols-4 gap-2 text-xs p-2 border rounded">
            <div className="font-medium">L{l.level}</div>
            <div>{l.name || "—"}</div>
            <div>{l.phone || "—"}</div>
            <div className="truncate">{l.email || "—"}</div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {levels.map((l, idx) => (
        <div key={idx} className="p-3 border rounded-lg space-y-2 bg-muted/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Level {l.level}</span>
            <Button type="button" variant="ghost" size="sm" onClick={() => remove(idx)} className="h-7 text-destructive hover:text-destructive">
              <Trash2 size={12} />
            </Button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <Label className="text-xs">Contact Name</Label>
              <Input value={l.name} onChange={(e) => update(idx, "name", e.target.value)} placeholder="Name" />
            </div>
            <div>
              <Label className="text-xs">Phone</Label>
              <Input value={l.phone} onChange={(e) => update(idx, "phone", e.target.value)} placeholder="Phone" />
            </div>
            <div>
              <Label className="text-xs">Email</Label>
              <Input type="email" value={l.email} onChange={(e) => update(idx, "email", e.target.value)} placeholder="Email" />
            </div>
          </div>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={add} className="gap-1">
        <Plus size={12} /> Add Level {(levels[levels.length - 1]?.level || 0) + 1}
      </Button>
    </div>
  );
}
