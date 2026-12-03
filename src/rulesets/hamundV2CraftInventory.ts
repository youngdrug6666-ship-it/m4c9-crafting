import { privateTable } from "../privateRuntime/tables";
import {HamundVol2CraftingRuleSet,type HamundArtisan,type HamundCraftRequirements} from './hamundCrafting';
import {parseV2Recipes,validateV2RecipeLinks,type V2Recipe} from '../private/hamundV2Recipes';
import type {V2Catalog} from '../private/hamundV2Catalog';
import type {WorkspaceState,OperationRecord} from '../types/catalog';
export interface HamundCraftAttempt {
 instanceId?:string;
 artisan:HamundArtisan;workshopConfirmed?:boolean;specialConditionsConfirmed?:boolean;
 completedWorkweeks?:number;expensesPaidConfirmed?:boolean;
 optionalMastery?:boolean;deductBaseMaterialValue?:boolean;baseMaterialValueGp?:number;
 npc?:boolean;npcFeeGp?:number;itemChoice?:string;itemChoiceConditionConfirmed?:boolean;
}
function quantityDifference(left:number,right:number){
 const difference=left-right;
 // Remove subtraction noise at the scale of the operands, including repeated thirds.
 return Math.abs(difference)<=4*Number.EPSILON*Math.max(Math.abs(left),Math.abs(right))?0:difference;
}
export const swarmMindMaterialId='hamund-v2-cranium-rat-swarm-mind';
function matchesIngredient(entry:WorkspaceState['campaigns'][number]['entries'][number], ingredient:V2Recipe['ingredients'][number], instanceId?:string){
 return entry.materialId===ingredient.materialId&&entry.ruleSetId==='hamund-v2'&&entry.sourceBookId==='hamund-v2-ru'&&entry.unit===ingredient.unit&&
  (ingredient.materialId===swarmMindMaterialId ? !!instanceId&&entry.instance?.id===instanceId : !entry.instance);
}
export function v2CraftAvailability(recipe:V2Recipe,state:WorkspaceState,campaignId:string,instanceId?:string){
 const campaign=state.campaigns.find(c=>c.id===campaignId);
 return recipe.ingredients.map(i=>{const held=campaign?(campaign.entries.find(e=>matchesIngredient(e,i,instanceId))?.quantity??0):undefined;return {...i,held,missing:held===undefined?undefined:Math.max(0,quantityDifference(i.quantity,held))};});
}
export function evaluateV2Craft(recipe:V2Recipe,state:WorkspaceState,campaignId:string,attempt:HamundCraftAttempt){
 const availability=v2CraftAvailability(recipe,state,campaignId,attempt.instanceId);
 const requirements:HamundCraftRequirements={rarity:recipe.rarity,kind:recipe.kind,profession:recipe.profession,baseMaterialsConfirmed:!!availability.length&&availability.every(i=>i.missing===0),workshopAndEquipmentConfirmed:attempt.workshopConfirmed,specialConditionsConfirmed:attempt.specialConditionsConfirmed,optionalMastery:attempt.optionalMastery,deductBaseMaterialValue:attempt.deductBaseMaterialValue,baseMaterialValueGp:attempt.baseMaterialValueGp,npcFeeGp:attempt.npc?attempt.npcFeeGp:undefined};
 const calculation=new HamundVol2CraftingRuleSet().calculate(requirements,attempt.artisan);
 if(recipe.blockedReason){calculation.status='blocked';calculation.workweeks=undefined;calculation.craftingCostGp=undefined;calculation.issues.push(recipe.blockedReason);}
 const issues=[...calculation.issues];
 if(recipe.ingredients.some(i=>i.materialId===swarmMindMaterialId)&&availability.some(i=>i.materialId===swarmMindMaterialId&&i.missing!==0))issues.push('Выберите экземпляр Разума Стаи из этой кампании');
 if(!state.campaigns.some(c=>c.id===campaignId))issues.push('Выберите кампанию');
 if(calculation.workweeks===undefined||attempt.completedWorkweeks===undefined||!Number.isFinite(attempt.completedWorkweeks)||attempt.completedWorkweeks<calculation.workweeks)issues.push('Не подтверждено завершение требуемого числа рабочих недель');
 if(attempt.expensesPaidConfirmed!==true)issues.push(privateTable<string>("src/rulesets/hamundV2CraftInventory.ts#text@e31077d72b8f3115"));
 if(attempt.npc===true&&(attempt.npcFeeGp===undefined||!Number.isFinite(attempt.npcFeeGp)||attempt.npcFeeGp<0))issues.push('Отдельная плата NPC не установлена');
 return {status:issues.length?'blocked' as const:'ready' as const,issues,calculation,availability};
}
/** One workspace write stores material debits, the finished item and its receipt atomically. */
export function confirmV2Craft(state:WorkspaceState,campaignId:string,operationId:string,recipe:V2Recipe,attempt:HamundCraftAttempt,harvest:V2Catalog|undefined,now:string):WorkspaceState {
 if(!operationId||!now)throw new Error('Нет идентификатора/времени операции');
 const prior=state.campaigns.flatMap(c=>c.history).find(h=>h.id===operationId);
 if(prior){if(prior.campaignId!==campaignId||prior.subjectId!==recipe.id||prior.kind!=='craft')throw new Error('ID операции принадлежит другому действию');return state;}
 const checked=parseV2Recipes(JSON.stringify({version:1,kind:'hamund-v2-verified-craft-batch',recipes:[recipe]})).recipes[0];validateV2RecipeLinks([checked],harvest);
 const result=evaluateV2Craft(checked,state,campaignId,attempt);if(result.status!=='ready')throw new Error(result.issues.join('; '));
 const campaign=state.campaigns.find(c=>c.id===campaignId)!;
 const name=recipe.name;
 const changes=recipe.ingredients.map(i=>({materialId:i.materialId,materialName:i.name,unit:i.unit,quantity:-i.quantity,...(i.materialId===swarmMindMaterialId?{instance:campaign.entries.find(e=>matchesIngredient(e,i,attempt.instanceId))!.instance}: {})}));
 const operation:OperationRecord={id:operationId,kind:'craft',campaignId,subjectId:recipe.id,outcome:'success',timestamp:now,summary:name,duration:`${result.calculation.workweeks} раб. нед.`,changes,
  craftedResult:{itemId:recipe.itemId,recipeId:recipe.id,name,quantity:1,ruleSetId:'hamund-v2-crafting',bookId:'hamund-v2-ru',pdfPage:recipe.pdfPage},
  craftingDetails:{ruleSetId:'hamund-v2-crafting',workweeks:result.calculation.workweeks!,costGp:result.calculation.craftingCostGp!,npcFeeGp:attempt.npc?attempt.npcFeeGp:undefined,componentDeductionGp:attempt.deductBaseMaterialValue?attempt.baseMaterialValueGp:undefined,profession:recipe.profession!,sourceRulePages:[66,67,68]}};
 return {...state,campaigns:state.campaigns.map(c=>c.id!==campaignId?c:{...c,entries:campaign.entries.flatMap(e=>{const i=recipe.ingredients.find(i=>matchesIngredient(e,i,attempt.instanceId));return i ? e.instance ? [] : [{...e,quantity:quantityDifference(e.quantity,i.quantity)}] : [e];}),history:[operation,...c.history]})};
}



export function reworkV2AntimagicShield(state:WorkspaceState,campaignId:string,operationId:string,
 sourceId:string,confirmed:boolean,now:string):WorkspaceState {
 const recipeId='hamund-v2-craft-spellguard-shield';
 const prior=state.campaigns.flatMap(c=>c.history).find(h=>h.id===operationId);
 if(prior){
  if(prior.campaignId!==campaignId||prior.shieldReworkSourceId!==sourceId)throw new Error('ID операции принадлежит другому действию');
  return state;
 }
 const campaign=state.campaigns.find(c=>c.id===campaignId);
 const source=campaign?.history.find(h=>h.id===sourceId&&h.craftedResult?.recipeId==='hamund-v2-craft-antimagic-shield');
 if(!campaign||!source||campaign.history.some(h=>h.shieldReworkSourceId===sourceId))throw new Error('Нет доступного экземпляра Антимагического Щита');
 if(!confirmed)throw new Error('Подтвердите игровой месяц, работу кузнеца и оплату 2000 зм');
 const name='Щит от Заклинаний';
 const operation:OperationRecord={id:operationId,campaignId,kind:'craft',subjectId:recipeId,outcome:'success',timestamp:now,
  summary:name,shieldReworkSourceId:sourceId,changes:[],duration:'25 раб. нед. · PDF66/71',
  craftedResult:{itemId:'hamund-v2-item-spellguard-shield',recipeId,name,quantity:1,ruleSetId:'hamund-v2-crafting',bookId:'hamund-v2-ru',pdfPage:71},
  craftingDetails:{ruleSetId:'hamund-v2-crafting',workweeks:25,costGp:2000,profession:'smith',sourceRulePages:[66,67,71]},
 };
 return {...state,campaigns:state.campaigns.map(c=>c.id===campaignId?{...c,history:[operation,...c.history]}:c)};
}
