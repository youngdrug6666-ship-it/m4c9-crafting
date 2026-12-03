import { privateTable } from "../privateRuntime/tables";
/** Vol.1 PDF147–149. Separate from Kibbles: workweeks, no invented DCs/rolls.
 * A source-confirmed calculation adapter; no inventory mutation or auto-confirmation.
 */
export type HamundRarity='common'|'uncommon'|'rare'|'very-rare'|'legendary';
export type HamundProfession='alchemist'|'artificer'|'tinker'|'leatherworker'|'smith'|'wonderworker';
export interface HamundArtisan {
 hamundV3ArtificerClass?: 'artificer' | 'alchemist';
 toolProficiencies?:string[];
 skillProficiencies?:string[];
 hasSpellSlot?:boolean;
 deityOrPatronFollower?:boolean;
 proficiencyBonus?:number;
}
export interface HamundCraftRequirements {
 rarity?:HamundRarity|'artifact';
 kind?:'potion'|'scroll'|'oil'|'poison'|'other';
 hamundV3Consumable?: true;
 profession?:HamundProfession;
 /** Must be explicitly satisfied from source-verified exact base materials. */
 baseMaterialsConfirmed?:boolean;
 workshopAndEquipmentConfirmed?:boolean;
 specialConditionsConfirmed?:boolean;
 optionalMastery?:boolean;
 deductBaseMaterialValue?:boolean;
 baseMaterialValueGp?:number;
 npcFeeGp?:number;
}
export interface HamundCraftCalculation {
 status:'requirements-met'|'blocked';
 issues:string[];
 workweeks?:number;
 craftingCostGp?:number;
 npcFeeGp?:number;
 minimumProficiencyBonus?:number;
 /** Source does not provide universal crafting checks, hours/week or failure loss. */
 checkDc:undefined;
 workweekHours:undefined;
 failureConsumption:undefined;
 sourcePdfPages:number[];
}
const schedule:Record<HamundRarity,{workweeks:number;costGp:number;bonus:number}>=privateTable<Record<HamundRarity,{workweeks:number;costGp:number;bonus:number}>>("src/rulesets/hamundCrafting.ts#schedule@7e4029e72c1f");
const toolByProfession:Partial<Record<HamundProfession,string>>=privateTable<Partial<Record<HamundProfession,string>>>("src/rulesets/hamundCrafting.ts#toolByProfession@d0a381a344b7");
const finiteMoney=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
export class HamundCraftingRuleSet {
 readonly id:string;
 constructor(readonly volume:1|2|3=1){this.id=`hamund-v${volume}-crafting`;}
 calculate(requirements:HamundCraftRequirements,artisan:HamundArtisan):HamundCraftCalculation {
  const issues:string[]=[];
  const row=requirements.rarity?Object.prototype.hasOwnProperty.call(schedule,requirements.rarity)?schedule[requirements.rarity as HamundRarity]:undefined:undefined;
  if(!row)issues.push(privateTable<string>("src/rulesets/hamundCrafting.ts#text@082c0ba31a5e78fa"));
  if(!requirements.kind||!['potion','scroll','oil','poison','other'].includes(requirements.kind))issues.push('Не подтверждён тип предмета для расчёта времени и затрат — PDF147.');
  const profession=requirements.profession;
  if(!profession||!['alchemist','artificer','tinker','leatherworker','smith','wonderworker'].includes(profession))issues.push('Не подтверждена профессия — PDF148–149.');
  else {
   const artificerClass=this.volume===3?artisan.hamundV3ArtificerClass:undefined;
   const qualifiesAsArtificer=artificerClass==='artificer'||artificerClass==='alchemist';
   const tool=toolByProfession[profession];
   if(tool&&!(profession==='alchemist'&&artificerClass==='alchemist')&&!artisan.toolProficiencies?.includes(tool))issues.push('Нет подтверждённого владения требуемыми инструментами — PDF148–149.');
   if(profession==='artificer'&&!qualifiesAsArtificer&&(!artisan.skillProficiencies?.includes('arcana')||artisan.hasSpellSlot!==true))issues.push('Артефактор: владение Магией и доступ хотя бы к одной ячейке — PDF148.');
   if(profession==='wonderworker'&&(!artisan.skillProficiencies?.includes('religion')||artisan.hasSpellSlot!==true||artisan.deityOrPatronFollower!==true))issues.push(privateTable<string>("src/rulesets/hamundCrafting.ts#text@462a449ba5dac82c"));
  }
  if(requirements.baseMaterialsConfirmed!==true)issues.push('Не подтверждены точные базовые компоненты и их количество — PDF147.');
  if(requirements.workshopAndEquipmentConfirmed!==true)issues.push('Мастер не подтвердил подходящее помещение и оборудование — PDF147.');
  if(requirements.specialConditionsConfirmed!==true)issues.push('Не подтверждены особые условия конкретного предмета.');
  if(requirements.optionalMastery===true&&row&&(!Number.isInteger(artisan.proficiencyBonus)||artisan.proficiencyBonus!<row.bonus))issues.push('Бонус мастерства не удовлетворяет опциональному правилу — PDF148.');
  let workweeks:number|undefined,craftingCostGp:number|undefined;
  if(row&&requirements.kind&&['potion','scroll','oil','poison','other'].includes(requirements.kind)){
   const factor=requirements.kind==='potion'||requirements.kind==='scroll'||
     this.volume===3&&requirements.hamundV3Consumable===true?0.5:1;
   workweeks=row.workweeks*factor;craftingCostGp=row.costGp*factor;
   if(requirements.deductBaseMaterialValue===true){
    if(!finiteMoney(requirements.baseMaterialValueGp)){craftingCostGp=undefined;issues.push('Неизвестна подтверждённая стоимость базового компонента для вычета.');}
    else if(requirements.baseMaterialValueGp>craftingCostGp){craftingCostGp=undefined;issues.push(privateTable<string>("src/rulesets/hamundCrafting.ts#text@ec14f16f1da8f1ec"));}
    else craftingCostGp-=requirements.baseMaterialValueGp;
   }
  }
  if(requirements.npcFeeGp!==undefined&&!finiteMoney(requirements.npcFeeGp))issues.push('Некорректная отдельная плата NPC; не включена в табличную стоимость.');
  const references={1:[147,148,149],2:[66,67,68],3:[100,101,102]}[this.volume];
  const scopedIssues=issues.map(issue=>issue.replace(/PDF(147|148|149)(?:–(149))?/g,
   (_, first:string, last:string|undefined)=>`PDF${references[Number(first)-147]}${last?`–${references[Number(last)-147]}`:''}`));
  return {status:issues.length?'blocked':'requirements-met',issues:scopedIssues,workweeks,craftingCostGp,npcFeeGp:finiteMoney(requirements.npcFeeGp)?requirements.npcFeeGp:undefined,...(requirements.optionalMastery===true&&row?{minimumProficiencyBonus:row.bonus}:{}),checkDc:undefined,workweekHours:undefined,failureConsumption:undefined,sourcePdfPages:references};
 }
}

/** Independently confirmed matching arithmetic and six professions: Vol2PDF66–68. */
export class HamundVol2CraftingRuleSet extends HamundCraftingRuleSet {constructor(){super(2);}}

/** Vol.3 PDF100–102 independently confirms the shared crafting schedule and professions. */
export class HamundVol3CraftingRuleSet extends HamundCraftingRuleSet {constructor(){super(3);}}
