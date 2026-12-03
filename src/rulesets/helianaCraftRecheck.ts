import { privateTable } from "../privateRuntime/tables";
import type { OperationRecord, WorkspaceState } from '../types/catalog';
import { resolveHelianaCraftQuirks } from './helianaCraftQuirks';

// EN PDF 116: only the repeated stage's quirks are replaced.
export function confirmHelianaCraftRecheck(
  state: WorkspaceState, campaignId: string, operationId: string, instanceId: string,
  stage: 'manufacturing' | 'enchanting', checkTotal: number, hasOriginalTools: boolean, now: string,
  insertOutcome?: 'recover' | 'destroy',
): WorkspaceState {
  if (!operationId.trim() || !instanceId.trim()) throw new Error('Укажите изделие и операцию');
  const subjectId = `heliana:recheck:${stage}:${instanceId}`;
  const prior = state.campaigns.flatMap(campaign => campaign.history).find(record => record.id === operationId);
  if (prior) {
    if (prior.campaignId === campaignId && prior.kind === 'craft' && prior.subjectId === subjectId) return state;
    throw new Error('ID операции принадлежит другому действию');
  }
  const campaign = state.campaigns.find(row => row.id === campaignId);
  const item = campaign?.entries.find(row => row.ruleSetId === 'heliana' && row.sourceBookId === 'heliana-en-v2' && row.instance?.id === instanceId);
  const instance = item?.instance;
  const manufacturing = instance?.helianaManufacturing;
  const enchanting = instance?.helianaEnchanting;
  if (!campaign || !item || !instance) throw new Error('Изделие отсутствует');
  if (stage === 'manufacturing' && !hasOriginalTools) throw new Error('Нужны те же инструменты, которые использовались при изготовлении');
  const original = stage === 'manufacturing' ? manufacturing : enchanting;
  if (!original) throw new Error('В сохранении отсутствуют параметры исходной проверки');

  const essence = stage === 'enchanting' ? enchanting!.essence : 'none';
  const freshEssence = essence === 'none' ? undefined : campaign.entries.find(row =>
    row.materialId === `heliana:essence:${essence}` && row.ruleSetId === 'heliana' && row.sourceBookId === 'heliana-en-v2' &&
    row.unit === 'шт.' && !row.instance && row.quantity >= 1);
  if (essence !== 'none' && !freshEssence) throw new Error('Нужна свежая эссенция исходного уровня');
  const result = resolveHelianaCraftQuirks(checkTotal, original.dc, stage === 'manufacturing'
    ? { kind: stage } : { kind: stage, essence });
  const installed = instance.helianaSocket?.item;
  if (result.status === 'destroyed' && installed && !insertOutcome) {
    throw new Error(privateTable<string>("src/rulesets/helianaCraftRecheck.ts#text@a7b4929a3da64174"));
  }
  const recoveredInsert = result.status === 'destroyed' && insertOutcome === 'recover' ? installed : undefined;
  const label = stage === 'manufacturing' ? 'изготовление' : 'зачарование';
  const description = result.status === 'destroyed' ? 'изделие уничтожено'
    : `изъяны: ${result.flaws}, преимущества: ${result.boons}`;
  const replacement = result.status === 'created' ? {
    ...item,
    instance: { ...instance, ...(stage === 'manufacturing'
      ? { helianaManufacturing: { ...manufacturing!, flaws: result.flaws, boons: result.boons } }
      : { helianaEnchanting: { ...enchanting!, flaws: result.flaws, boons: result.boons } }) },
  } : undefined;
  const changes = [{ ...item, quantity: -1 }, ...(freshEssence ? [{ ...freshEssence, quantity: -1 }] : []), ...(replacement ? [replacement] : []), ...(recoveredInsert ? [recoveredInsert] : [])];
  const record: OperationRecord = { id: operationId, campaignId, kind: 'craft', subjectId, timestamp: now,
    summary: `${item.materialName ?? item.materialId} · повторная проверка (${label}): ${description} · PDF 116` +
      (result.status === 'destroyed' && installed ? ` · решение мастера: вставка ${recoveredInsert ? 'сохранена' : 'уничтожена'}` : ''),
    outcome: replacement ? 'success' : 'failure', changes };
  return { ...state, campaigns: state.campaigns.map(row => row === campaign ? { ...row, history: [record, ...row.history],
    entries: [...row.entries.flatMap(line => line === item ? replacement ? [replacement] : []
      : line === freshEssence ? line.quantity > 1 ? [{ ...line, quantity: line.quantity - 1 }] : [] : [line]),
      ...(recoveredInsert ? [recoveredInsert] : [])],
  } : row) };
}
