import {helianaCreatureTypeLabel} from '../data/helianaLabels';
import {helianaHarvestSkills} from '../rulesets/helianaHarvesting';
import type {PlayerRecord} from '../player/catalog';

const normalizeType=(s:string)=>s.trim().toLowerCase().replaceAll('ё','е');
export function harvestType(label?:string){
 if(!label)return;
 const normalized=normalizeType(label);
 return (Object.keys(helianaHarvestSkills) as (keyof typeof helianaHarvestSkills)[]).find(k=>k===normalized||normalizeType(helianaCreatureTypeLabel(k))===normalized);
}

// A harvested organ is evidence of anatomy only. No cross-book inventory or quantity conversion.
const teeth:[string,RegExp]=['pouch-of-teeth',/^Зуб(ы)? /];
const parts:Record<string,[string,RegExp]>={
 bone:['bone',/^Кость /], bones:['bone',/^Кость /],
 claw:['pouch-of-claws',/^Коготь /],claws:['pouch-of-claws',/^Коготь /],
 scale:['pouch-of-scales',/^Чешуйка /],scales:['pouch-of-scales',/^Чешуя /],
 tooth:teeth,teeth,flesh:['flesh',/^(Плоть|Мясо) /],
 hair:['hair',/^(Волосы|Прядь волос|Локон волос|Пучок волос) /i],
 hide:['hide',/^Шкура /],skin:['skin',/^Кожа /],fat:['fat',/^Жир /],
 tongue:['tongue',/^Язык /],egg:['egg',/^Яйцо /],pincer:['pincer',/^Клешня /],
 tusk:['tusk',/^Бивень /],bark:['bark',/^Кора /],nail:['nail',/^Ноготь /],
 chitin:['chitin',/^Хитин /],beak:['beak',/^Клюв /],heart:['heart',/^Сердце /],
 brain:['brain',/^Мозг /],eye:['eye',/^Глаз /],blood:['phial-of-blood',/^Кровь /],
 tentacle:['tentacle',/^Щупальце /],horn:['horn',/^Рог /],liver:['liver',/^Печень /],
 stinger:['stinger',/^Жало /],feather:['pouch-of-feathers',/^Перо /],
 feathers:['pouch-of-feathers',/^Пер(о|ья) /],
};
export function anatomyEvidence(entry:PlayerRecord,candidates:readonly PlayerRecord[],records:readonly PlayerRecord[]){
 const evidence=new Map<string,PlayerRecord>();
 if(entry.source!=='heliana-en-v2'||entry.section!=='materials'||!entry.creatureType)return evidence;
 const prefix='heliana:'+entry.creatureType+':';
 if(!entry.id.startsWith(prefix))return evidence;
 const component=entry.id.slice(prefix.length);
 const donors=new Map(candidates.filter(r=>r.section==='monsters'&&harvestType(r.creatureType)===entry.creatureType).map(r=>[r.id,r]));
 for(const part of records){
  if(part.section!=='materials'||!part.harvest||!part.related?.length)continue;
  const volume=/^hamund-v([123])-ru$/.exec(part.source);
  if(!volume||!part.id.startsWith('hamund-v'+volume[1]+'-'))continue;
  const key=part.id.slice(part.id.lastIndexOf('-')+1);
  if(!Object.hasOwn(parts,key)||!parts[key][1].test(part.name))continue;
  const organ=parts[key]===teeth&&entry.creatureType==='giant'?'tooth':parts[key][0];
  if(organ!==component)continue;
  for(const id of part.related){
   const donor=donors.get(id);
   if(donor&&donor.source===part.source&&!evidence.has(id))evidence.set(id,part);
  }
 }
 return evidence;
}

// Reverse links use exactly the same evidence, limited to this creature's own harvest rows.
export function anatomicalComponents(donor:PlayerRecord,loot:readonly PlayerRecord[],records:readonly PlayerRecord[]){
 const type=harvestType(donor.creatureType);
 if(!type||!loot.length||donor.section!=='monsters')return [];
 return records.filter(r=>r.section==='materials'&&r.source==='heliana-en-v2'&&r.creatureType===type
  &&anatomyEvidence(r,[donor],loot).has(donor.id));
}
