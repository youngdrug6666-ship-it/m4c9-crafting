import publicRuntime from '../publicData/runtime.json';
import {requiredPrivateTables} from './required';
import {tableChecksums} from './checksums';
export type PrivateRuntime={version:1;tables:Record<string,unknown>};
let encoded:PrivateRuntime|undefined;
let tables:Record<string,unknown>=Object.create(null);
function decode(value:unknown):unknown {
 if(Array.isArray(value))return value.map(decode);
 if(value&&typeof value==='object'){
  const v=value as Record<string,unknown>;
  if(v.$m4c9==='undefined')return undefined;
  if(v.$m4c9==='number')return Number(v.value);
  if(v.$m4c9==='map'&&Array.isArray(v.entries))return new Map(v.entries.map(e=>{if(!Array.isArray(e)||e.length!==2)throw Error('Повреждена таблица');return [decode(e[0]),decode(e[1])];}));
  if(v.$m4c9==='set'&&Array.isArray(v.values))return new Set(v.values.map(decode));
  return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,decode(x)]));
 }return value;
}
export async function validatePrivateRuntime(raw:unknown):Promise<PrivateRuntime>{
 if(!raw||typeof raw!=='object')throw Error('Нет данных личной библиотеки версии 204');
 const r=raw as PrivateRuntime;
 if(r.version!==1||!r.tables||typeof r.tables!=='object'||Array.isArray(r.tables))throw Error('Неизвестный формат личной библиотеки');
 for(const key of requiredPrivateTables){
  if(!Object.hasOwn(r.tables,key))throw Error('Личная библиотека неполная. Подключите полный пакет версии 204.');
  const bytes=new TextEncoder().encode(JSON.stringify(r.tables[key]));
  const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
  if(hash!==tableChecksums[key])throw Error('Личная библиотека не соответствует этой версии приложения. Исходные данные не изменены.');
 }
 return {version:1,tables:Object.fromEntries(requiredPrivateTables.map(k=>[k,r.tables[k]]))};
}
export function installPrivateRuntime(runtime:PrivateRuntime){
 encoded=runtime;tables=Object.fromEntries(requiredPrivateTables.map(k=>[k,decode(runtime.tables[k])]));
}
export function privateTable<T>(key:string):T{
 if(!Object.hasOwn(tables,key))throw Error('Сначала подключите полную личную библиотеку');
 return tables[key] as T;
}
export function currentPrivateRuntime(){return encoded;}
export function hasPrivateLibrary(){return encoded!==undefined;}
export function hasRuleData(){return Object.keys(tables).length>0;}
/** Empty private tables are never used for gameplay: source-dependent views require a validated library. */
export function installPublicRuntime(){encoded=undefined;tables=Object.fromEntries(Object.entries(publicRuntime.tables).map(([k,v])=>[k,decode(v)]));}
function database():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{
 const request=indexedDB.open('m4c9-private-runtime',1);
 request.onupgradeneeded=()=>request.result.createObjectStore('runtime');
 request.onsuccess=()=>resolve(request.result);
 request.onerror=()=>reject(Error('Браузер не разрешил открыть личную библиотеку'));
 request.onblocked=()=>reject(Error('Закройте другие вкладки приложения и повторите'));
});}
export async function readPrivateRuntime():Promise<unknown>{const db=await database();try{return await new Promise((resolve,reject)=>{const r=db.transaction('runtime').objectStore('runtime').get('current');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(Error('Не удалось прочитать личную библиотеку'));});}finally{db.close();}}
export async function savePrivateRuntime(runtime:PrivateRuntime):Promise<void>{const checked=await validatePrivateRuntime(runtime);const db=await database();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction('runtime','readwrite');tx.objectStore('runtime').put(checked,'current');tx.oncomplete=()=>resolve();tx.onerror=tx.onabort=()=>reject(Error('Личная библиотека не сохранена. Проверьте свободное место и экспортируйте резервную копию.'));});}finally{db.close();}}

export async function stagePrivateImport(text:string):Promise<void>{
 const raw=JSON.parse(text);if(raw?.version!==1||raw.kind!=='m4c9-session-backup')throw Error('Неверная полная копия');
 const runtime=await validatePrivateRuntime(raw.privateRuntime);const db=await database();
 try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction('runtime','readwrite');const store=tx.objectStore('runtime');store.put(runtime,'current');store.put(text,'pending-import');tx.oncomplete=()=>resolve();tx.onerror=tx.onabort=()=>reject(Error('Не удалось подготовить импорт. Существующие данные не изменены.'));});}finally{db.close();}
}
export async function pendingPrivateImport():Promise<string|undefined>{const db=await database();try{return await new Promise((resolve,reject)=>{const r=db.transaction('runtime').objectStore('runtime').get('pending-import');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(Error('Не удалось прочитать отложенный импорт'));});}finally{db.close();}}
export async function finishPrivateImport():Promise<void>{const db=await database();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction('runtime','readwrite');tx.objectStore('runtime').delete('pending-import');tx.oncomplete=()=>resolve();tx.onerror=tx.onabort=()=>reject(Error('Импорт сохранён, но его отметка не обновлена'));});}finally{db.close();}}
