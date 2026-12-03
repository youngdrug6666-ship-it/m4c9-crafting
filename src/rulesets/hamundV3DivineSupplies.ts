import { privateTable } from "../privateRuntime/tables";
/** Bag Runneth Over, Hamund III EN PDF 111. Times are campaign minutes. */
export const divineSupplyQuantities = privateTable<{ readonly dagger: number; readonly vial: number; readonly paper: number; }>("src/rulesets/hamundV3DivineSupplies.ts#divineSupplyQuantities@769e3811c692");

export type DivineSupplyKind = keyof typeof divineSupplyQuantities;

export interface DivineSupplyBatch {
  kind: DivineSupplyKind;
  summonedAt: number;
  filled: number;
}

export interface RecordedDivineSupplyBatch extends DivineSupplyBatch {
  id: string;
  lastFilledAt?: number;
}

export function divineSupplyStock(batch: DivineSupplyBatch, at: number) {
  const quantity = divineSupplyQuantities[batch.kind];
  if (!Number.isFinite(at) || !Number.isFinite(batch.summonedAt) || batch.summonedAt < 0 || at < batch.summonedAt) {
    throw new Error('Укажите игровое время после призыва');
  }
  if (typeof quantity !== 'number' || !Number.isSafeInteger(batch.filled) || batch.filled < 0 || batch.filled > quantity || batch.kind === 'dagger' && batch.filled !== 0) {
    throw new Error('Некорректное количество заполненной призванной тары');
  }
  const expired = at - batch.summonedAt >= 60;
  return { available: expired ? 0 : quantity - batch.filled, filled: batch.filled, expired };
}

export function fillDivineSupplies(batch: DivineSupplyBatch, quantity: number, at: number): DivineSupplyBatch {
  const { available } = divineSupplyStock(batch, at);
  if (batch.kind === 'dagger' || !Number.isSafeInteger(quantity) || quantity <= 0 || quantity > available) {
    throw new Error('Недостаточно доступной призванной тары для добычи');
  }
  return { ...batch, filled: batch.filled + quantity };
}
