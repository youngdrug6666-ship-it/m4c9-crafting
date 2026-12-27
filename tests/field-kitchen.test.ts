import {expect,test} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime} from '../src/privateRuntime/tables';
import {activities,foragingRows,localFinds} from '../src/player/foraging';
import {expeditionBiomes,expeditionFind,kibblesBiomes} from '../src/rulesets/kibblesGathering';
import {confirmMeal,previewMeal,type Attempt} from '../src/player/kitchenOperation';
import {kMeals,kPlan} from '../src/player/kibblesMeals';
import {createCampaign,emptyWorkspace} from '../src/features/engine';
import {recordKibblesHarvest} from '../src/rulesets/kibblesRemains';
globalThis.indexedDB=new IDBFactory();
installPublicRuntime();
const {loadWorkspace,saveWorkspace,parseWorkspace,exportWorkspace}=await import('../src/storage/workspace');
const {records}=await (await import('../src/player/catalog')).loadUnifiedCatalog();
const materials=new Map(records.filter(r=>r.source==='kibbles-ru'&&r.section==='materials').map(r=>[r.id,r.name]));
const now='2026-12-01T12:00:00.000Z';
const start=createCampaign(createCampaign(emptyWorkspace(),'b','Соседи'),'a','Лагерь');
function prepare(id:string,sweet=false,alternate=false){
 const d=kMeals.find(d=>d.id===id)!;
 const {slots,dc}=kPlan(d,[],sweet);
 const chosen=slots.map(s=>alternate?s.ids[s.ids.length-1]:s.ids[0]);
 const state=recordKibblesHarvest(start,'a','harvest','food','Сбор','8 ч',now,slots.map((s,i)=>({id:chosen[i],name:materials.get(chosen[i])!,quantity:s.qty})));
 const a:Attempt={dishId:id,sweet,chosen,mode:'majority',totals:Array(d.checks).fill(dc),verified:true,heat:true};
 return {a,state,d};
}
test('Каждое блюдо: просмотр без изменений, успех, отказ, повтор, сохранение и другая кампания',()=>{
 for(const d of kMeals)for(const alternative of [true,false]){
  const {state,a}=prepare(d.id,d.id==='sticks'&&alternative,alternative);
  const before=structuredClone(state);
  previewMeal(state.campaigns[1],a);
  expect(state).toEqual(before);
  const next=confirmMeal(state,'a','cook',a,now);
  expect(next.campaigns[1].entries).toHaveLength(1);
  expect(next.campaigns[1].entries[0].quantity).toBe(d.output||1);
  expect(next.campaigns[0]).toEqual(before.campaigns[0]);
  expect(confirmMeal(next,'a','cook',a,now)).toBe(next);
  expect(parseWorkspace(exportWorkspace(next))).toEqual(next);
  const failed=confirmMeal(state,'a','fail',{...a,totals:a.totals.map(()=>1)},now);
  expect(failed.campaigns[1].entries).toEqual([]);
  expect(failed.campaigns[1].history[0].outcome).toBe('failure');
  expect(confirmMeal(failed,'a','fail',a,now)).toBe(failed);
 }
});
test('Нет списания при неполном результате, утрате запасов, подмене варианта или смене кампании',()=>{
 const {state,a}=prepare('jerky');
 for(const patch of [{heat:false},{verified:false},{totals:[]},{totals:[15,15,15,15]},{chosen:['x',...a.chosen.slice(1)]},{sweet:true}]){
  expect(()=>confirmMeal(state,'a','cook',{...a,...patch},now)).toThrow();
 }
 expect(()=>confirmMeal(start,'a','cook',a,now)).toThrow();
 expect(()=>confirmMeal({...state,selectedCampaignId:'b'},'a','cook',a,now)).toThrow();
 expect(()=>confirmMeal(state,'a','harvest',a,now)).toThrow();
 expect(()=>confirmMeal(state,'a','bad',{...a,mode:'progress',totals:[15,2]},now)).toThrow();
 expect(confirmMeal(state,'a','stop',{...a,mode:'progress',totals:[15,2],stop:true},now).campaigns[1].history[0].outcome).toBe('failure');
});
test('Сохранение партии в IndexedDB и защита от повторной отправки после загрузки',async()=>{
 const {state,a}=prepare('sticks',true);
 const next=confirmMeal(state,'a','cook',a,now);
 await saveWorkspace(next);
 const restored=await loadWorkspace();
 expect(restored).toEqual(next);
 expect(confirmMeal(restored,'a','cook',a,now)).toBe(restored);
 expect(restored.campaigns[1].entries[0].materialId).toBe('kibbles-meal-sticks-sweet');
});
test('Все диапазоны к100 точно воспроизводят добычу каждого биома, включая пустые и спорные результаты',()=>{
 expect(kibblesBiomes).toHaveLength(16);
 expect(localFinds('Лес')).toHaveLength(12);
 for(const kind of activities)for(const b of expeditionBiomes(kind)){
  const rows=foragingRows(b,kind);
  expect(rows.flatMap(r=>Array(r.to-r.from+1).fill(r.find))).toEqual(Array.from({length:100},(_,i)=>expeditionFind(kind,b,i+1)));
  for(const f of localFinds(b))expect(materials.has(f.id),f.id).toBe(true);
 }
});
