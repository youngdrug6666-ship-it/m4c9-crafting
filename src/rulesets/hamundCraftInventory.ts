import { privateTable } from "../privateRuntime/tables";
import {isSystemEnabled} from '../features/gameSystems';
import {checkStockRecipe} from './hamundStockCraft';
import {HamundCraftingRuleSet,type HamundArtisan,type HamundCraftRequirements} from './hamundCrafting';
import {parseHamundRecipeBatch,validateHamundRecipeLinks,type HamundRecipe} from '../private/hamundRecipes';
import type {HarvestCatalog} from '../private/harvestBatch';
import type {WorkspaceState,OperationRecord} from '../types/catalog';
export interface HamundCraftAttempt {
 artisan:HamundArtisan;workshopConfirmed?:boolean;specialConditionsConfirmed?:boolean;
 completedWorkweeks?:number;expensesPaidConfirmed?:boolean;
 optionalMastery?:boolean;deductBaseMaterialValue?:boolean;baseMaterialValueGp?:number;
 npc?:boolean;npcFeeGp?:number;itemChoice?:string;itemChoiceConditionConfirmed?:boolean;
}
export function hamundCraftAvailability(recipe:HamundRecipe,state:WorkspaceState,campaignId:string){
 const campaign=state.campaigns.find(c=>c.id===campaignId);
 return recipe.ingredients.map(i=>{
  const rows=campaign?.entries.filter(e=>!e.instance&&e.materialId===i.materialId&&e.ruleSetId==='hamund-v1'&&e.sourceBookId==='hamund-v1-ru'&&e.unit===i.unit);
  const held=rows&&rows.length<=1&&Number.isFinite(rows[0]?.quantity??0)?(rows[0]?.quantity??0):undefined;
  return {...i,held,missing:held===undefined?undefined:Math.max(0,i.quantity-held)};
 });
}
export function evaluateHamundCraft(recipe:HamundRecipe,state:WorkspaceState,campaignId:string,attempt:HamundCraftAttempt){
 const availability=hamundCraftAvailability(recipe,state,campaignId);
 const requirements:HamundCraftRequirements={rarity:recipe.rarity,kind:recipe.kind,profession:recipe.profession,baseMaterialsConfirmed:!!availability.length&&availability.every(i=>i.missing===0),workshopAndEquipmentConfirmed:attempt.workshopConfirmed,specialConditionsConfirmed:attempt.specialConditionsConfirmed,optionalMastery:attempt.optionalMastery,deductBaseMaterialValue:attempt.deductBaseMaterialValue,baseMaterialValueGp:attempt.baseMaterialValueGp,npcFeeGp:attempt.npc?attempt.npcFeeGp:undefined};
 const calculation=new HamundCraftingRuleSet().calculate(requirements,attempt.artisan);
 const issues=[...calculation.issues];
 if(recipe.status!=='available')issues.push(recipe.blockedReason??'Рецепт заблокирован');
 const campaign=state.campaigns.find(c=>c.id===campaignId);
 if(!campaign || campaign.archived || (state.selectedCampaignId && state.selectedCampaignId!==campaignId)
    || !isSystemEnabled(campaign,'hamund'))issues.push('Выберите активную кампанию с правилами Хамунда.');
 if(calculation.workweeks===undefined||attempt.completedWorkweeks===undefined||!Number.isFinite(attempt.completedWorkweeks)||attempt.completedWorkweeks<calculation.workweeks)issues.push('Не подтверждено завершение требуемого числа рабочих недель');
 if(attempt.expensesPaidConfirmed!==true)issues.push(privateTable<string>("src/rulesets/hamundCraftInventory.ts#text@e31077d72b8f3115"));
 if(attempt.npc===true&&(attempt.npcFeeGp===undefined||!Number.isFinite(attempt.npcFeeGp)||attempt.npcFeeGp<0))issues.push('Отдельная плата NPC не установлена');
 if(recipe.itemChoice&&(!attempt.itemChoice?.trim()||attempt.itemChoice.trim().length>120||attempt.itemChoiceConditionConfirmed!==true))issues.push('Выберите результат и подтвердите книжное ограничение: '+recipe.itemChoice.condition);
 if(recipe.itemChoice?.options&&!recipe.itemChoice.options.includes(attempt.itemChoice?.trim()??''))issues.push('Выбранный вид изделия не разрешён этой книжной записью');
 return {status:issues.length?'blocked' as const:'ready' as const,issues,calculation,availability};
}
/** One workspace write stores material debits, the finished item and its receipt atomically. */
export function confirmHamundCraft(state:WorkspaceState,campaignId:string,operationId:string,recipe:HamundRecipe,attempt:HamundCraftAttempt,harvest:HarvestCatalog|undefined,now:string):WorkspaceState {
 if(!operationId||!now)throw new Error('Нет идентификатора/времени операции');
 const prior=state.campaigns.flatMap(c=>c.history).find(h=>h.id===operationId);
 if(prior){if(prior.campaignId!==campaignId||prior.subjectId!==recipe.id||prior.kind!=='craft')throw new Error('ID операции принадлежит другому действию');return state;}
 const checked=parseHamundRecipeBatch(JSON.stringify({version:1,kind:'hamund-verified-craft-batch',recipes:[recipe]})).recipes[0];
 if(!checkStockRecipe(checked))validateHamundRecipeLinks([checked],harvest);
 const result=evaluateHamundCraft(checked,state,campaignId,attempt);if(result.status!=='ready')throw new Error(result.issues.join('; '));
 const campaign=state.campaigns.find(c=>c.id===campaignId)!;
 const choice=recipe.itemChoice?attempt.itemChoice!.trim():undefined;
 const name=[recipe.name,recipe.variant,choice].filter(Boolean).join(' · ');
 const changes=recipe.ingredients.map(i=>({materialId:i.materialId,materialName:i.name,unit:i.unit,quantity:-i.quantity}));
 const operation:OperationRecord={id:operationId,kind:'craft',campaignId,subjectId:recipe.id,outcome:'success',timestamp:now,summary:name,duration:`${result.calculation.workweeks} раб. нед.`,changes,
  craftedResult:{itemId:recipe.itemId,recipeId:recipe.id,name,quantity:1,variant:recipe.variant,itemChoice:choice,ruleSetId:'hamund-v1-crafting',bookId:'hamund-v1-ru',pdfPage:recipe.pdfPage},
  craftingDetails:{ruleSetId:'hamund-v1-crafting',workweeks:result.calculation.workweeks!,costGp:result.calculation.craftingCostGp!,npcFeeGp:attempt.npc?attempt.npcFeeGp:undefined,componentDeductionGp:attempt.deductBaseMaterialValue?attempt.baseMaterialValueGp:undefined,profession:recipe.profession!,sourceRulePages:[147,148,149]}};
 return {...state,campaigns:state.campaigns.map(c=>c.id!==campaignId?c:{...c,entries:campaign.entries.map(e=>{const i=recipe.ingredients.find(i=>!e.instance&&i.materialId===e.materialId&&i.unit===e.unit&&e.ruleSetId==='hamund-v1'&&e.sourceBookId==='hamund-v1-ru');return i?{...e,quantity:e.quantity-i.quantity}:e;}),history:[operation,...c.history]})};
}
