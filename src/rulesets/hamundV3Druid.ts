import { privateTable } from "../privateRuntime/tables";
import { v3StatblockKind } from '../data/hamundV3StatblockMetadata';
import { updateLine } from '../features/engine';
import type { VerifiedV3Row } from '../private/hamundV3Catalog';
import type { CampaignInventory, WorkspaceState } from '../types/catalog';

const formTypes = privateTable<Set<string>>("src/rulesets/hamundV3Druid.ts#formTypes@668235c6e99d");

export const v3DruidHeartRule = () => privateTable<string>("src/components/HamundV3Druid.tsx#text@30e2ca2f6e365455");

export function v3DruidHeartKind(row: Pick<VerifiedV3Row,'id'|'monsterId'>) {
  const kind = v3StatblockKind(row.monsterId);
  return row.id === row.monsterId+'-heart' && kind && formTypes.has(kind) ? kind : undefined;
}

export function v3DruidHearts(campaign: CampaignInventory, rows: readonly VerifiedV3Row[]) {
  return rows.flatMap(row => {
    const kind = v3DruidHeartKind(row);
    if (!kind) return [];
    const line = campaign.entries.find(e => e.materialId === row.id && e.sourceBookId === row.bookId &&
      e.ruleSetId === 'hamund-v3' && e.unit === row.unit && !e.instance && e.quantity >= 1);
    return line ? [{ row, line, kind }] : [];
  });
}

/** Monstrous Wild Shape · Hamund III EN PDF 112. */
export function spendV3DruidHeart(state: WorkspaceState, campaignId: string, operationId: string,
  rows: readonly VerifiedV3Row[], input: { materialId: string; personallyHarvested: boolean; featureConfirmed: boolean }, timestamp: string): WorkspaceState {
  const summary = 'Чудовищный дикий облик · Хамунд III EN PDF 112';
  if (!operationId.trim()) throw new Error('Отсутствует отметка операции');
  const prior = state.campaigns.flatMap(c => c.history).find(h => h.id === operationId);
  if (prior) {
    if (prior.campaignId !== campaignId || prior.kind !== 'material-use' || prior.subjectId !== input.materialId || prior.summary !== summary) {
      throw new Error('Отметка принадлежит другой операции');
    }
    return state;
  }
  if (!input.personallyHarvested || !input.featureConfirmed) throw new Error('Подтвердите личную добычу и применение способности');
  const campaign = state.campaigns.find(c => c.id === campaignId);
  const candidate = campaign && v3DruidHearts(campaign, rows).find(c => c.row.id === input.materialId);
  if (!candidate) throw new Error('Нет подходящего сердца для этой формы');
  const { row, line } = candidate;
  const updated = updateLine(state, campaignId, { ...line, quantity: line.quantity - 1 });
  return { ...updated, campaigns: updated.campaigns.map(c => c.id !== campaignId ? c : {
    ...c, history: [{ id: operationId, kind: 'material-use', campaignId, subjectId: row.id,
      outcome: 'success', timestamp, summary,
      changes: [{ materialId: row.id, materialName: row.name, unit: line.unit, quantity: -1 }],
    }, ...c.history],
  }) };
}
