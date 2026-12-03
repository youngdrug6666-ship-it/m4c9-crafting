import { privateTable } from "../privateRuntime/tables";
import { applyHarvest } from '../features/engine';
import type { Material, WorkspaceState } from '../types/catalog';

export const helianaLooseTrophies = privateTable<{ readonly 'suneater-featherfrond': { readonly name: string; readonly pdfPage: number; readonly condition: string; }; readonly 'magnetite-horn': { readonly name: string; readonly pdfPage: number; readonly condition: string; }; readonly 'ladys-veil': { readonly name: string; readonly pdfPage: number; readonly condition: string; readonly needsSuppliesConfirmation: true; }; readonly mimickey: { readonly name: string; readonly pdfPage: number; readonly condition: string; readonly needsSuppliesConfirmation: true; }; readonly 'collar-of-the-cat': { readonly name: string; readonly pdfPage: number; readonly condition: string; }; readonly 'second-chance': { readonly name: string; readonly pdfPage: number; readonly condition: string; }; readonly 'goo-luck-dice': { readonly name: string; readonly pdfPage: number; readonly condition: string; }; readonly tinytar: { readonly name: string; readonly pdfPage: number; readonly condition: string; }; }>("src/rulesets/helianaLooseTrophies.ts#helianaLooseTrophies@68fe1c5afbd6");

export function collectHelianaLooseTrophy(
  state: WorkspaceState, campaignId: string, operationId: string, encounter: string,
  trophy: keyof typeof helianaLooseTrophies, suppliesSettled: boolean, now: string,
) {
  const key = encounter.trim().normalize('NFC').toLowerCase();
  if (!key || !operationId.trim() || !Object.hasOwn(helianaLooseTrophies, trophy)) {
    throw new Error('Укажите встречу и найденный трофей');
  }
  const subjectId = `heliana:loose-trophy:${trophy}:${key}`;
  const campaign = state.campaigns.find(candidate => candidate.id === campaignId);
  if (!campaign) throw new Error('Кампания не найдена');
  const prior = state.campaigns.flatMap(candidate => candidate.history).find(record => record.id === operationId);
  if (prior) {
    if (prior.kind === 'harvest' && prior.subjectId === subjectId && prior.campaignId === campaignId) return state;
    throw new Error('ID операции принадлежит другому действию');
  }
  const definition = helianaLooseTrophies[trophy];
  if ('needsSuppliesConfirmation' in definition && !suppliesSettled) {
    throw new Error('Подтвердите учёт припасов или отключение этого правила');
  }
  if (campaign.history.some(record => record.kind === 'harvest' && record.subjectId === subjectId)) {
    throw new Error('Этот трофей уже записан для данной встречи');
  }
  const { name, pdfPage } = definition;
  const id = `heliana:trophy:${trophy}`;
  const material: Material = {
    id, name: { ru: name, en: name }, origin: 'user-import',
    source: { bookId: 'heliana-en-v2', page: pdfPage - 1 }, category: 'Готовый трофей',
    harvestEntryIds: [], recipeIds: [],
  };
  return applyHarvest(state, campaignId, operationId, {
    monsterId: subjectId, monsterName: `${name} · PDF ${pdfPage}`, outcome: 'success',
    lines: [{
      materialId: id, materialName: name, quantity: 1, unit: 'шт.',
      ruleSetId: 'heliana', sourceBookId: 'heliana-en-v2', instance: { id: operationId, charges: 0 },
    }],
    details: [],
  }, { materials: [material] }, now);
}
