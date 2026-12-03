import { privateTable } from "../privateRuntime/tables";
import type { CampaignInventory, InventoryLine, OperationRecord, WorkspaceState } from '../types/catalog';
import { lineKey } from '../features/engine';
import { helianaArmourManufacturing } from './helianaManufacturing';
import { helianaSmithArmour } from './helianaManufacturingInventory';

const variableDamage = privateTable<readonly [readonly [number, "1d4"], readonly [number, "1d6"], readonly [number, "2d4"], readonly [number, "2d6"], readonly [number, "3d6"], readonly [number, "4d6"], readonly [number, "6d6"], readonly [number, "8d6"]]>("src/rulesets/helianaSalvage.ts#variableDamage@77b728bcf72a");

export function helianaEssenceSalvagePlan(campaign: CampaignInventory, instanceId: string) {
  const item = campaign.entries.find(row => row.instance?.id === instanceId && row.quantity === 1 &&
    row.ruleSetId === 'heliana' && row.sourceBookId === 'heliana-en-v2' && row.materialId.startsWith('heliana:enchanted:'));
  const stage = item?.instance?.helianaEnchanting;
  if (!item || !stage || stage.essence === 'none' || item.instance?.helianaSocket) return undefined;
  const operations = campaign.history.filter(row => row.kind === 'craft' && row.outcome === 'success' &&
    row.changes.some(change => change.quantity === 1 && change.materialId === item.materialId && change.instance?.id === instanceId));
  const original = operations.find(row => row.subjectId.startsWith('heliana:catalog:') || row.subjectId.startsWith('heliana:enchanting:') || row.subjectId.startsWith('heliana:forging:'));
  const forgedSword = original?.subjectId === 'heliana:forging:flame-tongue-longsword';
  const base = forgedSword ? { materialId: 'heliana:base:steel-longsword', materialName: 'Стальной длинный меч · Heliana', quantity: -1, unit: 'шт.',
    instance: { id: instanceId, charges: 0, ...(item.instance?.helianaManufacturing ? { helianaManufacturing: item.instance.helianaManufacturing } : {}) } }
    : stage.forgedBase && original?.subjectId.startsWith('heliana:forging:')
      ? { ...stage.forgedBase, quantity: -1, unit: 'шт.', instance: { id: instanceId, charges: 0, ...(item.instance?.helianaManufacturing ? { helianaManufacturing: item.instance.helianaManufacturing } : {}) } }
    : stage.consumableBase && original?.subjectId.startsWith('heliana:forging:')
      ? { materialId: `heliana:base:mundane-${stage.consumableBase}`, materialName: stage.consumableBase === 'potion-base' ? 'Основа зелья' : 'Основа свитка', quantity: -1, unit: 'шт.',
        instance: { id: instanceId, charges: 0, ...(item.instance?.helianaManufacturing ? { helianaManufacturing: item.instance.helianaManufacturing } : {}) } }
      : original?.changes.find(change => change.quantity === -1 && change.materialId.startsWith('heliana:base:') && change.instance?.id === instanceId);
  const latest = operations.find(row => row === original || row.subjectId.startsWith('heliana:upgrade:'));
  const hours = latest === original && (stage.consumableBase || stage.forgedBase) ? stage.enchantingHours
    : Number(/^(\d+(?:\.\d+)?) ч · PDF (?:112|113|121)$/.exec(latest?.duration ?? '')?.[1]);
  if (!base || hours === undefined || !Number.isFinite(hours) || hours <= 0) return undefined;
  return { item, base, dc: stage.dc, essence: stage.essence, hours: hours / 10 };
}

export function confirmHelianaEssenceSalvage(state: WorkspaceState, campaignId: string, operationId: string,
  instanceId: string, attempt: { checkTotal: number; hoursWorked: number; originalSpellcastingCheck: boolean; averagePartyLevel?: number }, now: string): WorkspaceState {
  if (!operationId.trim() || !instanceId.trim()) throw new Error('Укажите изделие и операцию');
  const subjectId = `heliana:salvage:${instanceId}`;
  const prior = state.campaigns.flatMap(row => row.history).find(row => row.id === operationId);
  if (prior) {
    if (prior.campaignId === campaignId && prior.kind === 'material-use' && prior.subjectId === subjectId) return state;
    throw new Error('ID операции принадлежит другому действию');
  }
  const campaign = state.campaigns.find(row => row.id === campaignId);
  const plan = campaign && helianaEssenceSalvagePlan(campaign, instanceId);
  if (!campaign || !plan) throw new Error('Нужны исходная основа, длительность и параметры зачарования · PDF 125');
  if (!attempt.originalSpellcastingCheck || !Number.isSafeInteger(attempt.checkTotal) ||
      !Number.isFinite(attempt.hoursWorked) || attempt.hoursWorked < plan.hours) {
    throw new Error(`Повторите исходную заклинательную проверку и укажите не менее ${plan.hours} ч · PDF 125`);
  }
  const { item, base } = plan;
  const { helianaEnchanting: _enchanting, ...instance } = base.instance!;
  const mundane: InventoryLine = { ...base, instance, quantity: 1, ruleSetId: 'heliana', sourceBookId: 'heliana-en-v2' };
  const success = attempt.checkTotal >= plan.dc;
  const level = attempt.averagePartyLevel;
  if (level !== undefined && (!Number.isSafeInteger(level) || level < 1 || level > 20)) throw new Error('Средний уровень группы должен быть от 1 до 20 · PDF 8');
  const damage = level === undefined ? undefined : variableDamage.find(([max]) => level <= max)?.[1];
  const essence: InventoryLine = { materialId: `heliana:essence:${plan.essence}`, unit: 'шт.', quantity: 1,
    ruleSetId: 'heliana', sourceBookId: 'heliana-en-v2' };
  const existing = campaign.entries.find(row => row.materialId === essence.materialId && row.unit === essence.unit &&
    row.ruleSetId === essence.ruleSetId && row.sourceBookId === essence.sourceBookId && !row.instance);
  const entries = campaign.entries.map(row => row === item ? mundane : row === existing && success ? { ...row, quantity: row.quantity + 1 } : row);
  if (success && !existing) entries.push(essence);
  const operation: OperationRecord = { id: operationId, campaignId, subjectId, timestamp: now, kind: 'material-use',
    outcome: success ? 'success' : 'failure', duration: `${plan.hours} ч · PDF 125`,
    summary: `${item.materialName ?? item.materialId} · ${success ? 'эссенция извлечена' : `взрыв: ${damage ?? 'переменный'} урон силовым полем в радиусе 10 фт. · PDF 8`} · основа утратила магию · PDF 125`,
    changes: [{ ...item, quantity: -1 }, mundane, ...(success ? [essence] : [])],
  };
  return { ...state, campaigns: state.campaigns.map(row => row === campaign
    ? { ...row, entries, history: [operation, ...row.history] } : row) };
}

export function helianaMundaneSalvagePlan(campaign: CampaignInventory, instanceId: string) {
  const item = campaign.entries.find(row => row.instance?.id === instanceId && row.quantity === 1 &&
    row.ruleSetId === 'heliana' && row.sourceBookId === 'heliana-en-v2' && row.materialId.startsWith('heliana:base:'));
  if (!item || item.instance?.helianaSocket) return undefined;
  const batch = item.instance?.helianaManufacturing?.batchQuantity === 20;
  const original = campaign.history.find(row => row.kind === 'craft' && (row.outcome === 'success' || batch && row.subjectId.startsWith('heliana:forging:')) &&
    (row.subjectId.startsWith('heliana:manufacturing:') || row.subjectId.startsWith('heliana:forging:')) &&
    row.changes.some(change => change.quantity === 1 && change.instance?.id === instanceId &&
      (change.materialId === item.materialId || change.instance.helianaEnchanting?.forgedBase?.materialId === item.materialId)));
  if (!original) return undefined;
  const combined = original.subjectId.startsWith('heliana:forging:');
  const armourKey = item.materialId.slice('heliana:base:steel-'.length) as keyof typeof helianaSmithArmour;
  const forgedProduct = combined ? original.changes.find(change => change.quantity === 1 && change.instance?.id === instanceId) : undefined;
  const hours = item.instance?.helianaManufacturing?.batchHours ?? (combined ? forgedProduct?.instance?.helianaEnchanting?.forgedBase?.manufacturingHours ?? (item.materialId === 'heliana:base:mundane-shield' ? helianaArmourManufacturing.shield.hours : helianaSmithArmour[armourKey]?.hours) : Number(/^(\d+(?:\.\d+)?) ч · PDF /.exec(original.duration ?? '')?.[1]));
  const output = original.changes.filter(change => change.quantity > 0 && (change.materialId === item.materialId ||
    combined && change.instance?.id === instanceId && change.instance.helianaEnchanting?.forgedBase?.materialId === item.materialId));
  const manufacturedCount = item.instance?.helianaManufacturing?.batchQuantity ?? output.reduce<number>((sum, change) => sum + change.quantity, 0);
  const spent = original.changes.filter(change => change.quantity < 0 && (!combined || change.materialId.startsWith('heliana:refined:')));
  if (hours === undefined || !Number.isFinite(hours) || hours <= 0 || !Number.isSafeInteger(manufacturedCount) || manufacturedCount < 1 ||
      !spent.length || spent.some(change => change.instance || !/^heliana:refined:/.test(change.materialId))) return undefined;
  const recovered = spent.map<InventoryLine>(change => ({ ...change, quantity: -change.quantity / manufacturedCount / 2,
    ruleSetId: 'heliana', sourceBookId: 'heliana-en-v2' }));
  return { item, recovered, hours: hours / 10 };
}

export function confirmHelianaMundaneSalvage(state: WorkspaceState, campaignId: string, operationId: string,
  instanceId: string, hoursWorked: number, now: string): WorkspaceState {
  if (!operationId.trim() || !instanceId.trim()) throw new Error('Укажите изделие и операцию');
  const subjectId = `heliana:mundane-salvage:${instanceId}`;
  const prior = state.campaigns.flatMap(row => row.history).find(row => row.id === operationId);
  if (prior) {
    if (prior.campaignId === campaignId && prior.kind === 'material-use' && prior.subjectId === subjectId) return state;
    throw new Error('ID операции принадлежит другому действию');
  }
  const campaign = state.campaigns.find(row => row.id === campaignId);
  const plan = campaign && helianaMundaneSalvagePlan(campaign, instanceId);
  if (!campaign || !plan) throw new Error('Для разбора нужны подтверждённые исходные материалы и время · PDF 125');
  if (!Number.isFinite(hoursWorked) || hoursWorked < plan.hours) throw new Error(`Укажите не менее ${plan.hours} ч · PDF 125`);
  const entries = campaign.entries.filter(row => row !== plan.item);
  for (const recovered of plan.recovered) {
    const key = lineKey(recovered);
    const index = entries.findIndex(row => lineKey(row) === key);
    if (index < 0) entries.push(recovered);
    else entries[index] = { ...entries[index], quantity: entries[index].quantity + recovered.quantity };
  }
  const operation: OperationRecord = { id: operationId, campaignId, subjectId, timestamp: now, kind: 'material-use',
    outcome: 'success', duration: `${plan.hours} ч · PDF 125`,
    summary: `${plan.item.materialName ?? plan.item.materialId} · разобрано, возвращена половина сырья · PDF 125`,
    changes: [{ ...plan.item, quantity: -1 }, ...plan.recovered],
  };
  return { ...state, campaigns: state.campaigns.map(row => row === campaign
    ? { ...row, entries, history: [operation, ...row.history] } : row) };
}
