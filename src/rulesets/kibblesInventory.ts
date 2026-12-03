import { KibblesCraftingRuleSet, type KibblesAttempt } from './bookRules';
import type { WorkspaceState } from '../types/catalog';
import { updateLine } from '../features/engine';
export interface KibblesIngredient { materialId: string; quantity: number; unit: string }
export function confirmKibblesCraft(state: WorkspaceState, campaignId: string, operationId: string, attempt: KibblesAttempt, ingredients: KibblesIngredient[], now: string, recipeName?: string): WorkspaceState {
  if (!operationId) throw new Error('Нет ID операции');
  if (state.campaigns.some(x => x.history.some(y => y.id === operationId))) return state;
  const campaign = state.campaigns.find(x => x.id === campaignId);
  if (!campaign) throw new Error('Кампания не найдена');
  if (!ingredients.length || new Set(ingredients.map(x => x.materialId)).size !== ingredients.length || ingredients.some(x => !x.materialId.startsWith('kibbles-') || !Number.isFinite(x.quantity) || x.quantity <= 0 || !x.unit)) throw new Error('Неполный или повреждённый состав рецепта');
  const lines = ingredients.map(ingredient => {
    const line = campaign.entries.find(x => x.materialId === ingredient.materialId && x.ruleSetId === 'kibbles' && x.sourceBookId === 'kibbles-ru' && x.unit === ingredient.unit);
    if (!line || line.quantity < ingredient.quantity) throw new Error('Не хватает материалов Кибблза');
    return line;
  });
  const result = new KibblesCraftingRuleSet().evaluate({ ...attempt, materialsReady: true });
  if (result.status !== 'complete' && result.status !== 'failed') throw new Error('Попытка ещё не завершена');
  let next = state;
  ingredients.forEach((ingredient, index) => { next = updateLine(next, campaignId, { ...lines[index], quantity: lines[index].quantity - ingredient.quantity }); });
  return { ...next, campaigns: next.campaigns.map(x => x.id === campaignId ? { ...x, history: [{ id: operationId, campaignId, subjectId: attempt.recipeId, kind: 'craft', outcome: result.status === 'complete' ? 'success' : 'failure', timestamp: now, summary: recipeName ?? `Кибблз: ${result.status}`, duration: `${result.elapsedHours} ч`, changes: ingredients.map((x,index) => ({ materialId: x.materialId, materialName: lines[index].materialName, unit: x.unit, quantity: -x.quantity })) }, ...x.history] } : x) };
}
