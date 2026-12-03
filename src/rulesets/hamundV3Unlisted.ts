import { privateTable } from "../privateRuntime/tables";
/** Hamund III PDF134. These are defaults for parts absent from a creature's table. */
export const unlistedPartDcs = privateTable<{ readonly liquid: number; readonly softTissue: number; readonly hardTissue: number; readonly bone: number; readonly eye: number; readonly organ: number; readonly simpleLimb: number; readonly hide: number; readonly complexLimb: number; readonly brain: number; }>("src/rulesets/hamundV3Unlisted.ts#unlistedPartDcs@44d0991aa346");

export const unlistedLiquidFlasks = privateTable<{ readonly tiny: number; readonly small: number; readonly medium: number; readonly large: number; readonly huge: number; readonly gargantuan: number; }>("src/rulesets/hamundV3Unlisted.ts#unlistedLiquidFlasks@004772f2a526");

import { applyHarvest } from '../features/engine';
import type { Material, WorkspaceState } from '../types/catalog';
import { v3CorpseKeys } from './hamundV3Corpse';

export interface UnlistedPartAttempt {
  corpseId: string;
  monsterName: string;
  partName: string;
  category: keyof typeof unlistedPartDcs;
  dc: number;
  total: number;
  quantity: number;
  suitableFirstAttempt: boolean;
}

export function confirmUnlistedPart(state: WorkspaceState, campaignId: string,
  attempt: UnlistedPartAttempt, now: string): WorkspaceState {
  const { corpseId, table, clockwork, unlisted: operationId } = v3CorpseKeys(campaignId, attempt.corpseId);
  if (state.campaigns.find(c=>c.id===campaignId)?.history.some(record=>record.id===clockwork&&record.outcome==='success')) {
    throw new Error('EN PDF 14: механизм сохранён целиком для ремонта');
  }
  const monsterName = attempt.monsterName.trim();
  const partName = attempt.partName.trim();
  if (!monsterName || monsterName.length > 120 ||
      !partName || partName.length > 120 || !Object.hasOwn(unlistedPartDcs, attempt.category) ||
      !attempt.suitableFirstAttempt || !Number.isSafeInteger(attempt.dc) || attempt.dc < 1 ||
      !Number.isSafeInteger(attempt.total) || !Number.isSafeInteger(attempt.quantity) || attempt.quantity < 1) {
    throw new Error('PDF134: подтвердите пригодность, первую попытку, СЛ, итог и количество');
  }
  if (state.campaigns.find(c => c.id === campaignId)?.history.some(record => record.id === table)) {
    throw new Error('PDF5: разделка этой туши уже записана в книжной таблице');
  }
  const materialId = 'hamund-v3-unlisted-' + encodeURIComponent(JSON.stringify([corpseId, attempt.category]));
  const bookId = 'hamund-v3-ru';
  const material: Material = {
    id: materialId, name: { ru: partName }, origin: 'user-import', source: { bookId, page: 133 },
    category: 'Трофей мастера', harvestEntryIds: [], recipeIds: [],
  };
  const success = attempt.total >= attempt.dc;
  const next = applyHarvest(state, campaignId, operationId, {
    monsterId: 'hamund-v3-unlisted:'+corpseId, monsterName: monsterName+' · '+partName,
    outcome: success ? 'success' : 'failure', details: [],
    lines: success ? [{
      materialId, materialName: partName, ruleSetId: 'hamund-v3', sourceBookId: bookId,
      quantity: attempt.quantity, unit: attempt.category === 'liquid' ? 'флакон' : 'шт',
    }] : [],
  }, { materials: [material] }, now);
  if (next === state) return state;
  return { ...next, campaigns: next.campaigns.map(campaign => campaign.id !== campaignId ? campaign : {
    ...campaign, history: campaign.history.map(record => record.id !== operationId ? record : {
      ...record, summary: record.summary + ' · PDF134 · СЛ ' + attempt.dc + ' · итог ' + attempt.total,
    }),
  }) };
}
