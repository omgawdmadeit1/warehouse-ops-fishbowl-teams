import type { Part, SalesOrder, PurchaseOrder, StockStatus } from "@/data/mock";
import type { FishbowlInventoryRaw, FishbowlPartRaw } from "./types";

function statusFromQty(onHand: number, reorderPoint: number): StockStatus {
  if (onHand <= reorderPoint * 0.35) return "critical";
  if (onHand <= reorderPoint) return "low";
  if (onHand > reorderPoint * 6) return "overstock";
  return "ok";
}

export function mapFishbowlToParts(
  parts: FishbowlPartRaw[],
  inventory: FishbowlInventoryRaw[],
): Part[] {
  const invByPart = new Map<string, FishbowlInventoryRaw>();
  for (const inv of inventory) {
    const key = inv.partNumber ?? String(inv.id);
    invByPart.set(key, inv);
  }

  if (parts.length === 0 && inventory.length > 0) {
    return inventory.map((inv, i) => {
      const qty = Number(inv.quantity ?? 0);
      const reorderPoint = 25;
      return {
        id: String(inv.id ?? i),
        partNumber: inv.partNumber ?? `PART-${inv.id}`,
        description: inv.partDescription ?? "Part",
        onHand: qty,
        available: qty,
        allocated: 0,
        reorderPoint,
        location: inv.location?.name ?? "—",
        locationGroup: "Fishbowl",
        uom: inv.uom?.abbreviation ?? inv.uom?.name ?? "ea",
        unitCost: 0,
        status: statusFromQty(qty, reorderPoint),
        serial: false,
        abc: "B",
      } satisfies Part;
    });
  }

  return parts.map((p, i) => {
    const num = p.number ?? p.partNumber ?? String(p.id);
    const inv = invByPart.get(num);
    const qty = Number(inv?.quantity ?? 0);
    const reorderPoint = 25;
    return {
      id: String(p.id ?? i),
      partNumber: num,
      description: p.description ?? inv?.partDescription ?? "Part",
      onHand: qty,
      available: qty,
      allocated: 0,
      reorderPoint,
      location: inv?.location?.name ?? "—",
      locationGroup: "Fishbowl",
      uom: p.uom?.abbreviation ?? p.uom?.name ?? "ea",
      unitCost: 0,
      status: statusFromQty(qty, reorderPoint),
      serial: !!p.tracksSerialNumbers,
      abc: i % 5 === 0 ? "A" : i % 3 === 0 ? "B" : "C",
    } satisfies Part;
  });
}

/** Fishbowl SO/PO endpoints vary; keep mock orders unless raw lists provided later */
export function emptyLiveOrders(): {
  salesOrders: SalesOrder[];
  purchaseOrders: PurchaseOrder[];
} {
  return { salesOrders: [], purchaseOrders: [] };
}
