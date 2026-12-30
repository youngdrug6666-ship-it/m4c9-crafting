import {playerText} from './text';
import type {OperationRecord, InventoryLine, HelianaDragonProtection} from '../types/catalog';
import {playerSourceName,type PlayerRecord} from './catalog';
import {helianaRarityLabel} from '../data/helianaLabels';
import {parseLine,materialLine,quantityOf,type materialIndex} from './finder';

const protections = {immune:'иммунитет',resistant:'сопротивление',none:'нет',unknown:'неизвестно'};
export function sacLabel(line:InventoryLine){
 const sac=line.instance?.helianaBreathSac;
 return sac?[sac.creature,'огонь · '+protections[sac.fireProtection], 'холод · '+protections[sac.coldProtection??'unknown']].join(' · '):'';
}
export function lootRow(m:PlayerRecord|undefined,c:OperationRecord['changes'][number],origin:string){
 const sac=c.instance?.helianaBreathSac;
 const text=(m?.displayName||c.materialName||m?.name||'Компонент')+' × '+c.quantity+' '+c.unit;
 const info=[
  m?.rarity&&!text.includes(helianaRarityLabel(m.rarity))&&helianaRarityLabel(m.rarity),
  m?.harvest?.price,m?.harvest?.weight,
  sac&&'огонь · '+protections[sac.fireProtection],
  sac?.coldProtection&&'холод · '+protections[sac.coldProtection],
  c.instance&&(c.instance.charges||c.materialId==='hamund-v2-cranium-rat-swarm-mind')?'зарядов '+c.instance.charges:undefined
 ].filter(Boolean).join(' · ');
 return {text,info,quantity:c.quantity,copied:playerText(text+' ['+origin+(info?' · '+info:'')+']')};
}

export function recognizeLoot(raw:string,lookup:ReturnType<typeof materialIndex>){
 const d=parseLine(raw);
 const candidates=lookup(d.name).filter(x=>x.exact&&(!d.unit||d.unit===x.row.unit)&&
  (!d.origin||d.origin===playerSourceName(x.row.source)||d.origin.startsWith(playerSourceName(x.row.source)+' · ')));
 const primary=candidates.filter(x=>(x.row.displayName??x.row.name)===d.name);
 const exact=d.unit&&d.origin&&primary.length===1?primary:candidates;
 return {...d,choice:exact.length===1?exact[0].row:undefined};
}

export function pastedLine(d:ReturnType<typeof parseLine>&{choice?:PlayerRecord}):InventoryLine|undefined{
 const m=d.choice;
 const line=m&&materialLine(m,quantityOf(d.amount)??0);
 if(!m||!line||!d.origin)return line;
 const prefix=playerSourceName(m.source)+' · ';
 if(!d.origin.startsWith(prefix)||line.quantity!==1)return line;
 if(m.source==='hamund-v2-ru'&&m.id==='hamund-v2-cranium-rat-swarm-mind'){
  // A copied individual specimen belongs only to the temporary finder basket.
  const match=d.origin.match(/ · зарядов ([0-9]+)$/);
  if(match&&Number.isSafeInteger(Number(match[1])))line.instance={id:crypto.randomUUID(),charges:Number(match[1])};
  return line;
 }
 if(m.source!=='heliana-en-v2'||m.id!=='heliana:dragon:breath-sac')return line;
 const fields=d.origin.slice(prefix.length).split(' · ');
 const start=fields.findIndex(v=>v==='огонь'||v==='холод');
 const creature=fields.slice(0,start).join(' · ');
 function protection(key:string):HelianaDragonProtection{
  const i=fields.indexOf(key);
  if(i<0)return 'unknown';
  return (Object.keys(protections) as HelianaDragonProtection[]).find(k=>protections[k]===fields[i+1])??'unknown';
 }
 if(creature&&(fields.includes('огонь')||fields.includes('холод'))){
  line.instance={id:crypto.randomUUID(),charges:0,helianaBreathSac:{creature,fireProtection:protection('огонь'),coldProtection:protection('холод')}};
 }
 return line;
}
