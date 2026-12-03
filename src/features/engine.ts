import type { CampaignInventory, HarvestEntry, InventoryLine, Material, Monster, OperationRecord, Recipe, WorkspaceState } from '../types/catalog';

export interface CatalogLookup { materials: Material[] }
export interface Need { materialId: string; unit: string; required?: number; available?: number; missing?: number; reason?: string }
export interface Availability { recipeId: string; needs: Need[]; materialsReady: boolean; almostAvailable: boolean; pendingConditions: string[]; canAttempt: boolean }
export interface HarvestInput { entryId: string; roll?: number; conditionMet: boolean }
export interface HarvestResult { monsterName?: string; monsterId: string; outcome: 'success' | 'failure' | 'partial'; lines: InventoryLine[]; details: Array<{ entryId: string; success: boolean; reason?: string }> }
export interface CraftInput { rolls: Array<{ checkIndex: number; total?: number }>; toolsReady: boolean; timeReady: boolean; specialReady: boolean }
export interface CraftResult { recipeId: string; outcome: 'success' | 'failure' | 'incomplete'; duration?: string; consumeMaterials: boolean; reasons: string[] }
export interface HarvestingRuleSet { id: string; evaluate(monster: Monster, entries: HarvestEntry[], inputs: HarvestInput[]): HarvestResult }
export interface CraftingRuleSet { id: string; evaluate(recipe: Recipe, input: CraftInput): CraftResult }

export const lineKey = (line: Pick<InventoryLine, 'materialId' | 'ruleSetId' | 'sourceBookId' | 'unit' | 'instance'>) => {
  const stockKey = [line.materialId, line.ruleSetId, line.sourceBookId, line.unit].join('|');
  return line.instance ? JSON.stringify([stockKey, line.instance.id]) : stockKey;
};
const validQuantity = (value: number | undefined): value is number => value !== undefined && Number.isFinite(value) && value > 0;
export function availability(recipe: Recipe, campaign: CampaignInventory, catalog: CatalogLookup): Availability {
  const needs: Need[] = recipe.ingredients.map(ingredient => {
    const material = catalog.materials.find(x => x.id === ingredient.materialId);
    if (!material) return { materialId: ingredient.materialId, unit: ingredient.unit, reason: 'Материал не найден' };
    if (!validQuantity(ingredient.quantity)) return { materialId: ingredient.materialId, unit: ingredient.unit, reason: 'Количество не указано или некорректно' };
    const key = lineKey({ materialId: material.id, ruleSetId: recipe.ruleSetId, sourceBookId: material.source.bookId, unit: ingredient.unit });
    const available = campaign.entries.filter(x => lineKey(x) === key).reduce((sum, x) => sum + x.quantity, 0);
    return { materialId: material.id, unit: ingredient.unit, required: ingredient.quantity, available, missing: Math.max(0, ingredient.quantity - available) };
  });
  const materialsReady = needs.every(x => x.reason === undefined && x.missing === 0);
  const almostAvailable = !materialsReady && needs.filter(x => x.reason || (x.missing ?? 0) > 0).length === 1;
  const pendingConditions = [
    ...recipe.tools.map(x => `Инструмент: ${x}`),
    ...(recipe.duration ? [`Время: ${recipe.duration}`] : ['Время не указано']),
    ...recipe.checks.map(x => x.dc === undefined ? `СЛ не указана: ${x.skill}` : `Проверка: ${x.skill}, СЛ ${x.dc}`),
    ...(recipe.specialConditions ?? []).map(x => `Особое условие: ${x}`),
  ];
  return { recipeId: recipe.id, needs, materialsReady, almostAvailable, pendingConditions, canAttempt: materialsReady && needs.length > 0 && recipe.duration !== undefined && recipe.checks.every(x => x.dc !== undefined) };
}
export function rankRecipes(recipes: Recipe[], campaign: CampaignInventory, catalog: CatalogLookup) {
  return recipes.map(recipe => availability(recipe, campaign, catalog)).sort((a, b) => Number(b.materialsReady) - Number(a.materialsReady) || Number(b.almostAvailable) - Number(a.almostAvailable));
}

export const demoHarvestRules: HarvestingRuleSet = {
  id: 'demo',
  evaluate(monster, entries, inputs) {
    if (monster.origin !== 'demo' || entries.some(x => x.ruleSetId !== 'demo' || x.monsterId !== monster.id)) throw new Error('Для этого источника нет DEMO-адаптера разделки');
    const details = entries.map(entry => {
      const input = inputs.find(x => x.entryId === entry.id);
      if (!input) return { entryId: entry.id, success: false, reason: 'Результат не введён' };
      if (!input.conditionMet) return { entryId: entry.id, success: false, reason: 'Условие добычи не выполнено' };
      if (entry.check?.dc === undefined || !validQuantity(entry.quantity) || !entry.unit) return { entryId: entry.id, success: false, reason: 'Недостаточно правил для расчёта' };
      if (input.roll === undefined || !Number.isFinite(input.roll)) return { entryId: entry.id, success: false, reason: 'Бросок не введён' };
      return { entryId: entry.id, success: input.roll >= entry.check.dc, reason: input.roll >= entry.check.dc ? undefined : 'Проверка провалена' };
    });
    const lines = entries.flatMap((entry, index) => details[index].success && validQuantity(entry.quantity) && entry.unit ? [{ materialId: entry.materialId, quantity: entry.quantity, unit: entry.unit, ruleSetId: entry.ruleSetId, sourceBookId: entry.source.bookId }] : []);
    const outcome = lines.length === entries.length && entries.length > 0 ? 'success' : lines.length > 0 ? 'partial' : 'failure';
    return { monsterId: monster.id, outcome, lines, details };
  },
};
export const demoCraftRules: CraftingRuleSet = {
  id: 'demo',
  evaluate(recipe, input) {
    if (recipe.ruleSetId !== 'demo' || recipe.origin !== 'demo') throw new Error('Для этого источника нет DEMO-адаптера крафта');
    const reasons: string[] = [];
    if (!input.toolsReady && recipe.tools.length) reasons.push('Инструменты не подтверждены');
    if (!input.timeReady || !recipe.duration) reasons.push('Время не подтверждено или не указано');
    if (recipe.specialConditions?.length && !input.specialReady) reasons.push('Особые условия не подтверждены');
    recipe.checks.forEach((check, index) => {
      const total = input.rolls.find(x => x.checkIndex === index)?.total;
      if (check.dc === undefined) reasons.push(`СЛ не указана: ${check.skill}`);
      else if (total === undefined || !Number.isFinite(total)) reasons.push(`Нет результата проверки: ${check.skill}`);
    });
    if (reasons.length) return { recipeId: recipe.id, outcome: 'incomplete', duration: recipe.duration, consumeMaterials: false, reasons };
    const failed = recipe.checks.some((check, index) => (input.rolls.find(x => x.checkIndex === index)?.total ?? -Infinity) < (check.dc ?? Infinity));
    return { recipeId: recipe.id, outcome: failed ? 'failure' : 'success', duration: recipe.duration, consumeMaterials: !failed, reasons: failed ? ['Проверка провалена: DEMO-правило сохраняет материалы'] : [] };
  },
};
export const harvestingRules: Record<string, HarvestingRuleSet> = { demo: demoHarvestRules };
export const craftingRules: Record<string, CraftingRuleSet> = { demo: demoCraftRules };

export function emptyWorkspace(): WorkspaceState { return { version: 1, campaigns: [], selectedCampaignId: undefined }; }
export function createCampaign(state: WorkspaceState, id: string, name: string): WorkspaceState {
  if (!id || !name.trim() || state.campaigns.some(x => x.id === id)) throw new Error('Неверное имя или ID кампании');
  return { ...state, campaigns: [...state.campaigns, { id, name: name.trim(), entries: [], history: [] }], selectedCampaignId: id };
}
export function updateLine(state: WorkspaceState, campaignId: string, line: InventoryLine): WorkspaceState {
  const campaign = state.campaigns.find(x => x.id === campaignId);
  if (!campaign) throw new Error('Кампания не найдена');
  if (!Number.isFinite(line.quantity) || line.quantity < 0 || !line.unit || !line.materialId || !line.ruleSetId || !line.sourceBookId) throw new Error('Некорректная запись инвентаря');
  if (line.instance && (line.quantity !== 0 && line.quantity !== 1 || !line.instance.id || !Number.isSafeInteger(line.instance.charges) || line.instance.charges < 0)) throw new Error('Некорректный экземпляр материала');
  const entries = campaign.entries.filter(x => lineKey(x) !== lineKey(line));
  if (line.quantity > 0) entries.push({ ...line });
  return { ...state, campaigns: state.campaigns.map(x => x.id === campaignId ? { ...x, entries } : x) };
}
function withOperation(state: WorkspaceState, campaignId: string, operation: OperationRecord, update: (campaign: CampaignInventory) => CampaignInventory): WorkspaceState {
  if (state.campaigns.some(x => x.history.some(h => h.id === operation.id))) return state;
  const campaign = state.campaigns.find(x => x.id === campaignId);
  if (!campaign) throw new Error('Кампания не найдена');
  return { ...state, campaigns: state.campaigns.map(x => x.id === campaignId ? { ...update(x), history: [operation, ...x.history] } : x) };
}
export function applyHarvest(state: WorkspaceState, campaignId: string, operationId: string, result: HarvestResult, catalog: CatalogLookup, now: string): WorkspaceState {
  if (!operationId) throw new Error('Нет ID операции');
  for (const line of result.lines) {
    const material = catalog.materials.find(x => x.id === line.materialId);
    const heliana = line.ruleSetId === 'heliana' && material?.origin === 'user-import' &&
      material.source.bookId === 'heliana-en-v2' && material.id.startsWith('heliana:');
    if (!material || material.source.bookId !== line.sourceBookId || !(heliana || (line.ruleSetId === 'demo' && material.origin === 'demo') || (line.ruleSetId === 'gm-decision' && material.origin === 'user-created' && material.source.bookId === 'user-created' && material.id.startsWith('user-material:')) || (line.ruleSetId === 'hamund-v1' && material.origin === 'user-import' && material.source.bookId === 'hamund-v1-ru') || (line.ruleSetId === 'hamund-v2' && material.origin === 'user-import' && material.source.bookId === 'hamund-v2-ru' && material.id.startsWith('hamund-v2-')) || (line.ruleSetId === 'hamund-v3' && material.origin === 'user-import' && material.source.bookId === 'hamund-v3-ru' && material.id.startsWith('hamund-v3-'))) || !validQuantity(line.quantity)) throw new Error('Повреждённая запись добычи');
  }
  const operation: OperationRecord = { id: operationId, kind: 'harvest', campaignId, subjectId: result.monsterId, outcome: result.outcome, timestamp: now, summary: result.monsterName ?? `Разделка: ${result.outcome}`, changes: result.lines.map(x => ({ materialName: x.materialName, materialId: x.materialId, quantity: x.quantity, unit: x.unit, ...(x.instance ? { instance: x.instance } : {}) })) };
  return withOperation(state, campaignId, operation, campaign => {
    let next = campaign.entries;
    for (const line of result.lines) {
      const key = lineKey(line);
      const existing = next.find(x => lineKey(x) === key);
      next = [...next.filter(x => lineKey(x) !== key), { ...line, quantity: (existing?.quantity ?? 0) + line.quantity }];
    }
    return { ...campaign, entries: next };
  });
}
export function applyCraft(state: WorkspaceState, campaignId: string, operationId: string, recipe: Recipe, result: CraftResult, catalog: CatalogLookup, now: string): WorkspaceState {
  if (!operationId || result.recipeId !== recipe.id || result.outcome === 'incomplete') throw new Error('Результат крафта не подтверждён');
  if (result.consumeMaterials !== (result.outcome === 'success')) throw new Error('Повреждённый результат крафта');
  const campaign = state.campaigns.find(x => x.id === campaignId);
  if (!campaign) throw new Error('Кампания не найдена');
  if (state.campaigns.some(x => x.history.some(h => h.id === operationId))) return state;
  if (!availability(recipe, campaign, catalog).canAttempt) throw new Error('Недостаточно материалов или неизвестны условия');
  const changes = result.consumeMaterials ? recipe.ingredients.map(x => ({ materialId: x.materialId, quantity: -x.quantity, unit: x.unit })) : [];
  const operation: OperationRecord = { id: operationId, kind: 'craft', campaignId, subjectId: recipe.id, outcome: result.outcome, timestamp: now, summary: `Крафт: ${result.outcome}`, changes, duration: result.duration };
  return withOperation(state, campaignId, operation, current => {
    if (!result.consumeMaterials) return current;
    let entries = current.entries;
    for (const ingredient of recipe.ingredients) {
      const material = catalog.materials.find(x => x.id === ingredient.materialId);
      if (!material) throw new Error('Материал рецепта не найден');
      const key = lineKey({ materialId: ingredient.materialId, ruleSetId: recipe.ruleSetId, sourceBookId: material.source.bookId, unit: ingredient.unit });
      const existing = entries.find(x => lineKey(x) === key);
      if (!existing || existing.quantity < ingredient.quantity) throw new Error('Недостаточно материалов');
      entries = [...entries.filter(x => lineKey(x) !== key), ...(existing.quantity > ingredient.quantity ? [{ ...existing, quantity: existing.quantity - ingredient.quantity }] : [])];
    }
    return { ...current, entries };
  });
}
