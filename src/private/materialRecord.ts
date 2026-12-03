import type {HarvestCatalog,HarvestRow} from './harvestBatch';
import type {PersonalCraftRecipe} from './craftRecipe';
import {hamundSpiritPaperId} from '../rulesets/bookRules';
export function personalMaterialRecord(id:string,harvest:HarvestCatalog|undefined,recipes:PersonalCraftRecipe[]){
 const row:HarvestRow|undefined=harvest?.harvestEntries.find(r=>r.id===id);
 const linked=recipes.filter(r=>r.ingredients.some(i=>i.materialId===id));
 const ingredient=linked.flatMap(r=>r.ingredients).find(i=>i.materialId===id);
 if(id===hamundSpiritPaperId)return {id,name:'Духовная бумага',unit:'лист',row:undefined,monster:undefined,recipes:[] as PersonalCraftRecipe[],tool:true};
 if(!row&&!ingredient)return undefined;
 return {id,name:row?.name.ru??ingredient!.name,unit:row?.unit??ingredient!.unit,row,
  monster:row?harvest?.monsters.find(m=>m.id===row.monsterId):undefined,recipes:linked,tool:false};
}
