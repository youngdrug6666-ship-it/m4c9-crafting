import type {PlayerRecord} from './catalog';
import type {InventoryLine} from '../types/catalog';
import {baseName,ordinaryName} from './displayNames';
import {pastedLine,recognizeLoot} from './lootText';
import {materialIndex,quantityOf} from './finder';

// Lookup entries only. Never add virtual bases to the book catalogue or a campaign.
export function finderBases(records:readonly PlayerRecord[]){
 const bases=new Map<string,PlayerRecord>();
 for(const recipe of records){
  const stock=recipe.enchantmentStock;
  if(recipe.section!=='recipes'||recipe.source!=='heliana-en-v2'||recipe.blocked||!stock?.baseIds.length)continue;
  const physical=stock.ordinary?.filter(ordinaryName)??[];
  for(const id of physical.length?physical:[stock.baseIds[0]]){
   if(bases.has(id)||!id.startsWith('heliana:base:'))continue;
   const name=physical.length?ordinaryName(id):baseName(recipe);
   const qualified=!physical.length&&!name.includes(recipe.name)&&!recipe.id.startsWith('prayer-bead-');
   bases.set(id,{id,section:'materials',source:recipe.source,unit:'шт.',kind:'Основа',
    name:qualified?name+' для «'+recipe.name+'»':name,
    aliases:qualified?name:undefined});
  }
 }
 return bases;
}

// A base has its own identity. Guard against accidental unbounded allocation from pasted text.
export const instanceBatch=1000;
export function validBaseCount(n:number|undefined):n is number{
 return n!==undefined&&Number.isSafeInteger(n)&&n>0&&n<=instanceBatch;
}
export function baseInstances(base:PlayerRecord|undefined,n:number|undefined):InventoryLine[]{
 if(!base||base.source!=='heliana-en-v2'||!base.id.startsWith('heliana:base:')||!validBaseCount(n))return [];
 return Array.from({length:n},()=>({materialId:base.id,materialName:base.name,sourceBookId:base.source,unit:'шт.',ruleSetId:'heliana',quantity:1,instance:{id:crypto.randomUUID(),charges:0}}));
}

export function finderDraftIndex(records:readonly PlayerRecord[],bases:Map<string,PlayerRecord>){
 const search=materialIndex([...records,...bases.values()]);
 const cache=new Map<string,ReturnType<typeof search>>();
 function lookup(name:string){
  const found=cache.get(name);
  if(found)return found;
  if(cache.size>=100)cache.clear();
  const matches=search(name);
  cache.set(name,matches);
  return matches;
 }
 return {lookup,parse:(raw:string)=>recognizeLoot(raw,lookup)};
}
export function draftLines(d:Parameters<typeof pastedLine>[0],bases:Map<string,PlayerRecord>){
 if(d.choice&&bases.has(d.choice.id))return baseInstances(bases.get(d.choice.id),quantityOf(d.amount));
 const line=pastedLine(d);
 return line?[line]:[];
}
