import {hamundV2SpiritPaperId,isV2SpiritPaper,v2SpiritPaperStock} from './hamundV2SpiritPaper';
import type {WorkspaceState,Material} from '../types/catalog';
import {hagDiseaseOnExposure,isHamundV2Hag} from './hamundV2HagDisease';
import {applyHarvest} from '../features/engine';
import {HamundVol2HarvestingRuleSet,v2ComponentMinutes,type HamundV2Attempt} from './hamundVol2';
import {parseV2Catalog,v2MaterialId,type V2Catalog} from '../private/hamundV2Catalog';
/** Derive quantities and DCs from the imported table, never from UI-supplied components. */
export function confirmV2Harvest(state:WorkspaceState,campaignId:string,operationId:string,attempt:Omit<HamundV2Attempt,'components'>,catalog:V2Catalog,now:string):WorkspaceState {
 const corpseKey=attempt.corpseLabel?.trim().normalize("NFC").toLocaleLowerCase("ru")||undefined;
 const prior=state.campaigns.flatMap(c=>c.history).find(h=>h.id===operationId);
 if(prior){if(prior.campaignId!==campaignId||prior.subjectId!==attempt.monsterId||prior.kind!=='harvest'||prior.hamundV2Harvest?.restoredFrom!==attempt.restoredFrom||(!attempt.restoredFrom&&prior.hamundV2Harvest?.corpseKey!==corpseKey))throw new Error('ID операции принадлежит другому действию');return state;}
 if(attempt.enchantedVialAvailable===true&&attempt.collectionStartedWithinOneMinute!==true||attempt.collectionStartedWithinOneMinute===true&&attempt.enchantedVialAvailable!==true)throw new Error('Подтвердите флакон и начало сбора в первую минуту вместе');
 const campaign=state.campaigns.find(c=>c.id===campaignId);
 const retry=attempt.restoredFrom;
 if(!retry&&corpseKey&&campaign?.history.some(h=>h.hamundV2Harvest?.corpseKey===corpseKey)){
  throw new Error('PDF5: эта туша уже разделывалась в данной кампании');
 }
 const original=retry?campaign?.history.find(h=>h.id===retry&&h.kind==='harvest'&&h.subjectId===attempt.monsterId):undefined;
 if(retry&&(!original?.hamundV2Harvest?.retryableRowIds.length||original.hamundV2Harvest.restoredFrom||
    attempt.harvestingHands||campaign?.history.some(h=>h.hamundV2Harvest?.restoredFrom===retry))){
  throw new Error('PDF87: для туши нет доступной однократной повторной проверки');
 }
 if(attempt.enchantedVialAvailable===true&&attempt.collectionStartedWithinOneMinute!==true||attempt.collectionStartedWithinOneMinute===true&&attempt.enchantedVialAvailable!==true)throw new Error('Подтвердите флакон и начало сбора в первую минуту вместе');
 const checked=parseV2Catalog(JSON.stringify(catalog));
 const rows=checked.records.filter(r=>r.monsterId===attempt.monsterId&&(!retry||original?.hamundV2Harvest?.retryableRowIds.includes(r.id)));
 const excluded=new Set([...(attempt.unusableRowIds??[]),...(attempt.skippedRowIds??[])]);
 if([...excluded].some(id=>!rows.some(r=>r.id===id)))throw new Error('Пропущенная или непригодная строка не принадлежит выбранной туше');
 const stalkRows=rows.filter(r=>/-eyestalk-[1-6]$/.test(r.id));
 if(stalkRows.some(r=>excluded.has(r.id))&&stalkRows.some(r=>!excluded.has(r.id))){
  throw new Error('Все варианты луча относятся к одному глазному стеблю');
 }
 const usableRows=rows.filter(r=>!excluded.has(r.id));
 const swarmMindId='hamund-v2-cranium-rat-swarm-mind';
 if(usableRows.some(r=>r.id===swarmMindId)&&attempt.spiritPaperCollectionSelected===true&&
    (attempt.lastRatConfirmed!==true||!Number.isSafeInteger(attempt.originalSwarmSize)||attempt.originalSwarmSize!<2)){
  throw new Error('PDF 62: подтвердите последнюю крысу и исходную численность стаи');
 }
 const variable=usableRows.some(row=>row.quantity===null);
 if(variable&&(!Number.isSafeInteger(attempt.remainingFlails)||attempt.remainingFlails!<0))throw new Error('PDF 61: укажите фактическое число сохранившихся цепов, включая 0');
 const components=usableRows.map(r=>({id:r.id,dc:r.dc,quantity:r.quantity??attempt.remainingFlails!,unit:r.unit,conditionSatisfied:(r.quantity!==null||attempt.remainingFlails!>0)&&(!r.spiritPaperRequired||attempt.spiritPaperCollectionSelected===true)&&(!r.enchantedVialRequired||attempt.enchantedVialAvailable===true&&attempt.collectionStartedWithinOneMinute===true)&&(!(r.monsterId==='hamund-v2-vargouille'&&r.id.endsWith('-wings'))||attempt.coldIronWingPreservationConfirmed===true),specialCollection:r.spiritPaperRequired?'spirit-paper' as const:r.enchantedVialRequired?'enchanted-vial' as const:undefined}));
 const result=new HamundVol2HarvestingRuleSet().evaluate({...attempt,spiritPaperStock:v2SpiritPaperStock(state,campaignId),components});if(result.status==='blocked')throw new Error(result.issues.join('; '));
 const hagExposure=isHamundV2Hag(attempt.monsterId)&&result.loot.length===0;
 const hagDisease=hagExposure?hagDiseaseOnExposure(attempt.hagDiseaseSaveTotal??NaN):undefined;
 const materials:Material[]=rows.map(r=>({id:v2MaterialId(r),name:{ru:r.name},origin:'user-import',source:{bookId:'hamund-v2-ru',page:r.source.printedPage},category:'Компонент',harvestEntryIds:[r.id],recipeIds:[]}));
 const applied=applyHarvest(state,campaignId,operationId,{monsterId:attempt.monsterId,monsterName:hagExposure?`${rows[0]?.monsterName} · PDF30: ${hagDisease?"заражение, одно временное изменение":"спасбросок от болезни успешен"}`:rows[0]?.monsterName,outcome:!result.loot.length?'failure':result.missed.length?'partial':'success',lines:result.loot.map(r=>({materialId:v2MaterialId(rows.find(p=>p.id===r.id)!),materialName:rows.find(p=>p.id===r.id)!.name,quantity:r.quantity,unit:r.unit,...(r.id===swarmMindId?{instance:{id:operationId,charges:attempt.originalSwarmSize!}}:r.id==='hamund-v2-korred-scalp'?{instance:{id:operationId,charges:10}}:{}),ruleSetId:'hamund-v2',sourceBookId:'hamund-v2-ru'})),details:rows.map(r=>({entryId:r.id,success:result.loot.some(p=>p.id===r.id)}))},{materials},now);
 const collected=new Set(result.loot.map(r=>r.id));
 const retryableRowIds=retry||attempt.harvestingHands?[]:components.filter(p=>
  p.conditionSatisfied&&!p.specialCollection&&!collected.has(p.id)&&
  (!/-eyestalk-[1-6]$/.test(p.id)||!result.loot.some(r=>/-eyestalk-[1-6]$/.test(r.id)))
 ).map(p=>p.id);
 const dangerous=attempt.dangerousRowId?usableRows.find(r=>r.id===attempt.dangerousRowId):undefined;
 if(attempt.dangerousRowId&&!dangerous)throw new Error('PDF7: опасная строка должна принадлежать пригодной добыче туши');
 const dangerMissed=dangerous&&components.some(p=>p.id===dangerous.id&&p.conditionSatisfied)&&
  result.missed.includes(dangerous.id);
 const recordedCorpseKey=retry?original?.hamundV2Harvest?.corpseKey:corpseKey;
 const timed=components.filter(p=>p.specialCollection!=='spirit-paper'&&collected.has(p.id));
 const minutes=attempt.harvestSize&&timed.length?timed.reduce((sum,p)=>
  sum+v2ComponentMinutes(p.dc!,attempt.harvestSize!,!!attempt.harvestingHands),0):undefined;
 const ordinaryDuration=minutes===undefined?undefined:`${Number(minutes.toFixed(2))} мин на собранные строки · PDF5`;
 const next={...applied,campaigns:applied.campaigns.map(c=>c.id!==campaignId?c:{...c,
  history:c.history.map(h=>h.id===operationId?{...h,summary:dangerMissed?`${h.summary} · PDF7: мастер определяет последствия сбора «${dangerous.name}»`:h.summary,duration:ordinaryDuration,hamundV2Harvest:{retryableRowIds,...(recordedCorpseKey?{corpseKey:recordedCorpseKey}:{}),...(retry?{restoredFrom:retry}:{})}}:h)
 })};
 const consumed=result.spiritPaperConsumed??0;
 if(hagDisease&&attempt.hagDiseaseCharacter?.trim()){
  const hagCase={id:operationId,character:attempt.hagDiseaseCharacter.trim(),state:hagDisease};
  return {...next,campaigns:next.campaigns.map(c=>c.id!==campaignId?c:{...c,
   history:c.history.map(h=>h.id===operationId?{...h,hagDisease:hagCase}:h)
  })};
 }
 if(attempt.harvestingHands&&!consumed)return {...next,campaigns:next.campaigns.map(c=>c.id!==campaignId?c:{...c,
  history:c.history.map(h=>h.id===operationId?{...h,duration:[ordinaryDuration,'Половина обычного времени · Разделывающие Руки · PDF87'].filter(Boolean).join(' + ')}:h)
 })};
 if(!consumed)return next;
 return {...next,campaigns:next.campaigns.map(c=>c.id!==campaignId?c:{...c,entries:c.entries.map(e=>isV2SpiritPaper(e)?{...e,quantity:e.quantity-consumed}:e),history:c.history.map(h=>h.id!==operationId?h:{...h,duration:[ordinaryDuration,attempt.harvestingHands?'5 мин на бумагу · Разделывающие Руки · PDF85/87':'10 мин · духовная бумага · PDF85'].filter(Boolean).join(' + '),changes:[...h.changes,{materialId:hamundV2SpiritPaperId,materialName:'Духовная бумага · том2',quantity:-consumed,unit:'лист'}]})})};
}
