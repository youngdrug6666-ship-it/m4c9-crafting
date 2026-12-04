import type { InventoryLine, WorkspaceState } from '../types/catalog';
import { lineKey, updateLine } from './engine';

/** Manual GM adjustment; book operations retain their own transaction records. */
export function adjustManualStock(state: WorkspaceState, campaignId: string, line: InventoryLine, operationId: string, now: string): WorkspaceState {
  const campaign = state.campaigns.find(entry => entry.id === campaignId);
  if (!campaign) throw new Error('Кампания не найдена');
  if (!operationId || !Number.isFinite(Date.parse(now))) throw new Error('Не удалось записать изменение запасов');
  if (campaign.history.some(operation => operation.id === operationId)) return state;
  const previous = campaign.entries.find(entry => lineKey(entry) === lineKey(line));
  const updated = updateLine(state, campaignId, line);
  const delta = line.quantity - (previous?.quantity ?? 0);
  if (delta === 0 && previous?.note === line.note) return state;
  return {...updated, campaigns: updated.campaigns.map(entry => entry.id !== campaignId ? entry : {
    ...entry, history: [{
      id: operationId, campaignId, kind: 'material-use', subjectId: line.materialId,
      timestamp: now, outcome: 'success', summary: 'Ручное изменение запасов мастером',
      changes: delta ? [{materialId: line.materialId, materialName: line.materialName,
        quantity: delta, unit: line.unit, ...(line.instance ? {instance: line.instance} : {})}] : [],
    }, ...entry.history],
  })};
}
