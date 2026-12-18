import { helianaHarvestSkills } from '../rulesets/helianaHarvesting';

type CreatureType = keyof typeof helianaHarvestSkills;

// EN v2.01 PDF 101–102. Earlier exports retained E+ but lost the adjacent v.
const combinedMarkers = new Map([
  ['heliana:giant:heart',101],['heliana:plant:pouch-of-pollen',102],
  ['heliana:plant:pouch-of-spores',102],['heliana:undead:undying-heart',102],
]);

export function parseHelianaTypeHarvest(text: string) {
  const input: unknown = JSON.parse(text.replace(/^\uFEFF/, ''));
  if (!input || typeof input !== 'object' || !('tables' in input) || !Array.isArray(input.tables) ||
      !('source' in input) || input.source !== 'Heliana EN v2_01') {
    throw new Error('Invalid Heliana table file');
  }
  const types = new Set<CreatureType>();
  const ids = new Set<string>();
  const rows = input.tables.flatMap(table => {
    if (!Array.isArray(table) || table.length !== 3) throw new Error('Invalid Heliana table');
    const [creatureType, pdfPage, groups] = table;
    if (typeof creatureType !== 'string' || !Object.hasOwn(helianaHarvestSkills, creatureType) ||
        types.has(creatureType as CreatureType) || !Number.isInteger(pdfPage) || pdfPage < 99 || pdfPage > 102 ||
        !groups || typeof groups !== 'object' || Array.isArray(groups)) {
      throw new Error('Invalid Heliana table metadata');
    }
    types.add(creatureType as CreatureType);
    return Object.entries(groups).flatMap(([dc, values]) => {
      if (!/^(5|10|15|20|25)$/.test(dc) || typeof values !== 'string') {
        throw new Error(`Invalid Heliana DC group for ${creatureType}`);
      }
      return values.split(';').flatMap(value => {
        const match = /^([a-z]+(?:[ /-][a-z]+)*?)(?: (E\+?\*?|vE\+\*?|v|\*\*))?$/.exec(value);
        if (!match) throw new Error(`Invalid Heliana component on PDF ${pdfPage}`);
        const [, name, rawMarker = ''] = match;
        const marker = rawMarker.startsWith('vE') ? rawMarker.slice(1) : rawMarker;
        const elemental = creatureType === 'elemental' && pdfPage === 100
          ? /^(volatile mote|core) of air\/earth\/fire\/water$/.exec(name) : null;
        const names = elemental ? ['air', 'earth', 'fire', 'water'].map(element => `${elemental[1]} of ${element}`) : [name];
        return names.map(componentName => {
          const materialId = `heliana:${creatureType}:${componentName.replaceAll(/[^a-z]+/g, '-')}`;
          if (ids.has(materialId)) throw new Error(`Duplicate Heliana component: ${materialId}`);
          ids.add(materialId);
          return {
            materialId, name: componentName, creatureType: creatureType as CreatureType,
            componentDc: Number(dc), pdfPage: Number(pdfPage), marker,
            volatile: rawMarker.startsWith('v') ||
              (marker.startsWith('E+') && combinedMarkers.get(materialId)===pdfPage),
          };
        });
      });
    });
  });
  return rows;
}

export function openHelianaCatalog(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('m4c9-heliana', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('catalog');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadHelianaHarvestText(): Promise<string | undefined> {
  const db = await openHelianaCatalog();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction('catalog').objectStore('catalog').get('type-harvest');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally { db.close(); }
}

export async function saveHelianaHarvestText(text: string) {
  const rows = parseHelianaTypeHarvest(text);
  if (!rows.length) throw new Error('Каталог Heliana пуст');
  const db = await openHelianaCatalog();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('catalog', 'readwrite');
      tx.objectStore('catalog').put(text, 'type-harvest');
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    return rows;
  } finally { db.close(); }
}
