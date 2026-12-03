import { privateTable } from "../privateRuntime/tables";
export const transfusionThresholds = privateTable<{ tiny: number; small: number; medium: number; large: number; huge: number; gargantuan: number; }>("src/rulesets/hamundV2Transfusion.ts#transfusionThresholds@b439f4faadf5");

export function evaluateTransfusion(slot: number, size: keyof typeof transfusionThresholds, hit: boolean, damage: number) {
  if (!Number.isInteger(slot) || slot < 2 || slot > 9) throw new Error('Нужна ячейка 2–9 уровня');
  if (hit && (!Number.isSafeInteger(damage) || damage < 0)) throw new Error('Укажите фактически нанесённый урон');
  const bubbles = hit ? damage : 0;
  return { damageDice: slot - 1, bubbles, requiresConstitutionSave: bubbles >= transfusionThresholds[size] };
}
