import { privateTable } from "../privateRuntime/tables";
import { helianaHarvestSkills } from './helianaHarvesting';
import type { HelianaRecipeRecord } from '../private/helianaRecipeCatalog';
import { helianaArchmagiAlignments, helianaIngredientKey, helianaScrollSchools, helianaSlayingArrowSources } from '../private/helianaRecipeCatalog';
import { helianaKoboldzillaRecipeLinks, helianaSpecialHuntRecipeLinks } from '../private/helianaHuntRecipeLinks';

// Heliana EN PDF 112 (printed p. 111).
const enchanting = privateTable<readonly [{ readonly rarity: "common"; readonly essence: "none"; readonly dc: number; readonly hours: readonly [number, number, number]; }, { readonly rarity: "uncommon"; readonly essence: "frail"; readonly dc: number; readonly hours: readonly [number, number, number]; }, { readonly rarity: "rare"; readonly essence: "robust"; readonly dc: number; readonly hours: readonly [number, number, number]; }, { readonly rarity: string; readonly essence: "potent"; readonly dc: number; readonly hours: readonly [number, number, number]; }, { readonly rarity: "legendary"; readonly essence: "mythic"; readonly dc: number; readonly hours: readonly [number, number, number]; }, { readonly rarity: "artifact"; readonly essence: "deific"; readonly dc: number; readonly hours: readonly [number, number, number]; }]>("src/rulesets/helianaCrafting.ts#enchanting@839d39dda63c");

type EnchantingTier = typeof enchanting[number];
export function helianaHigherEssences(essence: EnchantingTier['essence']) {
  return enchanting.slice(enchanting.findIndex(tier => tier.essence === essence) + 1);
}
type Ability = 'strength' | 'dexterity' | 'intelligence' | 'wisdom' | 'charisma' | 'constitution';
type Manufacturing = { hours: number; dc: number; tool: string; ability: Ability };
type Enchantment = {
  minimumRarity: EnchantingTier['rarity'];
  essence: EnchantingTier['essence'];
  itemKind: 'consumable' | 'non-attunement' | 'attunement';
  componentType: keyof typeof helianaHarvestSkills;
};
type CraftPlan = { kind: 'manufacturing'; manufacturing: Manufacturing }
  | { kind: 'enchanting'; enchantment: Enchantment; spellcastingAbility: Ability }
  | { kind: 'forging'; manufacturing: Manufacturing; enchantment: Enchantment };

// EN PDF 128 and 131–132. Specific bases stated in the recipe's Type column.
const explicitMundaneBases = privateTable<Map<string, string>>("src/rulesets/helianaCrafting.ts#explicitMundaneBases@3eb4db200a82");

// The PDF 132 generic entries use these base types from Basic Rules (2014).
// https://www.dndbeyond.com/sources/dnd/basic-rules-2014/magic-items
const legacyWeaponBases = privateTable<Map<string, string>>("src/rulesets/helianaCrafting.ts#legacyWeaponBases@4c08ebb41a36");

const legacyInitialCharges = privateTable<Map<string, { sides: number; modifier: number; formula: string; }>>("src/rulesets/helianaCrafting.ts#legacyInitialCharges@4ce24b107253");

// EN PDF 130–131 identifies these as staves; charge counts from Basic Rules (2014).
const legacyStaffCharges = privateTable<Map<string, number | null>>("src/rulesets/helianaCrafting.ts#legacyStaffCharges@b5ddc792aaf0");

const legacyWandCharges = privateTable<Map<string, number>>("src/rulesets/helianaCrafting.ts#legacyWandCharges@c6cbf1edf891");

// Basic Rules (2014) item statistics. The Heliana table determines craft rarity.
const legacyEquipmentCharges = privateTable<Map<string, number>>("src/rulesets/helianaCrafting.ts#legacyEquipmentCharges@1fb8be0eb294");
const legacyRestrictedAttunement = privateTable<Set<string>>("src/rulesets/helianaCrafting.ts#legacyRestrictedAttunement@c66dcc306b19");

// Heliana EN PDF 127–128 plus D&D Basic Rules (2014) item bases.
const legacyArmourBases = privateTable<Map<string, string>>("src/rulesets/helianaCrafting.ts#legacyArmourBases@61ea497583ad");

// EN PDF 127: one essence and one check can enchant up to 1d4 + 2 pieces.
export function helianaAmmunitionBatchCapacity(d4Roll: number) {
  if (!Number.isInteger(d4Roll) || d4Roll < 1 || d4Roll > 4) {
    throw new RangeError('Для партии боеприпасов нужен результат d4 от 1 до 4');
  }
  return d4Roll + 2;
}

export function helianaIsPlusAmmunition(recipeId: string) {
  return ['ammunition-plus-one', 'ammunition-plus-two', 'ammunition-plus-three'].includes(recipeId);
}

export type HelianaScrollComponent = { school: keyof typeof helianaScrollSchools; materialId: string };

export type HelianaPrayerBeadSelection = { recipe: HelianaRecipeRecord; quantity: number };
const prayerBeadIds = privateTable<Set<string>>("src/rulesets/helianaCrafting.ts#prayerBeadIds@dd6093d3b88f");

// EN PDF 136: price is the sum; the highest bead rarity determines the essence.
export function planHelianaPrayerBeads(selection: readonly HelianaPrayerBeadSelection[]) {
  const ids = new Set<string>();
  let beadCount = 0;
  let retailGp = 0;
  let highestTier = -1;
  for (const { recipe, quantity } of selection) {
    const variant = recipe.variants[0];
    const tier = enchanting.findIndex(row => row.rarity === variant?.rarity);
    if (!prayerBeadIds.has(recipe.id) || ids.has(recipe.id) || recipe.pdfPage !== 136 ||
        recipe.variants.length !== 1 || recipe.componentType !== 'celestial' ||
        recipe.ingredientNames.length !== 1 || recipe.ingredientNames[0] !== 'pouch of teeth' ||
        !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 6 ||
        tier < 0 || variant.retailGp === null) return undefined;
    ids.add(recipe.id);
    beadCount += quantity;
    retailGp += quantity * variant.retailGp;
    highestTier = Math.max(highestTier, tier);
  }
  // Basic Rules (2014) describes a finished necklace with 1d4 + 2 magic beads.
  if (beadCount < 3 || beadCount > 6) return undefined;
  const tier = enchanting[highestTier];
  return { beadCount, retailGp, rarity: tier.rarity, essence: tier.essence, dc: tier.dc,
    hours: tier.hours[2], skill: helianaHarvestSkills.celestial,
    ingredients: [{ materialId: 'heliana:celestial:pouch-of-teeth', name: 'pouch of teeth', quantity: beadCount }] };
}

export function planHelianaCraft(input: CraftPlan) {
  const manufacture = input.kind !== 'enchanting' ? input.manufacturing : undefined;
  if (manufacture && (!Number.isFinite(manufacture.hours) || manufacture.hours <= 0 ||
      !Number.isSafeInteger(manufacture.dc) || manufacture.dc <= 0 || !manufacture.tool.trim())) {
    throw new RangeError('Invalid Heliana manufacturing requirements');
  }
  if (input.kind === 'manufacturing') return { hours: input.manufacturing.hours, manufacture, enchant: undefined };

  const { minimumRarity, essence, itemKind, componentType } = input.enchantment;
  const minimum = enchanting.findIndex(row => row.rarity === minimumRarity);
  const chosen = enchanting.findIndex(row => row.essence === essence);
  if (minimum < 0 || chosen < minimum) throw new RangeError('Недостаточный класс эссенции');
  const tier = enchanting[chosen];
  const hours = tier.hours[itemKind === 'consumable' ? 0 : itemKind === 'non-attunement' ? 1 : 2];
  const enchant = {
    rarity: tier.rarity, essence, dc: tier.dc, hours,
    ability: input.kind === 'forging' ? input.manufacturing.ability : input.spellcastingAbility,
    skill: helianaHarvestSkills[componentType],
  };
  return { hours: Math.max(manufacture?.hours ?? 0, hours), manufacture, enchant };
}

// Resolve standard catalog rows against the actual imported harvest table.
export function planHelianaCatalogEnchantment(
  recipe: HelianaRecipeRecord,
  variantIndex: number,
  materials: readonly { materialId: string; creatureType: string; name: string }[],
  target?: keyof typeof helianaSlayingArrowSources,
  optionalAttunementTime?: 'attunement' | 'non-attunement',
  scroll?: HelianaScrollComponent,
  donorType?: 'celestial' | 'fiend' | 'humanoid',
  higherEssence?: EnchantingTier['essence'],
) {
  const variant = recipe.variants[variantIndex];
  // EN PDF 484, separate from the mundane tommybow's ammunition capacity.
  const splintersprayCharges = recipe.id === 'splinterspray-tommybow' && variant
    ? new Map([['uncommon', 6], ['rare', 9], ['very rare', 12]]).get(variant.rarity) : undefined;
  if (recipe.id === 'splinterspray-tommybow' && splintersprayCharges === undefined) return undefined;
  const fireballNecklace = recipe.id === 'necklace-of-fireballs';
  if (fireballNecklace && !((variant?.rarity === 'uncommon' && variant.maxBeads === 3) ||
      (variant?.rarity === 'rare' && variant.maxBeads === 6))) return undefined;
  const decanter = recipe.id === 'decanter-of-endless-water';
  if (decanter && variant?.dailyGallons === undefined) return undefined;
  // EN PDF 136 recipe and PDF 388/480 item disagree on the rarity.
  if (recipe.id === 'second-chance') return undefined;
  const tier = variant && enchanting.find(row => row.rarity === variant.rarity);
  const slaying = recipe.id === 'arrow-of-slaying';
  const ammunitionBatch = helianaIsPlusAmmunition(recipe.id);
  // EN PDF 111–112, 128 and 132. These entries enchant one existing mundane base.
  const isLegacyStaff = recipe.itemType === 'staff, weapon' && legacyStaffCharges.has(recipe.id);
  const isLegacyWand = recipe.itemType === 'wand' &&
    (legacyWandCharges.has(recipe.id) || /^plus-[123]-wand-of-the-war-mage$/.test(recipe.id));
  // EN PDF 481–482, item cards.
  const pygmyCharges = variant && (variant.rarity === 'uncommon' || variant.rarity === 'very rare')
    ? recipe.id === 'eye-of-the-tiger' ? (variant.rarity === 'uncommon' ? 5 : 6)
      : recipe.id === 'claws-of-corruption' ? (variant.rarity === 'uncommon' ? 4 : 5) : undefined
    : undefined;
  const fixedCharges = pygmyCharges ?? (isLegacyStaff ? legacyStaffCharges.get(recipe.id) :
    isLegacyWand ? legacyWandCharges.get(recipe.id) : legacyEquipmentCharges.get(recipe.id));
  const scaleMail = recipe.itemType === 'armour (medium)' && /^dragon-scale-mail-(black|blue|brass|bronze|copper|gold|green|red|silver|white)$/.test(recipe.id);
  const legacyArmour = scaleMail ? 'Чешуйчатый доспех' :
    recipe.itemType === 'armour (generic)' && /^(armor-plus-(one|two|three)|armor-of-resistance-(acid|cold|fire|force|lightning|necrotic|poison|psychic|radiant|thunder))$/.test(recipe.id)
      ? 'Лёгкий, средний или тяжёлый доспех' : legacyArmourBases.get(recipe.id);
  const legacyBase = isLegacyStaff ? 'Обычный посох' : isLegacyWand ? 'Обычная волшебная палочка' :
    recipe.itemType === 'weapon (generic)' ? legacyWeaponBases.get(recipe.id) : legacyArmour;
  const initialCharges = legacyBase ? legacyInitialCharges.get(recipe.id) : undefined;
  const mundaneBase = legacyBase ?? (recipe.id === 'vorpal-sword' && recipe.itemType === 'weapon (any sword)' ? 'Меч с рубящим уроном' :
    /^plus-[123]-weapon$/.test(recipe.id) && recipe.itemType === 'weapon (generic)' ? 'Обычное оружие' :
    /^plus-[123]-shield$/.test(recipe.id) && recipe.itemType === 'armour (shield)' ? 'Обычный щит' :
      recipe.id === 'dagger-of-venom' && recipe.itemType === 'weapon (dagger)' ? 'Кинжал' :
      recipe.id === 'hammer-of-thunderbolts' && recipe.itemType === 'weapon (maul)' ? 'Кувалда' :
      recipe.id === 'dwarven-thrower' && recipe.itemType === 'weapon (warhammer)' ? 'Боевой молот' :
        explicitMundaneBases.get(recipe.itemType));
  const koboldzilla = Object.hasOwn(helianaKoboldzillaRecipeLinks, recipe.id)
    ? helianaKoboldzillaRecipeLinks[recipe.id as keyof typeof helianaKoboldzillaRecipeLinks] : undefined;
  const special = Object.hasOwn(helianaSpecialHuntRecipeLinks, recipe.id) ? helianaSpecialHuntRecipeLinks[recipe.id] : undefined;
  const huntCharges = variant && special?.chargesByRarity?.[variant.rarity];
  if (special?.chargesByRarity && huntCharges === undefined) return undefined;
  // EN PDF 444: Flooze has eight charges; the very rare variant retains that maximum.
  const variantCapacity = recipe.id === 'flooze' ? 8 : recipe.id === 'haemscale' ? 7
    : recipe.id === 'felinobelix' ? (variant?.rarity === 'legendary' ? 6 : 3) : undefined;
  const productCharges = variantCapacity ?? huntCharges ?? splintersprayCharges ?? fixedCharges;
  const hunt = special ?? (koboldzilla && {
    ...koboldzilla, hunt: 'koboldzilla', creatureType: 'construct', pdf: 424,
    base: 'base' in koboldzilla ? koboldzilla.base : undefined,
    additionalParts: undefined,
  });
  if (slaying && (!target || !Object.hasOwn(helianaSlayingArrowSources, target))) return undefined;
  const isScroll = recipe.itemType === 'scroll' && recipe.componentType === 'spell-school-dependent' &&
    recipe.ingredientNames.length === 1 && recipe.ingredientNames[0] === 'any';
  const scrollMaterial = isScroll && scroll && Object.hasOwn(helianaScrollSchools, scroll.school)
    ? materials.find(row => row.materialId === scroll.materialId && row.creatureType === helianaScrollSchools[scroll.school])
    : undefined;
  if (isScroll && !scrollMaterial) return undefined;
  const candle = recipe.id === 'candle-of-invocation' && recipe.componentType === 'celestial/fiend' &&
    recipe.ingredientNames.length === 1 && helianaIngredientKey(recipe.ingredientNames[0]) === 'fat';
  const robe = recipe.id === 'robe-of-the-archmagi' && recipe.componentType === 'multiple##' &&
    recipe.ingredientNames.length === 1 && recipe.ingredientNames[0] === 'skin';
  if (candle && donorType !== 'celestial' && donorType !== 'fiend') return undefined;
  const robeAlignment = robe && donorType ? helianaArchmagiAlignments.get(donorType) : undefined;
  if (robe && !robeAlignment) return undefined;
  const componentType = scrollMaterial?.creatureType ?? (slaying ? target! : candle || robe ? donorType! : recipe.componentType);
  const attunement = ['dragonmaw-shield', 'suncatcher'].includes(recipe.id) ||
    (isLegacyStaff && recipe.attunement === 'required+') ||
    (isLegacyWand && recipe.attunement === 'required-spellcaster') ||
    ((robe || legacyRestrictedAttunement.has(recipe.id)) && ['required+', 'required-spellcaster'].includes(recipe.attunement ?? ''))
    ? 'required' : recipe.attunement;
  const optional = attunement === 'optional';
  if (!tier || (!slaying && !ammunitionBatch && !hunt && !candle && !robe && recipe.needsSpecialProcedure) ||
      (!['none', 'required'].includes(attunement ?? '') && !optional) ||
      !Object.hasOwn(helianaHarvestSkills, componentType)) return undefined;
  if (!isScroll && !slaying && !ammunitionBatch && !hunt && !mundaneBase &&
      !['potion', 'ring', 'rod', 'wand', 'wondrous item'].includes(recipe.itemType)) return undefined;
  const ingredients = new Map<string, { name: string; quantity: number }>();
  if (scrollMaterial) ingredients.set(scrollMaterial.materialId, { name: scrollMaterial.name, quantity: 1 });
  const ingredientNames = scrollMaterial ? [] : slaying ? [helianaSlayingArrowSources[target!]] : recipe.ingredientNames;
  for (const name of ingredientNames) {
    if (hunt) {
      const parts = [hunt.part, ...(hunt.additionalParts ?? [])];
      const normalized = helianaIngredientKey(name).replace(/^gooey wishbones$/, 'gooey wishbone').replaceAll(' ', '-');
      if (recipe.ingredientNames.length !== parts.length || componentType !== hunt.creatureType ||
          !parts.includes(normalized)) return undefined;
      ingredients.set(`heliana:${hunt.hunt.replaceAll('-', '')}:${normalized}`, { name, quantity: variant.componentQuantity ?? 1 });
      continue;
    }
    const candidates = materials.filter(row => row.creatureType === componentType &&
      helianaIngredientKey(row.name) === helianaIngredientKey(name));
    if (candidates.length !== 1) return undefined;
    const id = candidates[0].materialId;
    ingredients.set(id, { name, quantity: (ingredients.get(id)?.quantity ?? 0) + (variant.componentQuantity ?? 1) });
  }
  if (!ingredients.size || (hunt && ingredients.size !== 1 + (hunt.additionalParts?.length ?? 0))) return undefined;
  const itemKind = recipe.consumable ? 'consumable' : optional ? optionalAttunementTime :
    attunement === 'required' ? 'attunement' : 'non-attunement';
  if (!itemKind) return undefined;
  if (higherEssence && !helianaHigherEssences(tier.essence).some(row => row.essence === higherEssence)) return undefined;
  const { enchant } = planHelianaCraft({
    kind: 'enchanting', spellcastingAbility: 'intelligence',
    enchantment: {
      minimumRarity: tier.rarity, essence: higherEssence ?? tier.essence, itemKind,
      componentType: componentType as keyof typeof helianaHarvestSkills,
    },
  });
  if (!enchant) return undefined;
  return {
    dc: enchant.dc, hours: enchant.hours, skill: enchant.skill,
    ingredients: [...ingredients].map(([materialId, ingredient]) => ({ materialId, ...ingredient })),
    essence: enchant.essence,
    ...(hunt ? { huntPdfPage: hunt.pdf, baseHint: special?.basesByRarity?.[variant.rarity] ?? hunt.base } : {}),
    ...(!hunt && mundaneBase ? { baseHint: mundaneBase } : {}),
    ...(legacyBase || recipe.id === 'vorpal-sword' || legacyEquipmentCharges.has(recipe.id) ||
      legacyRestrictedAttunement.has(recipe.id) ? { baseSource2014: true } : {}),
    ...(initialCharges ? { initialCharges } : {}),
    ...(typeof productCharges === 'number' ? { fixedCharges: productCharges } : {}),
    ...(scaleMail && recipe.optionalMetatag ? { requiredProvenance: recipe.optionalMetatag } : {}),
    ...(scrollMaterial ? { baseHint: 'Обычная заготовка свитка' } : {}),
    ...(candle ? { baseHint: 'Обычная свеча', candleType: donorType } : {}),
    ...(robe ? { baseHint: 'Одеяние', robeAlignment } : {}),
    ...(decanter ? { baseHint: 'Графин', dailyGallons: variant.dailyGallons } : {}),
    ...(fireballNecklace ? { baseHint: 'Ожерелье с бусинами', maxBeads: variant.maxBeads } : {}),
  };
}
