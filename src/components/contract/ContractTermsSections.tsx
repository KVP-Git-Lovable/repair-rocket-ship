import { useId, type ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import CollapsibleSection from "@/components/contract/CollapsibleSection";
import {
  BILLING_FREQUENCIES, PENALTY_BASES, PENALTY_TYPES, PM_FREQUENCIES, PM_TASK_TYPES, PRICING_MODELS,
  PRIORITIES, SERVICE_TYPES, getPmProgram, normalizeFrequency, pmProgramPatch, pmTaskLabel,
  type PmTask, type PrioritySla,
} from "@/lib/contractTerms";

interface SectionProps {
  /** A template, a new contract form or a saved contract. */
  value: any;
  onChange: (patch: Record<string, any>) => void;
  readOnly?: boolean;
  defaultOpen?: boolean;
}

const GRID = "grid grid-cols-1 sm:grid-cols-2 gap-3";
const isSet = (v: unknown) => v !== null && v !== undefined && v !== "";

function ReadValue({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-sm text-foreground whitespace-pre-wrap">{isSet(children) ? children : "Not specified"}</div>
    </div>
  );
}

function NumberField({ label, value, onChange, readOnly, placeholder }: {
  label: string; value: number | null | undefined; onChange: (v: number | null) => void; readOnly?: boolean; placeholder?: string;
}) {
  const id = useId();
  if (readOnly) return <ReadValue label={label}>{isSet(value) ? Number(value).toLocaleString() : null}</ReadValue>;
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="text-xs">{label}</Label>
      <Input id={id} type="number" min={0} step="any" value={value ?? ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))} />
    </div>
  );
}

function TextField({ label, value, onChange, readOnly, placeholder, rows }: {
  label: string; value: string | null | undefined; onChange: (v: string) => void; readOnly?: boolean; placeholder?: string; rows?: number;
}) {
  const id = useId();
  if (readOnly) return <ReadValue label={label}>{value}</ReadValue>;
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="text-xs">{label}</Label>
      {rows
        ? <Textarea id={id} rows={rows} value={value || ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
        : <Input id={id} value={value || ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />}
    </div>
  );
}

function SelectField({ label, value, options, onChange, readOnly }: {
  label: string; value: string | null | undefined; options: string[]; onChange: (v: string | null) => void; readOnly?: boolean;
}) {
  const id = useId();
  if (readOnly) return <ReadValue label={label}>{value}</ReadValue>;
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="text-xs">{label}</Label>
      <Select value={value || "none"} onValueChange={(v) => onChange(v === "none" ? null : v)}>
        <SelectTrigger id={id}><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="none">— Not specified —</SelectItem>
          {options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

function ToggleField({ label, value, onChange, readOnly, yes = "Included", no = "Not included" }: {
  label: string; value: boolean | null | undefined; onChange: (v: boolean) => void; readOnly?: boolean; yes?: string; no?: string;
}) {
  const id = useId();
  if (readOnly) return <ReadValue label={label}>{value === true ? yes : value === false ? no : null}</ReadValue>;
  return (
    <div className="flex items-center gap-2">
      <Switch id={id} checked={!!value} onCheckedChange={onChange} />
      <Label htmlFor={id} className="text-xs">{label}</Label>
    </div>
  );
}

export function RenewalSection({ value, onChange, readOnly, defaultOpen }: SectionProps) {
  const summary = value.auto_renew
    ? `Auto renews${value.renewal_notice_days ? ` · ${value.renewal_notice_days} days notice` : ""}`
    : "No auto renewal";
  return (
    <CollapsibleSection title="Contract Period & Renewal" summary={summary} defaultOpen={defaultOpen}>
      <div className={GRID}>
        <ToggleField label="Auto Renew" value={!!value.auto_renew} onChange={(v) => onChange({ auto_renew: v })} readOnly={readOnly} yes="Yes" no="No" />
        <NumberField label="Renewal Notice Period (days)" value={value.renewal_notice_days} onChange={(v) => onChange({ renewal_notice_days: v })} readOnly={readOnly} placeholder="e.g. 30" />
      </div>
    </CollapsibleSection>
  );
}

export function ScopeSection({ value, onChange, readOnly, defaultOpen }: SectionProps) {
  const selected: string[] = value.service_types || [];
  return (
    <CollapsibleSection title="Scope & Service Types" summary={selected.join(", ") || "No service types"} defaultOpen={defaultOpen}>
      {readOnly ? (
        <div className="flex flex-wrap gap-2">
          {selected.length === 0 && <span className="text-sm text-muted-foreground">No service types selected.</span>}
          {selected.map((s) => <span key={s} className="text-xs bg-muted text-foreground px-2 py-1 rounded-full">{s}</span>)}
        </div>
      ) : (
        <div className={GRID}>
          {SERVICE_TYPES.map((s) => (
            <label key={s} className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox checked={selected.includes(s)} onCheckedChange={(c) => onChange({ service_types: c ? [...selected, s] : selected.filter((x) => x !== s) })} />
              {s}
            </label>
          ))}
        </div>
      )}
      <div className={GRID}>
        <TextField label="Inclusions" rows={3} value={value.inclusions} onChange={(v) => onChange({ inclusions: v })} readOnly={readOnly} placeholder="PM visits, breakdown support, labour..." />
        <TextField label="Exclusions" rows={3} value={value.exclusions} onChange={(v) => onChange({ exclusions: v })} readOnly={readOnly} placeholder="Civil work, vandalism, acts of God..." />
      </div>
    </CollapsibleSection>
  );
}

export function CoverageSection({ value, onChange, readOnly, defaultOpen, children }: SectionProps & { children?: ReactNode }) {
  const included = [
    value.labour_included && "Labour",
    value.travel_included && "Travel",
    value.spares_included && "Spares",
    value.consumables_included && "Consumables",
  ].filter(Boolean);
  const block = "rounded-lg bg-muted/50 p-3 space-y-3";
  return (
    <CollapsibleSection title="Coverage & Entitlements" summary={included.length ? `${included.join(", ")} included` : "Nothing marked as included"} defaultOpen={defaultOpen}>
      <div className={block}>
        <ToggleField label="Labour Included" value={value.labour_included} onChange={(v) => onChange({ labour_included: v })} readOnly={readOnly} />
        <div className={GRID}>
          <NumberField label="Labour Rate per Hour (₹)" value={value.labour_rate_per_hour} onChange={(v) => onChange({ labour_rate_per_hour: v })} readOnly={readOnly} />
          <NumberField label="Labour Hours Included per Year" value={value.labour_hours_included} onChange={(v) => onChange({ labour_hours_included: v })} readOnly={readOnly} placeholder="Blank = unlimited" />
        </div>
      </div>
      <div className={block}>
        <ToggleField label="Travel Included" value={value.travel_included} onChange={(v) => onChange({ travel_included: v })} readOnly={readOnly} />
        <div className={GRID}>
          <NumberField label="Travel Coverage Radius (km)" value={value.travel_radius_km} onChange={(v) => onChange({ travel_radius_km: v })} readOnly={readOnly} />
          <NumberField label="Rate per km beyond Radius (₹)" value={value.travel_rate_per_km} onChange={(v) => onChange({ travel_rate_per_km: v })} readOnly={readOnly} />
        </div>
      </div>
      <div className={block}>
        <ToggleField label="Spares Included" value={value.spares_included} onChange={(v) => onChange({ spares_included: v })} readOnly={readOnly} />
        {value.spares_included && (
          <>
            <div className={GRID}>
              <NumberField label="Spares Coverage (%)" value={value.spares_coverage_percent} onChange={(v) => onChange({ spares_coverage_percent: v })} readOnly={readOnly} placeholder="e.g. 100" />
              <NumberField label="Max Spares Value (₹/Year)" value={value.spares_max_value} onChange={(v) => onChange({ spares_max_value: v })} readOnly={readOnly} />
            </div>
            <TextField label="Spares Coverage Details" rows={2} value={value.spares_coverage_details} onChange={(v) => onChange({ spares_coverage_details: v })} readOnly={readOnly} />
            <TextField label="Excluded Spare Items" rows={2} value={value.spares_excluded_items} onChange={(v) => onChange({ spares_excluded_items: v })} readOnly={readOnly} />
          </>
        )}
        {children}
      </div>
      <div className={block}>
        <ToggleField label="Consumables Included" value={value.consumables_included} onChange={(v) => onChange({ consumables_included: v })} readOnly={readOnly} />
        {value.consumables_included && (
          <div className={GRID}>
            <NumberField label="Annual Consumables Limit (₹)" value={value.consumables_limit} onChange={(v) => onChange({ consumables_limit: v })} readOnly={readOnly} />
            <TextField label="Consumables List" value={value.consumables_list} onChange={(v) => onChange({ consumables_list: v })} readOnly={readOnly} placeholder="Filters, belts, lubricants..." />
          </div>
        )}
      </div>
      <div className={GRID}>
        <NumberField label="Max Breakdowns per Year" value={value.max_breakdowns_per_year || null} onChange={(v) => onChange({ max_breakdowns_per_year: v })} readOnly={readOnly} placeholder="Blank = unlimited" />
      </div>
    </CollapsibleSection>
  );
}

export function PenaltySection({ value, onChange, readOnly, defaultOpen }: SectionProps) {
  const summary = value.penalty_applicable ? value.penalty_type || "Applicable" : value.penalty_clause ? "Terms noted" : "Not applicable";
  return (
    <CollapsibleSection title="Penalty Clause" summary={summary} defaultOpen={defaultOpen}>
      <ToggleField label="Penalty Applicable" value={value.penalty_applicable} onChange={(v) => onChange({ penalty_applicable: v })} readOnly={readOnly} yes="Yes" no="No" />
      {value.penalty_applicable && (
        <div className={GRID}>
          <SelectField label="Penalty Type" value={value.penalty_type} options={PENALTY_TYPES} onChange={(v) => onChange({ penalty_type: v })} readOnly={readOnly} />
          <SelectField label="Calculation Basis" value={value.penalty_calculation_basis} options={PENALTY_BASES} onChange={(v) => onChange({ penalty_calculation_basis: v })} readOnly={readOnly} />
          <NumberField label="Penalty Rate (%)" value={value.penalty_rate_percent} onChange={(v) => onChange({ penalty_rate_percent: v })} readOnly={readOnly} />
          <NumberField label="Maximum Penalty Cap (%)" value={value.penalty_max_percent} onChange={(v) => onChange({ penalty_max_percent: v })} readOnly={readOnly} />
          <NumberField label="Grace Period (days)" value={value.penalty_grace_period_days} onChange={(v) => onChange({ penalty_grace_period_days: v })} readOnly={readOnly} />
        </div>
      )}
      <TextField label="Penalty Terms & Notes" rows={2} value={value.penalty_clause} onChange={(v) => onChange({ penalty_clause: v })} readOnly={readOnly} placeholder="e.g. 1% deduction per hour of SLA breach" />
    </CollapsibleSection>
  );
}

const SUPPORT_HOURS = {
  business: "Business Hours (9 AM - 6 PM, Mon-Sat)",
  allDay: "24×7",
  custom: "Custom",
};

export function SlaSection({ value, onChange, readOnly, defaultOpen, showStandardHours = true }: SectionProps & { showStandardHours?: boolean }) {
  const id = useId();
  const hours: string = value.working_hours ?? "9 AM - 6 PM";
  const days: string = value.working_days ?? "Mon-Sat";
  const preset = hours === "9 AM - 6 PM" && days === "Mon-Sat" ? "business" : hours === "24x7" && days === "All Days" ? "allDay" : "custom";
  const matrix: PrioritySla = value.priority_sla || {};
  const summary = [
    `Response ${value.sla_response_hours || 4}h · Resolution ${value.sla_resolution_hours || 24}h`,
    isSet(value.target_uptime_percent) && `${value.target_uptime_percent}% uptime`,
  ].filter(Boolean).join(" · ");

  const setPreset = (p: string) => {
    if (p === "business") onChange({ working_hours: "9 AM - 6 PM", working_days: "Mon-Sat" });
    else if (p === "allDay") onChange({ working_hours: "24x7", working_days: "All Days" });
    else onChange({ working_hours: "" });
  };
  const setTarget = (key: keyof PrioritySla, field: "response_mins" | "resolution_hrs", raw: string) =>
    onChange({ priority_sla: { ...matrix, [key]: { ...matrix[key], [field]: raw === "" ? null : Number(raw) } } });

  return (
    <CollapsibleSection title="SLA & Uptime" summary={summary} defaultOpen={defaultOpen}>
      {showStandardHours && (
        <div className={GRID}>
          <NumberField label="SLA Response (hours)" value={value.sla_response_hours} onChange={(v) => onChange({ sla_response_hours: v })} readOnly={readOnly} />
          <NumberField label="SLA Resolution (hours)" value={value.sla_resolution_hours} onChange={(v) => onChange({ sla_resolution_hours: v })} readOnly={readOnly} />
        </div>
      )}
      {readOnly ? (
        <div className={GRID}>
          <ReadValue label="Support Hours">{hours}</ReadValue>
          <ReadValue label="Working Days">{days}</ReadValue>
        </div>
      ) : (
        <div className={GRID}>
          <div className="space-y-1">
            <Label htmlFor={id} className="text-xs">Support Hours</Label>
            <Select value={preset} onValueChange={setPreset}>
              <SelectTrigger id={id}><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(SUPPORT_HOURS).map(([k, label]) => <SelectItem key={k} value={k}>{label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {preset === "custom" && (
            <>
              <TextField label="Working Hours" value={hours} onChange={(v) => onChange({ working_hours: v })} placeholder="e.g. 8 AM - 8 PM" />
              <TextField label="Working Days" value={days} onChange={(v) => onChange({ working_days: v })} placeholder="e.g. Mon-Fri" />
            </>
          )}
        </div>
      )}

      <div>
        <div className="text-xs font-semibold text-foreground mb-2">Priority-Based SLA</div>
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] gap-2 items-center text-sm">
          <span className="text-xs text-muted-foreground">Priority</span>
          <span className="text-xs text-muted-foreground">Response (mins)</span>
          <span className="text-xs text-muted-foreground">Resolution (hrs)</span>
          {PRIORITIES.map((p) => (
            <div key={p.key} className="contents">
              <span className="text-xs font-medium text-foreground">{p.label}</span>
              {(["response_mins", "resolution_hrs"] as const).map((field) =>
                readOnly ? (
                  <span key={field}>{matrix[p.key]?.[field] ?? "—"}</span>
                ) : (
                  <Input key={field} type="number" min={0} step="any" className="h-8 text-xs" aria-label={`${p.label} ${field === "response_mins" ? "response minutes" : "resolution hours"}`} value={matrix[p.key]?.[field] ?? ""} onChange={(e) => setTarget(p.key, field, e.target.value)} />
                ),
              )}
            </div>
          ))}
        </div>
      </div>

      <ToggleField label="SLA Penalties Apply" value={value.sla_penalties_apply} onChange={(v) => onChange({ sla_penalties_apply: v })} readOnly={readOnly} yes="Yes" no="No" />
      {value.sla_penalties_apply && (
        <TextField label="SLA Penalty Details" rows={2} value={value.sla_penalty_details} onChange={(v) => onChange({ sla_penalty_details: v })} readOnly={readOnly} />
      )}
      <div className={GRID}>
        <NumberField label="Target Uptime (%)" value={value.target_uptime_percent} onChange={(v) => onChange({ target_uptime_percent: v })} readOnly={readOnly} placeholder="e.g. 98.5" />
      </div>
    </CollapsibleSection>
  );
}

export function PmProgramSection({ value, onChange, readOnly, defaultOpen }: SectionProps) {
  const program = getPmProgram(value);
  const update = (next: PmTask[]) => onChange(pmProgramPatch(next));
  const setRow = (i: number, patch: Partial<PmTask>) => update(program.map((t, j) => (j === i ? { ...t, ...patch } : t)));
  const visits = value.pm_visits_per_year ?? pmProgramPatch(program).pm_visits_per_year;

  return (
    <CollapsibleSection title="Preventive Maintenance Program" summary={program.map(pmTaskLabel).join(", ")} defaultOpen={defaultOpen}>
      {program.map((task, i) =>
        readOnly ? (
          <div key={i} className="grid grid-cols-2 gap-3 p-2 border rounded text-sm">
            <span>{task.task_type}</span>
            <span className="text-muted-foreground">{task.frequency}</span>
          </div>
        ) : (
          <div key={i} className="flex items-center gap-2">
            <Select value={normalizeFrequency(task.frequency)} onValueChange={(v) => setRow(i, { frequency: v })}>
              <SelectTrigger className="flex-1" aria-label={`PM task ${i + 1} frequency`}><SelectValue /></SelectTrigger>
              <SelectContent>{PM_FREQUENCIES.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={task.task_type} onValueChange={(v) => setRow(i, { task_type: v })}>
              <SelectTrigger className="flex-[2]" aria-label={`PM task ${i + 1} type`}><SelectValue /></SelectTrigger>
              <SelectContent>{PM_TASK_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
            </Select>
            <Button type="button" variant="ghost" size="sm" className="text-destructive hover:text-destructive" aria-label={`Remove PM task ${i + 1}`} disabled={program.length === 1} onClick={() => update(program.filter((_, j) => j !== i))}>
              <Trash2 size={14} />
            </Button>
          </div>
        ),
      )}
      {!readOnly && (
        <Button type="button" variant="outline" size="sm" className="gap-1" onClick={() => update([...program, { frequency: "Annual", task_type: "Routine Inspection" }])}>
          <Plus size={12} /> Add PM Task
        </Button>
      )}
      <div className={GRID}>
        <NumberField label="PM Visits per Year" value={visits} onChange={(v) => onChange({ pm_visits_per_year: v })} readOnly={readOnly} />
      </div>
    </CollapsibleSection>
  );
}

export function CommercialSection({ value, onChange, readOnly, defaultOpen, showBillingFrequency }: SectionProps & { showBillingFrequency?: boolean }) {
  const billing = normalizeFrequency(value.billing_frequency || "Quarterly");
  return (
    <CollapsibleSection title="Commercial Terms" summary={[value.pricing_model, `${billing} billing`].filter(Boolean).join(" · ")} defaultOpen={defaultOpen}>
      <div className={GRID}>
        <SelectField label="Pricing Model" value={value.pricing_model} options={PRICING_MODELS} onChange={(v) => onChange({ pricing_model: v })} readOnly={readOnly} />
        {showBillingFrequency && (
          <SelectField label="Billing Frequency" value={billing} options={BILLING_FREQUENCIES} onChange={(v) => onChange({ billing_frequency: v || "Quarterly" })} readOnly={readOnly} />
        )}
        <NumberField label="Visit Charge (₹)" value={value.visit_charge} onChange={(v) => onChange({ visit_charge: v })} readOnly={readOnly} />
        <NumberField label="After-Hours Multiplier" value={value.after_hours_multiplier} onChange={(v) => onChange({ after_hours_multiplier: v })} readOnly={readOnly} placeholder="e.g. 1.5" />
        <NumberField label="Annual Escalation (%)" value={value.annual_escalation_percent} onChange={(v) => onChange({ annual_escalation_percent: v })} readOnly={readOnly} />
        <NumberField label="Payment Terms (days)" value={value.payment_terms_days} onChange={(v) => onChange({ payment_terms_days: v })} readOnly={readOnly} placeholder="e.g. 30" />
      </div>
    </CollapsibleSection>
  );
}
