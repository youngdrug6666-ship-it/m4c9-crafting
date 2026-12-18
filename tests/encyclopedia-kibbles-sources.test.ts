import {test,expect} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime} from '../src/privateRuntime/tables';

test('Кибблз — обе границы каждой строки добычи дают указанный материал и количество',async()=>{
 globalThis.indexedDB=new IDBFactory();
 installPublicRuntime();
 const {loadPlayerCatalog}=await import('../src/player/catalog');
 const {kibblesMaterialSources}=await import('../src/encyclopedia/kibblesMaterialSources');
 const {expeditionFind,kibblesWildSources}=await import('../src/rulesets/kibblesGathering');
 const {individualTreasure,hoardTreasure}=await import('../src/rulesets/kibblesTreasure');
 const {kibblesRemains}=await import('../src/rulesets/kibblesRemains');
 const {kibblesExotic}=await import('../src/rulesets/kibblesExotic');
 const {records,errors}=await loadPlayerCatalog();
 expect(errors).toEqual([]);
 const ids=new Set<string>();
 let ranges=0;
 for(const m of records.filter(r=>r.source==='kibbles-ru'&&r.section==='materials')){
  const s=kibblesMaterialSources(m.id);
  expect(s.wildSources).toHaveLength(kibblesWildSources(m.id).length);
  function check(amount:string|undefined,part?:{id:string;die?:number;fixed?:number;multiplier?:number}|null){
   expect(part?.id,m.id).toBe(m.id);
   const factor=part?.multiplier??1;
   const quantity=part?.die&&part.die>1?'1к'+part.die+(factor>1?' × '+factor:''):String((part?.fixed??1)*factor);
   expect(amount,m.id).toBe(quantity);
   ids.add(m.id);ranges++;
  }
  for(const r of s.remainsSources)for(const roll of [r.minimum,r.maximum])check(r.amount,kibblesRemains(r.type,r.band,roll));
  for(const r of s.exoticSources)for(const roll of [r.min,r.max])check(r.amount,kibblesExotic(r.type,r.band,r.dc,roll).drop);
  for(const r of s.treasureSources)for(const roll of [r.min,r.max])check(r.amount,individualTreasure(r.band,roll)?.drops.find(d=>d.id===m.id));
  for(const r of s.hoardSources)for(const roll of [r.min,r.max])check(r.amount,hoardTreasure(r.band,roll)?.drops.find(d=>d.id===m.id));
  for(const r of s.reagentSources)for(const roll of [r.min,r.max])check(r.amount,expeditionFind('reagents',r.biome,roll)?.drops.find(d=>d.id===m.id));
  for(const r of s.wildSources)for(const roll of [r.min,r.max])check(r.amount,expeditionFind(r.kind,r.biome,roll)?.drops.find(d=>d.id===m.id));
  if(s.ubiquitous)ids.add(m.id);
  if(ids.has(m.id))expect(m.componentGuide?.pages.length).toBeGreaterThan(0);
 }
 console.log('Материалов',ids.size,'диапазонов',ranges/2);
 expect(ids.size).toBeGreaterThanOrEqual(86);
});

test('Свитки Кибблза — подтверждённые записи, независимые редкости и количество проверок',async()=>{
 const {scrollGuide,scrollTerms}=await import('../src/encyclopedia/kibblesScroll');
 const {loadPlayerCatalog}=await import('../src/player/catalog');
 const {records}=await loadPlayerCatalog();
 const scrolls=records.filter(m=>m.section==='materials'&&m.componentGuide?.scroll);
 expect(scrolls).toHaveLength(154);
 expect(scrollGuide('other',scrolls[0].name)).toBeUndefined();
 expect(scrollGuide(scrolls[0].id,'другой материал')).toBeUndefined();
 expect(scrollTerms(0)).toMatchObject({essence:0,ink:1,dc:12,price:20,parchmentGp:0.1});
 expect(scrollTerms(2)).toMatchObject({essence:1,ink:2,dc:14,rarity:'Необычный',componentRarity:'Обычная'});
 expect(scrollTerms(9)).toMatchObject({hours:24,checks:12,dc:20,price:40000});
 expect([0,1,2,3,4,5,6,7,8,9].map(n=>scrollTerms(n)?.hours)).toEqual([2,2,2,4,4,4,4,8,8,24]);
 for(const level of [-1,1.5,10,NaN])expect(scrollTerms(level)).toBeUndefined();
});

test('Покровы — итоговая СЛ, предел замены и отсутствие целой особой шкуры у среднего существа',async()=>{
 const {specialCoverGuide}=await import('../src/encyclopedia/kibblesBasicGuide');
 const {kibblesSturdyCovers,kibblesResistantCovers}=await import('../src/rulesets/kibblesBasic');
 for(const part of [...kibblesSturdyCovers,...kibblesResistantCovers])expect(specialCoverGuide(part.id)?.pages).toEqual([20]);
 expect(specialCoverGuide('kibbles-sturdy-hide')?.summary).not.toContain('Средний');
 expect(specialCoverGuide('kibbles-sturdy-hide')?.summary).toContain('Большой — СЛ 16, до 2 шт.');
 expect(specialCoverGuide('kibbles-dragon-fire-scales')?.summary).toContain('Средний — СЛ 18');
});

test('Стоимость ингредиента — нижняя граница, точная цена и расчёт комплекта',async()=>{
 const {loadPlayerCatalog}=await import('../src/player/catalog');
 const {records}=await loadPlayerCatalog();
 const priced=records.filter(m=>m.section==='materials'&&m.componentGuide?.valuation);
 expect(priced).toHaveLength(88);
 for(const entry of priced)expect(entry.componentGuide?.pages).toEqual(expect.arrayContaining([7,134]));
 expect(priced.filter(entry=>entry.componentGuide?.swordExample).map(entry=>entry.name).sort()).toEqual(['Меч стоимостью 1 000 зм','Меч стоимостью не менее 1,000 зм']);
 const summary=(name:string)=>priced.find(m=>m.name===name)?.componentGuide?.summary;
 expect(summary('Подковы стоимостью по 10 зм')).toContain('4 шт. — 40 зм');
 expect(summary('Статуэтки льва стоимостью от 20 зм')).toContain('2 шт. — от 40 зм');
 expect(summary('Меч стоимостью не менее 1,000 зм')).toMatch(/Минимальная.*1\s000 зм/);
});

test('Сосуды, чернила и подтверждённые промежуточные предметы остаются в системе Кибблза',async()=>{
 const {loadPlayerCatalog}=await import('../src/player/catalog');
 const {records}=await loadPlayerCatalog();
 const materials=records.filter(r=>r.section==='materials'&&r.source==='kibbles-ru');
 const production=materials.filter(m=>m.componentGuide?.productionId);
 expect(production).toHaveLength(3);
 for(const m of production){
  expect(records.some(r=>r.section==='recipes'&&r.source===m.source&&r.id===m.componentGuide?.productionId)).toBe(true);
 }
 const get=(name:string)=>materials.find(m=>m.name===name);
 expect(get('Стеклянный флакон')?.facts?.at(-1)?.value).toBe('1 зм');
 expect(get('Хрустальный флакон')?.facts?.at(-1)?.value).toBe('10 зм');
 expect(get('Редкий алхимический реагент')?.componentGuide?.pages).toContain(32);
 expect(get('Редкий алхимический реагент')?.facts?.at(-1)?.value).toBe('200 зм');
 expect(get('Редкая первобытная эссенция из великана')?.facts?.some(x=>x.label==='Цена по категории')).not.toBe(true);
});

test('Требования предметов не превращаются в фиктивные источники добычи',async()=>{
 const {requirementGuide}=await import('../src/encyclopedia/kibblesValuation');
 const {loadPlayerCatalog}=await import('../src/player/catalog');
 const {records}=await loadPlayerCatalog();
 const materials=records.filter(r=>r.section==='materials'&&r.source==='kibbles-ru');
 expect(materials.length).toBeGreaterThanOrEqual(398);
 for(const m of materials){
  expect(m.componentGuide?.summary,m.name).toBeTruthy();
  expect(m.componentGuide?.pages.every(p=>Number.isSafeInteger(p)&&p>0),m.name).toBe(true);
 }
 const req=materials.filter(m=>m.componentGuide?.requirement);
 expect(req).toHaveLength(37);
 for(const m of req){
  expect(m.componentGuide?.productionId).toBeUndefined();
  expect(records.some(r=>r.section==='recipes'&&r.source===m.source&&r.ingredients?.some(i=>i.id===m.id))).toBe(true);
  expect(requirementGuide('other',m.name)).toBeUndefined();
 }
 expect(req.find(m=>m.name==='Карта')?.componentGuide?.summary).toContain('34');
});

test('Справочные формулы основ не подменяют производственные маршруты и разновидности',async()=>{
 const {requirementGuide}=await import('../src/encyclopedia/kibblesValuation');
 for(const [suffix,name,page,dc,checks,hours,price] of [
  ['b6b60caf4ed1','Сумка хранения',64,16,8,16,'1 000 зм'],
  ['262da0edd974','Оружие +1',73,14,4,8,'540 зм*'],
  ['0c29c63d3f8e','Меч +1',73,14,4,8,'540 зм*']
 ] as const){
  const id='kibbles-material-'+suffix;
  const guide=requirementGuide(id,name)!;
  expect(guide.sourceFormula).toMatchObject({page,dc,checks,hours,price});
  expect(guide.pages).toContain(page);
  expect(guide.productionId).toBeUndefined();
  expect(guide.sourceFormula?.ingredients[0].includes('меч')).toBe(name==='Меч +1');
  expect(guide.sourceFormula?.ingredients).toContain('2 необычные мистические эссенции');
  expect(requirementGuide(id,'Сумка фокусов')).toBeUndefined();
 }
});

test('Отдельные проверки изготовления основы и её зачарования',async()=>{
 const {requirementGuide}=await import('../src/encyclopedia/kibblesValuation');
 const armor=requirementGuide('kibbles-material-99703c6ab3f7','Латы с модификатором «дварфийское»');
 expect(armor?.sourceFormula).toMatchObject({dc:17+4,checks:28,hours:56,originalPages:[42,45,50,69]});
 expect(armor?.sourceFormula?.note).toContain('50%');
 expect(armor?.productionId).toBeUndefined();
 const poison=requirementGuide('kibbles-material-16ec8cab6e94','Сильный оружейный яд');
 expect(poison?.sourceFormula).toMatchObject({dc:15,hours:2,checks:1,originalPages:[37,38,40,65]});
 expect(poison?.sourceFormula?.note).toContain('спасброска Телосложения');
 expect(poison?.productionId).toBeUndefined();
});

test('Все публичные рецепты Кибблза показывают число успешных проверок согласно движку',async()=>{
 const {records}=await (await import('../src/player/catalog')).loadPlayerCatalog();
 const {default:recipes}=await import('../src/publicData/kibbles.json');
 const {KibblesCraftingRuleSet}=await import('../src/rulesets/bookRules');
 const engine=new KibblesCraftingRuleSet();
 for(const r of recipes){
  const facts=records.find(row=>row.section==='recipes'&&row.id===r.id)?.facts;
  const shown=facts?.find(f=>f.label==='Успешные проверки')?.value;
  expect(shown,r.name).toBeTruthy();
  expect(shown?.includes('за один сеанс')).toBe(r.continuous);
  const count=parseInt(shown!,10);
  const result=(n:number)=>engine.evaluate({recipeId:r.id,requiredHours:r.hours,checkDc:r.dc,checkTotals:Array(n).fill(r.dc),toolsReady:true,materialsReady:true,specialConditionsReady:true});
  expect(result(count-1).status,r.name).toBe('in_progress');
  expect(result(count).status,r.name).toBe('complete');
 }
});
