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
  return {record,key:catalogSearchKey(record),names,uses};
 });
 const byId=new Map<string,string[]>();
 for(const {record,key} of entries)byId.set(record.id,[...(byId.get(record.id)??[]),key]);
 const edges=new Map<string,Set<string>>();
 const link=(a:string,b:string)=>{if(a===b)return;const set=edges.get(a)??new Set<string>();set.add(b);edges.set(a,set);};
 for(const {record,key} of entries)for(const id of new Set([
  ...(record.related??[]),...(record.ingredients??[]).map(row=>row.id),...(record.essences??[]).map(row=>row.id),
  ...(record.referenceVariants??[]).flatMap(variant=>variant.ingredients.flatMap(ingredient=>ingredient.id?[ingredient.id]:[])),
 ]))for(const other of byId.get(id)??[]){link(key,other);link(other,key);}
 return (query:string,{related=true,maxDepth=2}:{related?:boolean;maxDepth?:number}={})=>{
  const depths=new Map<string,number>();
  const prepared=prepareSearchText(query);
  const byName=new Set(entries.filter(row=>matchesSearch(row.names,prepared)).map(row=>row.key));
  let frontier=entries.filter(row=>byName.has(row.key)||(row.uses&&matchesSearch(row.uses,prepared))).map(row=>row.key);
  for(const key of frontier)depths.set(key,0);
  if(related&&prepared.normalized)for(let depth=1;depth<=Math.min(3,maxDepth)&&frontier.length;depth++){
   const next:string[]=[];
   for(const key of frontier)for(const other of edges.get(key)??[])if(!depths.has(other)){depths.set(other,depth);next.push(other);}
   frontier=next;
  }
  return entries.filter(row=>depths.has(row.key)).sort((a,b)=>depths.get(a.key)!-depths.get(b.key)!||
   Number(byName.has(b.key))-Number(byName.has(a.key))||a.record.name.localeCompare(b.record.name,'ru')).map(row=>({record:row.record,distance:depths.get(row.key)!}));
 };
}
