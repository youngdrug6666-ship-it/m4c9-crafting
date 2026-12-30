import {lineKey} from '../features/engine';
import type {InventoryLine} from '../types/catalog';
import type {PlayerRecord} from './catalog';
import {rankText,normalizeSearch,prepareSearchText,matchesSearch} from '../encyclopedia/search';
export {rulesBySource} from './recipeReadiness';
import {rankBookIngredients,rulesBySource} from './recipeReadiness';
import {groupEquivalentItems} from './itemMatches';

export function quantityOf(value:string){
 const [a,b='1',extra]=value.replace(',','.').split('/');
 const n=Number(a)/Number(b);
 return extra===undefined&&Number(b)>0&&Number.isFinite(n)&&n>0&&n<=Number.MAX_SAFE_INTEGER?n:undefined;
}
export function parseLine(raw:string){
 const text=raw.trim().replace(/\s*\[[^\]]+\]$/,'').replace(/^[-•*]\s+/,'').replace(/⅓/g,'1/3').replace(/½/g,'1/2').replace(/¼/g,'1/4');
 const origin=raw.trim().match(/\[([^\]]+)\]$/)?.[1];
 // Dimensions inside a title (e.g. «Ковёр-самолёт — 3 × 5 фт.») are not stock counts.
 const copied=text.match(/^(.+)\s+×\s+(\d+(?:[.,/]\d+)?)\s+([^«»]+)$/);
 if(copied)return {raw,name:copied[1],amount:copied[2],unit:copied[3],origin};
 const start=text.match(/^(\d+(?:[.,/]\d+)?)(?:[xх×*]\s*|\s+[xх×*]\s+|\s+(?:шт\.?\s+)?)(.+)$/i);
 const end=text.match(/^(.+?)(?:\s*[:×*—-]\s*|\s+[xх]\s*|\s+)(\d+(?:[.,/]\d+)?)\s*(?:шт\.?)?$/i);
 return {raw,origin,name:(start?.[2]??end?.[1]??text).trim(),amount:start?.[1]??end?.[2]??'1'};
}
export function materialIndex(records:readonly PlayerRecord[]){
 const entries=records.filter(r=>r.section==='materials').map(row=>({
  row,names:prepareSearchText([row.displayName,row.name,row.aliases,row.searchAliases].filter(Boolean).join(' ')),
  exact:[row.displayName??'',row.name,...(row.aliases??'').split(/[;|]/)].filter(Boolean).map(normalizeSearch)
 }));
 return (value:string)=>{
  const query=prepareSearchText(value);
  if(!query.normalized)return [];
  let matches=entries.filter(x=>matchesSearch(x.names,query));
  // A colloquial type or an unknown grade may narrow suggestions, never establish identity.
  if(!matches.length&&query.tokens.length>1){
   const alternative=query.normalized.replace(/(^| )чудовищ(?:е|а|у|ем|ах)?(?= |$)/g,'$1монстр');
   if(alternative!==query.normalized){
    const typeQuery=prepareSearchText(alternative);
    matches=entries.filter(x=>x.row.creatureType==='monstrosity'&&matchesSearch(x.names,typeQuery));
   }else if(query.tokens.some(t=>t.stem==='эссенци')){
    matches=entries.filter(x=>x.row.name.toLowerCase().split(' ').includes('эссенция'));
   }
  }
  return matches.map(x=>({row:x.row,exact:x.exact.includes(query.normalized),rank:rankText(value,x.row.name,[x.row.displayName,x.row.aliases,x.row.searchAliases].join(";"))}))
   .sort((a,b)=>Number(b.exact)-Number(a.exact)||a.rank-b.rank||a.row.name.length-b.row.name.length);
 };
}
export function materialLine(row:PlayerRecord,quantity:number):InventoryLine|undefined{
 const ruleSetId=row.source==='heliana-en-v2'?'heliana':rulesBySource[row.source];
 if(!ruleSetId||!row.unit||!Number.isFinite(quantity)||quantity<=0)return;
 return {materialId:row.id,materialName:row.name,sourceBookId:row.source,unit:row.unit,quantity,ruleSetId};
}
export function combineStock(lines:readonly InventoryLine[]){
 const byKey=new Map<string,InventoryLine>();
 for(const line of lines){
  const key=lineKey(line),old=byKey.get(key);
  if(!old)byKey.set(key,line);
  else if(!line.instance)byKey.set(key,{...old,quantity:old.quantity+line.quantity});
 }
 return [...byKey.values()];
}
export function finderIndex(records:readonly PlayerRecord[]){
 const {representativeById}=groupEquivalentItems(records);
 const items=new Map<string,PlayerRecord>();
 for(const item of records)if(item.section==='items')for(const id of item.related??[])items.set(id,item);
 const recipes=records.filter(x=>x.section==='recipes');
 return (entries:InventoryLine[])=>{
  const ranked=rankBookIngredients(recipes,{entries:combineStock(entries),id:'finder',name:'Подбор',history:[]},true);
  const known=new Map(ranked.all.map(x=>[x.recipe.id,x]));
  const held=new Set(entries.map(x=>x.sourceBookId+'|'+x.materialId));
  return recipes.flatMap(recipe=>{
   const row=known.get(recipe.id);
   if(!row?.hasStock&&!recipe.ingredients?.some(x=>held.has(recipe.source+'|'+x.id)))return [];
   const item=items.get(recipe.id);
   const key=item?(representativeById.get(item.id)??item.id):recipe.id;
   const score=row?.lines.reduce((n,x)=>n+Math.min(1,x.held/x.amount),0)??0;
   const fraction=row?.lines.length?score/row.lines.length:0;
   const status=!row?.hasStock?'Особые условия':!row.missing.length?'Можно создать':fraction>=0.5||row.missing.length===1?'Почти собрано':'Не хватает материалов';
   return [{recipe,item,key,row,status,fraction}];
  }).sort((a,b)=>b.fraction-a.fraction||a.recipe.name.localeCompare(b.recipe.name,'ru'));
 };
}
