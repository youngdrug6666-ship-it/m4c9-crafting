import type { CampaignInventory, InventoryLine } from '../types/catalog';
import { lineKey } from './engine';

export function transferStock(campaign: CampaignInventory, request: {
  id: string; from: string; to: string; key: string; quantity: number; now: string;
}): CampaignInventory {
  if (campaign.history.some(operation => operation.id === request.id)) return campaign;
  const characters = campaign.characters ?? [];
  const from = request.from ? characters.find(character => character.id === request.from) : undefined;
  const to = request.to ? characters.find(character => character.id === request.to) : undefined;
  if (request.from === request.to || (request.from && !from) || (request.to && !to)) throw new Error('Выберите разные запасы.');
  const origin = from?.entries ?? campaign.entries;
  const target = to?.entries ?? campaign.entries;
  const item = origin.find(line => lineKey(line) === request.key);
  const quantity = request.quantity;
  if (!item || !Number.isFinite(quantity) || quantity <= 0 || quantity > item.quantity || (item.instance && quantity !== 1)) {
    throw new Error('У источника нет указанного количества.');
  }
  const existing = target.find(line => lineKey(line) === request.key);
  if (existing?.instance || (existing && existing.note !== item.note)) throw new Error('В запасах получателя уже есть запись с другими свойствами.');
  const remaining = item.quantity - quantity;
  const debit: InventoryLine[] = origin.flatMap(line => line !== item ? [line] : remaining > 0 ? [{ ...line, quantity: remaining }] : []);
  const credit = [...target.filter(line => line !== existing), { ...item, quantity: quantity + (existing?.quantity ?? 0) }];
  return {
    ...campaign,
    entries: from && to ? campaign.entries : from ? credit : debit,
    characters: characters.map(character => character === from ? { ...character, entries: debit } :
      character === to ? { ...character, entries: credit } : character),
    history: [{
      id: request.id, kind: 'transfer', campaignId: campaign.id, subjectId: item.materialId,
      outcome: 'success', timestamp: request.now,
      summary: 'Передача: ' + (from?.name ?? 'Общий запас') + ' → ' + (to?.name ?? 'Общий запас'),
      changes: [{ materialId: item.materialId, materialName: item.materialName, quantity, unit: item.unit }],
    }, ...campaign.history],
  };
}
