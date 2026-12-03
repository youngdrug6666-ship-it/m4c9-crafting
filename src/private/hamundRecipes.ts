import type {HamundRarity,HamundProfession} from '../rulesets/hamundCrafting';
import type {HarvestCatalog} from './harvestBatch';
export interface HamundCraftIngredient {materialId:string;name:string;quantity:number;unit:string;sourcePdfPage:number}
export interface HamundRecipe {
 id:string;itemId:string;name:string;familyId:string;variant?:string;
 bookId:'hamund-v1-ru';ruleSetId:'hamund-v1-crafting';verification:'source-verified';
 pdfPage:number;printedPage:number;reviewId:string;
 status:'available'|'blocked';blockedReason?:string;
 rarity?:HamundRarity|'artifact';profession?:HamundProfession;
 kind:'potion'|'scroll'|'oil'|'poison'|'other';
 ingredients:HamundCraftIngredient[];requirementOriginal:string;notes:string[];
 sourceCorrection?:{previousSignature:string;reason:string};
 itemChoice?:{label:string;condition:string;options?:string[];category?:'weapon'|'beast'};
}
export interface HamundRecipeBatch {version:1;kind:'hamund-verified-craft-batch';recipes:HamundRecipe[]}
const text=(v:unknown):v is string=>typeof v==='string'&&v.trim().length>0&&!v.includes('\ufffd');
export function parseHamundRecipeBatch(input:string):HamundRecipeBatch {
 const raw=JSON.parse(input);if(raw?.version!==1||raw.kind!=='hamund-verified-craft-batch'||!Array.isArray(raw.recipes)||!raw.recipes.length)throw new Error('Неверный пакет крафта Хамунда');
 const ids=new Set<string>();
 for(const r of raw.recipes){
  if(!r||typeof r!=='object'||Array.isArray(r))throw new Error('Повреждённая запись рецепта Хамунда');
  if(!text(r.id)||!r.id.startsWith('hamund-v1-craft-')||ids.has(r.id)||!text(r.itemId)||!r.itemId.startsWith('hamund-v1-item-')||!text(r.name)||!text(r.familyId)||r.bookId!=='hamund-v1-ru'||r.ruleSetId!=='hamund-v1-crafting'||r.verification!=='source-verified'||!Number.isInteger(r.pdfPage)||r.pdfPage<1||r.pdfPage>191||r.printedPage!==r.pdfPage-1||!text(r.reviewId)||!['available','blocked'].includes(r.status)||!['potion','scroll','oil','poison','other'].includes(r.kind)||!text(r.requirementOriginal)||!Array.isArray(r.notes)||r.notes.some((n:unknown)=>!text(n))||!Array.isArray(r.ingredients))throw new Error('Повреждённый рецепт Хамунда');
  if(r.rarity!==undefined&&!['common','uncommon','rare','very-rare','legendary','artifact'].includes(r.rarity))throw new Error('Неизвестная редкость');
  if(r.profession!==undefined&&!['alchemist','artificer','tinker','leatherworker','smith','wonderworker'].includes(r.profession))throw new Error('Неизвестная профессия');
  if(r.status==='available'&&(!r.rarity||r.rarity==='artifact'||!r.profession||!r.ingredients.length))throw new Error('Рецепт не готов к изготовлению');
  if(r.status==='blocked'&&!text(r.blockedReason))throw new Error('Нет причины блокировки');
  if(r.sourceCorrection!==undefined){
   if(!r.sourceCorrection||typeof r.sourceCorrection!=='object'||Array.isArray(r.sourceCorrection))throw new Error('Повреждённое основание исправления');
   if(!text(r.sourceCorrection.previousSignature)||!text(r.sourceCorrection.reason))throw new Error('Нет основания исправления источника');
   const prior=JSON.parse(r.sourceCorrection.previousSignature);
   if(prior?.sourceCorrection)throw new Error('Цепочка исправлений не поддерживается');
   parseHamundRecipeBatch(JSON.stringify({version:1,kind:'hamund-verified-craft-batch',recipes:[prior]}));
   if(prior.status!=='blocked'||r.status!=='available'||['id','itemId','familyId','bookId','ruleSetId','pdfPage','printedPage'].some(k=>prior[k]!==r[k])||prior.reviewId===r.reviewId||signature(prior)!==r.sourceCorrection.previousSignature)throw new Error('Недопустимое исправление источника');
  }
  if(r.variant!==undefined&&!text(r.variant)||r.itemChoice&&(!text(r.itemChoice.label)||!text(r.itemChoice.condition)))throw new Error('Повреждённый вариант изделия');
  if(r.itemChoice?.options!==undefined&&(!Array.isArray(r.itemChoice.options)||!r.itemChoice.options.length||r.itemChoice.options.some((x:unknown)=>!text(x))||new Set(r.itemChoice.options).size!==r.itemChoice.options.length))throw new Error('Повреждённый перечень результатов');
  if(r.itemChoice?.category!==undefined&&!['weapon','beast'].includes(r.itemChoice.category))throw new Error('Неизвестный тип выбора результата');
  const materials=new Set<string>();for(const i of r.ingredients){if(!i||typeof i!=='object'||!text(i.materialId)||!i.materialId.startsWith('hamund-v1-')||materials.has(i.materialId)||!text(i.name)||!Number.isFinite(i.quantity)||i.quantity<=0||!text(i.unit)||!Number.isInteger(i.sourcePdfPage)||i.sourcePdfPage<1||i.sourcePdfPage>191)throw new Error('Повреждённый ингредиент Хамунда');materials.add(i.materialId);}
  ids.add(r.id);
 }
 return raw;
}
const signature=(v:unknown):string=>Array.isArray(v)?'['+v.map(signature).join(',')+']':v&&typeof v==='object'?'{'+Object.entries(v).sort(([a],[b])=>a.localeCompare(b)).map(([k,x])=>JSON.stringify(k)+':'+signature(x)).join(',')+'}':JSON.stringify(v);
export function mergeHamundRecipes(current:HamundRecipe[],incoming:HamundRecipe[]){
 if(current.length)parseHamundRecipeBatch(JSON.stringify({version:1,kind:'hamund-verified-craft-batch',recipes:current}));
 const checked=parseHamundRecipeBatch(JSON.stringify({version:1,kind:'hamund-verified-craft-batch',recipes:incoming}));const map=new Map(current.map(r=>[r.id,r]));let added=0,unchanged=0,corrected=0;
 for(const r of checked.recipes){const old=map.get(r.id);if(old){if(signature(old)===signature(r)||old.sourceCorrection?.previousSignature===signature(r)){unchanged++;continue;}if(r.sourceCorrection?.previousSignature===signature(old)){map.set(r.id,r);corrected++;continue;}throw new Error('Конфликт ID рецепта Хамунда: '+r.id);}else{map.set(r.id,r);added++;}}
 return {recipes:[...map.values()],added,unchanged,...(corrected?{corrected}:{})};
}
export function validateHamundRecipeLinks(recipes:HamundRecipe[],harvest:HarvestCatalog|undefined):void {
 for(const recipe of recipes)for(const ingredient of recipe.ingredients){const row=harvest?.harvestEntries.find(r=>r.id===ingredient.materialId);if(!row||row.name.ru!==ingredient.name||row.unit!==ingredient.unit||row.source.pdfPage!==ingredient.sourcePdfPage)throw new Error('Не подтверждён источник/единица компонента: '+ingredient.name);}
}
function open():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open('m4c9-hamund-crafting',1);r.onupgradeneeded=()=>r.result.createObjectStore('recipes');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(new Error('База крафта Хамунда недоступна'));});}
export async function listHamundRecipes():Promise<HamundRecipe[]>{const db=await open();try{return await new Promise((resolve,reject)=>{const r=db.transaction('recipes').objectStore('recipes').get('catalog');r.onsuccess=()=>{try{resolve(r.result?parseHamundRecipeBatch(JSON.stringify({version:1,kind:'hamund-verified-craft-batch',recipes:r.result})).recipes:[]);}catch(e){reject(e);}};r.onerror=()=>reject(new Error('Ошибка чтения крафта Хамунда'));});}finally{db.close();}}
export async function importHamundRecipes(batch:HamundRecipeBatch,harvest:HarvestCatalog|undefined){const checked=parseHamundRecipeBatch(JSON.stringify(batch));validateHamundRecipeLinks(checked.recipes,harvest);const db=await open();try{return await new Promise<{added:number;unchanged:number;corrected?:number}>((resolve,reject)=>{const tx=db.transaction('recipes','readwrite');const store=tx.objectStore('recipes');const r=store.get('catalog');let report={added:0,unchanged:0};let failure:unknown;r.onsuccess=()=>{try{const merged=mergeHamundRecipes(r.result??[],checked.recipes);report={added:merged.added,unchanged:merged.unchanged,...(merged.corrected?{corrected:merged.corrected}:{})};store.put(merged.recipes,'catalog');}catch(e){failure=e;tx.abort();}};tx.oncomplete=()=>resolve(report);tx.onabort=()=>reject(failure??new Error('Импорт крафта Хамунда отменён'));tx.onerror=()=>reject(new Error('Ошибка сохранения крафта Хамунда'));});}finally{db.close();}}
