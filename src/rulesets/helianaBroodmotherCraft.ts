import { privateTable } from "../privateRuntime/tables";
import { confirmHelianaItemUpgrade } from './helianaItemUpgrade';
import { helianaBroodmotherRecipeLinks } from '../private/helianaHuntRecipeLinks';
import { helianaHigherEssences, planHelianaCraft } from './helianaCrafting';
import type { HelianaCraftEssence } from '../types/catalog';
import type { InventoryLine, OperationRecord, WorkspaceState } from '../types/catalog';
import { resolveHelianaCraftQuirks } from './helianaCraftQuirks';

const huntRecipes = privateTable<{ readonly 'broodmothers-embrace': { readonly part: "hide"; readonly minimum: "rare"; readonly tiers: readonly ["robust", "potent", "mythic"]; readonly attunement: "required"; }; readonly broodslinger: { readonly part: "broodling-sac"; readonly minimum: "uncommon"; readonly tiers: readonly ["frail", "robust", "potent"]; readonly attunement: "required"; }; readonly 'tome-of-living-memories': { readonly part: "eye"; readonly minimum: "uncommon"; readonly tiers: readonly ["frail", "robust", "potent"]; readonly attunement: "optional"; }; }>("src/rulesets/helianaBroodmotherCraft.ts#huntRecipes@12ebfa8fa1c5");

const names = privateTable<{ readonly 'broodmothers-embrace': string; readonly broodslinger: string; readonly 'tome-of-living-memories': string; }>("src/rulesets/helianaBroodmotherCraft.ts#names@edf306a06a49");

// EN PDF 112, 367. The caller supplies the GM's time category for optional attunement.
export function planHelianaBroodmotherCraft(input: {
  recipeId: keyof typeof huntRecipes;
  variant: number;
  spellcastingAbility: 'intelligence' | 'wisdom' | 'charisma';
  optionalAttunementTime?: 'attunement' | 'non-attunement';
  higherEssence?: HelianaCraftEssence;
}) {
  const recipe = huntRecipes[input.recipeId];
  const printedEssence = recipe?.tiers[input.variant];
  if (!printedEssence) throw new Error('Выберите книжный вариант рецепта Праматери');
  const higherOptions = helianaHigherEssences(printedEssence);
  if (input.higherEssence && !higherOptions.some(tier => tier.essence === input.higherEssence)) {
    throw new Error('Выберите эссенцию более высокой редкости');
  }
  const essence = input.higherEssence ?? printedEssence;
  const itemKind = recipe.attunement === 'required' ? 'attunement' : input.optionalAttunementTime;
  if (!itemKind) throw new Error('Укажите категорию времени для необязательной настройки');
  const plan = planHelianaCraft({
    kind: 'enchanting', spellcastingAbility: input.spellcastingAbility,
    enchantment: { minimumRarity: recipe.minimum, componentType: 'aberration', essence, itemKind },
  });
  return {
    ...plan, ingredient: {
      materialId: `heliana:broodmother:${recipe.part}`,
      quantity: helianaBroodmotherRecipeLinks[recipe.part].quantities[input.variant],
    },
    essenceId: `heliana:essence:${essence}`,
    higherOptions,
    printedEssence,
    sourcePages: [112, 367] as const,
  };
}

export function confirmHelianaBroodmotherCraft(
  state: WorkspaceState, campaignId: string, operationId: string,
  attempt: Parameters<typeof planHelianaBroodmotherCraft>[0] & {
    baseInstanceId: string; checkTotal: number; hoursWorked: number;
  },
  now: string,
): WorkspaceState {
  const subjectId = `heliana:enchanting:${attempt.recipeId}`;
  if (!operationId.trim()) throw new Error('Нет ID операции');
  const prior = state.campaigns.flatMap(campaign => campaign.history).find(operation => operation.id === operationId);
  if (prior) {
    if (prior.kind === 'craft' && prior.campaignId === campaignId && prior.subjectId === subjectId) return state;
    throw new Error('ID операции принадлежит другому действию');
  }
  const campaign = state.campaigns.find(candidate => candidate.id === campaignId);
  if (!campaign) throw new Error('Кампания не найдена');
  const { enchant, ingredient, essenceId, hours, printedEssence } = planHelianaBroodmotherCraft(attempt);
  const higherNote = attempt.higherEssence ? ` · высшая эссенция, исходная эссенция: ${printedEssence} · PDF 112` : '';
  if (!enchant || !Number.isFinite(attempt.hoursWorked) || attempt.hoursWorked < hours) {
    throw new Error(`Нужно отработать ${hours} ч`);
  }
  const stock = campaign.entries.filter(line => line.ruleSetId === 'heliana' &&
    line.sourceBookId === 'heliana-en-v2' && line.unit === 'шт.');
  const base = stock.find(line => line.materialId === `heliana:base:${attempt.recipeId}` &&
    line.instance?.id === attempt.baseInstanceId && line.quantity === 1);
  const part = stock.find(line => line.materialId === ingredient.materialId && !line.instance && line.quantity >= ingredient.quantity);
  const essence = stock.find(line => line.materialId === essenceId && !line.instance && line.quantity >= 1);
  if (!base || !part || !essence) throw new Error('Нужны согласованная основа, добыча Праматери и эссенция');

  const consumption = new Map([[base, 1], [part, ingredient.quantity], [essence, 1]]);
  const changes: OperationRecord['changes'] = [...consumption].map(([line, quantity]) => ({
    materialId: line.materialId, materialName: line.materialName, unit: line.unit, quantity: -quantity, instance: line.instance,
  }));
  const entries = campaign.entries.flatMap(line => {
    const spent = consumption.get(line);
    return !spent ? [line] : line.quantity > spent ? [{ ...line, quantity: line.quantity - spent }] : [];
  });
  const result = resolveHelianaCraftQuirks(attempt.checkTotal, enchant.dc, { kind: 'enchanting', essence: enchant.essence });
  const name = names[attempt.recipeId];
  if (result.status === 'created') {
    const product: InventoryLine = {
      ...base, materialId: `heliana:enchanted:${attempt.recipeId}`, materialName: name,
      ...(base.instance && { instance: { ...base.instance, helianaEnchanting: {
        dc: enchant.dc, essence: enchant.essence, flaws: result.flaws, boons: result.boons,
      } } }),
      note: `${enchant.rarity}${higherNote} · изъяны: ${result.flaws}, преимущества: ${result.boons}`,
    };
    entries.push(product);
    changes.push({ ...product });
  }
  const operation: OperationRecord = {
    id: operationId, campaignId, subjectId, kind: 'craft', timestamp: now, changes, duration: `${hours} ч · PDF 112`,
    outcome: result.status === 'destroyed' ? 'failure' : 'success',
    summary: result.status === 'destroyed' ? `${name} · изделие уничтожено` :
      `${name} · ${enchant.rarity}${higherNote} · изъяны: ${result.flaws}, преимущества: ${result.boons} · PDF 367`,
  };
  return { ...state, campaigns: state.campaigns.map(candidate =>
    candidate === campaign ? { ...campaign, entries, history: [operation, ...campaign.history] } : candidate) };
}

export function confirmHelianaBroodmotherUpgrade(
  state: WorkspaceState, campaignId: string, operationId: string,
  attempt: Parameters<typeof confirmHelianaBroodmotherCraft>[3],
  now: string,
): WorkspaceState {
  if (attempt.higherEssence) throw new Error('Для улучшения готового трофея выберите книжный вариант');
  const { enchant, essenceId, hours } = planHelianaBroodmotherCraft(attempt);
  if (!enchant) throw new Error('Недоступный вариант улучшения');
  return confirmHelianaItemUpgrade(state, campaignId, operationId, attempt,
    { rarity: enchant.rarity, dc: enchant.dc, essenceId, hours }, now);
}
