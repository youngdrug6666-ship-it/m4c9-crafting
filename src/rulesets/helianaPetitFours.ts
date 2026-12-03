import { privateTable } from "../privateRuntime/tables";
import type { InventoryLine, OperationRecord, WorkspaceState } from '../types/catalog';

export const petitFoursFlavours = privateTable<{ readonly bitter: readonly [string, string]; readonly salty: readonly [string, string]; readonly sour: readonly [string, string]; readonly sweet: readonly [string, string]; readonly umami: readonly [string, string]; }>("src/rulesets/helianaPetitFours.ts#petitFoursFlavours@b2324a346876");

type Attempt = { action: 'prepare'; bard: string; charisma: number; flavour: keyof typeof petitFoursFlavours }
  | { action: 'eat' | 'expire'; batchId: string };

export function confirmHelianaPetitFours(state: WorkspaceState, campaignId: string, operationId: string, attempt: Attempt, now: string): WorkspaceState {
  const campaign = state.campaigns.find(row => row.id === campaignId);
  if (!campaign || !operationId.trim()) throw new Error('Нужны кампания и идентификатор операции');
  const subjectId = `heliana:petitfours:${attempt.action === 'prepare' ? operationId : attempt.batchId}:${attempt.action}`;
  const previous = state.campaigns.flatMap(row => row.history).find(row => row.id === operationId);
  if (previous) {
    if (previous.campaignId === campaignId && previous.subjectId === subjectId) return state;
    throw new Error('Идентификатор занят другой операцией');
  }
  let entries: InventoryLine[];
  let changes: OperationRecord['changes'];
  let summary: string;
  if (attempt.action === 'prepare') {
    const bard = attempt.bard.trim();
    if (!bard || !Number.isSafeInteger(attempt.charisma) || !Object.hasOwn(petitFoursFlavours, attempt.flavour)) {
      throw new Error('Укажите барда, модификатор Харизмы и вкус');
    }
    const quantity = Math.max(1, attempt.charisma);
    const [label, effect] = petitFoursFlavours[attempt.flavour];
    const sweetBonus = attempt.flavour === 'sweet' ? ` · Бонус к броску для этой партии: +${quantity}` : '';
    const item = { materialId: `heliana:petitfours:${attempt.flavour}`, materialName: `${label} угощения · ${bard}`,
      ruleSetId: 'heliana', sourceBookId: 'heliana-en-v2', unit: 'шт.', quantity: 1,
      instance: { id: operationId, charges: quantity }, note: `${effect}${sweetBonus} · до следующего отдыха барда · PDF 181` };
    entries = [...campaign.entries, item];
    changes = [item];
    summary = `Приготовление: ${item.materialName}, ${quantity} шт. · PDF 181`;
  } else {
    const item = campaign.entries.find(row => row.ruleSetId === 'heliana' && row.sourceBookId === 'heliana-en-v2' &&
      row.materialId.startsWith('heliana:petitfours:') && row.instance?.id === attempt.batchId && row.instance.charges > 0);
    if (!item?.instance) throw new Error('Активная партия не найдена');
    const remaining = attempt.action === 'eat' ? item.instance.charges - 1 : 0;
    const updated = { ...item, instance: { ...item.instance, charges: remaining } };
    entries = campaign.entries.flatMap(row => row !== item ? [row] : remaining ? [updated] : []);
    changes = [{ ...item, quantity: -1 }, ...(remaining ? [updated] : [])];
    summary = `${attempt.action === 'eat' ? 'Съедено одно угощение' : 'Магия партии угасла после отдыха барда'} · ${item.materialName} · PDF 181`;
  }
  const record: OperationRecord = { id: operationId, campaignId, kind: attempt.action === 'prepare' ? 'craft' : 'material-use',
    subjectId, timestamp: now, outcome: 'success', summary, changes };
  return { ...state, campaigns: state.campaigns.map(row => row === campaign ? { ...campaign, entries, history: [record, ...row.history] } : row) };
}
