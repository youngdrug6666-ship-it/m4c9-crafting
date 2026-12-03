import { privateTable } from "../privateRuntime/tables";
// Heliana EN PDF 115 (printed p. 114).
export const helianaHourlyRates = privateTable<{ readonly manufacturing: { readonly journeyman: number; readonly expert: number; readonly master: number; }; readonly enchanting: { readonly journeyman: number; readonly expert: number; readonly master: number; }; readonly forging: { readonly journeyman: number; readonly expert: number; readonly master: number; }; }>("src/rulesets/helianaCraftLabor.ts#helianaHourlyRates@725b6f3d9098");

const ranks = privateTable<{ readonly journeyman: { readonly speed: number; readonly checkModifier: number; }; readonly expert: { readonly speed: number; readonly checkModifier: number; }; readonly master: { readonly speed: number; readonly checkModifier: number; }; }>("src/rulesets/helianaCraftLabor.ts#ranks@f48af61cd6eb");

export function helianaHiredShift(kind: keyof typeof helianaHourlyRates, rank: keyof typeof ranks, hours: number) {
  if (!Number.isFinite(hours) || hours <= 0 || hours > 12) throw new RangeError('Недопустимая смена ремесленника');
  const rate = helianaHourlyRates[kind][rank];
  return {
    costGp: Math.min(hours, 8) * rate + Math.max(0, hours - 8) * rate * 2,
    effectiveHours: hours * ranks[rank].speed,
    checkModifier: ranks[rank].checkModifier,
  };
}

// Supply results for one kind of check at a time, using actual hours worked.
export function helianaTeamCheck(shifts: readonly { hours: number; checkTotal: number }[]) {
  if (!shifts.length || shifts.some(shift =>
    !Number.isFinite(shift.hours) || shift.hours <= 0 || !Number.isSafeInteger(shift.checkTotal))) {
    throw new RangeError('Недопустимые результаты ремесленной команды');
  }
  const hours = shifts.reduce((sum, shift) => sum + shift.hours, 0);
  return Math.floor(shifts.reduce((sum, shift) => sum + shift.hours * shift.checkTotal, 0) / hours);
}

// Return the DC at the end of this hour. The caller resolves exhaustion between hours.
export function helianaCraftWorkHour(hour: number, constitutionModifier: number, exhaustion: number) {
  if (!Number.isSafeInteger(hour) || hour < 1 || hour > 24 ||
      !Number.isSafeInteger(constitutionModifier) || !Number.isSafeInteger(exhaustion) || exhaustion < 0) {
    throw new RangeError('Недопустимые параметры рабочего часа');
  }
  if (exhaustion >= 5) return { allowed: false, saveDc: null } as const;
  const overtime = hour - (8 + constitutionModifier);
  return { allowed: true, saveDc: overtime > 0 ? 10 + overtime : null } as const;
}
