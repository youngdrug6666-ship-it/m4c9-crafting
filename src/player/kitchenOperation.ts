import {eligible,packedLife,type Approval} from './perks';
import {adjust,benefitSummary} from './trades';
import {basicMaterials} from '../rulesets/kibblesBasic';
import {lineKey,updateLine} from '../features/engine';
import {isSystemEnabled} from '../features/gameSystems';
import type {CampaignInventory,InventoryLine,OperationRecord,WorkspaceState} from '../types/catalog';
import {kMeals,kPlan,type KMeal} from './kibblesMeals';

export type Attempt={preserve?:Approval;dishId:string;sweet:boolean;chosen:string[];mode:'majority'|'progress';totals:number[];heat:boolean;verified:boolean;stop?:boolean};
export function cookingResult(d:KMeal,dc:number,mode:Attempt['mode'],values:number[],stop=false){
 if(!['progress','majority'].includes(mode)||mode==='progress'&&d.hours!==d.checks*2)throw Error('Выберите применимое правило.');
 let passed=0,streak=0;
 for(const [i,value] of values.entries()){
  if(!Number.isSafeInteger(value))throw Error('Введите целые итоги проверок.');
  if(value>=dc){passed++;streak=0}else streak++;
  const done=mode==='majority'?i+1===d.checks:passed===d.checks||streak===3;
  if(done){
   if(i!==values.length-1||stop)throw Error('Проверки уже закончены. Уберите лишние результаты.');
   return mode==='majority'?passed>values.length-passed:passed===d.checks;
  }
 }
 if(stop&&mode==='progress'&&streak>0)return false;
 throw Error('Нужна следующая проверка.');
}
export function ingredientStock(c:CampaignInventory,id:string){
 return c.entries.find(l=>!l.instance&&l.materialId===id&&l.sourceBookId==='kibbles-ru'&&l.ruleSetId==='kibbles'&&l.unit==='шт');
}
export function previewMeal(c:CampaignInventory,a:Attempt){
 if(c.archived||!isSystemEnabled(c,'kibbles'))throw Error('Кибблз недоступен для этой кампании.');
 const d=kMeals.find(x=>x.id===a.dishId);
 if(!d||a.sweet&&d.id!=='sticks')throw Error('Неизвестный рецепт.');
 const {slots,dc}=kPlan(d,c.entries,a.sweet);
 if(!a.heat)throw Error('Для приготовления нужен нагрев.');
 if(!a.verified&&slots.some(s=>s.condition||s.ids.some(id=>/meat|fresh-ingredients/.test(id))))throw Error('Проверьте происхождение и свежесть сырья.');
 if(a.chosen.length!==slots.length)throw Error('Проверьте состав.');
 const cost=slots.map((s,i)=>{
  const id=a.chosen[i];
  const line=ingredientStock(c,id);
  if(!s.ids.includes(id)||!line||!Number.isFinite(line.quantity)||!Number.isSafeInteger(s.qty)||s.qty<=0||line.quantity<s.qty||a.chosen.indexOf(id)!==i)throw Error('Выберите подходящие ингредиенты в достаточном количестве.');
  return {...line,quantity:-s.qty};
 });
 const success=cookingResult(d,dc,a.mode,a.totals,a.stop);
 const life=packedLife(d.output,a.preserve);
 const result:InventoryLine={materialId:'kibbles-meal-'+d.id+(a.sweet?'-sweet':'')+(life?'-packed':''),materialName:d.name+(a.sweet?' (сладкие)':'')+(life?' · M4C9 · '+life.split(' → ')[1]:''),unit:'шт',quantity:d.output||1,sourceBookId:'kibbles-ru',ruleSetId:'kibbles'};
 return {changes:success?[...cost,result]:cost,success,dc,d,result,life};
}
export function confirmMeal(state:WorkspaceState,campaignId:string,id:string,a:Attempt,now:string){
 const subjectId='kibbles:cooking:'+a.dishId+(a.sweet?':sweet':'');
 const prior=state.campaigns.flatMap(c=>c.history).find(op=>op.id===id);
 if(prior&&prior.campaignId===campaignId&&prior.subjectId===subjectId&&prior.kind==='craft')return state;
 if(prior||!id.trim())throw Error('Операция уже использована.');
 const c=state.campaigns.find(row=>row.id===campaignId);
 if(!c||state.selectedCampaignId!==campaignId)throw Error('Сменилась кампания. Проверьте запасы заново.');
 const {changes,success,d,dc,result,life}=previewMeal(c,a);
 let next=state;
 for(const change of changes){
  const current=c.entries.find(l=>lineKey(l)===lineKey(change));
  next=updateLine(next,c.id,{...change,quantity:(current?.quantity??0)+change.quantity});
 }
 const op:OperationRecord={id,campaignId,kind:'craft',subjectId,timestamp:now,outcome:success?'success':'failure',
  summary:'Кулинария · Кибблз · '+d.name+(a.sweet?' (сладкие)':'')+' · '+(a.mode==='majority'?'большинство':'накопление')+' · СЛ '+dc+' · '+a.totals.join(', ')+(a.stop?' · прервано':'')+(success?' · готово × '+result.quantity:' · ингредиенты потеряны')+(life?' · M4C9 · Полевой повар · '+(success?life:'заготовка утрачена'):''),
  duration:(a.mode==='progress'?a.totals.length*2:d.hours)+' ч',changes};
 return {...next,campaigns:next.campaigns.map(row=>row.id===c.id?{...row,history:[op,...row.history]}:row)};
}

// Only an identifiable, unmixed harvest may be marked in stock. No duplicate units or new freshness.
export const trophyMaterial=basicMaterials.meat.id;
export const trophyValue=benefitSummary(24,adjust(24,'life')!,'ч');
export function trophyBatch(c:CampaignInventory){
 if(c.archived||!isSystemEnabled(c,'kibbles'))return;
 const line=ingredientStock(c,trophyMaterial);
 if(!line||!Number.isSafeInteger(line.quantity)||line.quantity<=0||line.note?.includes('Мастер трофеев')||line.note?.includes('Смешанные партии'))return;
 const latest=c.history.find(h=>h.changes.some(change=>change.materialId===trophyMaterial));
 if(!latest||latest.kind!=='harvest'||latest.outcome!=='success')return;
 const quantity=latest.changes.filter(x=>x.materialId===trophyMaterial&&'sourceBookId' in x&&x.sourceBookId==='kibbles-ru'&&
  'ruleSetId' in x&&x.ruleSetId==='kibbles'&&x.unit==='шт'&&!x.instance).reduce((sum,x)=>sum+x.quantity,0);
 const subjectId='m4c9:preserve:'+latest.id;
 if(quantity!==line.quantity||c.history.some(h=>h.subjectId===subjectId))return;
 return {line,subjectId,origin:latest.summary};
}
export function preserveTrophy(state:WorkspaceState,cid:string,id:string,batch:string,permission:Approval,now:string){
 const c=state.campaigns.find(x=>x.id===cid);
 const old=state.campaigns.flatMap(row=>row.history).find(h=>h.id===id);
 if(old?.kind==='material-use'&&old.subjectId===batch&&old.campaignId===cid)return state;
 const fresh=c&&trophyBatch(c);
 if(!id.trim()||old||!c||state.selectedCampaignId!==cid||!fresh||batch!==fresh.subjectId||
     !permission.held||!eligible(permission,4,'cook'))throw Error('Нужны свежая отдельная партия, инструменты повара и решение мастера. Консервация возможна один раз.');
 const note='M4C9 · Мастер трофеев · от добычи '+trophyValue;
 const entries=c.entries.map(line=>line===fresh.line?{...line,note:[line.note,note].filter(Boolean).join(' · ')}:line);
 const op:OperationRecord={id,campaignId:cid,kind:'material-use',timestamp:now,subjectId:batch,outcome:'success',
  summary:note+' · '+basicMaterials.meat.name+' × '+fresh.line.quantity,changes:[]};
 return {...state,campaigns:state.campaigns.map(row=>row===c?{...row,entries,history:[op,...row.history]}:row)};
}
