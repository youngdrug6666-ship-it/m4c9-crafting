import type {PlayerRecord} from '../player/catalog';
import {findItemDescription} from './descriptions';
import {findMaterialProperties} from './materials';

export const normalizeSearch=(text:string)=>text.toLocaleLowerCase('ru').replaceAll('ё','е')
 .replace(/[^\p{L}\p{N}+]+/gu,' ').trim().replace(/\s+/g,' ');
// Inflection aid only: never used for identity or to merge records/materials.
function stem(word:string):string {
 if(!/^[а-я]{5,}$/.test(word))return word;
 return word.replace(/(?:иями|ями|ами|ого|ему|ому|ыми|ими|ией|иям|иях|ов|ев|ей|ая|яя|ое|ее|ые|ие|ый|ий|ой|ую|юю|ом|ем|ам|ям|ах|ях|а|я|ы|и|у|ю|е|о)$/,'');
}
function oneTypo(a:string,b:string):boolean {
 if(Math.min(a.length,b.length)<4||Math.abs(a.length-b.length)>1)return false;
 if(a===b)return true;
 let i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;
 if(a.length===b.length)return a.slice(i+1)===b.slice(i+1)||
  (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
 return a.length>b.length?a.slice(i+1)===b.slice(i):a.slice(i)===b.slice(i+1);
}
export function prepareSearchText(text:string) {
 const normalized=normalizeSearch(text);
 return {normalized,tokens:normalized?normalized.split(' ').map(word=>({word,stem:stem(word)})):[]};
}
export function matchesSearch(text:ReturnType<typeof prepareSearchText>,query:ReturnType<typeof prepareSearchText>):boolean {
 if(!query.normalized||text.normalized.includes(query.normalized))return true;
 return query.tokens.every(term=>text.tokens.some(token=>token.word.startsWith(term.word)||
  (term.stem.length>=4&&term.stem===token.stem)||oneTypo(term.word,token.word)));
}
export function searchTextMatches(text:string,query:string):boolean {
 return matchesSearch(prepareSearchText(text),prepareSearchText(query));
}
export const catalogSearchKey=(record:Pick<PlayerRecord,'section'|'id'>)=>record.section+':'+record.id;
export function createCatalogSearch(records:readonly PlayerRecord[]) {
 const entries=records.map(record=>{
  const description=record.section==='items'||record.section==='recipes'
   ?findItemDescription(record.id,record.aliases,record.related):undefined;
  const material=record.section==='materials'?findMaterialProperties(record.id):undefined;
  const variants=(description?.variantIds??[]).flatMap(id=>{const row=findItemDescription(id);return row?[row.russianName,row.englishName,...(row.alternativeNames??[])]:[];});
  const names=prepareSearchText([record.displayName,record.name,record.aliases,record.searchAliases,description?.russianName,
   description?.englishName,...(description?.alternativeNames??[]),...variants].filter(Boolean).join(' '));
  const uses=material?prepareSearchText([material.summary,...material.independentUses].join(' ')):undefined;
  const aliases=[record.aliases,record.searchAliases,description?.englishName,description?.russianName,...(description?.alternativeNames??[]),].flatMap(a=>a?a.split(/[;|]/).map(normalizeSearch):[]);
  const spells=prepareSearchText(description?.spells?.map(x=>x.name).join(' ')??'');
  return {record,idName:normalizeSearch(record.id),key:catalogSearchKey(record),title:prepareSearchText(record.name),display:normalizeSearch(record.displayName??''),aliases,spells,names,uses};
 });
 const byId=new Map<string,string[]>();
 for(const {record,key} of entries)byId.set(record.id,[...(byId.get(record.id)??[]),key]);
 const edges=new Map<string,Set<string>>();
 const link=(a:string,b:string)=>{if(a===b)return;const set=edges.get(a)??new Set<string>();set.add(b);edges.set(a,set);};
 for(const {record,key} of entries)for(const id of new Set([
  ...(record.related??[]),...(record.ingredients??[]).map(row=>row.id),...(record.essences??[]).map(row=>row.id),
  ...(record.referenceVariants??[]).flatMap(variant=>variant.ingredients.flatMap(ingredient=>ingredient.id?[ingredient.id]:[])),
 ]))for(const other of byId.get(id)??[]){link(key,other);link(other,key);}
 return (query:string,{related=true,maxDepth=2,descriptions=true}:{related?:boolean;maxDepth?:number;descriptions?:boolean}={})=>{
  const depths=new Map<string,number>();
  const prepared=prepareSearchText(query);
  const ranks=new Map<string,number>();
  for(const {record,idName,key,title,display,aliases,spells,names,uses} of entries){
   const q=prepared.normalized;
   const exactAlias=!!q&&aliases.includes(q);
   const exactForms=title.tokens.length===prepared.tokens.length&&title.tokens.every((w,i)=>w.stem===prepared.tokens[i].stem);
   const rank=record.name===query.trim()?0:title.normalized===q||display===q?1:exactAlias&&idName===q?1.25:exactAlias?1.5:title.normalized.startsWith(q)||display.startsWith(q)?2:
    title.normalized.includes(q)?3:exactForms?3.5:idName===q?1.75:prepared.tokens.every(t=>title.tokens.some(w=>w.word.startsWith(t.word)||t.stem.length>=4&&w.stem===t.stem))?4:
    prepared.tokens.every(t=>names.tokens.some(w=>w.word.startsWith(t.word)||t.stem.length>=4&&w.stem===t.stem))?5:
    matchesSearch(names,prepared)?6:spells.normalized&&matchesSearch(spells,prepared)?7:descriptions&&uses&&matchesSearch(uses,prepared)?9:undefined;
   if(rank!==undefined)ranks.set(key,rank);
  }
  let frontier=[...ranks.keys()];
  for(const key of frontier)depths.set(key,0);
  if(related&&prepared.normalized)for(let depth=1;depth<=Math.min(3,maxDepth)&&frontier.length;depth++){
   const next:string[]=[];
   for(const key of frontier)for(const other of edges.get(key)??[])if(!depths.has(other)){depths.set(other,depth);next.push(other);}
   frontier=next;
  }
  return entries.filter(row=>depths.has(row.key)).map(row=>({record:row.record,distance:depths.get(row.key)!,rank:ranks.get(row.key)??8}))
   .sort((a,b)=>a.rank-b.rank||a.distance-b.distance||(a.rank===1.5?a.record.name.length-b.record.name.length:0)||a.record.name.localeCompare(b.record.name,'ru'));
 };
}

export function compareChallenge(a:string,b:string){
 const value=(s:string)=>{
  const raw=s.trim().replace(',','.');
  const fraction=/^(\d+)\s*\/\s*(\d+)$/.exec(raw);
  if(fraction&&+fraction[2]>0)return +fraction[1]/+fraction[2];
  return /^\d+(?:\.\d+)?$/.test(raw)?Number(raw):Infinity;
 };
 return value(a)-value(b)||a.localeCompare(b,'ru',{numeric:true});
}
