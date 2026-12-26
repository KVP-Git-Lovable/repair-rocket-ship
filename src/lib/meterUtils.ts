export type DGMeterKey = "dg1" | "dg2" | null;

export function getDGMeterKey(name?: string | null): DGMeterKey {
  if (!name) return null;
  const compact = name.toLowerCase().replace(/[^a-z0-9]/g, "");

  if (/^(dg|generator|dieselgenerator)0?1$/.test(compact)) return "dg1";
  if (/^(dg|generator|dieselgenerator)0?2$/.test(compact)) return "dg2";

  return null;
}

export function isDGMeter(name?: string | null): boolean {
  return getDGMeterKey(name) !== null;
}

export function getEffectiveReadingParameters(
  meterName?: string | null,
  readingParameters?: string[] | null,
): string[] {
  const params = (readingParameters?.length ? readingParameters : ["KWH"])
    .map((param) => param.trim())
    .filter(Boolean);
  const unique = Array.from(new Set(params));

  if (isDGMeter(meterName)) {
    const upper = new Set(unique.map((param) => param.toUpperCase()));
    if (!upper.has("KWH")) unique.push("KWH");
    if (!upper.has("KVAH")) unique.push("KVAH");
  }

  return unique.length ? unique : ["KWH"];
}