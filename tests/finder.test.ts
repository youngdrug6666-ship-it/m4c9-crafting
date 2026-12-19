import {test,expect} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime} from '../src/privateRuntime/tables';
globalThis.indexedDB=new IDBFactory();
installPublicRuntime();
const {parseLine,quantityOf,materialIndex,materialLine,finderIndex,combineStock}=await import('../src/player/finder');
const {loadPlayerCatalog}=await import('../src/player/catalog');
const {records,errors}=await loadPlayerCatalog();
const lookup=materialIndex(records);
test('Список с разными форматами количества и дробями',()=>{
 for(const raw of ['2 хитина','хитина ×2','хитина: 2 шт.','2x хитина'])expect(parseLine(raw)).toMatchObject({name:'хитина',amount:'2'});
 expect(quantityOf(parseLine('⅓ раковины').amount)).toBe(1/3);
 expect(quantityOf('1/0')).toBeUndefined();
 expect(quantityOf('0')).toBeUndefined();
});
test('Поиск и подбор по всем источникам',()=>{
 expect(errors).toEqual([]);
 const materials=records.filter(x=>x.section==='materials');
 const stock=materials.flatMap(m=>materialLine(m,100)??[]);
 const all=finderIndex(records)(stock);
 const recipes=records.filter(x=>x.section==='recipes');
 expect(stock.length).toBe(materials.length);
 expect(all.filter(x=>!x.recipe.blocked).length).toBe(recipes.filter(r=>!r.blocked).length);
 expect(new Set(all.filter(x=>x.row).map(x=>x.recipe.source)).size).toBe(5);
 expect(all.some(x=>x.recipe.blocked&&x.row)).toBe(false);
 for(const m of materials.slice(0,50))expect(lookup(m.name).some(x=>x.exact&&x.row.id===m.id)).toBe(true);
 const first=stock[0];
 expect(combineStock([first,first,{...first,unit:'иная'}]).map(l=>l.quantity)).toEqual([200,100]);
 expect(first.quantity).toBe(100);
});

test('Межкнижная подсказка не меняет строгий запас',async()=>{
 const {substitutionIndex}=await import('../src/player/finderCompatibility');
 const stock=records.filter(m=>m.section==='materials').flatMap(m=>materialLine(m,1)??[]);
 const options=substitutionIndex(records)(stock);
 console.log('Связи и кандидаты',options.length,options.filter(x=>!x.reason).length);
 expect(options.length).toBeGreaterThan(0);
 expect(options.every(x=>x.original.source.startsWith('hamund-')&&x.target.source==='heliana-en-v2')).toBe(true);
 expect(stock.every(x=>x.quantity===1)).toBe(true);
});
