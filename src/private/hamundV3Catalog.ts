import { mergeV3Quests, parseV3Quests, type Quest } from './hamundV3Quests';
import { correctV3RecipeQuantity, parseV3Recipes, philterOfLoveRecipeId, type VerifiedV3Recipe } from './hamundV3Recipes';
import type { V3HarvestRow } from '../rulesets/hamundVol3';
import { correctV3TrinketTable,mergeV3Trinkets,parseV3Trinkets,type TrinketTable } from './hamundV3Trinkets';

export interface VerifiedV3Row extends V3HarvestRow {
  bookId: 'hamund-v3-ru';
  monsterName: string;
  monsterNameEn: string;
  name: string;
  priceGp: number | null;
  weightLb: number | null;
  source: { pdfPage: number; printedPage: number };
  verification: 'visual-table-review';
}

function applyVerifiedSourceCorrections(row: VerifiedV3Row): VerifiedV3Row {
  // English PDF 72 gives the Venom Troll the same heart weight as the other trolls.
  if (row.id === 'hamund-v3-venom-troll-heart' && row.source.pdfPage === 81 && row.weightLb === 7) {
    return {...row, weightLb:12};
  }
  // English PDF 71 uses the same blood price and heart weight for both trolls.
  if ((row.monsterId === 'hamund-v3-dire-troll' && row.source.pdfPage === 80) ||
      (row.monsterId === 'hamund-v3-rot-troll' && row.source.pdfPage === 79)) {
    if (row.id === row.monsterId + '-blood' && row.priceGp === 30) return {...row, priceGp:7};
    if (row.id === row.monsterId + '-heart' && row.weightLb === 7) return {...row, weightLb:12};
  }
  // English PDF 64 lists Primal Loneliness at 450 gp.
  if (row.id === 'hamund-v3-the-lonely-loneliness' && row.source.pdfPage === 85 && row.priceGp === 1000) {
    return {...row, priceGp:450};
  }
  // English PDF 56–57 distinguishes the slime yields of the three Oblex ages.
  if (row.source.pdfPage === 65 && row.quantity === 5) {
    if (row.id === 'hamund-v3-oblex-spawn-slime') return {...row, quantity:1};
    if (row.id === 'hamund-v3-adult-oblex-slime') return {...row, quantity:3};
  }
  // English PDF 33: invoking the sacrificial spirit destroys the item.
  if (row.id === 'hamund-v3-merregon-sacrificial-spirit' && row.source.pdfPage === 45 &&
      row.container === 'spirit-paper' && row.quantity === 1 && row.uses === undefined) {
    return {...row, uses: 1};
  }
  // English PDF 17–18: releasing the chained soul destroys its spirit paper.
  if ((row.source.pdfPage === 50 || row.source.pdfPage === 51) &&
      row.id === row.monsterId + '-bound-soul' &&
      ['hamund-v3-deathlock', 'hamund-v3-deathlock-mastermind', 'hamund-v3-deathlock-wight'].includes(row.monsterId) &&
      row.container === 'spirit-paper' && row.quantity === 1 && row.uses === undefined) {
    return {...row, uses: 1};
  }
  // English PDF 10–11 differs from the corresponding Russian tables.
  if (row.id === 'hamund-v3-astral-dreadnought-tooth' && row.source.pdfPage === 10 && row.quantity === 20) {
    return {...row, quantity: 10};
  }
  if (row.id === 'hamund-v3-berbalang-ear' && row.source.pdfPage === 11 && row.priceGp === 0.05) {
    return {...row, priceGp: 0.5};
  }
  if (row.id === 'hamund-v3-berbalang-brain' && row.source.pdfPage === 11 && row.quantity === 1 && row.uses === undefined) {
    return {...row, uses: 1};
  }
  if (((row.id === 'hamund-v3-oaken-bolter-explosive-core' && row.source.pdfPage === 53) ||
       (row.id === 'hamund-v3-bronze-scout-voltaic-core' && row.source.pdfPage === 52)) &&
      row.quantity === 1 && row.uses === undefined) {
    return {...row, uses: 1};
  }
  return row;
}

export function parseV3HarvestRows(text: string): VerifiedV3Row[] {
  const rows = JSON.parse(text) as VerifiedV3Row[];
  if (!Array.isArray(rows) || !rows.length) throw new Error('Пакет разделки тома III пуст или повреждён');
  const ids = new Set<string>();
  for (const row of rows) {
    if (!row || row.bookId !== 'hamund-v3-ru' || row.verification !== 'visual-table-review' ||
        typeof row.monsterId !== 'string' || !/^hamund-v3-[a-z0-9-]+$/.test(row.monsterId) ||
        typeof row.id !== 'string' || !row.id.startsWith(row.monsterId+'-') || ids.has(row.id) ||
        ![row.name,row.monsterName,row.monsterNameEn,row.unit].every(s=>typeof s==='string'&&s.trim()) ||
        (row.dc===null
          ? !((row.collectionPlane==='abyss'&&row.source?.pdfPage>=24&&row.source.pdfPage<=28)||
              (row.collectionPlane==='nine-hells'&&row.source?.pdfPage>=48&&row.source.pdfPage<=49))||row.container!==undefined
          : !Number.isSafeInteger(row.dc)||row.dc<1)||!Number.isFinite(row.quantity)||row.quantity<=0 ||
        ![row.priceGp,row.weightLb].every(v=>v===null||typeof v==='number'&&Number.isFinite(v)&&v>=0) ||
        !Number.isInteger(row.source?.pdfPage)||row.source.pdfPage<9||row.source.pdfPage>99||
        row.source.printedPage!==row.source.pdfPage-1 ||
        row.repeatSpiritCollection!==undefined&&(row.repeatSpiritCollection!==true||row.container!=='spirit-paper'||
          row.quantity!==1||row.dc!==10||!['hamund-v3-adult-oblex-memories','hamund-v3-elder-oblex-memories'].includes(row.id)) ||
        row.requiresLightningDischarge!==undefined&&(row.requiresLightningDischarge!==true||
          row.id!=='hamund-v3-bronze-scout-voltaic-core'||row.source.pdfPage!==52) ||
        row.requiresPhoenixInvestigation!==undefined&&(row.requiresPhoenixInvestigation!==true||
          row.monsterId!=='hamund-v3-phoenix'||row.source.pdfPage!==31) ||
        row.collectionPlane!==undefined&&row.collectionPlane!=='abyss'&&row.collectionPlane!=='nine-hells'&&row.collectionPlane!=='gehenna' ||
        row.container!==undefined&&!['enchanted-vial','spirit-paper'].includes(row.container) ||
        row.uses!==undefined&&(!Number.isSafeInteger(row.uses)||row.uses<1||row.quantity!==1)) {
      throw new Error('Неверная строка разделки тома III');
    }
    ids.add(row.id);
  }
  return rows.map(applyVerifiedSourceCorrections);
}

export function mergeV3HarvestRows(current: readonly VerifiedV3Row[], incoming: readonly VerifiedV3Row[]) {
  const rows=new Map(current.map(applyVerifiedSourceCorrections).map(row=>[row.id,row]));
  for(const row of incoming.map(applyVerifiedSourceCorrections)){
    const existing=rows.get(row.id);
    if(existing&&JSON.stringify(existing)!==JSON.stringify(row))throw new Error('Конфликт компонента тома III: '+row.id);
    rows.set(row.id,row);
  }
  return [...rows.values()];
}

function openV3Catalog():Promise<IDBDatabase> {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('m4c9-private-hamund-v3',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('catalog');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(new Error('Хранилище тома III занято'));
  });
}

async function loadReference<T>(key: string): Promise<T[]> {
  const db = await openV3Catalog();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction('catalog').objectStore('catalog').get(key);
      request.onsuccess = () => resolve(request.result ?? []);
      request.onerror = () => reject(request.error);
    });
  } finally { db.close(); }
}

async function importReference<T>(key: string, checked: T[], merge: (current: T[], incoming: T[]) => T[]): Promise<T[]> {
  const db = await openV3Catalog();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('catalog', 'readwrite');
      const store = tx.objectStore('catalog');
      const request = store.get(key);
      let merged: T[];
      let failure: unknown;
      request.onsuccess = () => {
        try {
          merged = merge(request.result ?? [], checked);
          store.put(merged, key);
        } catch (error) { failure = error; tx.abort(); }
      };
      tx.oncomplete = () => resolve(merged);
      tx.onabort = () => reject(failure ?? tx.error);
    });
  } finally { db.close(); }
}

export const loadV3Trinkets = async () => (await loadReference<TrinketTable>('trinkets')).map(correctV3TrinketTable);
export const importV3Trinkets = (tables: readonly TrinketTable[]) =>
  importReference('trinkets', parseV3Trinkets(JSON.stringify(tables)), mergeV3Trinkets);
export const loadV3Quests = () => loadReference<Quest>('quests');
export const importV3Quests = (quests: readonly Quest[]) =>
  importReference('quests', parseV3Quests(JSON.stringify(quests)), mergeV3Quests);

export async function loadV3HarvestRows():Promise<VerifiedV3Row[]> {
  const db=await openV3Catalog();
  try{
    return await new Promise((resolve,reject)=>{
      const request=db.transaction('catalog').objectStore('catalog').get('harvest');
      request.onsuccess=()=>resolve((request.result??[]).map(applyVerifiedSourceCorrections));
      request.onerror=()=>reject(request.error);
    });
  }finally{db.close();}
}

export async function importV3HarvestRows(incoming: readonly VerifiedV3Row[]):Promise<VerifiedV3Row[]> {
  const checked=parseV3HarvestRows(JSON.stringify(incoming));
  const db=await openV3Catalog();
  try{
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction('catalog','readwrite'),store=tx.objectStore('catalog');
      const request=store.get('harvest');
      let merged:VerifiedV3Row[],failure:unknown;
      request.onsuccess=()=>{
        try{
          merged=mergeV3HarvestRows(request.result??[],checked);
          store.put(merged,'harvest');
        }catch(error){failure=error;tx.abort();}
      };
      tx.oncomplete=()=>resolve(merged);
      tx.onabort=()=>reject(failure??tx.error);
    });
  }finally{db.close();}
}

export async function loadV3Recipes(): Promise<VerifiedV3Recipe[]> {
  const db = await openV3Catalog();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction('catalog').objectStore('catalog').get('recipes');
      request.onsuccess = () => resolve((request.result ?? []).map(correctV3RecipeQuantity));
      request.onerror = () => reject(request.error);
    });
  } finally { db.close(); }
}

export async function importV3Recipes(text: string): Promise<VerifiedV3Recipe[]> {
  const db = await openV3Catalog();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('catalog', 'readwrite');
      const store = tx.objectStore('catalog');
      const harvest = store.get('harvest');
      const existing = store.get('recipes');
      let result: VerifiedV3Recipe[];
      let failure: unknown;
      existing.onsuccess = () => {
        try {
          const incoming = parseV3Recipes(text, harvest.result ?? []);
          result = mergeV3Recipes(existing.result ?? [], incoming);
          store.put(result, 'recipes');
        } catch (error) {
          failure = error;
          tx.abort();
        }
      };
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(failure ?? tx.error);
    });
  } finally { db.close(); }
}

export function mergeV3Recipes(current: readonly VerifiedV3Recipe[], incoming: readonly VerifiedV3Recipe[]) {
  const recipes = new Map(current.map(recipe => [recipe.id, correctV3RecipeQuantity(recipe)]));
  for (const recipe of incoming.map(correctV3RecipeQuantity)) {
    const saved = recipes.get(recipe.id);
    if (saved && JSON.stringify(saved) !== JSON.stringify(recipe)) {
      if ((recipe.id === philterOfLoveRecipeId || recipe.id === 'hamund-v3-craft-weapon-plus-two-wastrilith') &&
          orderedRecipeJson(saved) === orderedRecipeJson(recipe)) continue;
      throw new Error('Конфликт рецепта тома III: ' + recipe.id);
    }
    recipes.set(recipe.id, recipe);
  }
  return [...recipes.values()];
}

function orderedRecipeJson(recipe: VerifiedV3Recipe) {
  return JSON.stringify(recipe, (_key, value: unknown) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([left], [right]) => left.localeCompare(right)))
      : value);
}
