import { privateTable } from "../privateRuntime/tables";
// Hamund III, Russian PDF pagination.
const chargesByItem = privateTable<Map<string, { page: number; charges: number; }>>("src/rulesets/hamundV3ItemCharges.ts#chargesByItem@a7d465e68b12");

export function v3InitialItemCharges(itemId: string, pdfPage: number): number | undefined {
  const entry = chargesByItem.get(itemId);
  return entry?.page === pdfPage ? entry.charges : undefined;
}

export function v3InitialChargeDie(itemId: string, pdfPage: number): number | undefined {
  return itemId === 'hamund-v3-item-mockery-staff' && pdfPage === 119 ? 4 : undefined;
}

export function isV3ChargeRoll(value: unknown, sides: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= sides;
}

export function v3InitialItemUses(itemId: string, pdfPage: number): number | undefined {
  return itemId === 'hamund-v3-item-darkness-powder' && pdfPage === 119 ? 5 : undefined;
}
