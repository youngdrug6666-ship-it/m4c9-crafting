import {test,expect} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime} from '../src/privateRuntime/tables';
import {kMeals,kPlan,kUses,kOutcome} from '../src/player/kibblesMeals';
globalThis.indexedDB=new IDBFactory();
installPublicRuntime();
const {records}=await (await import('../src/player/catalog')).loadUnifiedCatalog();
const {materialLine}=await import('../src/player/finder');
const material=(id:string)=>records.find(r=>r.section==='materials'&&r.id===id&&r.source==='kibbles-ru')!;
const line=(id:string,n=1)=>materialLine(material(id),n)!;
const dish=(id:string)=>kMeals.find(d=>d.id===id)!;
test('20 блюд, 13 пиршеств, 5 перекусов и 2 рациона. Двусторонние связи и проверка остатков',()=>{
 expect(new Set(kMeals.map(d=>d.id)).size).toBe(20);
 expect([0,5,10].map(q=>kMeals.filter(d=>d.output===q).length)).toEqual([13,5,2]);
 for(const d of kMeals){
  const used=new Set<string>();
  const lines=d.parts.map(p=>{
   for(const id of p.ids){
    expect(material(id),id).toBeTruthy();
    expect(kUses(material(id))).toContain(d);
    expect(used.has(id)).toBe(false);used.add(id);
   }
   return line(p.ids[0],p.qty);
  });
  const before=structuredClone(lines);
  expect(kPlan(d,lines).missing,d.name).toBe(0);
  expect(kPlan(d,lines.slice(1)).missing).toBe(d.parts[0].qty);
  expect(lines).toEqual(before);
 }
});
test('Сверка расхождений Кибблза и цифрового списка',()=>{
 expect(dish('element')).toMatchObject({checks:2,dc:18,hours:4});
 expect(dish('super')).toMatchObject({checks:1,dc:18,hours:2});
 expect(dish('legend').dc).toBe(20);
 expect(dish('bread').checks).toBe(3);
 expect(dish('morph')).toMatchObject({checks:2,hours:2});
 expect(dish('heroes')).toMatchObject({grade:3,price:1500});
});
test('Опциональный сахар, более редкое мясо, изоляция запасов',()=>{
 const d=dish('sticks'),stock=d.parts.map(p=>line(p.ids[0],p.qty));
 expect(kPlan(d,stock)).toMatchObject({missing:0,dc:15});
 expect(kPlan(d,stock,true)).toMatchObject({missing:1,dc:16});
 expect(kPlan(d,[...stock,line('kibbles-common-supplies')],true).missing).toBe(0);
 expect(kPlan(dish('jerky'),[line('kibbles-legendary-meat')]).slots[0].missing).toBe(0);
 expect(kPlan(dish('jerky'),[line('kibbles-common-meat')]).slots[0].missing).toBe(1);
 const ordinary=line('kibbles-common-supplies',2);
 for(const changed of [{unit:'шт.'},{sourceBookId:'heliana-en-v2'},{quantity:NaN},{ruleSetId:'hamund'}]){
  expect(kPlan(dish('iron'),[{...ordinary,...changed}]).missing).toBe(2);
 }
});
test('Различные исходы по двум правилам книги',()=>{
 expect(kOutcome([14,15],15,2,'majority')).toContain('Провал');
 expect(kOutcome([14,15],15,2,'progress')).toContain('следующая');
 expect(kOutcome([15,14,15],15,3,'majority')).toBe('Блюдо готово');
 expect(kOutcome([1,1,15,1,15],15,2,'progress')).toBe('Блюдо готово');
 expect(kOutcome([1,1,1],15,2,'progress')).toContain('Провал');
});
