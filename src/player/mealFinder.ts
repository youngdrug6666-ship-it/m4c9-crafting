import type {PlayerRecord} from './catalog';
import type {InventoryLine} from '../types/catalog';
import {helianaDishes,helianaCookingTiers} from '../rulesets/helianaCooking';
import {prepareSearchText} from '../encyclopedia/search';
import {dishLabels,ingredientLabels} from '../data/helianaCookingLabels';

export const mealName=(dish:typeof helianaDishes[number])=>dishLabels[dish.name]??dish.name;
export function dishesFor(m:PlayerRecord){
 if(m.source!=='heliana-en-v2')return [];
 return helianaDishes.filter(d=>d.boss===m.id||d.slots.some((slot,i)=>slot===m.cookingIngredient&&(!d.boss||i>0)));
}
export function mealPlans(records:readonly PlayerRecord[],lines:readonly InventoryLine[]){
 const materials=records.filter(r=>r.section==='materials'&&r.source==='heliana-en-v2');
 const byId=new Map(materials.map(r=>[r.id,r]));
 const stock=new Map<string,number>();
 for(const l of lines){
  if(l.sourceBookId!=='heliana-en-v2'||l.ruleSetId!=='heliana'||l.instance||l.unit!=='шт.'||!byId.has(l.materialId)||!Number.isFinite(l.quantity)||l.quantity<1)continue;
  stock.set(l.materialId,(stock.get(l.materialId)??0)+Math.floor(l.quantity));
 }
 const essences=helianaCookingTiers.flatMap(t=>byId.get('heliana:essence:'+t)??[]);
 const tiers=helianaCookingTiers.filter(t=>stock.has('heliana:essence:'+t));
 return helianaDishes.map(dish=>{
  const left=new Map(stock);
  const slots=dish.slots.map((kind,i)=>{
   const required=i===0?dish.boss:undefined;
   const options=materials.filter(m=>required?m.id===required:m.cookingIngredient===kind);
   const held=options.filter(m=>left.get(m.id));
   const choice=held[0];
   if(choice)left.set(choice.id,left.get(choice.id)!-1);
   return {kind,required,choice,options,held,label:required?byId.get(required)?.displayName??byId.get(required)?.name??'Трофей охоты':ingredientLabels[kind]};
  });
  const missing=slots.filter(x=>!x.choice);
  const status=missing.some(x=>x.required)?'Требуется особый трофей':missing.length?'Не хватает ингредиентов':!tiers.length?'Требуется эссенция':'Состав собран';
  // Search the allowed ingredients, but never count a suggestion as stock.
  const search=prepareSearchText([mealName(dish),dish.name,...slots.map(s=>s.label),
   ...[...essences,...slots.flatMap(s=>s.options)].flatMap(m=>[m.displayName,m.name,m.aliases])
  ].join(' '));
  return {dish,slots,tiers,status,missing,search,essences,matched:slots.length-missing.length};
 }).sort((a,b)=>a.missing.length-b.missing.length||b.matched-a.matched);
}
