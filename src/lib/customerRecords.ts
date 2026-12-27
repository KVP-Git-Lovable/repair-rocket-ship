/** Contracts an asset is linked to: its own contract field plus any contract that lists it as covered. */
export function linkedContractsForAsset<T extends { id: string }>(
  asset: { id: string; asset_name: string; contract_id: string | null },
  contracts: T[],
  covered: { contract_id: string; customer_asset_id: string | null; asset_name: string }[],
): T[] {
  const ids = new Set(
    covered
      .filter((c) => (c.customer_asset_id ? c.customer_asset_id === asset.id : c.asset_name === asset.asset_name))
      .map((c) => c.contract_id),
  );
  if (asset.contract_id) ids.add(asset.contract_id);
  return contracts.filter((c) => ids.has(c.id));
}

export interface AssetVisitGroup<V> {
  key: string;
  assetId: string | null;
  name: string;
  visits: V[];
}

/**
 * One row per customer asset (even with no visits, so one can be added).
 * Visits saved without an asset link are matched by name; the rest get their own row.
 */
export function groupVisitsByAsset<V extends { asset_id: string | null; asset_name: string }>(
  assets: { id: string; asset_name: string }[],
  visits: V[],
): AssetVisitGroup<V>[] {
  const groups: AssetVisitGroup<V>[] = assets.map((a) => ({ key: a.id, assetId: a.id, name: a.asset_name, visits: [] }));
  for (const visit of visits) {
    let group = groups.find((g) => (visit.asset_id ? g.assetId === visit.asset_id : g.name === visit.asset_name));
    if (!group) {
      group = { key: `name:${visit.asset_name}`, assetId: null, name: visit.asset_name, visits: [] };
      groups.push(group);
    }
    group.visits.push(visit);
  }
  return groups;
}

/** Only a customer record may be used as the place to go back to after adding or editing. */
export function safeReturnTo(value: string | null): string | null {
  return value && /^\/customers\/[0-9a-f-]+(\?tab=[a-z]+)?$/i.test(value) ? value : null;
}
