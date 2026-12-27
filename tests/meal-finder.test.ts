import {test,expect} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime} from '../src/privateRuntime/tables';
globalThis.indexedDB=new IDBFactory();
installPublicRuntime();
const {loadUnifiedCatalog}=await import('../src/player/catalog');
const {records,errors}=await loadUnifiedCatalog();
const {mealPlans,dishesFor}=await import('../src/player/mealFinder');
const {materialLine}=await import('../src/player/finder');
const {helianaCookingTiers,helianaDishes,helianaBossMealEffect}=await import('../src/rulesets/helianaCooking');
const {helianaFoodEffect}=await import('../src/rulesets/helianaFoodEffects');
const materials=records.filter(r=>r.section==='materials');
const line=(id:string)=>materialLine(materials.find(m=>m.id===id)!,1)!;
const eye=line('heliana:aberration:eye'),essence=line('heliana:essence:frail');
test('Каждое блюдо имеет проверяемый состав, обратные связи и подходящую эссенцию',()=>{
 expect(errors).toEqual([]);
 const plans=mealPlans(records,[]);
 expect(plans).toHaveLength(32);
 expect(plans.filter(p=>p.dish.boss)).toHaveLength(10);
 expect(materials.filter(r=>dishesFor(r).length)).toHaveLength(117);
 const all=materials.map(m=>materialLine(m,10)!).filter(Boolean);
 const filled=mealPlans(records,all);
 for(const p of filled){
  expect(p.status).toBe('Состав собран');
  expect(p.tiers).toEqual(helianaCookingTiers);
  for(const s of p.slots){
   expect(s.options.length).toBeGreaterThan(0);
   for(const option of s.options)expect(dishesFor(option)).toContain(p.dish);
  }
  if(p.dish.boss)expect(p.slots[0].choice?.id).toBe(p.dish.boss);
 }
 for(const m of materials.filter(m=>m.cookingIngredient)){
  for(let tier=0;tier<4;tier++)expect(helianaFoodEffect(m.cookingIngredient!,m.creatureType!,tier)?.description).toBeTruthy();
 }
 for(const d of helianaDishes.filter(d=>d.boss))for(const t of helianaCookingTiers)expect(helianaBossMealEffect(d,t)).toBeTruthy();
});
test('Запас разделён по источникам, единицам и отдельным экземплярам',()=>{
 const status=(lines:typeof eye[])=>mealPlans(records,lines).find(p=>p.dish.name==='Keyebob')!.status;
 expect(status([eye,essence])).toBe('Состав собран');
 expect(status([eye,line('heliana:essence:deific')])).toBe('Требуется эссенция');
 for(const wrong of [{...eye,quantity:0.5},{...eye,sourceBookId:'kibbles-ru'},{...eye,unit:'фнт'},{...eye,instance:{id:'qa',charges:1}},line('hamund-v1-aboleth-eye')]){
  expect(status([wrong,essence])).toBe('Не хватает ингредиентов');
 }
});
test('Трофей не заменяется сырьём, один глаз даёт несколько альтернатив без расхода',()=>{
 const stock=[eye,essence];
 const snapshot=structuredClone(stock);
 const p=mealPlans(records,stock);
 expect(p.filter(r=>r.matched)).toHaveLength(dishesFor(materials.find(m=>m.id===eye.materialId)!).length);
 expect(p.filter(r=>r.dish.boss).every(r=>r.status==='Требуется особый трофей')).toBe(true);
 expect(p.every(r=>r.matched<=1)).toBe(true);
 expect(stock).toEqual(snapshot);
});
test('Все материалы имеют путь получения или пояснение ограничений, особые проверки не заменены обычными',async()=>{
 const {hamundMethod}=await import('../src/components/HamundGuide');
 const {harvestSkill}=await import('../src/encyclopedia/harvestReferences');
 const {huntLoot}=await import('../src/encyclopedia/huntLoot');
 const donors=new Map(records.filter(r=>r.section==='monsters').map(r=>[r.id,r]));
 const counts:Record<string,number>={};
 expect(materials).toHaveLength(2247);
 for(const m of materials){
  if(!m.harvest){
   expect(m.componentGuide?.summary?.trim(),m.id).toBeTruthy();
   if(m.source==='heliana-en-v2'&&!m.kind)expect(m.related?.some(id=>donors.has(id)&&huntLoot(donors.get(id)!)?.parts.some(p=>p.id===m.id))).toBe(true);
   continue;
  }
  const sources=m.related!.flatMap(id=>donors.get(id)??[]);
  expect(sources.length).toBeGreaterThan(0);
  const method=hamundMethod(m,sources[0]);
  counts[method]=(counts[method]??0)+1;
  for(const d of sources)if(hamundMethod(m,d)==='normal')expect(harvestSkill(m.source,d.creatureType),d.id).toBeTruthy();
 }
 expect(counts).toMatchObject({none:6,master:14,template:20,paper:42});
});

test('Поиск находит недостающие ингредиенты и разрешённые эссенции, не добавляя их в запас',async()=>{
 const {matchesSearch,prepareSearchText}=await import('../src/encyclopedia/search');
 const plans=mealPlans(records,[]);
 for(const plan of plans){
  expect(plan.essences.map(m=>m.id)).toEqual(helianaCookingTiers.map(t=>'heliana:essence:'+t));
  expect(plan.tiers).toHaveLength(0);
  expect(plan.matched).toBe(0);
  for(const m of [...plan.essences,...plan.slots.flatMap(s=>s.options)]){
   expect(matchesSearch(plan.search,prepareSearchText(m.displayName??m.name)),m.id).toBe(true);
  }
  expect(matchesSearch(plan.search,prepareSearchText('божественная эссенция'))).toBe(false);
 }
});
