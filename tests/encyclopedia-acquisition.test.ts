import {test,expect,beforeAll} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {createElement} from 'react';
import {MemoryRouter} from 'react-router-dom';
import {renderToStaticMarkup} from 'react-dom/server';
import {installPublicRuntime} from '../src/privateRuntime/tables';
import type {PlayerRecord} from '../src/player/catalog';
let records:PlayerRecord[];
beforeAll(async()=>{
 globalThis.indexedDB=new IDBFactory();
 installPublicRuntime();
 const {loadPlayerCatalog}=await import('../src/player/catalog');
 const result=await loadPlayerCatalog();
 expect(result.errors).toEqual([]);
 records=result.records;
});
function get(name:string){
 const row=records.find(r=>r.section==='materials'&&r.source==='kibbles-ru'&&r.name===name);
 expect(row,name).toBeDefined();
 return row!;
}
test('Синтез сохраняет редкость, обратные связи и отдельные правила псионики',()=>{
 const materials=records.filter(r=>r.magicSource);
 expect(materials).toHaveLength(40);
 expect(materials.every(r=>r.source==='kibbles-ru'&&r.rarity)).toBe(true);
 expect(materials.filter(r=>r.magicSource!.inputs.length)).toHaveLength(15);
 for(const m of materials){
  const info=m.magicSource!;
  if(info.kind==='essence'){
   expect(info.inputs.reduce((n,r)=>n+r.quantity,0)).toBe(info.subtype==='псионическая'?0:3);
   expect(info.level).toBe([1,5,11,17,undefined][info.tier]);
  }
  for(const p of info.inputs){
   const reagent=get(p.name);
   expect(reagent.id).toBe(p.id);
   expect(reagent.rarity).toBe(m.rarity);
   expect(reagent.magicSource!.outputs).toContainEqual({id:m.id,name:m.name,quantity:p.quantity});
  }
  if(info.inkOptions){
   expect(info.inkOptions).toHaveLength(3);
   for(const p of info.inkOptions)expect(get(p.name).rarity).toBe(m.rarity);
  }
 }
 expect(get('Редкая первобытная эссенция').magicSource!.inputs.map(p=>[p.name,p.quantity])).toEqual([['Редкий реактивный реагент',3]]);
 expect(get('Редкая первобытная эссенция из великана').magicSource).toBeUndefined();
 expect(get('Легендарная божественная эссенция').magicSource!.inputs.map(x=>x.quantity)).toEqual([2,1]);
});
test('Великан не заменяется растением или обычным запасом',async()=>{
 const {primalEssenceId,requiresGiant}=await import('../src/encyclopedia/kibblesAcquisition');
 const {kibblesMaterialSources}=await import('../src/encyclopedia/kibblesMaterialSources');
 const m=get('Редкая первобытная эссенция из великана');
 expect(requiresGiant(m.id,m.name)).toBe(true);
 expect(requiresGiant(primalEssenceId,m.name)).toBe(false);
 expect(kibblesMaterialSources(primalEssenceId).exoticSources.filter(x=>x.type.includes('Великан')).map(x=>[x.band,x.dc,x.min,x.max])).toEqual([['high',12,81,90],['high',12,91,99],['epic',15,31,50]]);
});
test('Отдельные требования к цене и обработке основы сохраняются',async()=>{
 expect(get('Щит стоимостью от 200 зм').marketSource?.sufficient).toBe(false);
 expect(get('Латы стоимостью от 1 500 зм').marketSource?.sufficient).toBe(true);
 expect(get('Латы стоимостью от 4 000 зм').marketSource?.sufficient).toBe(false);
 expect(get('Рюкзак').marketSource?.price).toBe('2 зм');
 expect(get('Рюкзак').baseFormulas?.[0].price).toBe(5);
 expect(get('Кольцо стоимостью от 400 зм').baseFormulas?.map(x=>x.price)).toEqual([420]);
 expect(get('Кольцо стоимостью от 50 зм').baseFormulas?.map(x=>x.price)).toEqual([200,420]);
 expect(get('Обрезки шкур').baseFormulas?.[0].count).toBe(20);
 expect(get('Шкура').baseFormulas?.[0].parts[0].quantity).toBe(20);
 const {baseUses}=await import('../src/encyclopedia/kibblesBaseFormulas');
 for(const m of records.filter(r=>r.baseFormulas)){
  for(const f of m.baseFormulas!)for(const p of f.parts){
   if(!p.id)continue;
   expect(get(p.name).id).toBe(p.id);
   expect(baseUses(p.id)).toContainEqual({id:m.id,name:m.name,product:f.name,quantity:p.quantity});
  }
 }
});
test('Карточки показывают переходы без кампании и учитывают отсутствие рецепта',async()=>{
 const {KibblesAcquisition}=await import('../src/components/KibblesAcquisition');
 const {KibblesBaseReferences}=await import('../src/components/KibblesBaseReferences');
 const render=(name:string)=>renderToStaticMarkup(createElement(MemoryRouter,{},createElement(KibblesAcquisition,{magic:get(name).magicSource})));
 expect(render('Редкая мистическая эссенция')).toContain('Редкий лечебный реагент');
 expect(render('Легендарная псионическая эссенция')).not.toContain('Синтез из реагентов');
 expect(render('Легендарная псионическая эссенция')).toContain('особый ритуал');
 const html=renderToStaticMarkup(createElement(MemoryRouter,{},createElement(KibblesBaseReferences,{entry:get('Сумка'),records})));
 expect(html).toContain('Обрезки кожи');
 expect(html).toContain('СЛ 10');
 expect(html).toContain('/materials?entry=');
});

test('Огранка сохраняет вид камня и различает точную цену и нижнюю границу',async()=>{
 const {gemCutting}=await import('../src/encyclopedia/kibblesBaseFormulas');
 const {KibblesBaseReferences}=await import('../src/components/KibblesBaseReferences');
 const gems=records.filter(r=>r.gemCutting);
 expect(gems).toHaveLength(10);
 for(const entry of gems){
  const cut=entry.gemCutting!;
  expect(cut.simpleInput*1.25).toBe(cut.target);
  expect(gemCutting('foreign',entry.name)).toBeUndefined();
  expect(gemCutting(entry.id,'Алмаз стоимостью 999 зм')).toBeUndefined();
  const html=renderToStaticMarkup(createElement(MemoryRouter,{},createElement(KibblesBaseReferences,{entry,records})));
  expect(html).toContain(entry.name.includes(' от ')?'не менее':'ровно');
  expect(html).toContain('необработанный '+cut.raw+' за '+cut.simpleInput+' зм');
 }
 expect(get('Сапфир стоимостью 500 зм').gemCutting).toMatchObject({raw:'сапфир',simpleInput:400,minimum:false});
 expect(get('Алмаз стоимостью от 25 зм').gemCutting).toMatchObject({raw:'алмаз',simpleInput:20,minimum:true});
 expect(get('Камень стоимостью 200 зм').gemCutting).toBeUndefined();
});

test('Применение реагентов даёт обратные ссылки только внутри загруженной системы',async()=>{
 const {kibblesApplications}=await import('../src/components/KibblesBaseReferences');
 const inks=records.filter(r=>r.magicSource?.inkOptions?.length);
 expect(inks).toHaveLength(5);
 for(const ink of inks)for(const option of ink.magicSource!.inkOptions!){
  const reagent=get(option.name);
  const html=renderToStaticMarkup(createElement(MemoryRouter,{},kibblesApplications(reagent,records)));
  expect(html).toContain('/materials?entry='+ink.id);
  const related=records.filter(r=>r.source===ink.source&&r.section==='recipes'&&r.ingredients?.some(i=>i.id===ink.id));
  expect(related).toHaveLength(1);
  expect(html).toContain('/recipes?entry='+related[0].id);
  for(const other of inks)if(other!==ink)expect(html).not.toContain('/materials?entry='+other.id);
  for(const output of reagent.magicSource!.outputs)expect(html).toContain('/materials?entry='+output.id);
  expect(kibblesApplications(reagent,[reagent])).toBeUndefined();
  expect(kibblesApplications({...reagent,source:'heliana'},records)).toBeUndefined();
 }
 const leather=get('Дублёная кожа');
 const html=renderToStaticMarkup(createElement(MemoryRouter,{},kibblesApplications(leather,records)));
 expect(html).toContain('Необычный пергамент');
 expect(html).toContain('Редкий пергамент');
});

test('Снаряжение из общих правил не заменяет дорогую или специальную основу',async()=>{
 const {marketSource}=await import('../src/encyclopedia/kibblesAcquisition');
 const {KibblesAcquisition}=await import('../src/components/KibblesAcquisition');
 for(const [name,price] of [['Мантия','1 зм'],['Бутылка','2 зм'],['Кристалл стоимостью от 10 зм','10 зм']]){
  const m=get(name);
  expect(m.marketSource).toMatchObject({book:'SRD 5.1',page:69,price,sufficient:true});
  expect(marketSource(m.id,'Другая основа')).toBeUndefined();
  expect(marketSource('unknown',name)).toBeUndefined();
 }
 for(const name of ['Мантия стоимостью от 200 зм','Кристалл стоимостью от 1000 зм','Свеча стоимостью от 100 зм','Шалмей стоимостью 50 зм','Свирель стоимостью не менее 25 зм'])
  expect(get(name).marketSource?.sufficient,name).toBe(false);
 const info=(name:string)=>renderToStaticMarkup(createElement(KibblesAcquisition,{market:get(name).marketSource}));
 expect(info('Карта')).toContain('34 карты');
 expect(info('Карта')).not.toContain('не подходит по стоимости');
 expect(info('Верёвка длиной 60 футов')).toContain('короче на 10 футов');
 expect(get('Жемчужина стоимостью от 100 зм').marketSource).toMatchObject({kind:'treasure',price:'100 зм',page:134});
 expect(info('Жемчужина стоимостью от 100 зм')).toContain('на 4 при броске к10');
 expect(info('Жемчужина стоимостью от 100 зм')).not.toContain('торговца');
 expect(get('Сумка хранения').componentGuide?.productionId).toBeUndefined();
});

test('Сапожник, стеклодув и ткач сохраняют пороги стоимости, валюту и отдельные основы',async()=>{
 const {KibblesBaseReferences}=await import('../src/components/KibblesBaseReferences');
 const render=(name:string)=>renderToStaticMarkup(createElement(MemoryRouter,{},createElement(KibblesBaseReferences,{entry:get(name),records})));
 const variants=['Пара сапог стоимостью от 50 зм','Пара сапог стоимостью не менее 50 зм'];
 expect(get(variants[0]).id).not.toBe(get(variants[1]).id);
 for(const name of variants){
  const formulas=get(name).baseFormulas!;
  expect(formulas.map(f=>[f.price,f.dc,f.checks])).toEqual([[100,16,3],[240,16,4]]);
  expect(formulas[1].parts[2].name).toBe('Редкие материалы на 50 зм');
  expect(render(name)).toContain('инструментами сапожника');
  expect(render(name)).toContain('минимум 8 ч');
 }
 expect(get('Пара туфель').baseFormulas![0].parts.map(p=>p.quantity)).toEqual([8,1]);
 expect(render('Пара туфель')).toContain(get('Обрезки кожи').id);
 expect(render('Стеклянный флакон')).toContain('мощный источник тепла');
 expect(render('Стеклянный флакон')).toContain('СЛ 9');
 expect(get('Хрустальный флакон').baseFormulas).toBeUndefined();
 expect(get('Стеклянная колба').baseFormulas).toBeUndefined();
 expect(render('Плащ')).toContain('Плащ · 4 см');
 expect(render('Мантия')).toContain('Мантия · 2 см');
 expect(get('Плащ').baseFormulas![0].parts[0].quantity).toBe(3);
 expect(render('Плащ')).toContain('инструментами ткача');
 expect(get('Плащ стоимостью 50 зм').baseFormulas).toBeUndefined();
 expect(get('Мантия стоимостью от 200 зм').baseFormulas).toBeUndefined();
});

test('Шлем блеска — четыре вида камней и независимая огранка каждой единицы',async()=>{
 const {KibblesBaseReferences}=await import('../src/components/KibblesBaseReferences');
 const inputs=[
  ['Бриллиант стоимостью 50 зм','алмаз',5,40],
  ['Рубин стоимостью 20 зм','рубин',10,16],
  ['Огненный опал стоимостью 10 зм','огненный опал',15,8],
  ['Опал стоимостью 10 зм','опал',20,8]
 ] as const;
 expect(new Set(inputs.map(([name])=>get(name).id)).size).toBe(4);
 for(const [name,raw,n,price] of inputs){
  const entry=get(name);
  expect(entry.gemCutting).toMatchObject({raw,minimum:false,simpleInput:price,batches:[n]});
  const html=renderToStaticMarkup(createElement(MemoryRouter,{},createElement(KibblesBaseReferences,{entry,records})));
  expect(html).toContain(n*2+' проверок, минимум '+n*4+' ч');
  expect(html).toContain('ровно '+price*1.25+' зм за штуку');
 }
 expect(get('Жемчужина стоимостью от 100 зм').gemCutting).toBeUndefined();
});

test('Дорогая тканевая основа не подменяется дешёвым примером',async()=>{
 const {KibblesBaseReferences}=await import('../src/components/KibblesBaseReferences');
 const {tailoringReference}=await import('../src/encyclopedia/kibblesBaseFormulas');
 const priced=records.filter(r=>r.section==='materials'&&r.source==='kibbles-ru'&&tailoringReference(r.id,r.name));
 expect(priced).toHaveLength(5);
 for(const entry of priced){
  expect(entry.baseFormulas).toBeUndefined();
  expect(tailoringReference('different',entry.name)).toBeUndefined();
  const html=renderToStaticMarkup(createElement(MemoryRouter,{},createElement(KibblesBaseReferences,{entry,records})));
  expect(html).toContain('не подходит по цене');
  expect(html).toContain(entry.name.startsWith('Плащ')?'4 см':'2 см');
  expect(html).not.toContain('Как изготовить ·');
  expect(html).toContain('Согласуйте применимость');
 }
});

test('Кузнечные образцы не заменяют дорогие и модифицированные основы',async()=>{
 const {marketSource}=await import('../src/encyclopedia/kibblesAcquisition');
 const {default:recipes}=await import('../src/publicData/kibbles.json');
 const matched=new Set<string>();
 for(const part of recipes.flatMap(r=>r.ingredients)){
  const s=marketSource(part.materialId,part.name);
  if(s?.book!=='Кибблз'||s.page!==47)continue;
  matched.add(part.materialId);
  expect(s.sufficient).toBe(part.name==='Латы стоимостью от 1 500 зм');
  expect(marketSource(part.materialId,part.name+' +1')).toBeUndefined();
  if(part.name.startsWith('Подков')){
   expect(part.quantity).toBe(4);
   expect(s.price).toBe('5 зм');
   expect(s.note).toContain('по 10 зм каждая');
  }
  if(part.name.includes('дварфийское'))expect(s.note).toContain('не даёт модификатор');
  if(part.name.startsWith('Шлем'))expect(s.note).toContain('4 проверки СЛ 12');
 }
 expect(matched.size).toBe(11);
});
