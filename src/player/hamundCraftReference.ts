import { HamundCraftingRuleSet, type HamundRarity, type HamundCraftRequirements } from '../rulesets/hamundCrafting';
import {v3ConsumablePage} from '../rulesets/hamundV3Consumables';
const professions: Record<string,string> = {alchemist:'Алхимик',artificer:'Артефактор',tinker:'Жестянщик',leatherworker:'Кожевник',smith:'Кузнец',wonderworker:'Чудотворец'};
export function hamundCraftReference(recipe:{id:string;bookId?:string;rarity?:string;kind?:string;profession?:string}):{label:string;value:string}[] {
 const volume=recipe.bookId==='hamund-v1-ru'?1:recipe.bookId==='hamund-v2-ru'?2:recipe.bookId==='hamund-v3-ru'?3:undefined;
 // Tome II p. 80 calls the curses both wondrous items and scrolls. A
 // scroll halves both values. Keep parity with evaluateV2Craft.
 if(volume===2 && (recipe.id==='hamund-v2-craft-weakness-curse'||recipe.id==='hamund-v2-craft-solar-wrath-curse'))
  return [{label:'Профессия',value:professions.wonderworker}];
 if(!volume || !['common','uncommon','rare','very-rare','legendary'].includes(recipe.rarity??'') || !['potion','scroll','oil','poison','other'].includes(recipe.kind??'')) return [];
 const result=new HamundCraftingRuleSet(volume).calculate({rarity:recipe.rarity as HamundRarity,kind:recipe.kind as HamundCraftRequirements['kind'],hamundV3Consumable:volume===3 && v3ConsumablePage(recipe.id)!==undefined?true:undefined},{});
 return [
  ...(result.workweeks!==undefined?[{label:'Базовое время изготовления',value:result.workweeks+' раб. нед.'}]:[]),
  ...(result.craftingCostGp!==undefined?[{label:'Базовые затраты изготовления',value:result.craftingCostGp+' зм'}]:[]),
  ...(recipe.profession && professions[recipe.profession]?[{label:'Профессия',value:professions[recipe.profession]}]:[]),
 ];
}
