import { privateTable } from "../privateRuntime/tables";
import { applyHelianaHarvestWithSupplies } from './helianaHarvestInventory';
import { resolveHelianaHarvest, type HelianaHarvestInput } from './helianaHarvesting';
import { applyHarvest } from '../features/engine';
import type { Material, WorkspaceState } from '../types/catalog';
import { helianaEssenceRow } from './helianaHarvestInventory';
import type { parseHelianaTypeHarvest } from '../private/helianaHarvestCatalog';

// EN PDF 422, 564–566: completed encounters use the mythic forms.
export const helianaKoboldzillaCr = privateTable<{ readonly 7: number; readonly 14: number; readonly 20: number; }>("src/rulesets/helianaKoboldzilla.ts#helianaKoboldzillaCr@2438dff980f2");

export const helianaKoboldzillaRewards = {
  'magik-oil': 'Magik Oil',
  'dimensional-doorknob': 'Dimensional Doorknob',
} as const;

const wreckageMultiplier = privateTable<{ readonly 7: number; readonly 14: number; readonly 20: number; }>("src/rulesets/helianaKoboldzilla.ts#wreckageMultiplier@e0ab572715f6");
type WreckageCheck = { huntLevel: keyof typeof wreckageMultiplier; checkTotal: number };

export function helianaKoboldzillaSalvageValue({ huntLevel, checkTotal }: WreckageCheck) {
  if (!Object.hasOwn(wreckageMultiplier, huntLevel) || !Number.isSafeInteger(checkTotal)) {
    throw new Error('Укажите уровень охоты и целый итог проверки');
  }
  const value = Math.max(0, checkTotal) * wreckageMultiplier[huntLevel];
  if (!Number.isSafeInteger(value)) throw new Error('Слишком большое значение добычи');
  return value;
}

// PDF 424 places these finished items in the wreckage or workshop as applicable.
export function collectHelianaKoboldzillaReward(
  state: WorkspaceState, campaignId: string, operationId: string, encounter: string,
  reward: keyof typeof helianaKoboldzillaRewards | 'precious-metals', now: string, wreckageCheck?: WreckageCheck,
) {
  const key = encounter.trim().normalize('NFC').toLowerCase();
  if (!key || !operationId.trim() || (reward !== 'precious-metals' && !Object.hasOwn(helianaKoboldzillaRewards, reward))) {
    throw new Error('Укажите встречу, операцию и найденный трофей');
  }
  const subjectId = `heliana:koboldzilla:reward:${reward}:${key}`;
  const campaign = state.campaigns.find(candidate => candidate.id === campaignId);
  if (!campaign) throw new Error('Кампания не найдена');
  const prior = state.campaigns.flatMap(candidate => candidate.history).find(record => record.id === operationId);
  if (prior) {
    if (prior.kind === 'harvest' && prior.subjectId === subjectId && prior.campaignId === campaignId) return state;
    throw new Error('ID операции принадлежит другому действию');
  }
  if (campaign.history.some(record => record.subjectId === subjectId && record.kind === 'harvest')) {
    throw new Error('Этот трофей уже записан для данной встречи');
  }
  const salvage = reward === 'precious-metals';
  if (salvage && !wreckageCheck) throw new Error('Укажите проверку Силы (Расследование)');
  const quantity = salvage ? helianaKoboldzillaSalvageValue(wreckageCheck!) : 1;
  const id = `heliana:trophy:${reward}`;
  const name = salvage ? 'Драгоценные металлы из обломков Кобольдзиллы' : helianaKoboldzillaRewards[reward];
  const material: Material = {
    id, name: { ru: name, en: name }, origin: 'user-import',
    source: { bookId: 'heliana-en-v2', page: 423 }, category: 'Готовый трофей',
    harvestEntryIds: [], recipeIds: [],
  };
  return applyHarvest(state, campaignId, operationId, {
    monsterId: subjectId, monsterName: salvage
      ? `${name} · уровень ${wreckageCheck!.huntLevel} · проверка ${wreckageCheck!.checkTotal} · PDF 424`
      : `Находка Кобольдзиллы: ${name} · PDF 424`, outcome: quantity ? 'success' : 'failure',
    lines: quantity ? [{
      materialId: id, materialName: name, quantity, unit: salvage ? 'зм эквивалента' : 'шт.',
      ruleSetId: 'heliana', sourceBookId: 'heliana-en-v2', ...(salvage ? {} : { instance: { id: operationId, charges: 0 } }),
    }] : [],
    details: [],
  }, { materials: [material] }, now);
}

// EN PDF 424. Null means the book sets no quantity limit.
export const helianaKoboldzillaParts = privateTable<{ readonly 'phial-of-oil': { readonly dc: number; readonly maximum: null; }; readonly plating: { readonly dc: number; readonly maximum: null; }; readonly tubing: { readonly dc: number; readonly maximum: null; }; readonly gearing: { readonly dc: number; readonly maximum: null; }; readonly instructions: { readonly dc: number; readonly maximum: number; }; readonly 'arcanothermic-core': { readonly dc: number; readonly maximum: number; }; readonly lifespark: { readonly dc: number; readonly maximum: number; }; }>("src/rulesets/helianaKoboldzilla.ts#helianaKoboldzillaParts@31c810a4b66a");

type TypeRow = ReturnType<typeof parseHelianaTypeHarvest>[number];
export function helianaKoboldzillaGenericParts(rows: readonly TypeRow[]) {
  const replaced = privateTable<Set<string>>("src/rulesets/helianaKoboldzilla.ts#replaced@13532ea6e545");
  return rows.filter(row => row.creatureType === 'construct' && !replaced.has(row.name));
}

export function resolveHelianaKoboldzillaHarvest(input: Omit<HelianaHarvestInput, 'components'> & {
  useSupplies?: boolean;
  orderedParts: readonly (keyof typeof helianaKoboldzillaParts | 'essence' | `heliana:construct:${string}`)[];
  huntLevel?: keyof typeof helianaKoboldzillaCr;
  typeCatalog?: readonly TypeRow[];
}) {
  const counts = new Map<string, number>();
  const generic = new Map(helianaKoboldzillaGenericParts(input.typeCatalog ?? []).map(row => [row.materialId, row]));
  const components = input.orderedParts.map(id => {
    const quantity = (counts.get(id) ?? 0) + 1;
    counts.set(id, quantity);
    if (id === 'essence') {
      if (!input.huntLevel || quantity !== 1) throw new Error('Укажите уровень охоты и выберите одну эссенцию');
      const essence = helianaEssenceRow(helianaKoboldzillaCr[input.huntLevel]);
      if (!essence) throw new Error('Неизвестный уровень охоты');
      return { ...essence, volatile: false };
    }
    const ordinary = generic.get(id);
    if (ordinary) return ordinary;
    if (!Object.hasOwn(helianaKoboldzillaParts, id)) throw new Error('Неизвестный компонент Кобольдзиллы');
    const rule = helianaKoboldzillaParts[id as keyof typeof helianaKoboldzillaParts];
    if (rule.maximum !== null && quantity > rule.maximum) throw new Error('Превышен предел добычи Кобольдзиллы');
    return { materialId: `heliana:koboldzilla:${id}`, componentDc: rule.dc, volatile: id === 'lifespark' };
  });
  const result = resolveHelianaHarvest({ ...input, components });
  return {
    ...result,
    rows: result.rows.map((row, index) => ({ ...row, volatile: components[index].volatile })),
  };
}

export function confirmHelianaKoboldzillaHarvest(
  state: WorkspaceState, campaignId: string, operationId: string, encounter: string,
  attempt: Omit<Parameters<typeof resolveHelianaKoboldzillaHarvest>[0], 'size'>,
  now: string,
) {
  const key = encounter.trim().normalize('NFC').toLowerCase();
  if (!key || !operationId.trim() || !attempt.orderedParts.length) throw new Error('Укажите встречу, операцию и добычу');
  const subjectId = `heliana:koboldzilla:${key}`;
  const campaign = state.campaigns.find(candidate => candidate.id === campaignId);
  if (!campaign) throw new Error('Кампания не найдена');
  const prior = state.campaigns.flatMap(candidate => candidate.history).find(record => record.id === operationId);
  if (prior) {
    if (prior.kind === 'harvest' && prior.campaignId === campaignId && prior.subjectId === subjectId) return state;
    throw new Error('ID операции принадлежит другому действию');
  }
  if (campaign.history.some(record => record.kind === 'harvest' && record.subjectId === subjectId)) {
    throw new Error('Добыча с этой туши уже записана');
  }
  const result = resolveHelianaKoboldzillaHarvest({ ...attempt, size: 'gargantuan' });
  const quantities = new Map<string, number>();
  for (const row of result.rows) {
    if (row.harvested) quantities.set(row.materialId, (quantities.get(row.materialId) ?? 0) + 1);
  }
  const materials: Material[] = [...quantities.keys()].map(id => {
    const ordinary = attempt.typeCatalog?.find(row => row.materialId === id);
    const essence = id.startsWith('heliana:essence:');
    return {
      id, name: { ru: ordinary?.name ?? (id.split(':')[2].replaceAll('-', ' ') + (essence ? ' essence' : '')) },
      origin: 'user-import', source: { bookId: 'heliana-en-v2', page: ordinary ? ordinary.pdfPage - 1 : essence ? 97 : 423 },
      category: 'Компонент', harvestEntryIds: [], recipeIds: [],
    };
  });
  return applyHelianaHarvestWithSupplies(state, campaignId, operationId, {
    monsterId: subjectId, monsterName: 'Кобольдзилла · PDF 424',
    outcome: quantities.size === 0 ? 'failure' : result.rows.every(row => row.harvested) ? 'success' : 'partial',
    lines: materials.map(material => ({
      materialId: material.id, materialName: material.name.ru, quantity: quantities.get(material.id)!,
      unit: 'шт.', ruleSetId: 'heliana', sourceBookId: 'heliana-en-v2',
    })),
    details: result.rows.map(row => ({ entryId: row.materialId, success: row.harvested })),
  }, { materials }, now, attempt.useSupplies ? (result.rows) : undefined);
}
