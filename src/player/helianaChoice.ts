import {helianaHeldVariantReasons,helianaScrollSchools,helianaSlayingArrowSources} from '../private/helianaRecipeCatalog';
import {planHelianaCatalogEnchantment} from '../rulesets/helianaCrafting';
type Args=Parameters<typeof planHelianaCatalogEnchantment>;
type Options={target?:Args[3];time?:Args[4];scroll?:Args[5];donor?:Args[6]};

// Use the same ordered inputs for the reference catalogue and for opening the workshop.
// Scroll links identify the actual material, not its position in a particular import.
export function planOptions(r:Args[0],materials:Args[2]):Options[]{
 if(r.itemType==='scroll')return Object.entries(helianaScrollSchools).flatMap(([school,type])=>
  materials.filter(m=>m.creatureType===type).map(m=>({scroll:{school:school as keyof typeof helianaScrollSchools,materialId:m.materialId}})));
 if(r.id==='arrow-of-slaying')return Object.keys(helianaSlayingArrowSources).map(type=>({target:type as keyof typeof helianaSlayingArrowSources}));
 if(r.id==='candle-of-invocation'||r.id==='robe-of-the-archmagi')return (['celestial','humanoid','fiend'] as const).map(donor=>({donor}));
 if(r.attunement==='optional')return [{time:'attunement'},{time:'non-attunement'}];
 return [{}];
}
export function choiceKey(index:number,o:Options,forge=false){
 return JSON.stringify([index,o.target,o.time,o.scroll?.school,o.scroll?.materialId,o.donor,forge]);
}
export function workshopSelection(recipe:Args[0],materials:Args[2],key?:string|null){
 if(!key)return;
 let index:unknown;
 try{index=JSON.parse(key)?.[0]}catch{return}
 if(typeof index!=='number'||!Number.isSafeInteger(index)||!recipe.variants[index])return;
 if(helianaHeldVariantReasons.has(recipe.id+':'+recipe.variants[index].rarity))return;
 for(const o of planOptions(recipe,materials)){
  const forge=recipe.itemType==='potion'&&recipe.consumable&&key===choiceKey(index,o,true);
  if(!forge&&key!==choiceKey(index,o))continue;
  if(planHelianaCatalogEnchantment(recipe,index,materials,o.target,o.time,o.scroll,o.donor))return {...o,index,forge};
 }
}
