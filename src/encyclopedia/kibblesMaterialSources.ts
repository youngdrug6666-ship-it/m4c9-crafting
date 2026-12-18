import {kibblesReagentSources,kibblesWildSources,expeditionFind,ubiquitousMaterials,expeditionBiomes} from '../rulesets/kibblesGathering';
import {individualTreasureSources,hoardTreasureSources,individualTreasure,hoardTreasure} from '../rulesets/kibblesTreasure';
import {kibblesExoticSources,kibblesExotic} from '../rulesets/kibblesExotic';
import {kibblesRemainsSources} from '../rulesets/kibblesRemains';
import type {ComponentGuide} from './helianaComponentGuide';

type Drop={id:string;die?:number;fixed?:number;multiplier?:number};
function amount(drop:Drop|undefined){
 if(!drop)return undefined;
 const multiplier=drop.multiplier??1;
 if(!drop.die||drop.die===1)return String((drop.fixed??1)*multiplier);
 return '1к'+drop.die+(multiplier===1?'':' × '+multiplier);
}
// Hunting tables also reference reagents outside the ordinary stock list.
const wildIds=new Set<string>();
for(const kind of ['materials','hunting'] as const)for(const biome of expeditionBiomes(kind)){
 for(let roll=1;roll<=100;roll++){
  for(const drop of expeditionFind(kind,biome,roll)?.drops??[])wildIds.add(drop.id);
 }
}
function resolveSources(id:string){
 const matching=(part:Drop)=>part.id===id;
 const remainsSources=kibblesRemainsSources(id).map(row=>({...row,amount:'1'}));
 const exoticSources=kibblesExoticSources(id).map(row=>{
   const part=kibblesExotic(row.type,row.band,row.dc,row.min).drop;
   return {...row,amount:amount(part?.id===id?part:undefined)};
 });
 const treasureSources=individualTreasureSources(id).map(row=>{
   const result=individualTreasure(row.band,row.min);
   return {...row,amount:amount(result?.drops.find(matching)),issue:result?.issue};
 });
 const hoardSources=hoardTreasureSources(id).map(row=>{
   const result=hoardTreasure(row.band,row.min);
   return {...row,amount:amount(result?.drops.find(matching)),issue:result?.issue,replacement:result?.equivalentGp};
 });
 const reagentSources=kibblesReagentSources(id).map(row=>({...row,
    amount:amount(expeditionFind('reagents',row.biome,row.min)?.drops.find(matching))}));
 const wildSources=wildIds.has(id)?kibblesWildSources(id).map(row=>({...row,
    amount:amount(expeditionFind(row.kind,row.biome,row.min)?.drops.find(matching))})):[];
 const ubiquitous=ubiquitousMaterials.some(x=>x.id===id);
 return {remainsSources,exoticSources,treasureSources,hoardSources,reagentSources,wildSources,ubiquitous};
}
const cache=new Map<string,ReturnType<typeof resolveSources>>();
export function kibblesMaterialSources(id:string){
 const saved=cache.get(id);
 if(saved)return saved;
 const result=resolveSources(id);
 cache.set(id,result);
 return result;
}
export function kibblesGatherGuide(id:string):ComponentGuide|undefined {
 const s=kibblesMaterialSources(id);
 const pages=new Set<number>();
 const notes:string[]=[];
 function add(text:string,...refs:number[]){notes.push(text);for(const n of refs)pages.add(n);}
 if(s.remainsSources.length)add('Встречается среди экзотических останков. Для поиска за одну минуту выберите тип существа и диапазон ПО.',17,18,19);
 if(s.exoticSources.length)add('При экзотической разделке сначала пройдите проверку, затем определите находку по к100.',18,19);
 if(s.treasureSources.length)add('Может попасться среди сокровищ гуманоида. Таблица зависит от ПО.',21,22);
 if(s.hoardSources.length)add('В сокровищнице заменяет часть ценностей на указанную сумму. Не прибавляйте её к стоимости клада.',22,23);
 if(s.reagentSources.length)add('При сборе реагентов местность определяет СЛ и диапазон находки на к100.',24,25);
 if(s.wildSources.length)add('Способ добычи зависит от местности. Доступны '+[...new Set(s.wildSources.map(r=>r.kind==='hunting'?'охота':'поиск материалов'))].join(' и ')+'.',25,26);
 if(s.ubiquitous)add('Повсеместный ресурс можно выбрать заранее. При успешной проверке СЛ 8 вы получите 1к12 единиц.',15,24);
 if(notes.length)return {pages:[...pages],summary:notes.join(' ')};
}
