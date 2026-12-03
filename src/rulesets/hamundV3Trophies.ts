import type { CampaignInventory, WorkspaceState } from '../types/catalog';
import type { VerifiedV3Row } from '../private/hamundV3Catalog';
import { v3StatblockKind } from '../data/hamundV3StatblockMetadata';

export interface V3Trophy {
  character: string;
  harvestId: string;
  materialId: string;
  creatureType: string;
  weightLb: number;
}

export function v3TrophyStock(campaign: CampaignInventory, row: Pick<VerifiedV3Row, 'id' | 'unit' | 'bookId'>): number {
  return campaign.entries.reduce((total, entry) => entry.materialId === row.id && entry.unit === row.unit &&
    entry.ruleSetId === 'hamund-v3' && entry.sourceBookId === row.bookId ? total + entry.quantity : total, 0);
}

export function v3TrophyCandidates(campaign: CampaignInventory, rows: readonly VerifiedV3Row[]) {
  const byId = new Map(rows.map(row => [row.id, row]));
  return campaign.history.filter(operation => operation.kind === 'harvest').flatMap(operation => operation.changes.flatMap(change => {
    const row = byId.get(change.materialId);
    const creatureType = row && v3StatblockKind(row.monsterId);
    const stock = row ? v3TrophyStock(campaign,row) : 0;
    return row && row.monsterId === operation.subjectId && change.unit === row.unit && change.quantity >= 1 && creatureType && row.weightLb !== null && row.weightLb < 10 && stock >= 1
      ? [{ harvestId: operation.id, materialId: row.id, name: row.name, creatureType, weightLb: row.weightLb, quantity: change.quantity, stock }]
      : [];
  }));
}

/** Harvest Trophy, EN PDF 111. The GM confirms participation and handling. */
export function designateV3Trophy(state: WorkspaceState, campaignId: string, rows: readonly VerifiedV3Row[], input: {
  character: string; charismaModifier: number; harvestId: string; materialId: string;
  helpedKill: boolean; oneHand: boolean; replacementIndex?: number;
}): WorkspaceState {
  const campaign = state.campaigns.find(c => c.id === campaignId);
  const character = input.character.trim();
  if (!campaign || !character || !Number.isSafeInteger(input.charismaModifier) || !input.helpedKill || !input.oneHand) {
    throw new Error('Укажите персонажа, модификатор Харизмы и подтвердите условия трофея');
  }
  const candidate = v3TrophyCandidates(campaign, rows).find(c => c.harvestId === input.harvestId && c.materialId === input.materialId);
  if (!candidate) throw new Error('Подходящий добытый компонент отсутствует');
  const trophies = campaign.hamundV3Trophies ?? [];
  const ownedByCharacter = trophies.filter(t => t.character === character);
  if (ownedByCharacter.some(t => t.harvestId === candidate.harvestId && t.materialId === candidate.materialId)) return state;
  const replacement = input.replacementIndex === undefined ? undefined : trophies[input.replacementIndex];
  if (input.replacementIndex !== undefined && replacement?.character !== character ||
      ownedByCharacter.length + (replacement ? 0 : 1) > Math.max(1, input.charismaModifier)) {
    throw new Error('Выберите трофей этого персонажа для замены');
  }
  if (trophies.filter(t => t.harvestId === candidate.harvestId && t.materialId === candidate.materialId).length >= candidate.quantity) {
    throw new Error('Вся добыча этой операции уже назначена трофеями');
  }
  if (trophies.filter(t => t !== replacement && t.materialId === candidate.materialId).length + 1 > candidate.stock) {
    throw new Error('В инвентаре недостаточно экземпляров этого трофея');
  }
  const trophy: V3Trophy = { character, harvestId: candidate.harvestId, materialId: candidate.materialId, creatureType: candidate.creatureType, weightLb: candidate.weightLb };
  const next = replacement ? trophies.map(t => t === replacement ? trophy : t) : [...trophies, trophy];
  return { ...state, campaigns: state.campaigns.map(c => c === campaign ? { ...c, hamundV3Trophies: next } : c) };
}
