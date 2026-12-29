import type {PlayerRecord} from './catalog';
import {kMeals,type KMeal} from './kibblesMeals';
import {helianaDishKey,helianaDishes} from '../rulesets/helianaCooking';
import {dishLabels,ingredientLabels} from '../data/helianaCookingLabels';

// Only for the character's notebook. Never add a proxy slot to the item/stock catalogue.
export function kDishRecord(d:KMeal):PlayerRecord{
 return {section:'recipes',id:'dish:'+d.id,source:'kibbles-ru',kind:'Блюдо',name:d.name,aliases:d.en,
  referenceUrl:'/cooking?kmeal='+d.id};
}
export function hDishRecord(d:typeof helianaDishes[number]):PlayerRecord{
 return {section:'recipes',id:'dish:'+helianaDishKey(d),source:'heliana-en-v2',kind:'Блюдо',name:dishLabels[d.name]??d.name,aliases:d.name,
  referenceUrl:'/cooking?dish='+encodeURIComponent(helianaDishKey(d)),note:[...d.slots.map((s,i)=>d.boss&&i===0?'Особый трофей':ingredientLabels[s]),'Эссенция'].join(' · ')};
}
export function mealNotes(records:readonly PlayerRecord[]){
 const names=new Map(records.filter(r=>r.section==='materials'&&r.source==='kibbles-ru').map(r=>[r.id,r.name]));
 return [...helianaDishes.map(hDishRecord),...kMeals.map(d=>({...kDishRecord(d),
  note:d.parts.map(s=>(s.label??s.ids.map(id=>names.get(id)).filter(Boolean).join(' или '))+' × '+s.qty).join(' · ')}))]
}
