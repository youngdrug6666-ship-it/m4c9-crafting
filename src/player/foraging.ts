import {expeditionBiomes,expeditionFind,expeditionKinds,type ExpeditionKind} from '../rulesets/kibblesGathering';

export function foragingRows(biome:string,kind:ExpeditionKind){
 const rows:Array<{from:number;to:number;find:NonNullable<ReturnType<typeof expeditionFind>>}>=[];
 if(!expeditionBiomes(kind).includes(biome))return rows;
 for(let n=1;n<=100;n++){
  const find=expeditionFind(kind,biome,n);
  if(!find)continue;
  const prev=rows.at(-1);
  if(prev&&JSON.stringify(prev.find)===JSON.stringify(find))prev.to=n;
  else rows.push({from:n,to:n,find});
 }
 return rows;
}
export const activities=Object.keys(expeditionKinds) as ExpeditionKind[];
export function localFinds(biome:string){
 const map=new Map<string,{id:string;name:string;ways:{kind:ExpeditionKind;from:number;to:number;dc:number;quantity:string}[]}>();
 for(const kind of activities)for(const {from,to,find} of foragingRows(biome,kind)){
  if(find.issue||find.dc===null)continue;
  for(const drop of find.drops){
   const row=map.get(drop.id)??{id:drop.id,name:drop.name,ways:[] as {kind:ExpeditionKind;from:number;to:number;dc:number;quantity:string}[]};
   row.ways.push({kind,from,to,dc:find.dc,quantity:drop.die===1?String(drop.multiplier):'1к'+drop.die+(drop.multiplier>1?' × '+drop.multiplier:'')});
   map.set(drop.id,row);
  }
 }
 return [...map.values()];
}
// Illustrative descriptions only. Never used to generate stock, DCs or aliases.
export const forestFlavour:Record<string,string>={
 'kibbles-healing-common':'Под поваленным стволом серебрятся мягкие листья лунолиста.',
 'kibbles-healing-uncommon':'В тени корней распустился редкий цветок с каплей золотистой росы.',
 'kibbles-material-56b2fbcdcbe9':'По краю поляны тянется колючая лоза с чернильными ягодами.',
 'kibbles-material-688f013cf8d8':'В дупле старого дерева прячется гроздь фиолетовых грибов.',
 'kibbles-material-fdc38038ede4':'На коре застыли янтарные капли искрящейся смолы.',
 'kibbles-material-a1022e607ce7':'В узле древних корней мерцает крупица первобытной силы.',
 'kibbles-fresh-ingredients':'У ручья видны спелые ягоды и пучки душистой зелени.'
};

import {chance} from './artisans';
export function findOdds(ways:{from:number;to:number;dc:number}[],bonus:number|undefined,travel:boolean){
 const encounter=ways.reduce((sum,w)=>sum+w.to-w.from+1,0);
 const perAttempt=bonus===undefined?undefined:ways.reduce((n,w)=>n+(w.to-w.from+1)*chance(w.dc,bonus,travel?'disadvantage':'normal')/100,0);
 const daily=perAttempt===undefined?undefined:100*(1-(1-perAttempt/100)**(travel?1:2));
 return {encounter,perAttempt,daily}
}
