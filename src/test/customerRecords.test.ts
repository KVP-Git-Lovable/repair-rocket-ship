import { describe, it, expect } from "vitest";
import { groupVisitsByAsset, linkedContractsForAsset } from "@/lib/customerRecords";

describe("customer record related lists", () => {
  it("links an asset to its own contract and to contracts that cover it", () => {
    const contracts = [{ id: "own" }, { id: "covering" }, { id: "byName" }, { id: "other" }];
    const covered = [
      { contract_id: "covering", customer_asset_id: "a1", asset_name: "Chiller" },
      { contract_id: "byName", customer_asset_id: null, asset_name: "Chiller" },
      { contract_id: "other", customer_asset_id: "a2", asset_name: "Chiller" },
    ];
    const linked = linkedContractsForAsset({ id: "a1", asset_name: "Chiller", contract_id: "own" }, contracts, covered);
    expect(linked.map((c) => c.id)).toEqual(["own", "covering", "byName"]);
  });

  it("shows PM visits under their asset", () => {
    const assets = [{ id: "a1", asset_name: "Chiller" }, { id: "a2", asset_name: "Lift" }];
    const visits = [
      { asset_id: "a1", asset_name: "Old name" },
      { asset_id: null, asset_name: "Lift" },
      { asset_id: null, asset_name: "Pump" },
    ];
    expect(groupVisitsByAsset(assets, visits).map((g) => [g.name, g.visits.length])).toEqual([
      ["Chiller", 1],
      ["Lift", 1],
      ["Pump", 1],
    ]);
  });
});
