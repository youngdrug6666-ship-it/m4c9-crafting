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
 expect(recipeTime(k)).toEqual({original:4,total:3.2,unit:'ч'});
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
