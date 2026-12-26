// Shared options and rules for contract templates and service contracts.

export const SERVICE_TYPES = [
  "Preventive Maintenance",
  "Breakdown / Corrective",
  "Remote Support",
  "On-site Support",
  "Installation",
  "Decommissioning",
];
export const PM_FREQUENCIES = ["Monthly", "Bi-Monthly", "Quarterly", "Half-Yearly", "Annual"];
export const PM_TASK_TYPES = ["Preventive Maintenance", "Routine Inspection", "Deep Cleaning", "Calibration"];
export const BILLING_FREQUENCIES = ["Monthly", "Quarterly", "Half-Yearly", "Annual", "One-Time", "On Completion"];
export const PENALTY_TYPES = ["Fixed Amount", "Percentage of Contract Value", "SLA-Based Deduction", "Tiered Penalty"];
export const PENALTY_BASES = ["Per Incident", "Monthly", "Quarterly", "Cumulative"];
export const PRICING_MODELS = ["Fixed Fee", "Per Call", "Time & Material", "Hybrid"];
export const PRIORITIES = [
  { key: "p1", label: "P1 – Critical" },
  { key: "p2", label: "P2 – High" },
  { key: "p3", label: "P3 – Medium" },
  { key: "p4", label: "P4 – Low" },
] as const;

export const VISITS_PER_YEAR: Record<string, number> = { Monthly: 12, "Bi-Monthly": 6, Quarterly: 4, "Half-Yearly": 2, Annual: 1 };
export const BILLING_MULTIPLIER: Record<string, number> = { Monthly: 12, Quarterly: 4, "Half-Yearly": 2, Annual: 1, "One-Time": 1, "On Completion": 1 };
const INTERVAL_MONTHS: Record<string, number> = { Monthly: 1, "Bi-Monthly": 2, Quarterly: 3, "Half-Yearly": 6, Annual: 12 };

export type PmTask = { frequency: string; task_type: string };
export type PriorityTarget = { response_mins?: number | null; resolution_hrs?: number | null };
export type PrioritySla = Partial<Record<(typeof PRIORITIES)[number]["key"], PriorityTarget>>;

/** Older templates saved "Yearly"; contracts use "Annual". */
export const normalizeFrequency = (f: string) => (f === "Yearly" ? "Annual" : f);

export function getPmProgram(record: any): PmTask[] {
  if (Array.isArray(record?.pm_program) && record.pm_program.length > 0) return record.pm_program as PmTask[];
  return [{ frequency: normalizeFrequency(record?.pm_frequency || "Quarterly"), task_type: "Preventive Maintenance" }];
}

/** The first task stays the contract's main PM frequency; visits add up across all tasks. */
export function pmProgramPatch(program: PmTask[]) {
  return {
    pm_program: program,
    pm_frequency: program[0]?.frequency || "Quarterly",
    pm_visits_per_year: program.reduce((sum, t) => sum + (VISITS_PER_YEAR[t.frequency] || 0), 0),
  };
}

export const pmTaskLabel = (t: PmTask) =>
  t.task_type === "Preventive Maintenance" ? t.frequency : `${t.frequency} · ${t.task_type}`;

export function proposePMVisits(startDate: string, endDate: string, program: PmTask[]) {
  const end = new Date(endDate);
  const visits: (PmTask & { date: string })[] = [];
  program.forEach((task) => {
    const interval = INTERVAL_MONTHS[task.frequency] || 3;
    const current = new Date(startDate);
    current.setMonth(current.getMonth() + interval);
    while (current <= end) {
      visits.push({ ...task, date: current.toISOString().split("T")[0] });
      current.setMonth(current.getMonth() + interval);
    }
  });
  return visits.sort((a, b) => a.date.localeCompare(b.date));
}

export function buildMilestones(contractId: string, billingFrequency: string, amount: number, startDate: string, endDate: string) {
  const milestone = (n: number, due: string) => ({ contract_id: contractId, milestone_number: n, due_date: due, amount, status: "Pending" });
  if (billingFrequency === "One-Time") return [milestone(1, startDate)];
  if (billingFrequency === "On Completion") return [milestone(1, endDate)];
  const interval = INTERVAL_MONTHS[billingFrequency] || 3;
  const end = new Date(endDate);
  const current = new Date(startDate);
  const records: ReturnType<typeof milestone>[] = [];
  while (current <= end) {
    records.push(milestone(records.length + 1, current.toISOString().split("T")[0]));
    current.setMonth(current.getMonth() + interval);
  }
  return records;
}

/** Starting values for a new template or contract. */
export const newContractTerms = () => ({
  renewal_notice_days: null as number | null,
  service_types: [] as string[],
  labour_included: true as boolean | null,
  labour_rate_per_hour: null as number | null,
  labour_hours_included: null as number | null,
  travel_included: false as boolean | null,
  travel_radius_km: null as number | null,
  travel_rate_per_km: null as number | null,
  spares_coverage_percent: null as number | null,
  spares_excluded_items: null as string | null,
  consumables_limit: null as number | null,
  penalty_applicable: false as boolean | null,
  penalty_type: null as string | null,
  penalty_calculation_basis: null as string | null,
  penalty_rate_percent: null as number | null,
  penalty_max_percent: null as number | null,
  penalty_grace_period_days: null as number | null,
  priority_sla: {} as PrioritySla,
  sla_penalties_apply: false as boolean | null,
  sla_penalty_details: null as string | null,
  target_uptime_percent: null as number | null,
  pm_program: [{ frequency: "Quarterly", task_type: "Preventive Maintenance" }] as PmTask[],
  pricing_model: null as string | null,
  visit_charge: null as number | null,
  after_hours_multiplier: null as number | null,
  annual_escalation_percent: null as number | null,
  payment_terms_days: null as number | null,
});

export type ContractTerms = ReturnType<typeof newContractTerms>;

/** Copies the extended terms from a template or form, keeping zeros and "no" answers. */
export function pickContractTerms(source: any): ContractTerms {
  const result: any = {};
  Object.keys(newContractTerms()).forEach((key) => {
    result[key] = source?.[key] ?? null;
  });
  result.service_types = source?.service_types ?? [];
  result.priority_sla = source?.priority_sla ?? {};
  result.pm_program = getPmProgram(source);
  return result as ContractTerms;
}

/** Everything a new service contract inherits from the chosen template. */
export function contractFieldsFromTemplate(t: any, current: any) {
  const billing = normalizeFrequency(t.billing_frequency || current.billing_frequency);
  const program = getPmProgram(t);
  return {
    ...pickContractTerms(t),
    contract_type: t.contract_type || current.contract_type,
    coverage_type: t.coverage_type || current.coverage_type,
    sla_response_hours: t.sla_response_hours || current.sla_response_hours,
    sla_resolution_hours: t.sla_resolution_hours || current.sla_resolution_hours,
    pm_frequency: program[0].frequency,
    pm_visits_per_year: t.pm_visits_per_year || pmProgramPatch(program).pm_visits_per_year,
    spares_included: t.spares_included || false,
    spares_max_value: t.spares_max_value || 0,
    spares_coverage_details: t.spares_coverage_details || "",
    consumables_included: t.consumables_included || false,
    consumables_list: t.consumables_list || "",
    inclusions: t.inclusions || "",
    exclusions: t.exclusions || "",
    penalty_clause: t.penalty_clause || "",
    billing_frequency: billing,
    working_hours: t.working_hours || current.working_hours,
    working_days: t.working_days || current.working_days,
    max_breakdowns_per_year: t.max_breakdowns_per_year || 0,
    auto_renew: t.auto_renew || false,
    service_value: t.annual_value ? t.annual_value / (BILLING_MULTIPLIER[billing] || 4) : current.service_value,
    terms: t.terms || current.terms,
  };
}
