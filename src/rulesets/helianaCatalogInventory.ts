import {potionPrice,type Approval} from '../player/perks';
import {benefitSummary} from '../player/trades';
import {isSystemEnabled} from '../features/gameSystems';
import { privateTable } from "../privateRuntime/tables";
import { helianaArmourName, helianaOrdinaryArmour, helianaSmithArmour, helianaSmithStockDebit } from './helianaManufacturingInventory';
import { helianaWeaponAvailable, type HelianaWeaponRow, helianaManufacturingCategories, helianaToolAbilities, helianaArmourManufacturing, helianaConsumableBases, type HelianaManufacturingTool } from './helianaManufacturing';
import type { HelianaRecipeRecord } from '../private/helianaRecipeCatalog';
import type { CampaignInventory, InventoryLine, OperationRecord, WorkspaceState } from '../types/catalog';
import { resolveHelianaCraftQuirks } from './helianaCraftQuirks';
import { helianaWeaponLabel } from '../data/helianaLabels';
import { helianaAmmunitionBatchCapacity, helianaHigherEssences, helianaIsPlusAmmunition, planHelianaCatalogEnchantment,
  planHelianaPrayerBeads, type HelianaPrayerBeadSelection } from './helianaCrafting';

export const helianaCandleAlignments = privateTable<readonly [string, string, string, string, string, string, string, string, string]>("src/rulesets/helianaCatalogInventory.ts#helianaCandleAlignments@1db5aad635c3");

export function helianaCatalogFixedForgingBases(recipe: HelianaRecipeRecord, weapons: readonly HelianaWeaponRow[] = []) {
  // PDF 454 confirms the finished armour forms, but not a steel-priced wooden manufacturing base.
  // Existing bases can be enchanted; do not silently assign a new material formula to combined crafting.
  if (recipe.id === 'breastplank') return [];
  const armour: Array<{ dc: number; hours: number; materialsGp: number; tools: readonly HelianaManufacturingTool[]; materialId: string; name: string; flexibleStock?: boolean }> = Object.entries(helianaArmourManufacturing).flatMap(([id, row]) => {
    const metal = Object.hasOwn(helianaSmithArmour, id);
    const materialId = `heliana:base:${metal ? 'steel' : 'mundane'}-${id}`;
    return helianaManufacturedBaseIds(recipe).includes(materialId)
      ? [{ dc: row.dc, hours: row.hours, materialsGp: row.materialsGp, tools: row.tools, materialId,
        name: helianaArmourName(id as keyof typeof helianaOrdinaryArmour), flexibleStock: !metal }]
      : [];
  });
  // Verified worked example, EN PDF 107–113. Other weapon forms retain their own table values.
  if (helianaManufacturedBaseIds(recipe).includes('heliana:base:steel-longsword') ||
      recipe.itemType === 'weapon (generic)' && /^(plus-[123]-weapon|vicious-weapon)$/.test(recipe.id)) {
    armour.push({ dc: 17, hours: 8, materialsGp: 5, tools: ['smith'],
      materialId: 'heliana:base:steel-longsword', name: 'Стальной длинный меч' });
  }
  const ids = new Set(helianaManufacturedBaseIds(recipe));
  const genericWeapon = recipe.itemType === 'weapon (generic)' && /^(plus-[123]-weapon|vicious-weapon)$/.test(recipe.id);
  const exact = /^weapon \((dagger|flail|rapier|mace|maul|warhammer|longbow|javelin|trident|scimitar|hand crossbow|greatsword or longsword|any axe|any bow)\)$/.exec(recipe.itemType)?.[1];
  const additional = exact === 'any axe' ? ['battleaxe', 'greataxe', 'handaxe'] : exact === 'any bow' ? ['shortbow', 'longbow']
    : exact === 'greatsword or longsword' ? ['greatsword', 'longsword'] : exact === 'hand crossbow' ? ['crossbow-hand'] : exact ? [exact] : [];
  for (const id of additional) ids.add(`heliana:base:steel-${id}`);
  for (const row of weapons) {
    const materialId = `heliana:base:steel-${row.id}`;
    if (!helianaWeaponAvailable(row) || row.quantity !== 1 || row.gp === null || armour.some(base => base.materialId === materialId) ||
        (!genericWeapon && !ids.has(materialId))) continue;
    armour.push({ dc: row.dc, hours: row.hours, materialsGp: row.gp, tools: row.tools, materialId, name: helianaWeaponLabel(row.id, row.name), flexibleStock: true });
  }
  return armour;
}

export function helianaCatalogCustomForgeBase(recipe: HelianaRecipeRecord, materialId?: string, weapons: readonly HelianaWeaponRow[] = []) {
  if (helianaIsPlusAmmunition(recipe.id) || recipe.id === 'arrow-of-slaying') {
    if (materialId && materialId !== 'heliana:base:mundane-ammunition') return undefined;
    return { ...helianaManufacturingCategories.ammunition, batchQuantity: 20 as const,
      materialId: 'heliana:base:mundane-ammunition', name: 'Обычные боеприпасы (партия 20)',
      tools: Object.keys(helianaToolAbilities) as HelianaManufacturingTool[], custom: true as const };
  }
  if (recipe.id === 'breastplank') {
    const id = materialId ?? 'heliana:base:mundane-breastplank-breastplate';
    const form = /^heliana:base:mundane-breastplank-(breastplate|half-plate|plate)$/.exec(id)?.[1] as 'breastplate' | 'half-plate' | 'plate' | undefined;
    if (!form) return undefined;
    const row = helianaArmourManufacturing[form];
    return { dc: row.dc, hours: row.hours, tools: ['carpenter', 'woodcarver'] as readonly HelianaManufacturingTool[],
      materialId: id, name: `Деревянная основа: ${helianaArmourName(form)}`, custom: true as const };
  }
  if (recipe.itemType === 'weapon (any tommybow)') {
    const id = materialId ?? 'heliana:base:mundane-tommybow-light-reload-1';
    const match = /^heliana:base:mundane-tommybow-(light|hand|heavy)-reload-([1-6])$/.exec(id);
    const row = match && weapons.find(row => row.id === `tommybow-${match[1]}` && row.gp === null && row.quantity === 1);
    if (!row || !match) return undefined;
    return { dc: row.dc, hours: row.hours, tools: row.tools, materialId: id,
      name: `${helianaWeaponLabel(row.id, row.name)} · ёмкость ${match[2]}`, custom: true as const };
  }
  const mixed = recipe.itemType === 'rod, staff, or wand' ? ['rod', 'staff', 'wand'].find(type =>
    `heliana:base:mundane-${type}` === (materialId ?? 'heliana:base:mundane-rod')) as 'rod' | 'staff' | 'wand' | undefined : undefined;
  const category = recipe.itemType === 'ring' ? 'ring' : recipe.itemType === 'rod' ? 'rod'
    : recipe.itemType === 'wand' ? 'wand' : ['staff', 'staff, weapon'].includes(recipe.itemType) ? 'staff'
    : /^wondrous item(?: \([^)]*\))?$/.test(recipe.itemType) ? 'wondrous-item' : mixed;
  if (!category) return undefined;
  return { ...helianaManufacturingCategories[category], materialId: `heliana:base:mundane-${category === 'wondrous-item' ? `wondrous-${recipe.id}` : category}`,
    name: ({ ring: 'Кольцо', rod: 'Жезл', wand: 'Основа волшебной палочки', staff: 'Посох', 'wondrous-item': 'Основа чудесного предмета' })[category],
    tools: Object.keys(helianaToolAbilities) as HelianaManufacturingTool[], custom: true as const };
}

export function helianaCatalogForgingBase(recipe: HelianaRecipeRecord, materialId?: string, customCostGp?: number, weapons: readonly HelianaWeaponRow[] = []) {
  const armour = helianaCatalogFixedForgingBases(recipe, weapons);
  if (armour.length) return armour.find(row => row.materialId === (materialId ?? armour[0].materialId));
  const custom = helianaCatalogCustomForgeBase(recipe, materialId, weapons);
  if (custom && materialId === custom.materialId && Number.isFinite(customCostGp) && customCostGp! > 0 &&
      Number.isSafeInteger(Math.round(customCostGp! * 100)) && Math.round(customCostGp! * 100) / 100 === customCostGp) {
    return { ...custom, materialsGp: customCostGp! };
  }
  if (materialId || !recipe.consumable) return undefined;
  if (recipe.itemType === 'potion') return helianaConsumableBases['potion-base'];
  if (recipe.itemType === 'scroll') return helianaConsumableBases['spell-scroll-base'];
  return undefined;
}

// Heliana EN PDF 107, 109, 114: consumables can use the manufactured mundane base.
export function helianaCatalogBaseIds(recipe: HelianaRecipeRecord) {
  const key = recipe.id.startsWith('prayer-bead-') ? 'necklace-of-prayer-beads' : recipe.id;
  const ids = [`heliana:base:${key}`];
  if (recipe.itemType === 'potion') ids.push('heliana:base:mundane-potion-base');
  if (recipe.itemType === 'scroll') ids.push('heliana:base:mundane-spell-scroll-base');
  return ids;
}

export function helianaManufacturedBaseIds(recipe: HelianaRecipeRecord): string[] {
  if (recipe.id === 'breastplank') return ['breastplate', 'half-plate', 'plate'].map(id => `heliana:base:steel-${id}`);
  if (helianaIsPlusAmmunition(recipe.id) || recipe.id === 'arrow-of-slaying') return ['heliana:base:mundane-ammunition'];
  if (['ring', 'rod', 'wand', 'staff', 'staff, weapon'].includes(recipe.itemType)) {
    return [`heliana:base:mundane-${recipe.itemType.split(',')[0]}`];
  }
  if (recipe.itemType === 'armour (shield)') return ['heliana:base:mundane-shield'];
  if (recipe.itemType === 'armour (plate)') return ['heliana:base:steel-plate'];
  if (recipe.itemType === 'armour (generic)' &&
      /^(armor-plus-(one|two|three)|armor-of-resistance-(acid|cold|fire|force|lightning|necrotic|poison|psychic|radiant|thunder))$/.test(recipe.id)) {
    return Object.keys(helianaOrdinaryArmour).filter(id => id !== 'shield').map(id =>
      `heliana:base:${Object.hasOwn(helianaSmithArmour, id) ? 'steel' : 'mundane'}-${id}`);
  }
  if (['dwarven-plate', 'armor-of-invulnerability', 'demon-armor'].includes(recipe.id)) return ['heliana:base:steel-plate'];
  if (recipe.id === 'elven-chain') return ['heliana:base:steel-chain-shirt'];
  if (recipe.id === 'glamoured-studded-leather') return ['heliana:base:mundane-studded-leather'];
  if (recipe.id === 'haemscale' && recipe.itemType === 'armour (medium or heavy)') {
    return Object.keys(helianaArmourManufacturing).filter(id => !['padded', 'leather', 'studded-leather', 'shield'].includes(id))
      .map(id => `heliana:base:${Object.hasOwn(helianaSmithArmour, id) ? 'steel' : 'mundane'}-${id}`);
  }

  if (/^dragon-scale-mail-(black|blue|brass|bronze|copper|gold|green|red|silver|white)$/.test(recipe.id) &&
      recipe.itemType === 'armour (medium)') return ['heliana:base:steel-scale-mail'];
  const swords = privateTable<string[]>("src/rulesets/helianaCatalogInventory.ts#swords@321e7029a2ff");
  const axes = privateTable<string[]>("src/rulesets/helianaCatalogInventory.ts#axes@62c8268dd115");
  const swordRecipes = privateTable<string[]>("src/rulesets/helianaCatalogInventory.ts#swordRecipes@927fafc26b42");
  if ((recipe.id === 'vorpal-sword' && recipe.itemType === 'weapon (any sword)') ||
      (recipe.id === 'sword-of-sharpness' && recipe.itemType === 'weapon (generic)')) {
    return ['greatsword', 'longsword', 'scimitar'].map(id => `heliana:base:steel-${id}`);
  }
  if (recipe.itemType === 'weapon (generic)') {
    if (swordRecipes.includes(recipe.id)) return swords.map(id => `heliana:base:steel-${id}`);
    if (recipe.id === 'giant-slayer') return [...axes, ...swords].map(id => `heliana:base:steel-${id}`);
    if (recipe.id === 'berserker-axe') return axes.map(id => `heliana:base:steel-${id}`);
  }
  const weaponBases = new Map([
    ['weapon (any sword)', swords],
    ['weapon (any hammer)', ['light-hammer', 'warhammer']],
    ['weapon (hand crossbow)', ['crossbow-hand']],
    ['weapon (javelin)', ['javelin']],
    ['weapon (longbow)', ['longbow']],
    ['weapon (longsword)', ['longsword']],
    ['weapon (claw)', ['claw']],
    // EN PDF 489 says any polearm. These three unambiguous forms have verified manufacturing rows;
    // this list is a set of offered bases, not an additional restriction on the book's item.
    ['weapon (any polearm)', ['glaive', 'halberd', 'pike']],
    ['weapon (mace)', ['mace']],
    ['weapon (scimitar)', ['scimitar']],
    ['weapon (trident)', ['trident']],
  ]);
  const compatibleWeapons = weaponBases.get(recipe.itemType);
  if (compatibleWeapons) return compatibleWeapons.map(id => `heliana:base:steel-${id}`);
  if (recipe.itemType === 'weapon (any tommybow)') {
    return ['light', 'hand', 'heavy'].flatMap(model => Array.from({ length: 6 }, (_, index) =>
      `heliana:base:mundane-tommybow-${model}-reload-${index + 1}`));
  }
  const exactWeapons = privateTable<{ readonly 'dagger-of-venom': readonly ["dagger", string]; readonly 'hammer-of-thunderbolts': readonly ["maul", string]; readonly 'dwarven-thrower': readonly ["warhammer", string]; }>("src/rulesets/helianaCatalogInventory.ts#exactWeapons@9439787e0fa3");
  if (Object.hasOwn(exactWeapons, recipe.id)) {
    const [base, itemType] = exactWeapons[recipe.id as keyof typeof exactWeapons];
    if (recipe.itemType === itemType) return [`heliana:base:steel-${base}`];
  }
  return [];
}

export function helianaManufacturedBaseMatcher(recipe: HelianaRecipeRecord, history: CampaignInventory['history']) {
  const materialIds = new Set(helianaManufacturedBaseIds(recipe));
  const genericWeapon = recipe.itemType === 'weapon (generic)' && /^(plus-[123]-weapon|vicious-weapon)$/.test(recipe.id);
  const produced = new Map<string, string>();
  if (genericWeapon) {
    for (const record of history) {
      if (record.kind !== 'craft' || record.outcome !== 'success') continue;
      const subject = record.subjectId.match(/^heliana:manufacturing:(steel-[a-z-]+|mundane-tommybow-[a-z]+-reload-[1-6])$/)?.[1];
      if (!subject || Object.hasOwn(helianaOrdinaryArmour, subject.slice(6))) continue;
      for (const change of record.changes) {
        if (change.quantity === 1 && change.instance && change.materialId === `heliana:base:${subject}`) {
          produced.set(change.instance.id, change.materialId);
        }
      }
    }
  }
  return (line: CampaignInventory['entries'][number]) => materialIds.has(line.materialId) ||
    (!!line.instance && produced.get(line.instance.id) === line.materialId);
}

export function confirmHelianaCatalogEnchantment(
  state: WorkspaceState, campaignId: string, operationId: string,
  recipe: HelianaRecipeRecord, materials: Parameters<typeof planHelianaCatalogEnchantment>[2],
  attempt: { variantIndex: number; baseInstanceId: string; hoursWorked: number; checkTotal: number;
    consumableForging?: { artisan?: Approval; tool: HelianaManufacturingTool; manufacturingTotal: number;
      materialId: string; cpPerUnit: number; units: number; knowsSpell?: boolean; baseMaterialId?: string; hasForgeAndAnvil?: boolean;
      baseCostGp?: number; gmApprovedBase?: boolean; useDifficultMaterialsRule?: boolean;
      ammunitionName?: string; ammunitionQuantity?: number };
    target?: Parameters<typeof planHelianaCatalogEnchantment>[3];
    optionalAttunementTime?: Parameters<typeof planHelianaCatalogEnchantment>[4];
    higherEssence?: Parameters<typeof planHelianaCatalogEnchantment>[7];
    secondBaseInstanceId?: string;
    confirmManufacturedBase?: boolean;
    omitOptionalMetatag?: boolean;
    confirmOptionalMetatag?: boolean;
    confirmedRecommendedMetatag?: boolean;
    initialChargeRoll?: number;
    breathSacInstanceId?: string;
    necklaceBeads?: number;
    felineGemRolls?: readonly number[];
    candle?: { type: 'celestial' | 'fiend'; alignment: string; donor: string };
    robeDonorType?: 'celestial' | 'fiend' | 'humanoid';
    prayerBeads?: readonly HelianaPrayerBeadSelection[];
    confirmPrayerReagentPerBead?: boolean;
    scroll?: NonNullable<Parameters<typeof planHelianaCatalogEnchantment>[5]> & { spellName: string };
    ammunition?: { d4Roll: number; extraBaseInstanceIds: readonly string[] } },
  now: string,
  weapons: readonly HelianaWeaponRow[] = [],
): WorkspaceState {
  const target = recipe.id === 'arrow-of-slaying' ? attempt.target : undefined;
  const prayer = recipe.id.startsWith('prayer-bead-') && attempt.prayerBeads
    ? planHelianaPrayerBeads(attempt.prayerBeads) : undefined;
  if (recipe.id.startsWith('prayer-bead-') && !prayer) throw new Error('Выберите от 3 до 6 допустимых молитвенных бусин');
  const productKey = prayer ? 'necklace-of-prayer-beads' : target ? `${recipe.id}-${target}` : recipe.id;
  const forging = attempt.consumableForging;
  const subjectId = `heliana:${forging ? 'forging' : 'catalog'}:${productKey}`;
  const spell = recipe.itemType === 'scroll' ? attempt.scroll?.spellName.trim() : undefined;
  if (recipe.itemType === 'scroll' && !spell) throw new Error('Укажите заклинание для свитка');
  if (recipe.itemType === 'scroll' && forging && forging.knowsSpell !== true) throw new Error('Изготовитель должен знать заклинание для свитка · PDF 112');
  const productName = prayer ? 'Necklace of Prayer Beads' : target ? `${recipe.name} (${target})` : spell ? `${recipe.name} · ${spell}` : recipe.name;
  if (!operationId.trim()) throw new Error('Нет ID операции');
  const prior = state.campaigns.flatMap(campaign => campaign.history).find(record => record.id === operationId);
  if (prior) {
    if (prior.campaignId === campaignId && prior.subjectId === subjectId && prior.kind === 'craft') return state;
    throw new Error('ID операции принадлежит другому действию');
  }
  if (prayer && attempt.confirmPrayerReagentPerBead !== true) {
    throw new Error('Подтвердите допущение о расходе одного мешочка зубов на бусину');
  }
  const campaign = state.campaigns.find(candidate => candidate.id === campaignId);
  if (!campaign||campaign.archived||state.selectedCampaignId!==campaignId||!isSystemEnabled(campaign,'heliana'))
    throw new Error('Проверьте выбранную кампанию и доступность Хелианы.');
  if (prayer && attempt.higherEssence) throw new Error('Для набора молитвенных бусин действует отдельное правило эссенции');
  const chosenRarity = prayer?.rarity ?? recipe.variants[attempt.variantIndex]?.rarity;
  const higherTier = attempt.higherEssence && helianaHigherEssences('none').find(row => row.essence === attempt.higherEssence);
  const rarityNote = higherTier ? `${higherTier.rarity} · высшая эссенция, книжный вариант: ${chosenRarity} · PDF 112` : chosenRarity;
  const plan: ReturnType<typeof planHelianaCatalogEnchantment> = prayer ?? planHelianaCatalogEnchantment(recipe, attempt.variantIndex, materials, target, attempt.optionalAttunementTime,
    attempt.scroll, recipe.id === 'robe-of-the-archmagi' ? attempt.robeDonorType : attempt.candle?.type, attempt.higherEssence);
  if (!plan) throw new Error('Для рецепта пока нет подтверждённого общего расчёта');
  let candleNote = '';
  if (recipe.id === 'candle-of-invocation') {
    const donor = attempt.candle?.donor.trim();
    const alignment = helianaCandleAlignments.find(value => value === attempt.candle?.alignment);
    if (!donor || !alignment) throw new Error('Мастер должен указать донора и его мировоззрение');
    candleNote = ` · мировоззрение: ${alignment} · донор: ${donor} · PDF 133`;
  }
  const robeNote = plan.robeAlignment ? ` · мировоззрение владельца: ${plan.robeAlignment} · PDF 136` : '';
  const breathProtection = recipe.id === 'frost-brand' ? 'coldProtection' :
    recipe.id === 'necklace-of-fireballs' ? 'fireProtection' : undefined;
  const optionalMetatag = !plan.huntPdfPage && !plan.requiredProvenance ? recipe.optionalMetatag : undefined;
  const optionalMetatagOmitted = optionalMetatag && attempt.omitOptionalMetatag === true;
  if (optionalMetatag && attempt.omitOptionalMetatag && attempt.confirmOptionalMetatag) {
    throw new Error('Выберите один способ применения метатега');
  }
  const confirmedMetatag = !plan.huntPdfPage ? plan.requiredProvenance ?? recipe.recommendedMetatag : undefined;
  if (optionalMetatag && !breathProtection && !optionalMetatagOmitted && !attempt.confirmOptionalMetatag) {
    throw new Error(privateTable<string>("src/rulesets/helianaCatalogInventory.ts#text@25f1116c68e03b9d"));
  }
  if (confirmedMetatag && attempt.confirmedRecommendedMetatag !== true) {
    throw new Error('Мастер должен подтвердить происхождение списываемого компонента');
  }
  const beads = plan.maxBeads === undefined ? undefined : attempt.necklaceBeads;
  if (plan.maxBeads !== undefined &&
      (beads === undefined || !Number.isInteger(beads) || beads < 1 || beads > plan.maxBeads)) {
    throw new Error(`Укажите от 1 до ${plan.maxBeads} бусин`);
  }
  const consumableBase = helianaCatalogForgingBase(recipe, forging?.baseMaterialId, forging?.baseCostGp, weapons);
  const forgedPhysical = forging && consumableBase && 'materialId' in consumableBase ? consumableBase : undefined;
  const customBase = forgedPhysical && 'custom' in forgedPhysical;
  if (forging && customBase && forging.gmApprovedBase !== true) throw new Error(privateTable<string>("src/rulesets/helianaCatalogInventory.ts#text@14a8fa08d16c7e60"));
  if (forging && recipe.id === 'breastplank' && !forging.materialId.endsWith('-timber')) throw new Error(privateTable<string>("src/rulesets/helianaCatalogInventory.ts#text@e604f4285329e91c"));
  const flexibleStock = forgedPhysical && 'flexibleStock' in forgedPhysical && forgedPhysical.flexibleStock;
  if (forging && forgedPhysical && !customBase && ((forging.tool === 'smith' && forging.hasForgeAndAnvil !== true) || !flexibleStock && forging.materialId !== 'heliana:refined:steel-ingots')) {
    throw new Error('Для стального изделия нужны стальные слитки, кузница и наковальня · PDF 109');
  }
  const hours = forging ? Math.max(plan.hours, consumableBase?.hours ?? 0) : plan.hours;
  if (!Number.isFinite(attempt.hoursWorked) || attempt.hoursWorked < hours) {
    throw new Error(`Нужно отработать ${hours} ч`);
  }
  const stock = campaign.entries.filter(line => line.ruleSetId === 'heliana' &&
    line.sourceBookId === 'heliana-en-v2' && line.unit === 'шт.' && line.quantity > 0);
  const pair = recipe.id === 'jaw-breakers';
  if (pair && (!attempt.secondBaseInstanceId || attempt.secondBaseInstanceId === attempt.baseInstanceId)) {
    throw new Error('Для пары нужны две разные основы');
  }
  if (!pair && attempt.secondBaseInstanceId !== undefined) throw new Error('Этот рецепт не требует второй основы');
  const ammunitionBatch = forgedPhysical && 'batchQuantity' in forgedPhysical && forgedPhysical.batchQuantity === 20 ? 20 : undefined;
  const enchantedCount = ammunitionBatch ? helianaIsPlusAmmunition(recipe.id) ? forging?.ammunitionQuantity : 1 : undefined;
  const ammunitionName = forging?.ammunitionName?.trim();
  if (ammunitionBatch && !helianaIsPlusAmmunition(recipe.id) && forging?.ammunitionQuantity !== undefined && forging.ammunitionQuantity !== 1) {
    throw new Error('Этот рецепт зачаровывает одну стрелу, а не партию · PDF 127');
  }
  if (ammunitionBatch && (!ammunitionName || !Number.isSafeInteger(enchantedCount) || enchantedCount! < 1 || enchantedCount! > ammunitionBatch ||
      (attempt.ammunition?.extraBaseInstanceIds.length ?? 0) > 0)) throw new Error('Укажите вид новых боеприпасов и число для зачарования из партии 20');
  if (!ammunitionBatch && forging?.ammunitionQuantity !== undefined) throw new Error('Этот рецепт не создаёт партию боеприпасов');
  const ammunitionId = (index: number) => `${operationId}:ammunition:${index + 1}`;
  const baseIds = ammunitionBatch ? Array.from({ length: enchantedCount! }, (_, index) => ammunitionId(index)) : [attempt.baseInstanceId, ...(attempt.secondBaseInstanceId ? [attempt.secondBaseInstanceId] : []),
    ...(attempt.ammunition?.extraBaseInstanceIds ?? [])];
  if (helianaIsPlusAmmunition(recipe.id)) {
    if (!attempt.ammunition || baseIds.length > helianaAmmunitionBatchCapacity(attempt.ammunition.d4Roll) ||
        new Set(baseIds).size !== baseIds.length) throw new Error('Проверьте бросок d4 и число разных боеприпасов');
  } else if (attempt.ammunition) throw new Error('Этот рецепт не зачаровывается партией');
  const eligibleBaseIds = helianaCatalogBaseIds(recipe);
  const matchesManufactured = helianaManufacturedBaseMatcher(recipe, campaign.history);
  const basePrice = consumableBase && potionPrice(consumableBase.materialsGp,recipe.itemType,forging?.artisan,forging?.tool);
  const raw = forging && stock.find(line => line.materialId === forging.materialId && !line.instance && line.quantity >= forging.units);
  if (forging && (!consumableBase || !consumableBase.tools.some(tool => tool === forging.tool) ||
      !raw || !/^heliana:refined:[a-z-]+-(cloth|ingots|timber)$/.test(raw.materialId) ||
      /^heliana:refined:(mithral|adamantine)-/.test(raw.materialId) ||
      helianaSmithStockDebit(basePrice!, forging.cpPerUnit, forging.units) !== 0)) {
    throw new Error(privateTable<string>("src/rulesets/helianaCatalogInventory.ts#text@d38f0b27dabe8335"));
  }
  const manufacturingDc = consumableBase ? consumableBase.dc + (forging?.useDifficultMaterialsRule ? 5 : 0) : undefined;
  const forged = forging && resolveHelianaCraftQuirks(forging.manufacturingTotal, manufacturingDc!, { kind: 'manufacturing' });
  const virtualBase: InventoryLine = { materialId: forgedPhysical?.materialId ?? `heliana:base:${productKey}`, materialName: forgedPhysical?.name, quantity: 1, unit: 'шт.',
    ruleSetId: 'heliana', sourceBookId: 'heliana-en-v2', instance: { id: operationId, charges: 0 } };
  const virtualBatch: InventoryLine[] = ammunitionBatch ? Array.from({ length: ammunitionBatch }, (_, index) => ({ ...virtualBase,
    materialName: ammunitionName, instance: { id: ammunitionId(index), charges: 0 } })) : [];
  const bases = forging ? ammunitionBatch ? virtualBatch.slice(0, enchantedCount) : [virtualBase] : baseIds.map(id => stock.find(line => line.instance?.id === id &&
    (eligibleBaseIds.includes(line.materialId) || (attempt.confirmManufacturedBase === true && matchesManufactured(line)))));
  const manufacturedItem = (ammunitionBatch ? ammunitionName : forgedPhysical?.name) ?? ((recipe.itemType === 'armour (generic)' || recipe.itemType.startsWith('weapon (')) && bases[0] &&
    matchesManufactured(bases[0]) ? bases[0].materialName : undefined);
  const finishedName = manufacturedItem ? `${productName} · ${manufacturedItem}` : productName;
  const parts = plan.ingredients.map(ingredient => {
    const trackedSac = breathProtection && ingredient.materialId === 'heliana:dragon:breath-sac';
    const line = stock.find(line => line.materialId === ingredient.materialId &&
      line.instance?.id === (trackedSac ? attempt.breathSacInstanceId : undefined) && line.quantity >= ingredient.quantity);
    if (trackedSac && line && !optionalMetatagOmitted &&
        !['resistant', 'immune'].includes(line.instance?.helianaBreathSac?.[breathProtection] ?? 'unknown')) {
      throw new Error(breathProtection === 'coldProtection'
        ? 'PDF 132: выберите мешочек дракона с сопротивлением или иммунитетом к холоду'
        : 'PDF 136: выберите мешочек дракона с сопротивлением или иммунитетом к огню');
    }
    return { line, quantity: ingredient.quantity };
  });
  const breathDonor = breathProtection ? parts[0]?.line?.instance?.helianaBreathSac?.creature : undefined;
  const essence = plan.essence === 'none' ? undefined :
    stock.find(line => line.materialId === `heliana:essence:${plan.essence}` && !line.instance);
  if (bases.some(base => !base) || parts.some(part => !part.line) || (plan.essence !== 'none' && !essence)) {
    throw new Error('Не хватает основы, проверенного компонента или эссенции');
  }
  const spent = new Map<InventoryLine,number>();
  const debit=(line:InventoryLine,amount:number)=>{
    const total=(spent.get(line)??0)+amount;
    if(!Number.isFinite(amount)||amount<=0||!Number.isFinite(line.quantity)||line.quantity<total)
      throw new Error('Недостаточно материала на весь состав. Проверьте повторяющиеся компоненты.');
    spent.set(line,total);
  };
  if(!forging)for(const base of bases)debit(base!,1);
  for(const part of parts)debit(part.line!,part.quantity);
  if(raw&&forging)debit(raw,forging.units);
  if(essence)debit(essence,1);
  const prayerNote = prayer && attempt.prayerBeads
    ? ` · ${attempt.prayerBeads.map(({ recipe: bead, quantity }) => `${bead.name} × ${quantity}`).join(', ')} · розничная цена ${prayer.retailGp} зм · мастер подтвердил один мешочек зубов на бусину`
    : '';
  const result = resolveHelianaCraftQuirks(attempt.checkTotal, plan.dc, { kind: 'enchanting', essence: plan.essence });
  let gemNote = '';
  if (recipe.id === 'felines-fury' && result.status === 'created') {
    const rolls = attempt.felineGemRolls;
    if (!rolls || rolls.length !== 5 || [...rolls].some(roll => !Number.isInteger(roll) || roll < 1 || roll > 4)) {
      throw new Error('Укажите пять действительных бросков d4 для пар камней');
    }
    // EN PDF 483. Keep the bow order because the matching pairs differ.
    const gems = privateTable<string[]>("src/rulesets/helianaCatalogInventory.ts#gems@e58dfdb15ddf");
    gemNote = ` · пары камней (PDF 483): ${rolls.map(roll => gems[roll - 1]).join(', ')}`;
  }
  let charges = result.status === 'created' ? beads ?? plan.fixedCharges : undefined;
  if (result.status === 'created' && plan.initialCharges) {
    const roll = attempt.initialChargeRoll;
    if (roll === undefined || !Number.isInteger(roll) || roll < 1 || roll > plan.initialCharges.sides) {
      throw new Error(`Укажите бросок d${plan.initialCharges.sides} для начальных зарядов`);
    }
    charges = roll + plan.initialCharges.modifier;
  }
  const entries = campaign.entries.flatMap(line => {
    const quantity = spent.get(line);
    return !quantity ? [line] : line.quantity > quantity ? [{ ...line, quantity: line.quantity - quantity }] : [];
  });
  const changes: OperationRecord['changes'] = [...spent].map(([line, quantity]) => ({ ...line, quantity: -quantity }));
  const destroyed = result.status === 'destroyed' || forged?.status === 'destroyed';
  // PDF 109 manufactures twenty; PDF 127 limits only the subset receiving enchantment.
  // An enchanting failure does not destroy other, unenchanted members of the manufacturing batch.
  if (ammunitionBatch && forged?.status === 'created' && forging) for (const base of virtualBatch.slice(enchantedCount)) {
    const ordinary: InventoryLine = { ...base, instance: { ...base.instance!,
      helianaManufacturing: { dc: manufacturingDc!, tool: forging.tool, flaws: forged.flaws, boons: forged.boons,
        batchQuantity: 20, batchHours: 1 } }, note: 'Обычный остаток производственной партии 20 · PDF 109, 127' };
    entries.push(ordinary);
    changes.push(ordinary);
  }
  if (result.status === 'created' && forged?.status !== 'destroyed') for (const base of bases) {
    const water = plan.dailyGallons === undefined ? '' : plan.dailyGallons === 'unlimited'
      ? ' · вода без ограничения · PDF 134' : ` · ${plan.dailyGallons} галлонов воды в день · сброс на рассвете · PDF 134`;
    const product = {
      ...base!, materialId: `heliana:enchanted:${productKey}`, materialName: finishedName,
      instance: { ...base!.instance!, charges: charges ?? base!.instance!.charges,
        ...(forged && forging && { helianaManufacturing: { dc: manufacturingDc!, tool: forging.tool, flaws: forged.flaws, boons: forged.boons,
          ...(ammunitionBatch ? { batchQuantity: 20 as const, batchHours: 1 as const } : {}) } }),
        helianaEnchanting: { dc: plan.dc, essence: plan.essence, flaws: result.flaws, boons: result.boons,
          ...(forging ? { ...(forgedPhysical ? { forgedBase: { materialId: forgedPhysical.materialId, materialName: ammunitionBatch ? ammunitionName! : forgedPhysical.name, manufacturingHours: forgedPhysical.hours } }
            : { consumableBase: recipe.itemType === 'scroll' ? 'spell-scroll-base' as const : 'potion-base' as const }), enchantingHours: plan.hours } : {}) } },
      note: `${rarityNote} · изъяны: ${result.flaws}, преимущества: ${result.boons}${pair ? ` · пара ${operationId}` : ''}${gemNote}${water}${candleNote}${robeNote}${prayerNote}`,
    };
    entries.push(product);
    changes.push({ ...product });
  }
  const operation: OperationRecord = {
    id: operationId, campaignId, kind: 'craft', subjectId, timestamp: now, changes,
    duration: `${hours} ч · PDF ${forging ? 113 : 112}`,
    outcome: destroyed ? 'failure' : 'success',
    summary: (destroyed || result.status !== 'created' ? `${finishedName} · изделие уничтожено` :
      `${finishedName} · изъяны: ${result.flaws}, преимущества: ${result.boons} · PDF ${plan.huntPdfPage ?? recipe.pdfPage}`) +
      (optionalMetatagOmitted ? ' · без дополнительного правила метатегов' : '') +
      (optionalMetatag && attempt.confirmOptionalMetatag ? ` · мастер подтвердил метатег: ${optionalMetatag} · PDF 93` : '') +
      (confirmedMetatag ? ` · мастер подтвердил происхождение: ${confirmedMetatag}` : '') +
      (charges !== undefined ? ` · начальные заряды: ${charges}` : '') +
      (higherTier ? ` · ${rarityNote}` : '') +
      (forging?.artisan ? ' · M4C9 · Мастер зельеварения, одобрено мастером · сырьё основы '+benefitSummary(consumableBase!.materialsGp,basePrice!,'зм') : '') +
      (customBase && forging ? ` · стоимость основы ${forging.baseCostGp} зм, инструмент и оборудование по решению мастера · PDF 107–109` : '') +
      (forging?.useDifficultMaterialsRule ? ' · необязательное правило сложных материалов: СЛ изготовления +5 · PDF 107' : '') +
      (ammunitionBatch ? ` · изготовление: партия 20; выбрано для зачарования ${enchantedCount}; обычный остаток ${forged?.status === 'created' ? 20 - enchantedCount! : 0} · PDF 109, 127` : '') +
      (breathDonor ? ` · донор мешочка: ${breathDonor}` : '') + gemNote + candleNote + robeNote + prayerNote,
  };
  return { ...state, campaigns: state.campaigns.map(candidate => candidate === campaign
    ? { ...campaign, entries, history: [operation, ...campaign.history] } : candidate) };
}
