import type {PlayerRecord} from '../player/catalog';
import {broodmotherParts,helianaBroodmotherEssence} from '../rulesets/helianaBroodmother';
import {helianaKoboldzillaParts,helianaKoboldzillaCr} from '../rulesets/helianaKoboldzilla';
import {helianaSpecialHunts,helianaSpecialHuntVariants} from '../rulesets/helianaSpecialHunts';
import {helianaEssenceRow} from '../rulesets/helianaHarvestInventory';

export interface HuntPart {id:string;dc:number;limit:number|null;note?:string}
export interface HuntLoot {donorId:string;parts:HuntPart[];essences:HuntPart[];warning?:string}
export function huntLoot(monster:PlayerRecord):HuntLoot|undefined{
 if(monster.source!=='heliana-en-v2'||monster.section!=='monsters')return;
 const [hunt,variant,extra]=monster.id.split(':');
 if(!variant||extra!==undefined)return;
 const parts:HuntPart[]=[],essences:HuntPart[]=[];
 const add=(part:string,dc:number,limit:number|null,note?:string)=>{
  parts.push({id:'heliana:'+hunt.replaceAll('-','')+':'+part,dc,limit,note});
 };
 const essence=(row:ReturnType<typeof helianaEssenceRow>|null,note?:string)=>{
  if(row)essences.push({id:row.materialId,dc:row.componentDc,limit:1,note});
 };
 let warning:string|undefined;
 if(hunt==='broodmother'){
  const level=([5,11,17] as const).find(v=>String(v)===variant);
  if(!level)return;
  add('detached-eye',0,1,'Уже отделён. Не повышает общую СЛ.');
  for(const [key,row] of Object.entries(broodmotherParts))add(key,row.componentDc,row.available);
  if(level===5)warning='Эссенция недоступна из-за расхождения ПО 6 и 8.';
  essence(helianaBroodmotherEssence(level,false),level===17?'Без активации мифической формы':undefined);
  if(level===17)essence(helianaBroodmotherEssence(level,true),'При активации мифической формы');
 }else if(hunt==='koboldzilla'){
  const level=([7,14,20] as const).find(v=>String(v)===variant);
  if(!level)return;
  for(const [key,row] of Object.entries(helianaKoboldzillaParts))add(key,row.dc,row.maximum);
  essence(helianaEssenceRow(helianaKoboldzillaCr[level]),'После третьей волны');
 }else{
  if(!Object.hasOwn(helianaSpecialHunts,hunt))return;
  const key=hunt as keyof typeof helianaSpecialHunts;
  const variants=helianaSpecialHuntVariants[key];
  if(!Object.hasOwn(variants,variant))return;
  const v=variants[variant];
  for(const [part,rule] of Object.entries(helianaSpecialHunts[key].parts)){
   const [dc,maximum]=rule;
   const bySides=hunt==='polyhedrooze'&&part==='membrane';
   add(part,dc,bySides?v.sides??null:maximum,bySides?'По числу граней формы':undefined);
  }
  const row=helianaEssenceRow(v.cr);
  if(v.huntCr!==undefined&&helianaEssenceRow(v.huntCr)?.materialId!==row?.materialId)
   warning='Разные значения ПО дают разные эссенции. Сбор эссенции недоступен.';
  else essence(row);
 }
 return {donorId:monster.id,parts,essences,warning};
}

// A query parameter may select a known donor, never supply a destination or arbitrary rules.
export function huntMaterialAction(entry:PlayerRecord,donor:PlayerRecord|undefined){
 if(!donor?.action?.startsWith('/harvest?')||entry.section!=='materials'||entry.source!=='heliana-en-v2')return;
 const loot=huntLoot(donor);
 if(!loot)return;
 const part=loot.parts.find(p=>p.id===entry.id);
 if(!part&&!loot.essences.some(p=>p.id===entry.id))return;
 const query=new URLSearchParams(donor.action.slice('/harvest?'.length));
 if(part)query.set('helianaPart',part.id.split(':')[2]);
 else query.set('helianaEssence',entry.id.split(':')[2]);
 return '/harvest?'+query;
}
