import {distinguishRecipes} from './recipeDistinctions';
import type {PlayerRecord} from './catalog';
import {helianaWeaponLabel,helianaCreatureTypeLabel,helianaRarityLabel,helianaItemTypeLabel} from '../data/helianaLabels';
const norm=(s:string)=>s.toLowerCase().replaceAll('ё','е').trim();
export function distinguish(records:PlayerRecord[]){
 const groups=new Map<string,PlayerRecord[]>();
 const byId=new Map(records.filter(r=>r.section==='monsters').map(r=>[r.id,r.name]));
 const uses=new Map<string,string[]>();
 for(const r of records){
  const key=r.section+'|'+norm(r.name);
  groups.set(key,[...groups.get(key)??[],r]);
  if(r.section==='recipes')for(const i of r.ingredients??[])uses.set(i.id,[...uses.get(i.id)??[],r.name]);
 }
 for(const group of groups.values()){
  if(group.length===1&&!(group[0].section==='materials'&&group[0].creatureType))continue;
  for(const r of group){
   const same=group.filter(o=>o.source===r.source);
   const donors=[...new Set(r.related?.map(id=>byId.get(id)).filter(Boolean))];
   const donor=r.section==='materials'&&donors.length?donors.length===1?donors[0]:donors[0]?.split(' · ')[0]+' и другие формы':undefined;
   const parts=[r.creatureType&&helianaCreatureTypeLabel(r.creatureType),donor,
    r.section==='monsters'&&same.length>1&&r.tracker?.book,
    r.section==='monsters'&&same.length>1&&r.challenge&&'ПО '+r.challenge,
    r.rarity&&group.some(o=>o.rarity!==r.rarity)&&'редкость — '+helianaRarityLabel(r.rarity),
    same.length>1&&r.section==='materials'&&!donor&&!r.creatureType&&uses.get(r.id)?.[0]];
   const suffix=[...new Set(parts.filter((v):v is string=>!!v&&!norm(r.name).includes(norm(v))))];
   // Presentation only. Keep exports and stored records unchanged.
   if(suffix.length)Object.defineProperty(r,'displayName',{value:[r.name,...suffix].join(' · '),configurable:true});
  }
 }
 distinguishRecipes(records);
}
export const display=(r:PlayerRecord)=>r.displayName??r.name;

const ordinaryNames:Record<string,string>={
 shield:'Обычный щит',plate:'Латы',breastplate:'Кираса','half-plate':'Полулаты','chain-shirt':'Кольчужная рубаха','chain-mail':'Кольчуга',splint:'Наборный доспех',padded:'Стёганый доспех',leather:'Кожаный доспех','studded-leather':'Проклёпанный кожаный доспех','scale-mail':'Чешуйчатый доспех','ring-mail':'Колечный доспех',hide:'Шкурный доспех',ring:'Обычное кольцо',rod:'Жезл',wand:'Волшебная палочка без чар',staff:'Посох',ammunition:'Боеприпасы',longsword:'Длинный меч',longbow:'Длинный лук',shortbow:'Короткий лук'
};
export function ordinaryName(id:string){
 const key=id.replace(/^heliana:base:(mundane|steel)-/,'');
 return ordinaryNames[key]||helianaWeaponLabel(key,'').replace(' ()','');
}
export function baseName(r:PlayerRecord){
 if(r.id==='flame-tongue')return 'Стальной длинный меч';
 if(r.id.startsWith('prayer-bead-'))return 'Ожерелье для молитвенных бусин';
 if(r.kind==='potion')return 'Немагическая основа зелья';
 if(r.kind==='scroll')return 'Основа свитка заклинания';
 const explicit=r.enchantmentStock?.ordinary?.map(ordinaryName).filter(Boolean);
 if(explicit?.length)return explicit.join(' / ');
 const kind=r.kind&&helianaItemTypeLabel(r.kind);
 const hint=r.referenceVariants?.find(v=>v.status==='supported')?.base;
 if(hint&&!/подходящ|соответствующ|утверждает мастер/i.test(hint))return hint;
 return (kind&&kind!==r.kind&&r.kind!=='wondrous item'?kind:'Обычная основа')+' для «'+r.name+'»';
}
