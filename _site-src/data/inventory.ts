// The three published inventory diagrams as data, so the page can show them as
// text. Values come from expected-inventory.json and each drift.json, and the
// build check compares them with those files.
export type InventoryRow = {
  device: string;
  expected?: string;
  found?: string;
  result: "Matches" | "Moved" | "Missing" | "New, identity uncertain";
};

const matching = (device: string, address: string): InventoryRow => ({ device, expected: address, found: address, result: "Matches" });
const expectedState = [
  matching("edge-router", "198.51.100.1"),
  matching("support-workstation", "198.51.100.20"),
  matching("backup-nas", "198.51.100.30"),
  matching("office-printer", "198.51.100.50")
];

export const inventoryStates: Record<string, { state: "baseline" | "failure" | "correction"; rows: InventoryRow[] }> = {
  "inventory-baseline-map": { state: "baseline", rows: expectedState },
  "inventory-failure-map": {
    state: "failure",
    rows: [
      expectedState[0]!,
      { device: "support-workstation", expected: "198.51.100.20", found: "198.51.100.21", result: "Moved" },
      expectedState[2]!,
      { device: "office-printer", expected: "198.51.100.50", result: "Missing" },
      { device: "observed-2fe8fa024e7e", found: "198.51.100.60", result: "New, identity uncertain" }
    ]
  },
  "inventory-correction-map": { state: "correction", rows: expectedState }
};
