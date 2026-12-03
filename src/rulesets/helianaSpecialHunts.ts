import { privateTable } from "../privateRuntime/tables";
import { applyHelianaHarvestWithSupplies } from './helianaHarvestInventory';
import type { Material, WorkspaceState } from '../types/catalog';
import { resolveHelianaHarvest, type HelianaHarvestInput } from './helianaHarvesting';
import { helianaEssenceRow } from './helianaHarvestInventory';
import type { parseHelianaTypeHarvest } from '../private/helianaHarvestCatalog';

type Hunt = { pdf: number; name: string; parts: Record<string, readonly [dc: number, maximum: number | null]> };
export const helianaSpecialHunts = privateTable<{ suneater: { pdf: number; name: string; parts: { flesh: [number, null]; 'pouch-of-feathers': [number, number]; beak: [number, number]; featherfrond: [number, number]; sinew: [number, number]; }; }; 'magnetite-dragon': { pdf: number; name: string; parts: { flesh: [number, null]; bone: [number, number]; 'pouch-of-scales': [number, number]; horn: [number, number]; }; }; 'tavern-mimic': { pdf: number; name: string; parts: { 'pouch-of-teeth': [number, null]; tongue: [number, number]; stomach: [number, number]; brain: [number, number]; skin: [number, number]; }; }; 'pygmy-rakshasa': { pdf: number; name: string; parts: { eye: [number, number]; 'pouch-of-claws': [number, number]; tail: [number, number]; sinew: [number, number]; brain: [number, number]; soul: [number, number]; }; }; dreamholder: { pdf: number; name: string; parts: { subeye: [number, number]; bone: [number, number]; brain: [number, number]; hide: [number, number]; 'main-eye': [number, number]; }; }; polyhedrooze: { pdf: number; name: string; parts: { 'gooey-wishbone': [number, number]; 'phial-of-acid': [number, null]; 'phial-of-mucus': [number, null]; vesicle: [number, number]; membrane: [number, null]; }; }; 'veiled-lady': { pdf: number; name: string; parts: { 'pouch-of-hyphae': [number, null]; 'pouch-of-spores': [number, null]; 'ladys-veil': [number, number]; 'spore-filled-gills': [number, number]; membrane: [number, number]; }; }; 'tar-rasque': { pdf: number; name: string; parts: { tinytar: [number, null]; 'pouch-of-claws': [number, number]; marrow: [number, number]; 'volatile-mote-of-tar': [number, number]; 'pouch-of-teeth': [number, number]; 'core-of-tar': [number, number]; }; }; }>("src/rulesets/helianaSpecialHunts.ts#helianaSpecialHunts@6883362ff458");

export type HelianaSpecialAttempt = Omit<HelianaHarvestInput, 'components'> & {
  useSupplies?: boolean;
  hunt: keyof typeof helianaSpecialHunts;
  orderedParts: readonly string[];
  variant?: string;
  typeCatalog?: ReturnType<typeof parseHelianaTypeHarvest>;
};

export const helianaSpecialHuntTypes = privateTable<{ readonly suneater: "fey"; readonly 'magnetite-dragon': "dragon"; readonly 'tavern-mimic': "monstrosity"; readonly 'pygmy-rakshasa': "fiend"; readonly dreamholder: "aberration"; readonly 'veiled-lady': "plant"; readonly 'tar-rasque': "elemental"; readonly polyhedrooze: "ooze"; }>("src/rulesets/helianaSpecialHunts.ts#helianaSpecialHuntTypes@b29f9f30b933");

export function helianaSpecialHuntGenericParts(hunt: HelianaSpecialAttempt['hunt'], catalog: NonNullable<HelianaSpecialAttempt['typeCatalog']>) {
  const special = helianaSpecialHunts[hunt].parts;
  return catalog.filter(row => row.creatureType === helianaSpecialHuntTypes[hunt] &&
    !Object.hasOwn(special, row.name.replaceAll(' ', '-')));
}

type Variant = { label: string; size: HelianaSpecialAttempt['size']; cr: number; pdf: number; huntCr?: number; sides?: number };
export const helianaSpecialHuntVariants: Record<HelianaSpecialAttempt['hunt'], Record<string, Variant>> = privateTable<Record<HelianaSpecialAttempt['hunt'], Record<string, Variant>>>("src/rulesets/helianaSpecialHunts.ts#helianaSpecialHuntVariants@f6415ca75967");

export function resolveHelianaSpecialHunt(attempt: HelianaSpecialAttempt) {
  const hunt: Hunt = helianaSpecialHunts[attempt.hunt];
  const variant = attempt.variant && Object.hasOwn(helianaSpecialHuntVariants[attempt.hunt], attempt.variant)
    ? helianaSpecialHuntVariants[attempt.hunt][attempt.variant] : undefined;
  if (attempt.variant && !variant) throw new Error('Неизвестный вариант существа');
  const counts = new Map<string, number>();
  const ordinary = new Map(helianaSpecialHuntGenericParts(attempt.hunt, attempt.typeCatalog ?? [])
    .map(row => [row.materialId, row]));
  const components = attempt.orderedParts.map(id => {
    const count = (counts.get(id) ?? 0) + 1;
    counts.set(id, count);
    if (id === 'essence') {
      const essence = variant && helianaEssenceRow(variant.cr);
      if (!essence || count !== 1 || (variant?.huntCr !== undefined &&
          helianaEssenceRow(variant.huntCr)?.materialId !== essence.materialId)) throw new Error('Нужен подтверждённый вариант для одной эссенции');
      return essence;
    }
    const generic = ordinary.get(id);
    if (generic) return generic;
    if (!Object.hasOwn(hunt.parts, id)) throw new Error('Компонент не входит в таблицу охоты');
    const [componentDc, maximum] = hunt.parts[id];
    const limit = attempt.hunt === 'polyhedrooze' && id === 'membrane' ? variant?.sides : maximum;
    if (limit === undefined) throw new Error('Для мембраны укажите форму полигедрослизи');
    if (limit !== null && count > limit) throw new Error('Превышен предел компонента');
    return { materialId: `heliana:${attempt.hunt.replaceAll('-', '')}:${id}`, componentDc };
  });
  return resolveHelianaHarvest({ ...attempt, size: variant?.size ?? (attempt.hunt === 'veiled-lady' ? 'huge' : attempt.size), components });
}

export function confirmHelianaSpecialHunt(
  state: WorkspaceState, campaignId: string, operationId: string, encounter: string,
  attempt: HelianaSpecialAttempt, now: string,
) {
  const key = encounter.trim().normalize('NFC').toLowerCase();
  if (!key || !operationId.trim() || !attempt.orderedParts.length) throw new Error('Укажите встречу и добычу');
  const subjectId = `heliana:special-hunt:${attempt.hunt}:${key}`;
  const campaign = state.campaigns.find(item => item.id === campaignId);
  if (!campaign) throw new Error('Кампания не найдена');
  const prior = state.campaigns.flatMap(item => item.history).find(record => record.id === operationId);
  if (prior) {
    if (prior.kind === 'harvest' && prior.campaignId === campaignId && prior.subjectId === subjectId) return state;
    throw new Error('ID операции принадлежит другому действию');
  }
  if (campaign.history.some(record => record.kind === 'harvest' && record.subjectId === subjectId)) {
    throw new Error('Добыча с этой туши уже записана');
  }
  const hunt = helianaSpecialHunts[attempt.hunt];
  const { rows } = resolveHelianaSpecialHunt(attempt);
  const quantities = new Map<string, number>();
  for (const row of rows) if (row.harvested) quantities.set(row.materialId, (quantities.get(row.materialId) ?? 0) + 1);
  const materials: Material[] = [...quantities.keys()].map(id => ({
    id, name: { ru: attempt.typeCatalog?.find(row => row.materialId === id)?.name ??
      id.split(':')[2].replaceAll('-', ' ') + (id.startsWith('heliana:essence:') ? ' essence' : '') }, origin: 'user-import',
    source: { bookId: 'heliana-en-v2', page: id.startsWith('heliana:essence:') ? 97 :
      (attempt.typeCatalog?.find(row => row.materialId === id)?.pdfPage ?? hunt.pdf) - 1 },
    category: 'Компонент', harvestEntryIds: [], recipeIds: [],
  }));
  return applyHelianaHarvestWithSupplies(state, campaignId, operationId, {
    monsterId: subjectId, monsterName: `${hunt.name} · PDF ${hunt.pdf}`,
    outcome: !quantities.size ? 'failure' : rows.every(row => row.harvested) ? 'success' : 'partial',
    lines: materials.map(material => ({
      materialId: material.id, materialName: material.name.ru, quantity: quantities.get(material.id)!,
      unit: 'шт.', ruleSetId: 'heliana', sourceBookId: 'heliana-en-v2',
    })),
    details: rows.map(row => ({ entryId: row.materialId, success: row.harvested })),
  }, { materials }, now, attempt.useSupplies ? (rows) : undefined);
}
