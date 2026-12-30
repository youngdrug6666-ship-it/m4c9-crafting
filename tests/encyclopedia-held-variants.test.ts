import {test,expect} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryRouter} from 'react-router-dom';
import {installPublicRuntime} from '../src/privateRuntime/tables';

test('Том I — справочный состав виден без кампании, расход заблокирован',async()=>{
 globalThis.indexedDB=new IDBFactory();
 installPublicRuntime();
 const {loadPlayerCatalog}=await import('../src/player/catalog');
 const {default:RecipeReference}=await import('../src/components/RecipeReference');
 const {records,errors}=await loadPlayerCatalog();
 expect(errors).toEqual([]);
 const rows=records.filter(r=>r.section==='recipes'&&r.source==='hamund-v1-ru'&&r.referenceVariants?.length);
 expect(rows).toHaveLength(23);
 for(const record of rows){
  expect(record.blocked).toBe(true);
  expect(record.ingredients).toEqual([]);
  const html=renderToStaticMarkup(createElement(MemoryRouter,{},createElement(RecipeReference,{record,records})));
  expect(html).not.toContain('Перейти к изготовлению');
  expect(html).not.toContain('Компоненты этого способа пока не представлены');
  expect(html).not.toContain('PDF');
  expect(html).toContain(record.referenceVariants![0].ingredients[0].name);
  for(const v of record.referenceVariants!){
   expect(v.status).toBe('blocked');
   expect(v.blockedReason).toBeTruthy();
   expect(v.references[0].bookId).toBe('hamund-v1-ru');
   for(const ingredient of v.ingredients){
    expect(ingredient.name).toBeTruthy();
    if(ingredient.id)expect(records.find(r=>r.section==='materials'&&r.id===ingredient.id)?.source).toBe(record.source);
   }
  }
 }
 const variants=(key:string)=>rows.find(r=>r.id==='hamund-v1-craft-'+key)!.referenceVariants!;
 expect(variants('dragon-fury-held')).toHaveLength(4);
 expect(variants('negative-energy-crystal-held')[0].rarity).toBe('very-rare');
 expect(records.find(row=>row.id==='hamund-v1-craft-troll-amulet-held')).toMatchObject({blocked:false,rarity:'rare'});
 expect(variants('angel-robe-held')[0].ingredients[0].quantity).toBeUndefined();
 expect(variants('sahuagin-held')[0].ingredients.map(i=>i.quantity)).toEqual([1,undefined,undefined,undefined]);
 expect(variants('dracolich-censer-held')[0].ingredients[0].name).toBe('Дым демилича');
 expect(variants('titanic-ship')[0].facts).toEqual([{label:'Профессия',value:'Артефактор'}]);
});

test('Heliana — надбавка доспехов, слоновьи бивни и шестерни не открывают изготовление',async()=>{
 globalThis.indexedDB=new IDBFactory();
 installPublicRuntime();
 const {loadPlayerCatalog}=await import('../src/player/catalog');
 const {records}=await loadPlayerCatalog();
 const held=records.filter(r=>r.section==='recipes'&&r.source==='heliana-en-v2'&&!r.ingredients?.length);
 expect(held).toHaveLength(4);
 for(const r of held){
  const v=r.referenceVariants![0];
  expect(v.status).toBe('blocked');
  expect(r.blocked).toBe(true);
  expect(v.ingredients[0].quantity).toBeUndefined();
  expect(records.some(m=>m.section==='materials'&&m.id===v.ingredients[0].id&&m.source===r.source)).toBe(true);
  expect(v.blockedReason).not.toContain('PDF');
  expect(v.conditions.length).toBeGreaterThan(0);
 }
 const get=(id:string)=>held.find(r=>r.id===id)!.referenceVariants![0];
 expect(get('adamantine-armor').facts[0]).toEqual({label:'Надбавка к цене базового доспеха',value:'500 зм'});
 expect(get('mithral-armor').facts[0].value).toBe('400 зм');
 expect(get('dimensional-doorknob').ingredients[0].id).toBe('heliana:construct:gears');
 expect(get('figurine-of-wondrous-power-marble-elephant').ingredients[0].id).toBe('heliana:beast:tusk');
});
