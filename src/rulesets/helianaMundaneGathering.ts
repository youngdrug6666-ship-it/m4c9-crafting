import { privateTable } from "../privateRuntime/tables";
// Heliana EN PDF 103–104. Terrain DC and equipment come from the chosen verified record.
export function resolveHelianaMundaneGathering(input: {
  checkTotal: number;
  dc: number;
  hasTool: boolean;
  hasMachinery: boolean;
}) {
  if (!Number.isSafeInteger(input.checkTotal) || !Number.isSafeInteger(input.dc) || input.dc <= 0) {
    throw new RangeError('Invalid Heliana gathering check');
  }
  if (!input.hasTool) return { status: 'missing-tool', units: 0, hours: 0 } as const;
  if (input.checkTotal < input.dc) return { status: 'failed', units: 0, hours: 8 } as const;
  return {
    status: input.hasMachinery ? 'refined' : 'unrefined',
    units: 5 * (1 + input.checkTotal - input.dc),
    hours: 8,
  } as const;
}
import { applyHarvest, lineKey, updateLine } from '../features/engine';
import { openHelianaCatalog } from '../private/helianaHarvestCatalog';
import type { Material, WorkspaceState } from '../types/catalog';
import { helianaAlloyIngots, helianaAlloyStock, type HelianaLongswordAlloy } from './helianaManufacturingInventory';

// EN PDF 104: both ores share the same terrain DC row.
export const helianaAlloyTerrainDc = privateTable<{ readonly arctic: number; readonly coast: number; readonly desert: number; readonly forest: number; readonly grassland: number; readonly hill: number; readonly jungle: number; readonly mountain: number; readonly swamp: number; readonly 'the-low': number; readonly urban: number; }>("src/rulesets/helianaMundaneGathering.ts#helianaAlloyTerrainDc@78885e3fd0f5");

export const helianaAlloyGatheringUnits = privateTable<{ readonly mithral: { readonly rawPounds: number; readonly refinedPounds: number; readonly refinedGp: number; }; readonly adamantine: { readonly rawPounds: number; readonly refinedPounds: number; readonly refinedGp: number; }; }>("src/rulesets/helianaMundaneGathering.ts#helianaAlloyGatheringUnits@1bc46ceca77a");

const gatheringTerrains = Object.keys(helianaAlloyTerrainDc) as (keyof typeof helianaAlloyTerrainDc)[];
const gatheringGroups = privateTable<{ readonly fibres: { readonly tool: string; readonly machinery: string; readonly product: "cloth"; }; readonly ore: { readonly tool: string; readonly machinery: string; readonly product: "ingots"; }; readonly wood: { readonly tool: string; readonly machinery: string; readonly product: "timber"; }; }>("src/rulesets/helianaMundaneGathering.ts#gatheringGroups@ed79c25142eb");
type GatheringRow = { name: string; group: keyof typeof gatheringGroups; dc: number[];
  rawLb: number; refinedLb: number; refinedCp: number };

export function parseHelianaGatheringTable(text: string): GatheringRow[] {
  const input = JSON.parse(text.replace(/^\uFEFF/, ''));
  if (input?.source !== 'Heliana EN v2_01' || input.pdfPage !== 104 ||
      !Array.isArray(input.terrains) || input.terrains.join(',') !== gatheringTerrains.join(',') ||
      !Array.isArray(input.rows) || !input.rows.length) throw new Error('Неверная таблица добычи Heliana · PDF 104');
  const names = new Set<string>();
  return input.rows.flatMap((row: Omit<GatheringRow, 'name'> & { ingredients: string[] }) => {
    if (!row || !Object.hasOwn(gatheringGroups, row.group) || !Array.isArray(row.ingredients) || !row.ingredients.length ||
        !Array.isArray(row.dc) || row.dc.length !== gatheringTerrains.length ||
        row.dc.some(value => !Number.isSafeInteger(value) || value <= 0) ||
        ![row.rawLb, row.refinedLb, row.refinedCp].every(value => Number.isFinite(value) && value > 0)) {
      throw new Error('Повреждена строка добычи Heliana');
    }
    return row.ingredients.map(name => {
      if (typeof name !== 'string' || !/^[a-z]+(?: [a-z]+)*$/.test(name) || names.has(name)) {
        throw new Error('Неверное или повторное название сырья');
      }
      names.add(name);
      return { name, group: row.group, dc: row.dc, rawLb: row.rawLb, refinedLb: row.refinedLb, refinedCp: row.refinedCp };
    });
  });
}

export function helianaGatheringTerms(row: GatheringRow, terrain: keyof typeof helianaAlloyTerrainDc) {
  return { ...gatheringGroups[row.group], dc: row.dc[gatheringTerrains.indexOf(terrain)] };
}

export async function loadHelianaGatheringText(): Promise<string | undefined> {
  const db = await openHelianaCatalog();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction('catalog').objectStore('catalog').get('mundane-gathering');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally { db.close(); }
}

export async function saveHelianaGatheringText(text: string) {
  const rows = parseHelianaGatheringTable(text);
  const db = await openHelianaCatalog();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('catalog', 'readwrite');
      transaction.objectStore('catalog').put(text, 'mundane-gathering');
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
    });
    return rows;
  } finally { db.close(); }
}

type GatheringFind = { naturalRoll: number; level: number; name: string };

export function confirmHelianaAlloyGathering(
  state: WorkspaceState, campaignId: string, operationId: string, site: string,
  attempt: { alloy: HelianaLongswordAlloy; terrain: keyof typeof helianaAlloyTerrainDc;
    checkTotal: number; hasTool: boolean; hasMachinery: boolean; find?: GatheringFind }, now: string,
) {
  const units = helianaAlloyGatheringUnits[attempt.alloy];
  if (!units || !Object.hasOwn(helianaAlloyIngots, attempt.alloy)) throw new Error('Неизвестный металл');
  return confirmHelianaGathering(state, campaignId, operationId, site, {
    ...attempt, row: { name: attempt.alloy, group: 'ore', dc: Object.values(helianaAlloyTerrainDc),
      rawLb: units.rawPounds, refinedLb: units.refinedPounds, refinedCp: units.refinedGp * 100 },
  }, now);
}

export function confirmHelianaGathering(
  state: WorkspaceState, campaignId: string, operationId: string, site: string,
  attempt: { row: GatheringRow; terrain: keyof typeof helianaAlloyTerrainDc;
    checkTotal: number; hasTool: boolean; hasMachinery: boolean; find?: GatheringFind }, now: string,
) {
  const location = site.trim().normalize('NFC');
  if (!location || !operationId.trim() || !Object.hasOwn(gatheringGroups, attempt.row.group) ||
      !Object.hasOwn(helianaAlloyTerrainDc, attempt.terrain)) throw new Error('Укажите местность, место добычи и знакомый металл');
  const name = attempt.row.name;
  const alloy = name === 'mithral' || name === 'adamantine' ? name : undefined;
  const subjectId = `heliana:${alloy ? 'alloy-gathering' : 'gathering'}:${name}:${location}`;
  const prior = state.campaigns.flatMap(campaign => campaign.history).find(record => record.id === operationId);
  if (prior) {
    if (prior.kind === 'harvest' && prior.campaignId === campaignId && prior.subjectId === subjectId) return state;
    throw new Error('ID операции принадлежит другому действию');
  }
  const { dc, tool } = helianaGatheringTerms(attempt.row, attempt.terrain);
  const result = resolveHelianaMundaneGathering({ ...attempt, dc });
  if (result.status === 'missing-tool') throw new Error(`Для добычи требуется инструмент: ${tool}`);
  if (!Number.isSafeInteger(result.units)) throw new Error('Слишком большое количество руды');
  const { raw, refined } = helianaGatheringStock(attempt.row);
  const line = result.status === 'unrefined' ? raw : refined;
  const material: Material = {
    id: line.materialId, name: { ru: line.materialName }, origin: 'user-import',
    source: { bookId: 'heliana-en-v2', page: 103 }, category: 'Обычное сырьё',
    harvestEntryIds: [], recipeIds: [],
  };
  const find = attempt.find;
  if (find && (find.naturalRoll !== 20 || !Number.isInteger(find.level) || find.level < 1 || find.level > 20 || !find.name.trim())) {
    throw new Error('Для находки укажите натуральную 20, уровень персонажа и название');
  }
  const summary = find ? `${find.name.trim()} · ${10 * find.level} зм · натуральная 20` : undefined;
  const findLine = summary && {
    ...line, materialId: 'heliana:gathering:rare-find', materialName: summary,
    quantity: 1, instance: { id: operationId, charges: 0 },
  };
  const materials = findLine ? [material, { ...material, id: findLine.materialId, name: { ru: findLine.materialName } }] : [material];
  return applyHarvest(state, campaignId, operationId, {
    monsterId: subjectId, outcome: result.units ? 'success' : 'failure',
    monsterName: `${location} · ${name} · ${attempt.terrain} · СЛ ${dc} · итог ${attempt.checkTotal} · ${result.hours} ч · PDF 103–104${summary ? ` · ${summary}` : ''}`,
    lines: [...(result.units ? [{ ...line, quantity: result.units }] : []), ...(findLine ? [findLine] : [])],
    details: [],
  }, { materials }, now);
}


export function helianaGatheringStock(row: GatheringRow) {
  const { name, group } = row;
  const { product } = gatheringGroups[group];
  const alloy = name === 'mithral' || name === 'adamantine' ? name : undefined;
  const slug = name.replaceAll(' ', '-');
  const refined = alloy ? helianaAlloyStock(alloy) : { materialId: `heliana:refined:${slug}-${product}`,
    materialName: `${name} · ${product}`, ruleSetId: 'heliana', sourceBookId: 'heliana-en-v2', unit: 'шт.' };
  const raw = { ...refined,
    materialId: alloy ? `heliana:raw:${alloy}-ore` : `heliana:raw:${slug}`,
    materialName: alloy === 'mithral' ? 'Мифриловая руда · Heliana' : alloy === 'adamantine' ? 'Адамантиновая руда · Heliana' : `${name} · сырьё`,
  };
  return { raw, refined };

}

export function confirmHelianaRefinement(
  state: WorkspaceState, campaignId: string, operationId: string, row: GatheringRow,
  units: number, hasMachinery: boolean, now: string,
): WorkspaceState {
  const subjectId = `heliana:refinement:${row.name}`;
  if (!operationId.trim()) throw new Error('Нет ID операции');
  const prior = state.campaigns.flatMap(campaign => campaign.history).find(record => record.id === operationId);
  if (prior) {
    if (prior.subjectId === subjectId && prior.campaignId === campaignId && prior.kind === 'craft') return state;
    throw new Error('ID операции принадлежит другому действию');
  }
  if (!hasMachinery || !Number.isSafeInteger(units) || units <= 0) throw new Error('Подтвердите оборудование и число единиц');
  const campaign = state.campaigns.find(candidate => candidate.id === campaignId);
  if (!campaign) throw new Error('Кампания не найдена');
  const { raw, refined } = helianaGatheringStock(row);
  const rawLine = campaign.entries.find(entry => lineKey(entry) === lineKey(raw));
  const refinedUnits = campaign.entries.find(entry => lineKey(entry) === lineKey(refined))?.quantity ?? 0;
  if (!rawLine || rawLine.quantity < units) throw new Error('Недостаточно сырья');
  let next = updateLine(state, campaignId, { ...rawLine, quantity: rawLine.quantity - units });
  next = updateLine(next, campaignId, { ...refined, quantity: refinedUnits + units });
  return {
    ...next, campaigns: next.campaigns.map(candidate => candidate.id !== campaignId ? candidate : {
      ...candidate, history: [{
        id: operationId, campaignId, kind: 'craft' as const, subjectId, timestamp: now, outcome: 'success' as const,
        summary: `${row.name}: обработано ${units} · ${gatheringGroups[row.group].machinery} · PDF 103–104`,
        changes: [{ ...rawLine, quantity: -units }, { ...refined, quantity: units }],
      }, ...candidate.history],
    }),
  };
}
