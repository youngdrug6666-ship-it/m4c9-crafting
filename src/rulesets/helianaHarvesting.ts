import { privateTable } from "../privateRuntime/tables";
// Heliana EN, printed pp. 88–92 (PDF 89–93).
export const helianaHarvestSkills = privateTable<{ readonly aberration: string; readonly beast: string; readonly celestial: string; readonly construct: string; readonly dragon: string; readonly elemental: string; readonly fey: string; readonly fiend: string; readonly giant: string; readonly humanoid: string; readonly monstrosity: string; readonly ooze: string; readonly plant: string; readonly undead: string; }>("src/rulesets/helianaHarvesting.ts#helianaHarvestSkills@70b4dc6d2c43");

const sizeRules = privateTable<{ readonly tiny: { readonly minutes: number; readonly helpers: number; }; readonly small: { readonly minutes: number; readonly helpers: number; }; readonly medium: { readonly minutes: number; readonly helpers: number; }; readonly large: { readonly minutes: number; readonly helpers: number; }; readonly huge: { readonly minutes: number; readonly helpers: number; }; readonly gargantuan: { readonly minutes: number; readonly helpers: number; }; }>("src/rulesets/helianaHarvesting.ts#sizeRules@3e9d622d3b2f");

const ritualTypes = privateTable<Set<"aberration" | "beast" | "celestial" | "construct" | "dragon" | "elemental" | "fey" | "fiend" | "giant" | "humanoid" | "monstrosity" | "ooze" | "plant" | "undead">>("src/rulesets/helianaHarvesting.ts#ritualTypes@da920e706781");

// EN PDF 98. Only one tier is available; a weaker essence is never a fallback.
export const essenceTiers = privateTable<readonly [{ readonly minimumCr: number; readonly tier: "deific"; readonly componentDc: number; readonly rarity: "artifact"; }, { readonly minimumCr: number; readonly tier: "mythic"; readonly componentDc: number; readonly rarity: "legendary"; }, { readonly minimumCr: number; readonly tier: "potent"; readonly componentDc: number; readonly rarity: string; }, { readonly minimumCr: number; readonly tier: "robust"; readonly componentDc: number; readonly rarity: "rare"; }, { readonly minimumCr: number; readonly tier: "frail"; readonly componentDc: number; readonly rarity: "uncommon"; }]>("src/rulesets/helianaHarvesting.ts#essenceTiers@c0b7a74834bd");

export function helianaEssenceForCr(baseCr: number, activatedMythicCr?: number) {
  if (!Number.isFinite(baseCr) || baseCr < 0 ||
      (activatedMythicCr !== undefined && (!Number.isFinite(activatedMythicCr) || activatedMythicCr < baseCr))) {
    throw new RangeError('Invalid Heliana challenge rating');
  }
  return essenceTiers.find(tier => (activatedMythicCr ?? baseCr) >= tier.minimumCr) ?? null;
}

export function helianaAllowsSpellcastingHarvest(creatureType: keyof typeof helianaHarvestSkills) {
  return ritualTypes.has(creatureType);
}

export function helianaHarvestTiming(size: keyof typeof sizeRules) {
  return sizeRules[size];
}

export function helianaHarvestProcedure(
  creatureType: keyof typeof helianaHarvestSkills,
  size: keyof typeof sizeRules,
  solo: boolean,
) {
  const skill = helianaHarvestSkills[creatureType];
  return {
    ...helianaHarvestTiming(size),
    assessment: { ability: 'intelligence', skill, disadvantage: solo },
    carving: { ability: 'dexterity', skill, disadvantage: solo, allowsSpellcastingAbility: helianaAllowsSpellcastingHarvest(creatureType) },
  } as const;
}

export interface HelianaHarvestInput {
  size: keyof typeof sizeRules;
  // Final ability check totals, after advantage or disadvantage.
  assessment: number;
  carving: number;
  helpers: readonly { proficiencyBonus: number; proficient: boolean }[];
  secondsAfterDeath: number;
  // EN PDF 514. The GM confirms the creature died while soulbound.
  diedWhileSoulbound?: boolean;
  interrupted: boolean;
  // Ordered individual component attempts. Multiple units have separate DCs.
  components: readonly { materialId: string; componentDc: number }[];
}

export function resolveHelianaHarvest(input: HelianaHarvestInput) {
  const { minutes, helpers: maximumHelpers } = sizeRules[input.size];
  if (
    !Number.isSafeInteger(input.assessment) ||
    !Number.isSafeInteger(input.carving) ||
    !Number.isFinite(input.secondsAfterDeath) ||
    input.secondsAfterDeath < 0 ||
    input.helpers.length > maximumHelpers ||
    input.helpers.some(({ proficiencyBonus }) => !Number.isSafeInteger(proficiencyBonus) || proficiencyBonus < 0) ||
    input.components.some(({ materialId, componentDc }) => !materialId.trim() || !Number.isSafeInteger(componentDc) || componentDc <= 0)
  ) {
    throw new RangeError('Invalid Heliana harvest input');
  }

  const helperBonus = input.helpers.reduce(
    (bonus, helper) => bonus + (helper.proficient ? helper.proficiencyBonus : Math.floor(helper.proficiencyBonus / 2)),
    0,
  );
  const total = input.assessment + input.carving + helperBonus;
  const startWindowSeconds = input.diedWhileSoulbound ? 24 * 60 * 60 : 60;
  const degraded = input.secondsAfterDeath > startWindowSeconds || input.interrupted;
  let harvestDc = 0;
  const rows = input.components.map((component, index) => {
    const started = index === 0 || total > harvestDc;
    harvestDc += component.componentDc;
    return { ...component, harvestDc, started, harvested: !degraded && total >= harvestDc };
  });
  return { total, helperBonus, minutes, degraded, rows };
}

// EN PDF 90, 96. Use only when the optional Storage and Supplies rule is enabled
// and a Harvesting check was rolled.
export function helianaHarvestSuppliesGp(rows: readonly { started: boolean; componentDc: number }[]) {
  return rows.reduce((cost, row) => cost + (row.started ? row.componentDc : 0), 0);
}

// EN PDF 99 and 101: off-plane celestial and fiend bodies leave only dust.
export function helianaHasExtraplanarRecall(
  creatureType: keyof typeof helianaHarvestSkills,
  diedOnHomePlane: boolean,
  diedInMagicCircle: boolean,
) {
  return (creatureType === 'celestial' || creatureType === 'fiend') &&
    !diedOnHomePlane && !diedInMagicCircle;
}
