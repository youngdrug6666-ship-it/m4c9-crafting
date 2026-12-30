import publicRuntime from '../publicData/runtime.json';
import {spellReferences} from './spellReferences';
import type {PlayerRecord} from '../player/catalog';
import {findItemDescription} from './descriptions';
import {findMaterialProperties} from './materials';

export const normalizeSearch=(text:string)=>text.toLowerCase().replaceAll('ё','е')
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

type Words=ReturnType<typeof prepareSearchText>;
function ordered(text:Words,query:Words){
 let index=0;
 for(const {word,stem} of text.tokens){
  const q=query.tokens[index];
  if(word.startsWith(q.word)||q.stem.length>=4&&q.stem===stem) if(++index===query.tokens.length)return true;
 }
 return false;
}
function simpleTitle(name:string){return normalizeSearch(name.split(/\s*[·|(\[]/u,1)[0])}
const alternatives=(value:string)=>value.split(/[;|]/).map(normalizeSearch).filter(Boolean);
function score(q:Words,title:Words,aliases:string[],base:string,names:Words,display='',id=''){
 const term=q.normalized;
 if(!term||term===title.normalized)return 0;
 if(aliases.includes(term))return id===term?1:1.1;
 if(base===term||display===term||id===term)return 2;
 if(title.normalized.startsWith(term))return 3;
 if(aliases.some(a=>a.startsWith(term)))return 3.5;
 if(title.tokens.length===q.tokens.length&&title.tokens.every((w,i)=>w.stem===q.tokens[i].stem))return 3.75;
 if(ordered(title,q))return 4;
 if(ordered(names,q))return 4.5;
 if(names.normalized.includes(term)||q.tokens.every(t=>names.tokens.some(w=>w.word.includes(t.word))))return 5;
 return matchesSearch(names,q)?6:Infinity;
}
export function rankText(query:string,primary:string,alternate='',extra=''):number{
 if(!query.trim())return 0;
 const q=prepareSearchText(query);
 const rank=score(q,prepareSearchText(primary),alternatives(alternate),simpleTitle(primary),prepareSearchText(primary+' '+alternate));
 return rank!==Infinity?rank:extra&&matchesSearch(prepareSearchText(extra),q)?8:Infinity;
}
export function ranked<T>(rows:readonly T[],query:string,fields:(row:T)=>[string,string?,string?]){
 if(!query.trim())return [...rows];
 return rows.map(row=>({row,rank:rankText(query,...fields(row))})).filter(x=>Number.isFinite(x.rank)).sort((a,b)=>a.rank-b.rank).map(x=>x.row);
}
const spells=publicRuntime.tables['src/data/dndsu2014Spells.json'];
const spellLookup=new Map(Object.values(spells).flatMap(spell=>
 [spell.name,spell.englishName].map(name=>[spellKey(name),spell] as const)));
function spellKey(value:string){return value.toLowerCase().replaceAll('ё','е').replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
export function knownSpell(value:string){return spellLookup.get(spellKey(value));}

const spellForms=new Map(Object.entries(spellReferences).map(([id,s])=>[s.name,
 prepareSearchText(s.name+' '+(knownSpell(s.name)?.englishName??id.replace(/([a-z])([A-Z])/g,'$1 $2')))]));
const spellText=(name:string)=>spellForms.get(name)??prepareSearchText(name);
export function spellReason(record:PlayerRecord,query:string){
 if(!query.trim()||record.section!=='items'&&record.section!=='recipes')return '';
 const spell=findItemDescription(record.id,record.aliases,record.related)?.spells?.find(s=>matchesSearch(spellText(s.name),prepareSearchText(query)));
 return spell?'Связано с заклинанием «'+spell.name+'»':'';
}
const indexes=new WeakMap<readonly PlayerRecord[],ReturnType<typeof indexCatalog>>();
export function createCatalogSearch(records:readonly PlayerRecord[]) {
 let index=indexes.get(records);
 if(!index){index=indexCatalog(records);indexes.set(records,index)}
 return index;
}
function indexCatalog(records:readonly PlayerRecord[]) {
 const entries=records.map(record=>{
  const description=record.section==='items'||record.section==='recipes'
   ?findItemDescription(record.id,record.aliases,record.related):undefined;
  const material=record.section==='materials'?findMaterialProperties(record.id):undefined;
  const variants=(description?.variantIds??[]).flatMap(id=>{const row=findItemDescription(id);return row?[row.russianName,row.englishName,...(row.alternativeNames??[])]:[];});
  const names=prepareSearchText([...new Set([record.displayName,record.name,record.aliases,record.searchAliases,description?.russianName,
   description?.englishName,...(description?.alternativeNames??[]),...variants].filter(Boolean))].join(' '));
  const uses=normalizeSearch((material?[material.summary,...material.independentUses].join(' '):description?.summary)??'');
  const aliases=[...new Set([record.aliases,record.searchAliases,description?.englishName,description?.russianName,...(description?.alternativeNames??[]),].flatMap(a=>a?alternatives(a):[]))];
  const spells=description?.spells?.map(x=>spellText(x.name));
  return {record,base:simpleTitle(record.name),idName:normalizeSearch(record.id),key:catalogSearchKey(record),title:prepareSearchText(record.name),display:normalizeSearch(record.displayName??''),aliases,spells,names,uses};
 });
 let graph:Map<string,Set<string>>|undefined;
 function connections(){
 if(graph)return graph;
 const byId=new Map<string,string[]>();
 for(const {record,key} of entries)byId.set(record.id,[...(byId.get(record.id)??[]),key]);
 const edges=new Map<string,Set<string>>();
 const link=(a:string,b:string)=>{if(a===b)return;const set=edges.get(a)??new Set<string>();set.add(b);edges.set(a,set);};
 for(const {record,key} of entries)for(const id of new Set([
  ...(record.related??[]),...(record.ingredients??[]).map(row=>row.id),...(record.essences??[]).map(row=>row.id),
  ...(record.referenceVariants??[]).flatMap(variant=>variant.ingredients.flatMap(ingredient=>ingredient.id?[ingredient.id]:[])),
 ]))for(const other of byId.get(id)??[]){link(key,other);link(other,key);}
 return graph=edges;
 }
 const sections=new Map<string,typeof entries>();
 for(const e of entries){let list=sections.get(e.record.section);if(!list)sections.set(e.record.section,list=[]);list.push(e)}
 return (query:string,{related=true,maxDepth=2,descriptions=true,section}:{related?:boolean;maxDepth?:number;descriptions?:boolean;section?:string}={})=>{
  const scope=section&&!related?sections.get(section)??[]:entries;
  const depths=new Map<string,number>();
  const prepared=prepareSearchText(query);
  const ranks=new Map<string,number>();
  for(const {base,idName,key,title,display,aliases,spells,names,uses} of scope){
   let rank=score(prepared,title,aliases,base,names,display,idName);
   if(rank===Infinity&&spells?.some(spell=>matchesSearch(spell,prepared)))rank=7;
   if(rank===Infinity&&descriptions&&uses&&uses.includes(prepared.normalized))rank=9;
   if(rank!==Infinity)ranks.set(key,rank);
  }
  if(related&&prepared.normalized){
  let frontier=[...ranks.keys()];
  for(const key of frontier)depths.set(key,0);
  for(let depth=1;depth<=Math.min(3,maxDepth)&&frontier.length;depth++){
   const next:string[]=[];
   for(const key of frontier)for(const other of connections().get(key)??[])if(!depths.has(other)){depths.set(other,depth);next.push(other);}
   frontier=next;
  }
  }
  return scope.filter(row=>(depths.has(row.key)||ranks.has(row.key))&&(!section||row.record.section===section)).map(row=>({record:row.record,distance:depths.get(row.key)??0,rank:ranks.get(row.key)??8}))
   .sort((a,b)=>a.rank-b.rank||a.distance-b.distance||(a.rank===1.1?a.record.name.length-b.record.name.length:0)||a.record.name.localeCompare(b.record.name,'ru'));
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
