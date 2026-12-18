import {huntLoot} from './huntLoot';
import type {PlayerRecord} from '../player/catalog';
import {playerText} from '../player/text';
import {sourceName} from '../data/catalog';
import {helianaCreatureTypeLabel,helianaItemTypeLabel} from '../data/helianaLabels';
import {findItemDescription} from './descriptions';
import {findMaterialProperties} from './materials';
import {referenceAmount,referenceRarity} from './format';

const short=(value:string)=>value.length>175?value.slice(0,172).replace(/\s+\S*$/,'')+'…':value;
const sample=(rows:PlayerRecord[])=>rows.slice(0,3).map(row=>row.name).join(', ')+(rows.length>3?' и ещё '+(rows.length-3):'');

export function catalogPreview(row:PlayerRecord,records:readonly PlayerRecord[],sizeLabel:(size:string)=>string){
 const lines=[row.name,sourceName(row.source)];
 const related=records.filter(entry=>entry.source===row.source);
 const join=(...items:(string|undefined)[])=>lines.push(items.filter(Boolean).join(' · '));
 if(row.section==='monsters'){
  const type=row.creatureType??row.kind;
  join(type?helianaCreatureTypeLabel(type):undefined,row.size?sizeLabel(row.size):undefined,row.challenge?'ПО '+row.challenge:undefined);
  const hunt=huntLoot(row);
  const parts=new Set(hunt?[...hunt.parts,...hunt.essences].map(part=>part.id):[]);
  const loot=related.filter(r=>r.section==='materials'&&(parts.has(r.id)||r.related?.includes(row.id)));
  if(loot.length)lines.push('Добыча: '+sample(loot));
  else if(row.note)lines.push(short(row.note));
 }else if(row.section==='materials'){
  const donors=related.filter(r=>r.section==='monsters'&&row.related?.includes(r.id));
  if(donors.length)lines.push('Источник: '+sample(donors));
  const h=row.harvest;
  if(h)join(h.dc===null?h.difficultyCondition??'СЛ не указана':'СЛ '+h.dc,h.quantity===null?h.quantityCondition:referenceAmount(h.quantity,row.unit),h.price??'Цена не указана');
  else join(...(row.facts??[]).map(f=>f.label+' '+f.value),row.marketSource?.sufficient?row.marketSource.price:undefined);
  const uses=related.filter(r=>r.section==='recipes'&&r.ingredients?.some(p=>p.id===row.id));
  const desc=findMaterialProperties(row.id)?.summary??row.componentGuide?.summary??row.note;
  if(desc)lines.push(short(desc));
  if(uses.length)lines.push('Для изготовления: '+sample(uses));
 }else{
  const d=findItemDescription(row.id,row.aliases,row.related);
  join(d?.rarity.status==='confirmed'?referenceRarity(d.rarity.value):row.rarity?referenceRarity(row.rarity):undefined,
    d?.itemType.status==='confirmed'?d.itemType.value:row.kind?helianaItemTypeLabel(row.kind):undefined,
    d?.attunement.status==='confirmed'?d.attunement.value.required?'Нужна настройка':'Без настройки':undefined);
  if(d?.summary)lines.push(short(d.summary));
  const recipe=row.section==='recipes'?row:related.find(r=>r.section==='recipes'&&row.related?.includes(r.id));
  const variant=recipe?.referenceVariants?.[0];
  const parts=variant?.ingredients??recipe?.ingredients;
  if(parts?.length)lines.push('Состав: '+short(parts.map(p=>(p.name===p.id?'Компонент':p.name)+(p.quantity===undefined?' (количество не указано)':' × '+referenceAmount(p.quantity,p.unit))).join(', ')));
  if(variant?.status==='blocked'||recipe?.blocked||row.blocked)lines.push('Изготовление недоступно');
 }
 return lines.filter(Boolean).map(playerText).filter(Boolean).join('\n');
}
