/** Quarantined digital candidates: never read by the crafting/harvesting adapters. */
export type CandidateStatus='raw-import'|'structurally-valid'|'blocked';
export interface DigitalRecord {id:string;entityType:string;name:{ru?:string|null;en?:string|null;original?:string};status:CandidateStatus;gameReady:false;provenance:Record<string,unknown>;issues?:Array<{field:string;reason:string;pointer?:string}>;[key:string]:unknown}
export interface DigitalBundle {version:1;kind:'m4c9-digital-candidates';sourceId:string;items?:DigitalRecord[];recipes?:DigitalRecord[];materials?:DigitalRecord[];rollTables?:DigitalRecord[];[key:string]:unknown}
const kinds=['items','recipes','materials','rollTables'] as const;
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function parseDigitalBundle(text:string):DigitalBundle {
 const raw:unknown=JSON.parse(text);
 if(!object(raw)||raw.version!==1||raw.kind!=='m4c9-digital-candidates'||typeof raw.sourceId!=='string'||!raw.sourceId.trim())throw new Error('Неверный пакет цифровых кандидатов');
 const ids=new Set<string>();let count=0;
 for(const kind of kinds){if(raw[kind]===undefined)continue;if(!Array.isArray(raw[kind]))throw new Error('Повреждённый список кандидатов');for(const r of raw[kind]){
  if(!object(r)||typeof r.id!=='string'||!r.id.startsWith(raw.sourceId+':')||ids.has(r.id)||!object(r.name)||(!r.name.ru&&!r.name.en)||[r.name.ru,r.name.en].some(v=>v!==undefined&&v!==null&&typeof v!=='string')||r.entityType!==({items:'item',recipes:'recipe',materials:'material',rollTables:'roll-table'}[kind])||!['raw-import','structurally-valid','blocked'].includes(String(r.status))||r.gameReady!==false||!object(r.provenance)||(r.issues!==undefined&&(!Array.isArray(r.issues)||r.issues.some(i=>!object(i)||typeof i.field!=='string'||typeof i.reason!=='string'))))throw new Error('Повреждённый кандидат или недопустимая автоматическая проверенность');
  ids.add(r.id);count++;
 }}
 if(!count)throw new Error('Пакет не содержит кандидатов');return raw as unknown as DigitalBundle;
}
function signature(value:unknown):string {if(Array.isArray(value))return '['+value.map(signature).join(',')+']';if(object(value))return '{'+Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>JSON.stringify(k)+':'+signature(v)).join(',')+'}';return JSON.stringify(value);}
export function mergeDigitalBundles(current:DigitalBundle|undefined,incoming:DigitalBundle){
 const next=parseDigitalBundle(JSON.stringify(incoming));if(current&&current.sourceId!==next.sourceId)throw new Error('Несовместимые источники кандидатов');let added=0,unchanged=0;
 const merged={...next} as DigitalBundle;
 for(const kind of kinds){if(current?.[kind]===undefined&&next[kind]===undefined)continue;const map=new Map((current?.[kind]??[]).map(r=>[r.id,r]));for(const row of next[kind]??[]){const old=map.get(row.id);if(old){if(signature(old)!==signature(row))throw new Error(`Конфликт кандидата: ${row.id}. Существующая запись сохранена.`);unchanged++;}else{map.set(row.id,row);added++;}}merged[kind]=[...map.values()];}
 return {bundle:parseDigitalBundle(JSON.stringify(merged)),added,unchanged};
}
function open():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open('m4c9-digital-candidates',1);r.onupgradeneeded=()=>r.result.createObjectStore('sources');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(new Error('Цифровая библиотека недоступна'));});}
export async function listDigitalBundles():Promise<DigitalBundle[]>{const db=await open();try{return await new Promise((resolve,reject)=>{const r=db.transaction('sources').objectStore('sources').getAll();r.onsuccess=()=>{try{resolve(r.result.map(x=>parseDigitalBundle(JSON.stringify(x))));}catch(e){reject(e);}};r.onerror=()=>reject(new Error('Не удалось прочитать цифровую библиотеку'));});}finally{db.close();}}
export async function importDigitalBundle(input:DigitalBundle):Promise<{added:number;unchanged:number}>{const incoming=parseDigitalBundle(JSON.stringify(input));const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('sources','readwrite');const store=tx.objectStore('sources');const r=store.get(incoming.sourceId);let report={added:0,unchanged:0};let error:unknown;r.onsuccess=()=>{try{const merged=mergeDigitalBundles(r.result,incoming);store.put(merged.bundle,incoming.sourceId);report={added:merged.added,unchanged:merged.unchanged};}catch(e){error=e;tx.abort();}};tx.oncomplete=()=>resolve(report);tx.onabort=()=>reject(error??new Error('Импорт кандидатов отменён'));tx.onerror=()=>reject(new Error('Не удалось сохранить кандидатов'));});}finally{db.close();}}
