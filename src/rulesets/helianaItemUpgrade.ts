import { privateTable } from "../privateRuntime/tables";
import type { OperationRecord, WorkspaceState } from '../types/catalog';
import { helianaHigherEssences } from './helianaCrafting';

export function confirmHelianaItemUpgrade(
  state: WorkspaceState, campaignId: string, operationId: string,
  attempt: { recipeId: string; baseInstanceId: string; checkTotal: number; hoursWorked: number },
  target: { rarity: string; dc: number; essenceId: string; hours: number; dailyGallons?: number | 'unlimited'; variantNote?: { text: string; page: number }; charges?: { remaining: number; maximum: number } }, now: string,
): WorkspaceState {
  if (!operationId.trim()) throw new Error('Нет ID операции');
  const subjectId = `heliana:upgrade:${attempt.recipeId}:${attempt.baseInstanceId}`;
  const prior = state.campaigns.flatMap(campaign => campaign.history).find(record => record.id === operationId);
  if (prior) {
    if (prior.kind === 'craft' && prior.campaignId === campaignId && prior.subjectId === subjectId) return state;
    throw new Error('ID операции принадлежит другому действию');
  }
  const campaign = state.campaigns.find(candidate => candidate.id === campaignId);
  if (!campaign) throw new Error('Кампания не найдена');
  const { rarity, dc, essenceId, hours } = target;
  const targetEssence = helianaHigherEssences('none').find(tier => tier.rarity === rarity && `heliana:essence:${tier.essence}` === essenceId);
  if (!targetEssence) throw new Error('Эссенция должна соответствовать целевой редкости');
  const stock = campaign.entries.filter(line => line.ruleSetId === 'heliana' &&
    line.sourceBookId === 'heliana-en-v2' && line.unit === 'шт.');
  const item = stock.find(line => line.materialId === `heliana:enchanted:${attempt.recipeId}` &&
    line.instance?.id === attempt.baseInstanceId && line.quantity === 1);
  const tiers = privateTable<string[]>("src/rulesets/helianaItemUpgrade.ts#tiers@74065c2ef9b4");
  const targetTier = tiers.indexOf(rarity);
  const originalTier = item?.note?.includes(' · высшая эссенция,') ? -1 : tiers.indexOf(item?.note?.split(' · ')[0] ?? '');
  if (!item || originalTier < 0 || targetTier <= originalTier) {
    throw new Error('Нужен изготовленный экземпляр с известной редкостью ниже выбранной');
  }
  if (!Number.isFinite(attempt.hoursWorked) || attempt.hoursWorked < hours || !Number.isSafeInteger(attempt.checkTotal)) {
    throw new Error(`Укажите итог проверки и не менее ${hours} ч работы`);
  }
  const essence = stock.find(line => line.materialId === essenceId && !line.instance && line.quantity >= 1);
  if (!essence) throw new Error('Нужна одна эссенция целевой редкости');
  const success = attempt.checkTotal >= dc;
  let note = item.note!.replace(tiers[originalTier], rarity);
  if (target.dailyGallons !== undefined) {
    note = note.replace(/ · (?:вода без ограничения|\d+ галлонов воды в день · сброс на рассвете) · PDF 134$/, '');
    note += target.dailyGallons === 'unlimited' ? ' · вода без ограничения · PDF 134'
      : ` · ${target.dailyGallons} галлонов воды в день · сброс на рассвете · PDF 134`;
  }
  if (target.variantNote) {
    const suffix = new RegExp(` · [^·]+ · PDF ${target.variantNote.page}$`);
    note = note.replace(suffix, '');
    note += ` · ${target.variantNote.text} · PDF ${target.variantNote.page}`;
  }
  const charges = target.charges;
  if (charges && (!Number.isSafeInteger(charges.remaining) || charges.remaining < 0 ||
      !Number.isSafeInteger(charges.maximum) || charges.remaining > charges.maximum)) {
    throw new Error('Укажите согласованный остаток зарядов в пределах нового максимума');
  }
  const instance = item.instance!;
  const upgraded = { ...item, note, instance: { ...instance,
    charges: charges?.remaining ?? instance.charges,
    ...(instance.helianaEnchanting && { helianaEnchanting: { ...instance.helianaEnchanting, dc, essence: targetEssence.essence,
      ...((instance.helianaEnchanting.consumableBase || instance.helianaEnchanting.forgedBase) ? { enchantingHours: hours } : {}) } }),
  } };
  const entries = campaign.entries.flatMap(line => line === essence
    ? line.quantity > 1 ? [{ ...line, quantity: line.quantity - 1 }] : []
    : [line === item && success ? upgraded : line]);
  const operation: OperationRecord = {
    id: operationId, campaignId, subjectId, kind: 'craft', timestamp: now,
    changes: [{ ...essence, quantity: -1 }, ...(success ? [{ ...item, quantity: -1 }, upgraded] : [])],
    duration: `${hours} ч · PDF 121`, outcome: success ? 'success' : 'failure',
    summary: `${item.materialName} · ${success ? rarity : 'улучшение не удалось, эссенция потрачена'}${success && charges ? ` · заряды ${charges.remaining}/${charges.maximum} по решению мастера` : ''} · PDF 121`,
  };
  return { ...state, campaigns: state.campaigns.map(candidate =>
    candidate === campaign ? { ...campaign, entries, history: [operation, ...campaign.history] } : candidate) };
}
