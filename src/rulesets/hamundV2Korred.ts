import type { WorkspaceState } from '../types/catalog';
import { updateLine } from '../features/engine';

export const korredScalpId = 'hamund-v2-korred-scalp';
export const korredBraidId = 'hamund-v2-korred-transformed-braid';

export function cutKorredBraid(state: WorkspaceState, campaignId: string, operationId: string,
  scalpId: string, toolMaterial: string, timestamp: string): WorkspaceState {
  const material = toolMaterial.trim();
  if (!material) throw new Error('Укажите материал режущего инструмента');
  const summary = `Коса Корреда · ${material} · PDF35`;
  const prior = state.campaigns.flatMap(c => c.history).find(h => h.id === operationId);
  if (prior) {
    if (prior.kind !== 'material-use' || prior.campaignId !== campaignId ||
        prior.subjectId !== scalpId || prior.summary !== summary) {
      throw new Error('ID операции принадлежит другому действию');
    }
    return state;
  }
  const scalp = state.campaigns.find(c => c.id === campaignId)?.entries.find(e =>
    e.materialId === korredScalpId && e.ruleSetId === 'hamund-v2' && e.sourceBookId === 'hamund-v2-ru' &&
    e.instance?.id === scalpId && e.quantity === 1);
  if (!scalp?.instance || scalp.instance.charges < 1 || scalp.instance.charges > 10) {
    throw new Error('На выбранном скальпе нет доступных кос');
  }
  const charges = scalp.instance.charges - 1;
  const remaining = updateLine(state, campaignId, {
    ...scalp, quantity: charges ? 1 : 0, instance: { id: scalpId, charges },
  });
  const next = updateLine(remaining, campaignId, {
    materialId: korredBraidId, materialName: 'Срезанная коса Корреда', note: material,
    sourceBookId: 'hamund-v2-ru', ruleSetId: 'hamund-v2', quantity: 1, unit: 'коса (1 фут)',
    instance: { id: operationId, charges: 0 },
  });
  return { ...next, campaigns: next.campaigns.map(c => c.id !== campaignId ? c : {
    ...c, history: [{
      id: operationId, kind: 'material-use', campaignId, subjectId: scalpId, outcome: 'success',
      timestamp, summary, changes: [
        { materialId: korredScalpId, materialName: 'Коса на скальпе Корреда', quantity: -1, unit: 'коса' },
        { materialId: korredBraidId, materialName: material, quantity: 1, unit: 'коса (1 фут)' },
      ],
    }, ...c.history],
  }) };
}
