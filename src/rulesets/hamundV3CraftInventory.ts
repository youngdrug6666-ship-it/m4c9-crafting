import { isV3ChargeRoll, v3InitialChargeDie, v3InitialItemCharges, v3InitialItemUses } from './hamundV3ItemCharges';
import { HamundVol3CraftingRuleSet } from './hamundCrafting';
import { v3ConsumablePage } from './hamundV3Consumables';
import { parseV3Recipes, type VerifiedV3Recipe } from '../private/hamundV3Recipes';
import type { VerifiedV3Row } from '../private/hamundV3Catalog';
import type { OperationRecord, WorkspaceState } from '../types/catalog';
import type { HamundCraftAttempt } from './hamundV2CraftInventory';
import { v3MundaneArmorTerms } from './hamundV3Mundane';

export const v3VoidTalismanRecipeId = 'hamund-v3-craft-void-talisman';
export const v3SoulMongerHeartId = 'hamund-v3-soul-monger-heart';

export function confirmV3Craft(state: WorkspaceState, campaignId: string, operationId: string,
  recipe: VerifiedV3Recipe, harvest: readonly VerifiedV3Row[], attempt: HamundCraftAttempt & {
    storyCraftConfirmed?: boolean; mundaneApproved?: boolean; completedWorkdays?: number; initialChargeRoll?: number;
    ingredientInstanceId?: string;
  }, now: string): WorkspaceState {
  if (!operationId || !now) throw new Error('Нет идентификатора или времени операции');
  const previous = state.campaigns.flatMap(campaign => campaign.history).find(operation => operation.id === operationId);
  if (previous) {
    if (previous.campaignId !== campaignId || previous.subjectId !== recipe.id || previous.kind !== 'craft') {
      throw new Error('ID операции принадлежит другому действию');
    }
    return state;
  }
  [recipe] = parseV3Recipes(JSON.stringify([recipe]), harvest);
  const choice = recipe.itemChoices ? attempt.itemChoice : undefined;
  if (recipe.itemChoices && (!choice || !recipe.itemChoices.includes(choice))) {
    throw new Error('Выберите разрешённый базовый предмет');
  }
  const itemName = choice ? recipe.name + ' · ' + choice : recipe.name;
  const campaign = state.campaigns.find(entry => entry.id === campaignId);
  if (!campaign) throw new Error('Выберите кампанию');

  const debits = new Map<number, number>();
  const changes = recipe.ingredients.map(ingredient => {
    const requiresInstance = recipe.id === v3VoidTalismanRecipeId && ingredient.materialId === v3SoulMongerHeartId;
    const index = campaign.entries.findIndex(entry => entry.materialId === ingredient.materialId &&
      entry.ruleSetId === 'hamund-v3' && entry.sourceBookId === recipe.bookId &&
      entry.unit === ingredient.unit && (requiresInstance
        ? !!entry.instance && entry.instance.id === attempt.ingredientInstanceId
        : !entry.instance));
    if (index < 0 || campaign.entries[index].quantity < ingredient.quantity) {
      throw new Error('Недостаточно подтверждённых компонентов тома III');
    }
    debits.set(index, ingredient.quantity);
    return { materialId: ingredient.materialId, unit: ingredient.unit, quantity: -ingredient.quantity };
  });
  const storyCraft = recipe.rarity === 'artifact';
  const mundane = v3MundaneArmorTerms(recipe.id);
  if (mundane && (!attempt.mundaneApproved || !attempt.workshopConfirmed || !attempt.specialConditionsConfirmed ||
      !attempt.artisan.toolProficiencies?.includes('smith') || !attempt.expensesPaidConfirmed ||
      !Number.isFinite(attempt.completedWorkdays) || attempt.completedWorkdays! < mundane.workdays)) {
    throw new Error('D&D 2014: подтвердите разрешение мастера, инструменты, сырьё и дни работы');
  }
  if (storyCraft && attempt.storyCraftConfirmed !== true) throw new Error('PDF126: мастер должен подтвердить сюжетное изготовление');
  const calculation = recipe.rarity === 'artifact' || recipe.rarity === 'nonmagical' ? undefined : new HamundVol3CraftingRuleSet().calculate({
    rarity: recipe.rarity,
    kind: recipe.kind,
    hamundV3Consumable: v3ConsumablePage(recipe.id) === undefined ? undefined : true,
    profession: recipe.profession,
    baseMaterialsConfirmed: true,
    workshopAndEquipmentConfirmed: attempt.workshopConfirmed,
    specialConditionsConfirmed: attempt.specialConditionsConfirmed,
    optionalMastery: attempt.optionalMastery,
    deductBaseMaterialValue: attempt.deductBaseMaterialValue,
    baseMaterialValueGp: attempt.baseMaterialValueGp,
    npcFeeGp: attempt.npc ? attempt.npcFeeGp : undefined,
  }, attempt.artisan);
  const { workweeks, craftingCostGp } = calculation ?? {};
  if (calculation && (calculation.status !== 'requirements-met' || workweeks === undefined || craftingCostGp === undefined)) {
    throw new Error(calculation.issues.join('; '));
  }
  if (calculation && (!Number.isFinite(attempt.completedWorkweeks) || attempt.completedWorkweeks! < workweeks! ||
      attempt.expensesPaidConfirmed !== true || attempt.npc && calculation.npcFeeGp === undefined)) {
    throw new Error('Подтвердите срок изготовления, оплату затрат и отдельную плату NPC при найме');
  }
  const chargeDie = v3InitialChargeDie(recipe.itemId, recipe.pdfPage);
  if (chargeDie && !isV3ChargeRoll(attempt.initialChargeRoll, chargeDie)) {
    throw new Error('Укажите результат броска 1к' + chargeDie + ' для начальных зарядов');
  }
  const initialCharges = chargeDie ? attempt.initialChargeRoll : v3InitialItemCharges(recipe.itemId, recipe.pdfPage);
  const initialUses = v3InitialItemUses(recipe.itemId, recipe.pdfPage);
  const operation: OperationRecord = {
    id: operationId, kind: 'craft', campaignId, subjectId: recipe.id, outcome: 'success',
    timestamp: now, summary: itemName, duration: storyCraft ? 'Сюжетное изготовление · PDF126' :
      mundane ? mundane.workdays + ' дн. · D&D 2014' : workweeks + ' раб. нед.', changes,
    ...(mundane ? { hamundV3Mundane: { formula: 'dnd-2014-downtime' as const, rawMaterialsGp: mundane.rawMaterialsGp, workdays: mundane.workdays } } : {}),
    craftedResult: {
      itemId: recipe.itemId, recipeId: recipe.id, name: itemName, quantity: 1,
      ...(initialUses === undefined ? {} : { initialUses }),
      ...(initialCharges === undefined ? {} : { initialCharges }),
      ...(choice ? { itemChoice: choice } : {}),
      ruleSetId: 'hamund-v3-crafting', bookId: recipe.bookId, pdfPage: recipe.pdfPage,
      ...(recipe.sourceEdition ? { sourceEdition: recipe.sourceEdition } : {}),
      ...(storyCraft ? { storyCraft: true } : {}),
    },
    craftingDetails: calculation ? {
      ruleSetId: 'hamund-v3-crafting', workweeks: workweeks!, costGp: craftingCostGp!, profession: recipe.profession!,
      sourceRulePages: calculation.sourcePdfPages, npcFeeGp: calculation.npcFeeGp,
      componentDeductionGp: attempt.deductBaseMaterialValue ? attempt.baseMaterialValueGp : undefined,
    } : undefined,
  };
  const entries = campaign.entries.map((entry, index) => {
    const debit = debits.get(index);
    if (debit === undefined) return entry;
    const remaining = entry.quantity - debit;
    return { ...entry, quantity: remaining <= Number.EPSILON * debit * 2 ? 0 : remaining };
  }).filter(entry => !(entry.instance && entry.quantity === 0));
  return { ...state, campaigns: state.campaigns.map(current => current === campaign
    ? { ...campaign, entries, history: [operation, ...campaign.history] }
    : current) };
}
