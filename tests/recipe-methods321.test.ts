import {test, expect} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryRouter} from 'react-router-dom';
import {installPublicRuntime} from '../src/privateRuntime/tables';
import type {PlayerRecord} from '../src/player/catalog';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';

globalThis.indexedDB=new IDBFactory();
installPublicRuntime();
const {loadUnifiedCatalog}=await import('../src/player/catalog');
const {records,errors}=await loadUnifiedCatalog();
const {availableHamundRecipes}=await import('../src/publicData/library');
const {createCampaign,emptyWorkspace}=await import('../src/features/engine');
const {adjustManualStock}=await import('../src/features/manualStock');
const {parseWorkspace}=await import('../src/storage/workspace');
const {evaluateHamundCraft,confirmHamundCraft}=await import('../src/rulesets/hamundCraftInventory');
const {reviewedStockPart}=await import('../src/rulesets/hamundStockCraft');
const {default:Comparison}=await import('../src/components/RecipeComparison');
const {default:Reference}=await import('../src/components/RecipeReference');
const {
  collapseRecipeMethods,recipeMethodLabel,recipeMethodCount,recipeCardTitle,relatedRecipeMethods,
  recipeComparisonParts,recipeComparisonReason,recipeComparisonTerms,recipeBlockReason,
}=await import('../src/player/recipeDistinctions');

const recipes=records.filter(row=>row.section==='recipes');
const render=(record:PlayerRecord,comparison=false)=>renderToStaticMarkup(createElement(MemoryRouter,{},
  comparison ? createElement(Comparison,{record,records}) : createElement(Reference,{record,records})));
const groups=new Map<string,PlayerRecord[]>();
for (const row of recipes) {
  const key=JSON.stringify([row.source,row.name,row.rarity]);
  groups.set(key,[...(groups.get(key)??[]),row]);
}
const homonyms=[...groups.values()].filter(rows=>rows.length>1);
const blocked=recipes.filter(row=>row.blocked);
const noRecipe=records.filter(row=>row.section==='items'&&!row.related?.some(id=>recipes.some(recipe=>recipe.id===id)));
const stock=await availableHamundRecipes();

test('49 групп. У каждого варианта собственная ссылка, квалификация, время, стоимость и состав',()=>{
  expect(errors).toEqual([]);
  expect(homonyms).toHaveLength(49);
  expect(homonyms.flat()).toHaveLength(306);
  for (const group of homonyms){
    const cards=collapseRecipeMethods(group);
    expect(new Set(cards.map(recipeCardTitle)).size,group[0].name).toBe(cards.length);
    expect(cards.reduce((n,row)=>n+recipeMethodCount(row),0),group[0].name).toBe(group.length);
    expect(new Set(group.map(recipeMethodLabel)).size,group[0].name).toBe(group.length);
    for(const row of group){
      expect(relatedRecipeMethods(row,records).map(x=>x.id).sort(),row.id).toEqual(group.map(x=>x.id).sort());
      expect(row.blocked).toBe(false);
      expect(row.displayName,row.id).toContain(recipeMethodLabel(row));
      expect(recipeComparisonParts(row)).not.toMatch(/не уточнён|hamund-/);
      expect(recipeComparisonTerms(row)).toMatch(/раб\. нед\..+зм/);
      expect(recipeComparisonTerms(row)).toMatch(/инструменты|ячейка/);
      expect(render(row)).toContain(row.action!.replaceAll('&','&amp;'));
      expect(Array.from(new URL(row.action!,'https://example.test/').searchParams.values())).toContain(row.id);
    }
  }
});

test('Амулет Тайн сохраняет выбор гиносфинкса после фильтрации, сравнение даёт обратную ссылку',()=>{
  const [andro,gyno]=homonyms.find(rows=>rows[0].name==='Амулет Тайн')!;
  expect(collapseRecipeMethods([gyno,andro])).toEqual([gyno]);
  expect(collapseRecipeMethods([andro])).toEqual([andro]);
  expect(recipeCardTitle(gyno)).toBe('Амулет Тайн');
  expect(gyno.ingredients![0].id).toBe('hamund-v1-gynosphinx-heart');
  const html=render(gyno,true);
  expect(html).toContain('Гиносфинкс · выбран');
  expect(html).toContain('/recipes?entry='+andro.id);
  expect(html).toContain('Сердце Сфинкса');
  expect(html).toContain('Артефактор');
  expect(html).toContain('25 раб. нед.');
  expect(html).toContain('20000 зм');
  expect(collapseRecipeMethods([andro,{...gyno,blocked:true}])).toHaveLength(2);
  expect(collapseRecipeMethods([andro,{...gyno,source:'hamund-v2-ru'}])).toHaveLength(2);
});

test('Учитываются свойства результата, а не только название, редкость или вид донора',()=>{
  for (const [name,n] of [
    ['Доспех +1',4],['Палочка из Стебля',10],['Драконий Болт',5],['Драконий Камень',10],
    ['Плащ Драконьего Полета',5],['Голем Компаньон',1],['Камнережущее Оружие',2],
    ['Зелье отличного лечения',1],['Зелье большого лечения',1],
  ] as const) {
    const group=homonyms.find(rows=>rows[0].name===name)!;
    expect(collapseRecipeMethods(group),name).toHaveLength(n);
  }
  expect(collapseRecipeMethods(recipes)).toHaveLength(recipes.length-homonyms.flat().length+
    homonyms.flatMap(rows=>collapseRecipeMethods(rows)).length);
});

test('Оставшиеся 33 блокировки и пять предметов имеют объяснение без автоматического изготовления',()=>{
  expect(blocked).toHaveLength(33);
  for(const record of blocked){
    const html=render(record);
    expect(recipeBlockReason(record).length).toBeGreaterThan(35);
    expect(html,record.id).not.toContain('Перейти к изготовлению');
    expect(html,record.id).not.toContain('Компоненты этого способа пока не представлены');
    if(record.source==='hamund-v2-ru')expect(record.facts).toEqual([{label:'Профессия',value:'Чудотворец'}]);
  }
  expect(noRecipe).toHaveLength(5);
  for(const item of noRecipe){
    expect(item.action).toBeUndefined();
    expect(item.note).toMatch(/мастер/iu);
    expect(item.facts?.map(f=>f.label)).toEqual(['Компонент по книге','Профессия']);
    expect(records.some(x=>x.section==='materials'&&item.related?.includes(x.id))).toBe(true);
  }
});

test.each([
  ['troll-amulet','troll-heart',10,2000],['night-hag-dreamcatcher','night-hag-hair',2,200],
  ['nightmare-skull','night-hag-skull',10,2000],['deception-skull','green-hag-skull',2,200],
  ['horror-skull','sea-hag-skull',10,2000],
] as const)('Подтверждённый запас, расход и защита от подмены — %s',(suffix,part,workweeks,costGp)=>{
  const recipe=stock.find(r=>r.id==='hamund-v1-craft-'+suffix+'-held')!;
  expect(recipe.status).toBe('available');
  expect(recipe.ingredients).toHaveLength(1);
  const component=recipe.ingredients[0];
  expect(component.materialId).toBe('hamund-v1-'+part);
  expect(component.quantity).toBe(1);
  const review=reviewedStockPart(recipe.id)!;
  const material=records.find(r=>r.section==='materials'&&r.id===component.materialId)!;
  expect(material).toMatchObject({name:component.name,source:recipe.bookId,unit:component.unit,related:[review.donor.id]});
  const row=recipes.find(r=>r.id===recipe.id)!;
  expect(row.blocked).toBe(false);
  expect(render(row)).toContain('Перейти к изготовлению');
  const now='2026-10-10T00:00:00.000Z';
  const empty=createCampaign(emptyWorkspace(),'campaign','Тест');
  const attempt={artisan:{skillProficiencies:['arcana','religion'],hasSpellSlot:true,deityOrPatronFollower:true},
    workshopConfirmed:true,specialConditionsConfirmed:true,completedWorkweeks:workweeks,expensesPaidConfirmed:true};
  const line={materialId:component.materialId,materialName:component.name,quantity:1,unit:component.unit,
    ruleSetId:'hamund-v1',sourceBookId:recipe.bookId};
  const state=adjustManualStock(empty,'campaign',line,'stock',now);
  expect(evaluateHamundCraft(recipe,empty,'campaign',attempt).status).toBe('blocked');
  expect(evaluateHamundCraft(recipe,state,'campaign',{...attempt,specialConditionsConfirmed:false}).status).toBe('blocked');
  expect(evaluateHamundCraft(recipe,state,'campaign',{...attempt,artisan:{}}).status).toBe('blocked');
  const run=(from=state,req=recipe)=>confirmHamundCraft(from,'campaign','craft',req,attempt,undefined,now);
  for (const invalid of [{unit:'мешок'},{sourceBookId:'hamund-v2-ru'},{materialId:'hamund-v1-hag-skull'}]){
    expect(()=>run(adjustManualStock(empty,'campaign',{...line,...invalid},'stock',now))).toThrow();
  }
  expect(()=>run({...state,selectedCampaignId:'other'})).toThrow();
  expect(()=>run(state,{...recipe,ingredients:[{...component,quantity:0.5}]})).toThrow();
  expect(()=>run(state,{...recipe,ingredients:[{...component,sourcePdfPage:1}]})).toThrow();
  const next=run();
  expect(state.campaigns[0].entries[0].quantity).toBe(1);
  expect(next.campaigns[0].entries[0].quantity).toBe(0);
  expect(next.campaigns[0].history[0]).toMatchObject({craftedResult:{recipeId:recipe.id,itemId:recipe.itemId},
    craftingDetails:{workweeks,costGp},changes:[{materialId:component.materialId,quantity:-1}]});
  expect(run(next)).toBe(next);
  expect(parseWorkspace(JSON.stringify(next)).campaigns[0].history[0].subjectId).toBe(recipe.id);
});

if(process.env.M4C9_RECIPE_AUDIT_DIR) {
  const rows=homonyms.map(group=>group.map(row=>({id:row.id,name:row.name,source:row.source,rarity:row.rarity,
    card:recipeCardTitle(row),variant:recipeMethodLabel(row),ingredients:recipeComparisonParts(row),
    reason:recipeComparisonReason(row),terms:recipeComparisonTerms(row),action:row.action})));
  const status=recipes.filter(row=>row.blocked||reviewedStockPart(row.id)).map(row=>({
    id:row.id,name:row.name,source:row.source,blocked:row.blocked,reason:row.blocked?recipeBlockReason(row):row.note,
    facts:row.facts,ingredients:recipeComparisonParts(row),references:row.referenceVariants?.[0]?.references,
  }));
  writeFileSync(join(process.env.M4C9_RECIPE_AUDIT_DIR,'methods321.json'),JSON.stringify({rows,status,noRecipe}));
}
