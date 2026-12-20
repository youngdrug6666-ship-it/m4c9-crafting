import {test,expect} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime} from '../src/privateRuntime/tables';
globalThis.indexedDB=new IDBFactory();
installPublicRuntime();
const {loadUnifiedCatalog}=await import('../src/player/catalog');
const {records}=await loadUnifiedCatalog();
test('Выдача справочника',async()=>{
 const {createCatalogSearch}=await import('../src/encyclopedia/search');
 const search=createCatalogSearch(records);
 const rows=['Зелье лечения','Большое зелье лечения','Кинжал кражи жизни','Адамантиновый доспех','Мембрана','Хитин','Эссенция','Зомби','Аббат','Грик','Аболет','Клык вампира','Potion of Healing','Аболте','зелья лечения'].map(q=>{
 const found=search(q,{related:false,descriptions:false});
 return [q,found[0]?.record.name,found.length]});
 for(const i of [0,12,14])expect(rows[i][1]).toBe('Зелье лечения');
 expect(rows[13][1]).toBe('Аболет');
 if(process.env.SKILL_AUDIT)await (await import('node:fs/promises')).writeFile(process.env.SKILL_AUDIT+'.search.json',JSON.stringify(rows));
 const recipes=records.filter(r=>r.section==='recipes');
 if(process.env.SKILL_AUDIT)await (await import('node:fs/promises')).writeFile(process.env.SKILL_AUDIT,JSON.stringify(recipes.map(r=>[r.id,r.name,r.source,r.facts,r.ingredients?.map(i=>i.name)])));
 expect(rows.filter(r=>!r[2])).toEqual([]);
});

test('Доступность, выбор одного эффекта и минимумы M4C9',async()=>{
 const {trades,missing,adjust,recipeTime}=await import('../src/player/trades');
 expect(trades).toHaveLength(14);
 expect(trades.filter(t=>!missing(t,['alchemist','herbalist','poison']).length).map(t=>t.name)).toEqual(['Подмастерье алхимика','Мастер зельеварения']);
 expect(missing(trades[12],['tinker'])).toHaveLength(1);
 expect(missing(trades[12],['tinker','water'])).toEqual([]);
 expect(adjust(10,'time')).toBe(8);
 expect(adjust(10,'time',9)).toBe(9);
 expect(adjust(10,'life')).toBe(15);
 expect(adjust(10,'cost')).toBe(9);
 const k=records.find(r=>r.section==='recipes'&&r.source==='kibbles-ru'&&r.name==='Зелье невидимости')!;
 expect(adjust(4,'time')).toBe(3.2);
 expect(recipeTime(k)).toEqual({original:4,total:4,unit:'ч',checks:2});
 expect(recipeTime({...k,blocked:true})).toBeUndefined();
 expect(records.filter(r=>r.enchantmentStock&&recipeTime(r))).toEqual([]);
});

test('Нет рекомендации базовой разделки для пустых таблиц',async()=>{
 const {creatureHarvestOptions}=await import('../src/player/creatureHarvestOptions');
 const {kibblesBasicPlan,basicSizes}=await import('../src/rulesets/kibblesBasic');
 for(const m of records.filter(r=>r.section==='monsters')){
  const o=creatureHarvestOptions(m);
  if(!o.basic)continue;
  const size=basicSizes[['tiny','small','medium','large','huge','gargantuan'].indexOf(String(o.size))];
  expect(kibblesBasicPlan(size,'Шкура',o.type==='plant').yields.length).toBeGreaterThan(0);
 }
});

test('Стартовые знания ограничены конкретными немагическими формулами',async()=>{
 const {starterTool,recipeSpecialties,baseSpecialty,adjust}=await import('../src/player/trades');
 const options=records.filter(starterTool);
 expect(options.filter(r=>r.section==='recipes').map(r=>r.id).sort()).toEqual(['kibbles-alchemy-0eb5f8f8c42c','kibbles-alchemy-f4cbd73a43b8','kibbles-alchemy-fbb0c7f6b7f5']);
 expect(new Set(options.map(starterTool))).toEqual(new Set(['alchemist','glass','weaver','shoe','leather']));
 expect(options.every(r=>!starterTool({...r,blocked:true}))).toBe(true);
 expect(options.every(r=>!starterTool({...r,source:'hamund-v1'}))).toBe(true);
 expect(baseSpecialty('Редкий пергамент')).toBeUndefined();
 expect(baseSpecialty('Стеклянный флакон')?.name).toBe('Мастер сосудов');
 for(const r of options.filter(r=>r.baseFormulas)){
  expect(recipeSpecialties(r)).toHaveLength(1);
  const minimum=r.baseFormulas![0].checks*2;
  expect(adjust(minimum,'time',minimum)).toBe(minimum);
 }
 console.log('starter-count',options.length,'linked',records.filter(r=>recipeSpecialties(r).length).length)
})

test('Хелиана · стоимость частей и эссенций учитывает вид добычи, без подстановки неизвестных СЛ',async()=>{
 const {unitTrade}=await import('../src/encyclopedia/helianaComponentGuide');
 const {helianaTradeValue}=await import('../src/rulesets/helianaTrade');
 expect(unitTrade(7)).toBeUndefined();
 expect(unitTrade(10)).toEqual({ordinary:{sell:20,buy:40},supplied:{sell:30,buy:60},supplies:10});
 const parts=records.filter(r=>r.section==='materials'&&r.source==='heliana-en-v2'&&r.creatureType);
 expect(parts.length).toBeGreaterThan(100);
 for(const p of parts){
  const dc=Number(p.facts![0].value.split(' ')[1]);
  expect(p.componentGuide?.trade?.ordinary).toEqual(helianaTradeValue(dc,false));
  expect(p.componentGuide?.trade?.supplies).toBe(dc);
 }
 const essences=records.filter(r=>r.section==='materials'&&r.id.startsWith('heliana:essence:'));
 expect(essences).toHaveLength(5);
 expect(essences.find(r=>r.id.endsWith(':frail'))?.componentGuide?.trade?.supplied).toEqual(helianaTradeValue('frail',true));
 expect(records.some(r=>r.source!=='heliana-en-v2'&&r.componentGuide?.trade)).toBe(false);
})

test('Подборщик привязывает состав Хелианы к исходному способу и варианту',async()=>{
 const {rankBookIngredients}=await import('../src/player/recipeReadiness');
 const list=records.filter(r=>r.section==='recipes'&&r.enchantmentStock?.variants.length);
 let count=0, alternatives=0;
 for(const recipe of list){
  for(const plan of recipe.enchantmentStock!.variants){
   const variant=recipe.referenceVariants!.find(v=>v.id===plan.referenceId)!;
   expect(variant?.status,recipe.id).toBe('supported');
   expect(variant.potionWork).toBeUndefined();
   expect(variant.ingredients.map(i=>[i.id,i.quantity])).toEqual(plan.ingredients.map(i=>[i.id,i.quantity]));
   count++;
   if(variant.id!==recipe.referenceVariants![0].id)alternatives++;
  }
 }
 const recipe=list.find(r=>r.enchantmentStock!.variants.length>1&&r.enchantmentStock!.variants.some(v=>v.ingredients.some(i=>i.id==='heliana:essence:robust')))!;
 const selected=recipe.enchantmentStock!.variants.find(v=>v.ingredients.some(i=>i.id==='heliana:essence:robust'))!;
 const entries=selected.ingredients.map(i=>({materialId:i.id,materialName:i.name,sourceBookId:recipe.source,unit:'шт.',ruleSetId:'heliana',quantity:i.quantity}));
 const best=rankBookIngredients([recipe],{id:'check',name:'check',entries,history:[]}).all[0];
 expect(best.variantId).toBe(selected.referenceId);
 expect(best.variantLabel).toBe(selected.label);
 console.log('plans',count,'alternatives',alternatives,'sample',recipe.name,selected.label,selected.ingredients.map(i=>i.name).join(' / '));
});
test('Зелья Хелианы · только обычное сырьё совмещённой работы, без ускорения зачарования',async()=>{
 const {combinedPotionEstimate,hasPotionWork,fitsTool,trades}=await import('../src/player/trades');
 const potions=records.filter(r=>r.section==='recipes'&&hasPotionWork(r));
 const known=trades[1].needs;
 const healing=potions.find(r=>r.id==='potion-of-healing')!;
 expect(fitsTool(healing,'brewer')).toBe(true);
 expect(fitsTool(healing,'smith')).toBe(false);
 const variant=healing.referenceVariants!.find(v=>v.potionWork)!;
 expect(combinedPotionEstimate(healing,variant,known,true)).toMatchObject({materialsGp:2,ordinaryCost:1.8,hours:2,enchantHours:0.5});
 expect(combinedPotionEstimate(healing,variant,known,false)).toBeUndefined();
 expect(combinedPotionEstimate(healing,variant,['alchemist'],true)).toBeUndefined();
 expect(combinedPotionEstimate({...healing,blocked:true},variant,known,true)).toBeUndefined();
 expect(combinedPotionEstimate({...healing,source:'kibbles-ru'},variant,known,true)).toBeUndefined();
 for(const r of potions)for(const v of r.referenceVariants!){
  const estimate=combinedPotionEstimate(r,v,known,true);
  if(!v.potionWork||v.status==='blocked')expect(estimate).toBeUndefined();
  else expect(estimate?.hours).toBe(Math.max(v.potionWork.enchantHours,v.potionWork.manufactureHours));
 }
 console.log('potions',potions.length,'variants',potions.flatMap(r=>r.referenceVariants!.filter(v=>v.potionWork)).length);
});

test('Справочник → мастерская · сохранены разновидность, материал, настройка и метод без доверия ручным параметрам',async()=>{
 const {workshopSelection}=await import('../src/player/helianaChoice');
 const lib=await import('../src/publicData/library');
 const {parseHelianaRecipeCatalog}=await import('../src/private/helianaRecipeCatalog');
 const {parseHelianaTypeHarvest}=await import('../src/private/helianaHarvestCatalog');
 const {planHelianaCatalogEnchantment}=await import('../src/rulesets/helianaCrafting');
 const recipes=new Map(parseHelianaRecipeCatalog((await lib.availableHelianaRecipeText())!).map(r=>[r.id,r]));
 const materials=parseHelianaTypeHarvest((await lib.availableHelianaHarvestText())!);
 let count=0;
 for(const r of records.filter(r=>r.section==='recipes'&&r.source==='heliana-en-v2')){
  const recipe=recipes.get(r.id)!;
  for(const v of r.referenceVariants??[]){
   if(!v.catalogChoice)continue;
   const o=workshopSelection(recipe,materials,v.catalogChoice)!;
   expect(o,v.id).toBeDefined();
   const plan=planHelianaCatalogEnchantment(recipe,o.index,materials,o.target,o.time,o.scroll,o.donor)!;
   expect(recipe.variants[o.index].rarity).toBe(v.rarity);
   expect(!!o.forge).toBe(!!v.potionWork);
   expect(v.ingredients.map(i=>i.id)).toEqual([...plan.ingredients.map(i=>i.materialId),...(plan.essence==='none'?[]:['heliana:essence:'+plan.essence])]);
   count++;
  }
 }
 const r=recipes.get('potion-of-healing')!;
 for(const bad of ['{','[99]','[0,null,null,null,null,null,"yes"]','[0,"dragon",null,null,null,null,false]'])expect(workshopSelection(r,materials,bad)).toBeUndefined();
 console.log('workshop choices',count);
});

test('Предыстории 2014 · ровно одно ремесло, отдельные наборы и обратные связи',async()=>{
 const {artisanTools,backgrounds,backgroundTools,backgroundsFor}=await import('../src/player/backgrounds');
 const {tools}=await import('../src/player/trades');
 expect(new Set(backgrounds.map(b=>b.name)).size).toBe(13);
 expect(new Set(artisanTools).size).toBe(17);
 const bg=(name:string)=>backgrounds.find(b=>b.name===name)!;
 expect(backgroundTools(bg('Моряк'),'smith')).toEqual(['navigator','water']);
 expect(backgroundTools(bg('Гильдейский ремесленник'),'herbalist')).toEqual([]);
 expect(backgroundTools(bg('Народный герой'),'poison')).toEqual(['land']);
 expect(backgroundTools(bg('Мудрец'),'glass')).toEqual([]);
 expect(backgroundTools(bg('Отшельник'))).toEqual(['herbalist']);
 for(const tool of artisanTools){
  expect(backgroundTools(bg('Народный герой'),tool)).toEqual(['land',tool]);
  expect(backgroundTools(bg('Гильдейский ремесленник'),tool)).toEqual([tool]);
 }
 for(const tool of Object.keys(tools) as (keyof typeof tools)[])for(const b of backgrounds){
  expect(backgroundsFor(tool).includes(b.name)).toBe(backgroundTools(b,tool).includes(tool));
 }
});

test('Время специализации не сокращает обязательные проверки Кибблза',async()=>{
 const {recipeTime,recipeSpecialties,kibblesCheckTime}=await import('../src/player/trades');
 const {KibblesCraftingRuleSet}=await import('../src/rulesets/bookRules');
 const engine=new KibblesCraftingRuleSet();
 const rows=records.filter(r=>r.section==='recipes'&&r.source==='kibbles-ru'&&recipeSpecialties(r).length);
 expect(rows.length).toBeGreaterThanOrEqual(22);
 for(const r of rows){
  const time=recipeTime(r)!;
  const dc=Number(r.facts!.find(x=>x.label==='Сложность')!.value.split(' ')[1]);
  const attempt={recipeId:r.id,requiredHours:time.original,checkDc:dc,toolsReady:true,materialsReady:true,specialConditionsReady:true,checkTotals:Array(time.checks!).fill(dc)};
  expect(engine.evaluate(attempt)).toMatchObject({status:'complete',elapsedHours:time.total});
  expect(engine.evaluate({...attempt,checkTotals:attempt.checkTotals.slice(1)}).status).toBe('in_progress');
  expect(engine.evaluate({...attempt,checkTotals:[dc-1,...attempt.checkTotals]}).elapsedHours).toBe(time.total+2);
  expect(recipeTime({...r,facts:r.facts!.filter(x=>x.label!=='Успешные проверки')})).toBeUndefined();
  expect(recipeTime({...r,facts:r.facts!.map(f=>f.label==='Успешные проверки'?{...f,value:'300'}:f)})).toBeUndefined();
 }
 for(const x of [0,-1,1.5,NaN])expect(kibblesCheckTime(x)).toBeUndefined();
});
