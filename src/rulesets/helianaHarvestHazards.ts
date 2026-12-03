import { privateTable } from "../privateRuntime/tables";
// Heliana EN PDF 94–95. The caller enables these optional rules explicitly.
const defaultDestructiveTypes = privateTable<Set<string>>("src/rulesets/helianaHarvestHazards.ts#defaultDestructiveTypes@d6c5d4b3acc9");

// EN PDF 100. These instantaneous effects are optional on a failed attempt.
export function helianaElementalHarvestHazard(materialId: string) {
  const match = /^heliana:elemental:(volatile-mote|core)-of-(air|earth|fire|water)$/.exec(materialId);
  if (!match) return undefined;
  const effects = privateTable<{ readonly air: string; readonly earth: string; readonly fire: string; readonly water: string; }>("src/rulesets/helianaHarvestHazards.ts#effects@af7aab050c50");
  return { dc: match[1] === 'core' ? 16 : 13, effect: effects[match[2] as keyof typeof effects] };
}

type CorpseDamage =
  | { mode: 'killing-blow'; killingDamageType: string }
  | {
      mode: 'challenge-rating';
      cr: number;
      damageSinceLongRest: readonly {
        type: string;
        hpDamage: number;
        vulnerable: boolean;
        resistant: boolean;
      }[];
      // PDF 94 gives both "equal to or more" and "exceeds".
      exactThreshold: 'ruins' | 'preserves' | 'gm-decision';
    };

export function helianaCorpseCondition(
  damage: CorpseDamage | undefined,
  lethalOverflow?: { remainingDamage: number; maximumHp: number },
): 'ruined' | 'intact' | 'gm-decision' {
  if (lethalOverflow) {
    const { remainingDamage, maximumHp } = lethalOverflow;
    if (!Number.isSafeInteger(remainingDamage) || remainingDamage < 0 || !Number.isSafeInteger(maximumHp) || maximumHp < 1) {
      throw new RangeError('Укажите корректный остаток урона и максимум хитов · PDF 94');
    }
    if (remainingDamage >= maximumHp) return 'ruined';
  }
  if (!damage) return 'intact';
  if (damage.mode === 'killing-blow') {
    return defaultDestructiveTypes.has(damage.killingDamageType) ? 'ruined' : 'intact';
  }
  if (!Number.isFinite(damage.cr) || damage.cr < 0 ||
      damage.damageSinceLongRest.some(hit => !Number.isFinite(hit.hpDamage) || hit.hpDamage < 0)) {
    throw new RangeError('Invalid Heliana corpse damage');
  }
  const destructiveDamage = damage.damageSinceLongRest.reduce((sum, hit) =>
    sum + (!hit.resistant && (hit.vulnerable || defaultDestructiveTypes.has(hit.type)) ? hit.hpDamage : 0), 0);
  if (destructiveDamage === 0 || destructiveDamage < 10 * damage.cr) return 'intact';
  if (destructiveDamage > 10 * damage.cr || damage.exactThreshold === 'ruins') return 'ruined';
  return damage.exactThreshold === 'preserves' ? 'intact' : 'gm-decision';
}

export function helianaHarvestConsequences(
  rows: readonly { materialId: string; started: boolean; harvested: boolean; volatile?: boolean }[],
  naturalRolls: { assessment: number; carving: number } | undefined,
  creatureHasAdditionalAttackDamage: boolean,
) {
  if (Object.values(naturalRolls ?? {}).some(roll => !Number.isInteger(roll) || roll < 1 || roll > 20)) {
    throw new RangeError('Invalid natural roll');
  }
  const volatileCandidates = rows.filter(row => row.volatile && row.started && !row.harvested);
  const specialDamageRoles = creatureHasAdditionalAttackDamage
    ? (['assessment', 'carving'] as const).filter(role => naturalRolls?.[role] === 1)
    : [];
  return { volatileCandidates, specialDamageRoles };
}
