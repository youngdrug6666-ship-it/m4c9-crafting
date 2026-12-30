import {inExample} from '../player/exampleMode';
import {combinedRecipes} from '../publicData/catalog';
import { parseCraftRecipe, type PersonalCraftRecipe } from './craftRecipe';
export interface RecipeBatch { version: 1; kind: 'verified-recipe-batch'; recipes: PersonalCraftRecipe[] }
export function parseRecipeBatch(text: string): RecipeBatch {
  const raw=JSON.parse(text) as RecipeBatch;
  if(raw.version!==1||raw.kind!=='verified-recipe-batch'||!Array.isArray(raw.recipes)||!raw.recipes.length)throw new Error('Неверный пакет проверенных рецептов');
  const recipes=raw.recipes.map(x=>parseCraftRecipe(JSON.stringify(x)));
  if(new Set(recipes.map(x=>x.id)).size!==recipes.length)throw new Error('Повтор ID внутри пакета');
  return {version:1,kind:'verified-recipe-batch',recipes};
}
function canonical(value: unknown): string { if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';if(value&&typeof value==='object')return '{'+Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>JSON.stringify(k)+':'+canonical(v)).join(',')+'}';return JSON.stringify(value); }
export function mergeRecipes(existing: PersonalCraftRecipe[], incoming: PersonalCraftRecipe[]) {
  const map=new Map(existing.map(x=>[x.id,x]));let added=0,unchanged=0;
  for(const raw of incoming){const recipe=parseCraftRecipe(JSON.stringify(raw));const previous=map.get(recipe.id);if(previous){if(canonical(previous)!==canonical(recipe))throw new Error(`Конфликт ID: ${recipe.id}`);unchanged++;}else{map.set(recipe.id,recipe);added++;}}
  return {recipes:[...map.values()],added,unchanged};
}
function open():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open('m4c9-personal-recipes',1);r.onupgradeneeded=()=>r.result.createObjectStore('recipes');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(new Error('Не удалось открыть личный каталог'));});}
export async function listPersonalRecipes():Promise<PersonalCraftRecipe[]>{const db=await open();try{return await new Promise((resolve,reject)=>{const r=db.transaction('recipes').objectStore('recipes').get('catalog');r.onsuccess=()=>{try{resolve(r.result?parseRecipeBatch(JSON.stringify({version:1,kind:'verified-recipe-batch',recipes:r.result})).recipes:[]);}catch(e){reject(e);}};r.onerror=()=>reject(new Error('Ошибка чтения каталога'));});}finally{db.close();}}
export async function importRecipeBatch(batch:RecipeBatch):Promise<{added:number;unchanged:number}>{const checked=parseRecipeBatch(JSON.stringify(batch));const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('recipes','readwrite');const store=tx.objectStore('recipes');const request=store.get('catalog');let report={added:0,unchanged:0};let failure:unknown;request.onsuccess=()=>{try{const merged=mergeRecipes(request.result??[],checked.recipes);report={added:merged.added,unchanged:merged.unchanged};recipeRelations(merged.recipes);store.put(merged.recipes,'catalog');}catch(error){failure=error;tx.abort();}};tx.oncomplete=()=>resolve(report);tx.onabort=()=>reject(failure??new Error('Пакет не сохранён'));tx.onerror=()=>reject(new Error('Ошибка сохранения пакета'));});}finally{db.close();}}
export function recipeRelations(recipes:PersonalCraftRecipe[]){const materials=new Map<string,{id:string;name:string;recipeIds:string[]}>();for(const recipe of recipes)for(const ingredient of recipe.ingredients){const current=materials.get(ingredient.materialId);if(current&&current.name!==ingredient.name)throw new Error(`Конфликт материала: ${ingredient.materialId}`);const entry=current??{id:ingredient.materialId,name:ingredient.name,recipeIds:[]};entry.recipeIds.push(recipe.id);materials.set(entry.id,entry);}return [...materials.values()];}

/** Public defaults are a readonly overlay; imports and backups retain their original conflict semantics. */
export async function listAvailableRecipes(){return combinedRecipes(inExample?[]:await listPersonalRecipes());}
