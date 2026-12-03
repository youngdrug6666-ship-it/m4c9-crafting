import { HamundHarvestingRuleSet,hamundSpiritPaperId,hamundEyestalkSelected, type HamundAttempt } from './bookRules';
import { applyHarvest, type HarvestResult } from '../features/engine';
import type { Material, WorkspaceState } from '../types/catalog';

/** Explicit bridge: no DEMO fallback and no cross-system material substitutions. */
export function confirmHamundHarvest(state: WorkspaceState, campaignId: string, operationId: string, attempt: HamundAttempt, materials: Material[], now: string, monsterName?: string): WorkspaceState {
  if(state.campaigns.some(c=>c.history.some(h=>h.id===operationId)))return state;
  const paper=state.campaigns.find(c=>c.id===campaignId)?.entries.find(e=>e.materialId===hamundSpiritPaperId&&e.ruleSetId==='hamund-v1'&&e.sourceBookId==='hamund-v1-ru'&&e.unit==='лист');
  const outcome = new HamundHarvestingRuleSet().evaluate({...attempt,spiritPaperStock:paper?.quantity??0});
  if (outcome.status === 'blocked') throw new Error(outcome.issues.join('; '));
  const lines = outcome.loot.map(part => {
    const material = materials.find(x => x.id === part.id);
    if (!material || material.origin !== 'user-import' || material.source.bookId !== 'hamund-v1-ru') throw new Error('Нет подтверждённого материала Хамунда');
    return { materialName: material.name.ru, materialId: material.id, quantity: part.quantity, unit: part.unit, ruleSetId: 'hamund-v1', sourceBookId: material.source.bookId };
  });
  const result: HarvestResult = { monsterName, monsterId: attempt.monsterId, outcome: !lines.length?'failure':outcome.missed.length===0?'success':'partial', lines, details: attempt.components.filter(p=>hamundEyestalkSelected(p.id,attempt.eyestalkRoll)).map(x => ({ entryId: x.id, success: outcome.loot.some(y => y.id === x.id) })) };
  const next=applyHarvest(state, campaignId, operationId, result, { materials }, now);
  if(!outcome.spiritPaperConsumed)return next;
  return {...next,campaigns:next.campaigns.map(c=>c.id!==campaignId?c:{...c,entries:c.entries.map(e=>e===paper||e.materialId===hamundSpiritPaperId&&e.ruleSetId==='hamund-v1'&&e.sourceBookId==='hamund-v1-ru'&&e.unit==='лист'?{...e,quantity:e.quantity-outcome.spiritPaperConsumed!}:e),history:c.history.map(h=>h.id!==operationId?h:{...h,changes:[...h.changes,{materialId:hamundSpiritPaperId,materialName:'Духовная бумага',quantity:-outcome.spiritPaperConsumed!,unit:'лист'}]})})};
}
