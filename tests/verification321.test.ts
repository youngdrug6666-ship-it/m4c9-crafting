import {test,expect} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime} from '../src/privateRuntime/tables';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
globalThis.indexedDB=new IDBFactory();
installPublicRuntime();
const {loadUnifiedCatalog}=await import('../src/player/catalog');
const {records,errors}=await loadUnifiedCatalog();
const dir=process.env.M4C9_AUDIT_DIR;
test('Загрузка реального каталога без импорта',()=>{
 expect(errors).toEqual([]);
 if(dir)writeFileSync(join(dir,'records.json'),JSON.stringify(records.map(r=>({...r,displayName:r.displayName}))));
 expect(records.length).toBeGreaterThan(8000);
});

import {createCatalogSearch,rankText,knownSpell,spellReason} from '../src/encyclopedia/search';
import {playerText} from '../src/player/text';
import type {PlayerRecord} from '../src/player/catalog';
const {findItemDescription}=await import('../src/encyclopedia/descriptions');
const {findMaterialProperties}=await import('../src/encyclopedia/materials');
const {rankBookIngredients}=await import('../src/player/recipeReadiness');
const {recipeTool}=await import('../src/player/trades');
const {huntLoot}=await import('../src/encyclopedia/huntLoot');
const {creatureHarvestOptions}=await import('../src/player/creatureHarvestOptions');
const {lootRow}=await import('../src/player/lootText');
const {kMeals,kUses}=await import('../src/player/kibblesMeals');
const {dishesFor}=await import('../src/player/mealFinder');
const {helianaDishes}=await import('../src/rulesets/helianaCooking');
const {groupEquivalentItems}=await import('../src/player/itemMatches');
const {practiceWorkspace}=await import('../src/storage/WorkspaceProvider');
const search=createCatalogSearch(records);
const index=(section:string)=>new Map(records.filter(r=>r.section===section).map(r=>[r.id,r]));
const items=index('items'), recipes=index('recipes'), materials=index('materials'), monsters=index('monsters');
const save=(name:string,data:unknown)=>{if(dir)writeFileSync(join(dir,name+'.json'),JSON.stringify(data,null,1))};
test('Порядок совпадений, точные альтернативы и все регрессионные запросы',()=>{
 const qs=['Зомби','Zombie','Зелье лечения','Зелье большого лечения','Амулет Тайн','Кааргаз','Слабая эссенция','Глаз аболета','Хитин','Туманный шаг','Длинный меч','Бурый медведь','Potion of Healing','Аболте','зелья лечения','Невидимость','Invisibility'];
 const hits=qs.map(q=>{const a=search(q,{related:false,descriptions:false});return {q,first:a[0]?.record.name,spell:knownSpell(q)?.name,count:a.length,
  related:a.filter(x=>x.record.section==='items'&&spellReason(x.record,q)).map(x=>x.record.id),
  top:['items','recipes','monsters','materials'].map(s=>a.find(x=>x.record.section===s)?.record.name)}});
 save('queries',hits);
 for(const {q,first,spell} of hits)expect(first||spell,q).toBeTruthy();
 expect(hits.slice(0,2).map(h=>h.first)).toEqual(['Зомби','Зомби']);
 for(const i of [2,3,4])expect(hits[i].top[1]).toBe(qs[i]);
 expect(hits[5].count).toBe(1);
 expect(hits[9].spell).toBe('Туманный шаг');
 expect(hits[15].related.length).toBeGreaterThan(0);
 expect(hits[16].related).toEqual(expect.arrayContaining(hits[15].related));
 const ranks=[rankText('ёлка','ЕЛКА'),rankText('Ёлка','сосна','елка'),rankText('елка','Ёлка · яркая'),rankText('елка','Ёлка красная'),rankText('елка','Зелёная ёлка'),rankText('елка','белка'),rankText('елка','елак'),rankText('елка','дерево','','ёлка')];
 expect(ranks.every((v,i)=>Number.isFinite(v)&&(!i||v>ranks[i-1]))).toBe(true);
 expect(rankText('Чёрный, жемчуг','черный-жемчуг')).toBe(0);
});
test('Разделка, справочные варианты, игровое наличие и инвентарь проверены изнутри',()=>{
 const issues:string[]=[],warnings:string[]=[],catalog:Record<string,unknown>[]=[];
 const check=(v:unknown,why:string)=>{if(!v)issues.push(why)};
 const methods=new Map(rankBookIngredients(records,{id:'audit',name:'Аудит',history:[],entries:[]},true).all.map(r=>[r.recipe.id,r]));
 const ids=new Set(records.map(r=>r.id));
 const sourceCounts=new Map<string,number>();
 const stock=practiceWorkspace(true);
 expect(rankBookIngredients(records,stock.campaigns[0],true).ready.map(row=>row.recipe.id)).toContain('potion-of-healing');
 expect(practiceWorkspace(false).campaigns[0].entries).toEqual([]);
 const add=(what:string)=>sourceCounts.set(what,1+(sourceCounts.get(what)??0));
 const outputs=new Map<string,string[]>(),uses=new Map<string,Set<string>>(),loot=new Map<string,Set<string>>();
 function link(graph:Map<string,Set<string>>,key:string,value:string){const a=graph.get(key)??new Set<string>();a.add(value);graph.set(key,a)}
 const {representativeById}=groupEquivalentItems(records);
 for(const r of items.values())for(const id of r.related??[])if(recipes.has(id))outputs.set(id,[...(outputs.get(id)??[]),r.id]);
 for(const m of materials.values())for(const id of m.related??[])if(monsters.has(id))link(loot,id,m.id);
 for(const m of monsters.values()){
  const h=huntLoot(m);
  if(h)for(const p of [...h.parts,...h.essences]){
   check(materials.get(p.id)?.source===m.source,m.id+' / добыча '+p.id);
   check(p.dc>=0&&(p.limit===null||p.limit>0),p.id+' предел или СЛ');link(loot,m.id,p.id);
  }
 }
 const bad=/\b(very-rare|requires-attunement|common|uncommon|rare|legendary|artifact|undefined|NaN|null|materialId|sourceBookId|recipeId)\b|\[object Object\]|(?:hamund-v[123]-|heliana:|tracker-[A-Z])|PDF\s*\d/u;
 const scan=(r:PlayerRecord,text?:string)=>{
  if(!text)return;
  add('strings');
  const label=playerText(text);
  if(bad.test(label)||label.includes('запись без названия'))warnings.push(r.section+' '+r.id+' '+label.slice(0,190));
 };
 for(const r of records){
  check(!!r.name.trim()&&!!r.id&&!!r.source,r.id+' неполная запись');
  for(const id of r.related??[])check(ids.has(id),r.id+' / ссылка '+id);
  for(const text of [r.name,r.displayName,r.note,...(r.facts??[]).flatMap(f=>[f.label,f.value]),...(r.enchantmentMethods??[])])scan(r,text);
  const a={id:r.id,source:r.source,section:r.section,name:r.name};
  if(r.section==='recipes'){
   const action=new URL(r.action!,'https://local.invalid');
   check(action.pathname==='/workshop'&&[...action.searchParams.values()].includes(r.id),r.id+' / мастерская');
   check(outputs.has(r.id),r.id+' / нет результата');
   check(methods.has(r.id)!==!!r.blocked,r.id+' / расчёт состава');
   const variants=r.referenceVariants?.filter(v=>v.status==='supported')??[];
   const valid=new Set(variants.map(v=>v.id));
   for(const v of r.referenceVariants??[]){scan(r,v.label);for(const f of v.facts??[])scan(r,f.value)}
   for(const v of r.enchantmentStock?.variants??[]){
    const match=variants.find(w=>w.id===v.referenceId);
    check(valid.has(v.referenceId),r.id+' / нет разновидности '+v.referenceId);
    check(match?.ingredients.length===v.ingredients.length&&v.ingredients.every(p=>match.ingredients.some(i=>i.id===p.id&&i.quantity===p.quantity)),r.id+' / состав '+v.referenceId);
   }
   const sets=variants.length?variants.map(v=>v.ingredients):[r.ingredients??[]];
   for(const parts of sets){
    if(!r.blocked)check(parts.length&&new Set(parts.map(p=>p.id)).size===parts.length,r.id+' / повтор ингредиента');
    for(const p of parts){
     const m=materials.get(p.id??'');check(m?.source===r.source,r.id+' / компонент '+p.id);
     if(!r.blocked)check(Number.isFinite(p.quantity)&&p.quantity!>0&&p.unit&&m?.unit===p.unit,r.id+' / объём '+p.id);
     if(m)link(uses,m.id,r.id);
     add('ingredientLinks');
    }
   }
   const requirements=r.facts?.filter(f=>/Инструмент|Профессия|Проверка/.test(f.label)).map(f=>f.value);
   catalog.push({...a,targets:outputs.get(r.id),action:r.action,requirements,tool:recipeTool(r),automatic:methods.has(r.id),variants:valid.size,sets:sets.length});
  }else if(r.section==='items'){
   const d=findItemDescription(r.id,r.aliases,r.related);
   check(!!d?.summary?.trim(),r.id+' / описание');
   scan(r,d?.summary);for(const e of d?.effects??[])scan(r,e);
   const spells=d?.spells??[];
   for(const s of spells){scan(r,s.effect);check(!!spellReason(r,s.name),r.id+' / заклинание '+s.name);add('spellLinks')}
   catalog.push({...a,representative:representativeById.get(r.id)??r.id,methods:r.related?.filter(id=>recipes.has(id)),description:d?.itemId,spells:spells.map(s=>s.name)});
  }else if(r.section==='monsters'){
   const o=creatureHarvestOptions(r);
   const channels=[o.fixedSource&&'hamund',o.type&&o.size&&o.generic&&'heliana',huntLoot(r)&&'hunt',(o.kibblesTable||o.basic)&&'kibbles'].filter(Boolean);
   for(const c of channels)add('channel.'+c);
   if(!channels.length)add('referenceOnlyMonsters');
   catalog.push({...a,channels,direct:[...loot.get(r.id)??[]],type:o.type,size:o.size,essence:o.essence?.tier});
  }
 }
 for(const m of materials.values()){
  const props=findMaterialProperties(m.id);
  const h=m.harvest;
  if(h){
   check(m.related?.some(id=>loot.get(id)?.has(m.id)),m.id+' / нет донора');
   check((h.dc==null||Number.isFinite(h.dc)&&h.dc>=0)&&(h.quantity==null||Number.isFinite(h.quantity)&&h.quantity>0),m.id+' / добыча');
  }
  check(!!m.unit?.trim(),m.id+' / единица');
  scan(m,props?.summary);for(const s of props?.independentUses??[])scan(m,s);
  scan(m,lootRow(m,{materialId:m.id,materialName:m.name,quantity:1,unit:m.unit!},m.name).copied);
  const meals=[...dishesFor(m),...kUses(m)].map(d=>d.name);
  const paths=[h&&'harvest',props?.summary&&'properties',m.componentGuide&&'guide',m.marketSource&&'market',m.magicSource&&'magic',m.action&&'action',m.creatureType&&'anatomy',m.note&&'note',m.facts?.length&&'facts',m.baseFormulas?.length&&'base'].filter(Boolean);
  if(!paths.length)add('materialsReview');
  catalog.push({id:m.id,name:m.name,source:m.source,section:m.section,methods:[...uses.get(m.id)??[]],donors:m.related?.filter(id=>monsters.has(id)),meals,paths});
 }
 for(const d of kMeals){
  check(!!d.effect&&d.parts.every(p=>p.qty>0&&p.ids.length&&p.ids.every(id=>materials.get(id)?.source==='kibbles-ru'&&kUses(materials.get(id)!).includes(d))),d.name+' / блюдо Кибблза');
 }
 for(const d of helianaDishes)check(d.slots.length&&d.slots.every((slot,i)=>[...materials.values()].some(m=>(d.boss&&i===0?m.id===d.boss:m.cookingIngredient===slot)&&dishesFor(m).includes(d))),d.name+' / блюдо Хелианы');
 const counts={records:records.length,items:items.size,materials:materials.size,recipes:recipes.size,monsters:monsters.size,methods:methods.size,outputs:outputs.size,meals:kMeals.length+helianaDishes.length,reverse:[...uses.values()].reduce((s,v)=>s+v.size,0),...Object.fromEntries(sourceCounts)};
 save('cardAudit',{counts,issues,warnings,catalog});
 expect(issues.slice(0,20)).toEqual([]);
 expect(warnings.slice(0,8)).toEqual([]);
 expect(catalog.length).toBe(records.length);
 expect(records.length).toBe(items.size+monsters.size+recipes.size+materials.size);
});
test('Фильтр раздела сохраняет порядок полного поиска, английские псевдонимы и связь со свойствами',()=>{
 const flags={related:false,descriptions:false};
 for(const [section,q] of [['items','зелье лечения'],['recipes','Зелье большого лечения'],['monsters','Zombie'],['materials','Глаз Аболета'],['items','Invisibility']]){
  const expected=search(q,flags).filter(x=>x.record.section===section).map(x=>x.record.id);
  expect(expected.length).toBeGreaterThan(0);
  expect(search(q,{...flags,section}).map(x=>x.record.id)).toEqual(expected);
 }
});
test('История, подсказки и копирование добычи не меняют исходные значения',async()=>{
 const {playerProps}=await import('../src/player/text');
 const original={title:'Реликвия · very-rare · requires-attunement · PDF 25',children:'rare'};
 expect(playerProps('span',original)).toMatchObject({title:'Реликвия · Очень редкий · требует настройки',children:'Редкий'});
 expect(original.children).toBe('rare');
 expect(playerText('Potion of Greater Healing')).toBe('Potion of Greater Healing');
 expect(playerText('Зачарование · uncommon · PDF 129')).toBe('Зачарование · Необычный');
 const sample=materials.get('heliana:essence:frail')!;
 expect(lootRow(sample,{materialId:sample.id,materialName:sample.name,quantity:1,unit:'шт.'},'Хелиана · PDF 32').copied).not.toMatch(/PDF|uncommon|heliana:/);
});
