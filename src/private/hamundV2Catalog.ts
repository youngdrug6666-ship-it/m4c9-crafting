import { privateTable } from "../privateRuntime/tables";
/** Private, independently stored Vol2 tables. Structural checks never confer visual verification. */
export interface V2Row {id:string;materialId?:string;spiritPaperRequired?:boolean;bookId:'hamund-v2-ru';monsterId:string;monsterName:string;name:string;dc:number;quantity:number|null;unit:string;priceGp:number|null;weightLb:number|null;enchantedVialRequired:boolean;source:{pdfPage:number;printedPage:number};fieldProvenance:Record<string,{pdfPage:number;printedPage:number;manuallyComparedWithOriginalImage:boolean}>;craftReferenceOriginal?:string|null;[key:string]:unknown}
export interface V2Catalog {version:1;kind:'verified-hamund-v2-harvest-batch';bookId:'hamund-v2-ru';records:V2Row[]}
const fields=privateTable<string[]>("src/private/hamundV2Catalog.ts#fields@5a7711e1fdba");
export function parseV2Catalog(text:string):V2Catalog {
 const x=JSON.parse(text) as V2Catalog;
 if(x?.version!==1||x.kind!=='verified-hamund-v2-harvest-batch'||x.bookId!=='hamund-v2-ru'||!Array.isArray(x.records)||!x.records.length)throw new Error('Неверный пакет Хамунда, том2');
 const ids=new Set<string>();const monsters=new Map<string,string>();
 for(const r of x.records){
  if(!r||typeof r.id!=='string'||!r.id.startsWith(r.monsterId+'-')||!/^hamund-v2-[a-z0-9-]+$/.test(r.monsterId)||r.bookId!==x.bookId||ids.has(r.id))throw new Error('Повтор ID или смешение книг');ids.add(r.id);
  if(!r.name?.trim()||!r.monsterName?.trim()||r.name.includes('\ufffd')||r.monsterName.includes('\ufffd'))throw new Error('Повреждено название');
  if(monsters.has(r.monsterId)&&monsters.get(r.monsterId)!==r.monsterName)throw new Error('Конфликт названия монстра');monsters.set(r.monsterId,r.monsterName);
  if(!Number.isInteger(r.dc)||r.dc<1||!(r.quantity===null ? r.id==='hamund-v2-flail-snail-flail'&&r.source?.pdfPage===61 : Number.isFinite(r.quantity)&&r.quantity>0)||!r.unit?.trim()||!(r.priceGp===null?typeof r.originalValues==='object'&&r.originalValues!==null&&'price' in r.originalValues&&(
   r.id==='hamund-v2-korred-scalp'&&r.source?.pdfPage===35&&r.originalValues.price==='Варьируется'||
   r.id==='hamund-v2-storm-giant-quintessent-spirit'&&r.source?.pdfPage===19&&r.originalValues.price==='11,500 фнт'):Number.isFinite(r.priceGp)&&r.priceGp>=0)||!(r.weightLb===null&&r.originalValues&&typeof r.originalValues==='object'&&'weight' in r.originalValues&&r.originalValues.weight==='-'||typeof r.weightLb==='number'&&Number.isFinite(r.weightLb)&&r.weightLb>=0)||typeof r.enchantedVialRequired!=='boolean')throw new Error('Неизвестные или повреждённые игровые параметры');
  if(!Number.isInteger(r.source?.pdfPage)||r.source.pdfPage<1||r.source.pdfPage>136||!Number.isInteger(r.source.printedPage)||r.source.printedPage<1||r.source.printedPage>135)throw new Error('Некорректная страница тома2');
  if(r.spiritPaperRequired!==undefined){const p=r.fieldProvenance?.spiritPaperRequired;if(r.spiritPaperRequired!==true||r.enchantedVialRequired||r.generalRuleSourcePdfPage!==85||p?.manuallyComparedWithOriginalImage!==true||p.pdfPage!==r.source.pdfPage||p.printedPage!==r.source.printedPage)throw new Error('Нет подтверждения духовной бумаги тома2');}
  if(r.collectionRequirement!==undefined){const p=r.fieldProvenance?.collectionRequirement;if(!['silvered-or-magical-tools','cold-iron-wing-preservation','slain-in-abyss'].includes(String(r.collectionRequirement))||p?.manuallyComparedWithOriginalImage!==true||p.pdfPage!==r.source.pdfPage||p.printedPage!==r.source.printedPage)throw new Error('Повреждено особое условие разделки');}
  if(r.collectionRequirement==='slain-in-abyss'&&r.generalRuleSourcePdfPage!==25)throw new Error('Не подтверждено общее правило демонов PDF25');
  if(r.sourceNotes!==undefined&&(!Array.isArray(r.sourceNotes)||r.sourceNotes.some(n=>typeof n!=='string'||!n.trim())))throw new Error('Повреждены примечания источника');
  for(const key of fields){const p=r.fieldProvenance?.[key];if(p?.manuallyComparedWithOriginalImage!==true||p.pdfPage!==r.source.pdfPage||p.printedPage!==r.source.printedPage)throw new Error('Нет сведений о сверке поля: '+key);}
 }
 for(const r of x.records)if(r.materialId!==undefined){
  const canonical=x.records.find(v=>v.id===r.materialId);const p=r.fieldProvenance.materialId;
  if(!canonical||canonical.materialId!==undefined||!r.materialId.startsWith('hamund-v2-')||p?.manuallyComparedWithOriginalImage!==true||p.pdfPage!==r.source.pdfPage||p.printedPage!==r.source.printedPage||typeof r.materialIdentityReason!=='string'||!r.materialIdentityReason.trim())throw new Error('Нет подтверждённого общего идентификатора материала');
  for(const k of ['name','unit','priceGp','weightLb','enchantedVialRequired'] as const)if(canonical[k]!==r[k])throw new Error('Несовместимое сопоставление материала: '+k);
 }
 return x;
}
const signature=(x:unknown):string=>Array.isArray(x)?'['+x.map(signature).join(',')+']':x&&typeof x==='object'?'{'+Object.entries(x).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>JSON.stringify(k)+':'+signature(v)).join(',')+'}':JSON.stringify(x);
export function mergeV2Catalog(old:V2Catalog|undefined,incoming:V2Catalog){const next=parseV2Catalog(JSON.stringify(incoming));const rows=new Map(old?parseV2Catalog(JSON.stringify(old)).records.map(r=>[r.id,r]):[]);let added=0,unchanged=0;for(const r of next.records){if(rows.has(r.id)){if(signature(rows.get(r.id))!==signature(r))throw new Error('Конфликт компонента тома2: '+r.id);unchanged++;}else{rows.set(r.id,r);added++;}}return {catalog:parseV2Catalog(JSON.stringify({...next,records:[...rows.values()]})),added,unchanged};}
function open():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open('m4c9-private-hamund-v2',1);r.onupgradeneeded=()=>r.result.createObjectStore('catalog');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(new Error('Хранилище тома2 недоступно'));r.onblocked=()=>reject(new Error('Закройте другую вкладку, удерживающую хранилище тома2'));});}
export async function loadV2Catalog():Promise<V2Catalog|undefined>{const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('catalog');const r=tx.objectStore('catalog').get('current');r.onsuccess=()=>{try{resolve(r.result?parseV2Catalog(JSON.stringify(r.result)):undefined);}catch(e){reject(e);}};r.onerror=()=>reject(new Error('Ошибка чтения тома2'));});}finally{db.close();}}
export async function importV2Catalog(input:V2Catalog){const checked=parseV2Catalog(JSON.stringify(input));const db=await open();try{return await new Promise<ReturnType<typeof mergeV2Catalog>>((resolve,reject)=>{const tx=db.transaction('catalog','readwrite');const s=tx.objectStore('catalog');const r=s.get('current');let result:ReturnType<typeof mergeV2Catalog>;let error:unknown;r.onsuccess=()=>{try{result=mergeV2Catalog(r.result,checked);s.put(result.catalog,'current');}catch(e){error=e;tx.abort();}};tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(error??new Error('Импорт тома2 отменён'));tx.onerror=()=>reject(new Error('Не удалось сохранить том2'));});}finally{db.close();}}

export const v2MaterialId=(row:V2Row)=>row.materialId??row.id;
export const v2MaterialCount=(catalog:V2Catalog)=>new Set(catalog.records.map(v2MaterialId)).size;

export function v2PriceLabel(row:V2Row):string{const raw=row.originalValues;if(raw&&typeof raw==='object'&&'price' in raw&&typeof raw.price==='string')return row.id==='hamund-v2-storm-giant-quintessent-spirit'&&row.priceGp===null?`цена неизвестна (в источнике: ${raw.price})`:raw.price;return `${row.priceGp} зм`;}

/** A printed dash is retained as unknown; harvesting never depends on an invented zero weight. */
export const v2WeightLabel=(row:V2Row):string=>row.weightLb===null?'вес неизвестен (прочерк в источнике)':`${row.weightLb} фнт`;
