import { privateTable } from "../privateRuntime/tables";
// Heliana EN PDF 116 (printed p. 115). The caller picks the applicable quirk table.
const enchantingBoonLimit = privateTable<{ readonly none: number; readonly frail: number; readonly robust: number; readonly potent: number; readonly mythic: number; readonly deific: number; }>("src/rulesets/helianaCraftQuirks.ts#enchantingBoonLimit@9f8b6fc92610");

export function resolveHelianaCraftQuirks(
  checkTotal: number, dc: number,
  stage: { kind: 'manufacturing' } | { kind: 'enchanting'; essence: keyof typeof enchantingBoonLimit },
) {
  if (!Number.isSafeInteger(checkTotal) || !Number.isSafeInteger(dc) || dc < 1) {
    throw new RangeError('Invalid Heliana crafting check');
  }
  const margin = checkTotal - dc;
  if (margin <= -13) return { status: 'destroyed', margin } as const;
  const flaws = margin < 0 ? Math.ceil(-margin / 4) : 0;
  const earnedBoons = Math.min(3, Math.floor(Math.max(0, margin - 1) / 4));
  const boons = stage.kind === 'enchanting' ? Math.min(earnedBoons, enchantingBoonLimit[stage.essence]) : earnedBoons;
  return { status: 'created', margin, flaws, boons } as const;
}
