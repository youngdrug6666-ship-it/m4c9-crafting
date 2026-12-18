import type {HelianaRecipeRecord} from '../private/helianaRecipeCatalog';
import {planHelianaCraft,planHelianaPrayerBeads} from '../rulesets/helianaCrafting';
import {planHelianaBroodmotherCraft} from '../rulesets/helianaBroodmotherCraft';
import {helianaCheckLabel,helianaEssenceLabel,helianaRarityLabel} from '../data/helianaLabels';
import type {RecipeReferenceVariant} from './types';

type Plan={dc:number;hours:number;skill:string;essence:string;rarity:string};

/** Project actual workshop plans. A homogeneous necklace is one example,
 * not a restriction on the combinations available in the workshop. */
export function specialRecipeOptions(recipe:HelianaRecipeRecord,index:number,materialName:(id:string)=>string|undefined){
 const result:RecipeReferenceVariant[]=[];
 const {id,pdfPage}=recipe;
 const tier=recipe.variants[index];
 function add(plan:Plan,label:string,part:string,count:number,base:string,conditions:string[],price=tier.retailGp,workshopChoice?:RecipeReferenceVariant['workshopChoice']){
  const essence='heliana:essence:'+plan.essence;
  const name=materialName(part);
  if(!name||!materialName(essence)||plan.rarity!==tier.rarity||!(count>0))return;
  result.push({
   id:id+':'+index+':special:'+result.length,label:helianaRarityLabel(tier.rarity)+' · '+label,rarity:tier.rarity,
   ingredients:[{id:part,name,quantity:count,unit:'шт.'},{id:essence,name:helianaEssenceLabel(plan.essence),quantity:1,unit:'шт.'}],
   base,conditions,status:'supported',workshopChoice,
   facts:[{label:'Проверка зачарования',value:'СЛ '+plan.dc+' · '+helianaCheckLabel(plan.skill)},
    {label:'Время зачарования',value:plan.hours+' ч'},
    ...(price==null?[]:[{label:'Цена готового предмета',value:price+' зм'}])],
   references:[...new Set([pdfPage,112])].map(pdfPage=>({bookId:'heliana-en-v2',edition:'v2.01',pdfPage})),
  });
 }
 if(id.startsWith('prayer-bead-')){
  for(const quantity of [3,4,5,6]){
   const plan=planHelianaPrayerBeads([{recipe,quantity}]);
   if(plan)add(plan,'одинаковых бусин: '+quantity,plan.ingredients[0].materialId,plan.ingredients[0].quantity,
    'Ожерелье на 3–6 магических бусин.',[
     'Здесь показан набор одинаковых бусин. В мастерской можно смешивать разные виды. Цена равна сумме цен бусин, а самая редкая определяет эссенцию, СЛ и время.',
     'Мастер должен подтвердить расход одного мешочка зубов небожителя на каждую бусину.',
    ],plan.retailGp,{beads:quantity});
  }
 }else if((id==='broodslinger'||id==='tome-of-living-memories')&&index<3){
  const times=id==='broodslinger'?[undefined]:['attunement','non-attunement'] as const;
  for(const optionalAttunementTime of times){
   const plan=planHelianaBroodmotherCraft({recipeId:id,variant:index,optionalAttunementTime,spellcastingAbility:'intelligence'});
   if(plan.enchant)add(plan.enchant,optionalAttunementTime==='non-attunement'?'без настройки':'с настройкой',
    plan.ingredient.materialId,plan.ingredient.quantity,'Обычную основу утверждает мастер.',
    ['Нужен трофей Праматери.',...(optionalAttunementTime?['При необязательной настройке категорию времени выбирает мастер.']:[])],
    tier.retailGp,{tier:index,time:optionalAttunementTime});
  }
 }else if(id==='flame-tongue'&&tier.rarity==='very rare'){
  const {enchant}=planHelianaCraft({kind:'enchanting',spellcastingAbility:'intelligence',
   enchantment:{minimumRarity:'very rare',essence:'potent',itemKind:'attunement',componentType:'dragon'}});
  if(enchant)add(enchant,'зачарование готовой основы','heliana:dragon:breath-sac',1,'Готовый стальной длинный меч.',
   ['Донор дыхательного мешка — дракон с сопротивлением или иммунитетом к огню. Тип защиты необходимо подтвердить.']);
 }
 return result;
}
