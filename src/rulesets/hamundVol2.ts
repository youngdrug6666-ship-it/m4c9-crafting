import { privateTable } from "../privateRuntime/tables";
import {hamundCumulativeLoot,type HamundComponent,type HamundOutcome} from './bookRules';
/** Vol2 cumulative harvesting and source85 vials; no v1 creature exceptions or DEMO fallback. */
export interface HamundV2Component extends HamundComponent {specialCollection?:'enchanted-vial'|'spirit-paper'}
export const hamundV2Demon=(id:string)=>['hamund-v2-babau','hamund-v2-maw-demon','hamund-v2-shoosuva'].includes(id);
export type V2HarvestSize = 'ordinary' | 'huge' | 'gargantuan';
export function v2ComponentMinutes(dc:number,size:V2HarvestSize,hands=false):number {
 const minutes=size==='ordinary'?dc/5:size==='huge'?dc:dc*2;
 return hands?minutes/2:minutes;
}
export interface HamundV2Attempt {harvestSize?:V2HarvestSize;corpseDcAdjustment?:-5|0|5;corpseLabel?:string;restoredFrom?:string;unusableRowIds?:string[];skippedRowIds?:string[];dangerousRowId?:string;harvestingHands?:{slotLevel:number;challenge:number};eyestalkRoll?:number;hagDiseaseSaveTotal?:number;hagDiseaseCharacter?:string;remainingFlails?:number; originalSwarmSize?:number; lastRatConfirmed?:boolean;spiritPaperCollectionSelected?:boolean;spiritPaperStock?:number;spiritPaperStartedWithinOneMinute?:boolean;spiritPaperTenMinutesCompleted?:boolean;spiritPaperFiveMinutesCompleted?:boolean;religionTotals?:Record<string,number>;slainInAbyssConfirmed?:boolean;monsterId:string;harvestTotal?:number;corpsePrerequisitesConfirmed?:boolean;enchantedVialAvailable?:boolean;collectionStartedWithinOneMinute?:boolean;silverOrMagicToolsConfirmed?:boolean;coldIronWingPreservationConfirmed?:boolean;components:HamundV2Component[]}
export const hamundV2SupportedMonster=(id:string)=>['hamund-v2-annis-hag','hamund-v2-bheur-hag','hamund-v2-banderhobb','hamund-v2-barghest','hamund-v2-death-kiss','hamund-v2-boggle','hamund-v2-bodak','hamund-v2-vegepygmy','hamund-v2-vegepygmy-chief','hamund-v2-thorny','hamund-v2-fire-giant-dreadnought','hamund-v2-frost-giant-everlasting-one','hamund-v2-stone-giant-dreamwalker','hamund-v2-mouth-of-grolantor','hamund-v2-cloud-giant-smiling-one','hamund-v2-girallon','hamund-v2-gnoll-flesh-gnawer','hamund-v2-gnoll-hunter','hamund-v2-gnoll-witherling','hamund-v2-yeth-hound','hamund-v2-vargouille','hamund-v2-grung','hamund-v2-grung-wildling','hamund-v2-grung-elite-warrior','hamund-v2-darkling','hamund-v2-darkling-elder','hamund-v2-babau','hamund-v2-maw-demon','hamund-v2-shoosuva','hamund-v2-brontosaurus','hamund-v2-velociraptor','hamund-v2-hadrosaurus','hamund-v2-deinonychus','hamund-v2-dimetrodon','hamund-v2-quetzalcoatlus','hamund-v2-stegosaurus','hamund-v2-draegloth','hamund-v2-catoblepas','hamund-v2-quickling','hamund-v2-ki-rin','hamund-v2-kobold-inventor','hamund-v2-kobold-scale-sorcerer','hamund-v2-redcap','hamund-v2-xvart','hamund-v2-xvart-warlock-of-raxivort','hamund-v2-leucrotta','hamund-v2-wood-woad','hamund-v2-froghemoth','hamund-v2-morkoth','hamund-v2-sea-spawn','hamund-v2-neogi-hatchling','hamund-v2-neogi','hamund-v2-neogi-master','hamund-v2-neothelid','hamund-v2-giant-strider','hamund-v2-firenewt-warrior','hamund-v2-firenewt-warlock-of-imix','hamund-v2-orc-nurtured-one-of-yurtrus','hamund-v2-orc-blade-of-ilneval','hamund-v2-orc-claw-of-luthic','hamund-v2-orc-red-fang-of-shargaas','hamund-v2-orc-hand-of-yurtrus','hamund-v2-tanarukk','hamund-v2-cave-fisher','hamund-v2-spawn-of-kyuss','hamund-v2-alhoon','hamund-v2-meenlock','hamund-v2-nilbog','hamund-v2-deep-scion','hamund-v2-devourer','hamund-v2-elder-brain','hamund-v2-ulitharid','hamund-v2-slithering-tracker','hamund-v2-guard-drake','hamund-v2-shadow-mastiff','hamund-v2-tlincalli','hamund-v2-trapper','hamund-v2-chitine','hamund-v2-choldrith','hamund-v2-hobgoblin-iron-shadow','hamund-v2-hobgoblin-devastator','hamund-v2-flail-snail','hamund-v2-cranium-rat','hamund-v2-cranium-rat-swarm','hamund-v2-storm-giant-quintessent','hamund-v2-korred','hamund-v2-gauth','hamund-v2-gazer','hamund-v2-mindwitness','hamund-v2-flind','hamund-v2-kobold-dragonshield','hamund-v2-yuan-ti-anathema','hamund-v2-yuan-ti-nightmare-speaker','hamund-v2-yuan-ti-broodguard','hamund-v2-yuan-ti-pit-master','hamund-v2-yuan-ti-mind-whisperer'].includes(id);
const eyestalkIndex=(id:string)=>Number(/-eyestalk-([1-6])$/.exec(id)?.[1]??0);
export function v2EyestalkDie(rows:readonly {id:string;dc:number|null}[],total?:number):number {
 return Math.max(0,...rows.filter(row=>row.dc!==null&&total!==undefined&&total>=row.dc).map(row=>eyestalkIndex(row.id)));
}
export class HamundVol2HarvestingRuleSet {
 readonly id='hamund-v2';readonly sourcePdfPages=[5,7,8,85];
 evaluate(a:HamundV2Attempt):HamundOutcome {
  const issues:string[]=[];
  if(hamundV2Demon(a.monsterId)&&a.slainInAbyssConfirmed!==true)issues.push(privateTable<string>("src/rulesets/hamundVol2.ts#text@3f342618a7e404cb"));
  if(a.monsterId==='hamund-v2-yeth-hound'&&a.silverOrMagicToolsConfirmed!==true)issues.push('Том2PDF22: нужны посеребрённые или магические инструменты');
  if(!hamundV2SupportedMonster(a.monsterId))issues.push('Нет подтверждённой обычной таблицы тома2');
  if(a.corpsePrerequisitesConfirmed!==true)issues.push('Не подтверждены пригодность и неиспользованная попытка разделки туши — том2PDF5');
  const paper=a.components.filter(p=>p.conditionSatisfied&&p.specialCollection==='spirit-paper');
  const ordinary=a.components.filter(p=>p.conditionSatisfied&&p.specialCollection!=='spirit-paper');
  const adjustment=a.corpseDcAdjustment??0;
  if(![-5,0,5].includes(adjustment))issues.push('PDF6: допустимые поправки к СП: −5, 0, +5');
  const hands=a.harvestingHands;
  if(hands){
   if(!Number.isInteger(hands.slotLevel)||hands.slotLevel<1||hands.slotLevel>9||
      !Number.isFinite(hands.challenge)||hands.challenge<0||hands.challenge>3*hands.slotLevel){
    issues.push('PDF87: уровень ячейки 1–9; предел ПО — 3 за уровень ячейки');
   }
  }
  const harvestTotal=hands?Infinity:a.harvestTotal===undefined?undefined:a.harvestTotal-adjustment;
  if(ordinary.length&&!hands&&!Number.isFinite(a.harvestTotal))issues.push('Неизвестен общий итог разделки');
  if(!ordinary.length&&!paper.length)issues.push('Не выбраны доступные компоненты для попытки');
  if(paper.length){
   if(a.spiritPaperStartedWithinOneMinute!==true)issues.push('Том2PDF85: сбор духовной бумагой начать в течение1 минуты после смерти');
   if(hands?a.spiritPaperFiveMinutesCompleted!==true:a.spiritPaperTenMinutesCompleted!==true)issues.push(hands?'PDF85/87: подтвердите 5 минут сбора руками':'PDF85: подтвердите 10 минут сбора');
   if(!Number.isInteger(a.spiritPaperStock)||a.spiritPaperStock!<1)issues.push('Том2PDF85: нет чистого листа духовной бумаги тома2 в кампании');
   for(const p of paper)if(!hands&&!Number.isFinite(a.religionTotals?.[p.id]))issues.push('Том2PDF85: нужен отдельный итог Мудрости (Религия) для '+p.id);
  }
  if(!a.components.length)issues.push('Нет подтверждённых компонентов');
  for(const p of a.components){
   if(a.monsterId==='hamund-v2-vargouille'&&p.id.endsWith('-wings')&&p.conditionSatisfied&&a.coldIronWingPreservationConfirmed!==true)issues.push(privateTable<string>("src/rulesets/hamundVol2.ts#text@ecd4b0d6b301eed0"));
   if(!p.id.startsWith(a.monsterId+'-')||!p.id.startsWith('hamund-v2-'))issues.push('Смешаны книги или доноры');
   if(!Number.isFinite(p.dc)||p.dc!<1||!Number.isFinite(p.quantity)||(p.quantity!<=0&&!(p.id==='hamund-v2-flail-snail-flail'&&p.quantity===0&&!p.conditionSatisfied))||!p.unit)issues.push('Неизвестна СЛ, количество или единица');
   if(typeof p.conditionSatisfied!=='boolean')issues.push('Не проверено условие компонента');
   if(p.conditionSatisfied&&p.specialCollection==='enchanted-vial'){
    if(a.enchantedVialAvailable!==true)issues.push('Том2PDF85: нужен зачарованный флакон');
    if(a.collectionStartedWithinOneMinute!==true)issues.push('Том2PDF85: сбор должен начаться в течение1 минуты после смерти');
   }
  }
  const die=v2EyestalkDie(a.components.map(p=>({id:p.id,dc:p.conditionSatisfied?p.dc??null:null})),harvestTotal);
  if(die&&(!Number.isInteger(a.eyestalkRoll)||a.eyestalkRoll!<1||a.eyestalkRoll!>die))issues.push(`Укажите результат 1к${die} для стебля`);
  const selected=a.components.filter(p=>!eyestalkIndex(p.id)||eyestalkIndex(p.id)===(a.eyestalkRoll??1));
  if(issues.length)return {status:'blocked',loot:[],missed:[],issues};
  const loot=hamundCumulativeLoot(selected,p=>!hands&&(p as HamundV2Component).specialCollection==='spirit-paper'?a.religionTotals![p.id]-adjustment:harvestTotal!);
  const consumed=paper.filter(p=>loot.some(l=>l.id===p.id)).length;
  if(consumed>(a.spiritPaperStock??0))return {status:'blocked',loot:[],missed:[],issues:['Том2PDF85: для успешных сборов недостаточно отдельных чистых листов']};
  return {status:'complete',spiritPaperConsumed:consumed,loot,missed:selected.filter(p=>!loot.some(l=>l.id===p.id)).map(p=>p.id),issues:[]};
 }
 appraisalDc(cr?:number):number|undefined{return cr===undefined||!Number.isFinite(cr)||cr<0?undefined:8+(cr<1?0:cr);}
}
