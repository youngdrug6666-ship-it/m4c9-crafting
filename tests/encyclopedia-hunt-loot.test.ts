import {beforeAll,expect,test} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryRouter} from 'react-router-dom';
import {installPublicRuntime} from '../src/privateRuntime/tables';
import type {PlayerRecord} from '../src/player/catalog';
import HuntLootReference from '../src/components/HuntLootReference';

let records:PlayerRecord[];
let huntLoot:typeof import('../src/encyclopedia/huntLoot').huntLoot;
beforeAll(async()=>{
 globalThis.indexedDB=new IDBFactory();
 installPublicRuntime();
 const {loadPlayerCatalog}=await import('../src/player/catalog');
 const result=await loadPlayerCatalog();
 expect(result.errors).toEqual([]);
 records=result.records;
 huntLoot=(await import('../src/encyclopedia/huntLoot')).huntLoot;
},30000);
function find(id:string){return huntLoot(records.find(m=>m.section==='monsters'&&m.id===id)!)!;}
test('Все охоты показывают взаимные ссылки, реальную СЛ и пределы вместо пустых колонок',()=>{
 const monsters=records.filter(x=>x.source==='heliana-en-v2'&&x.section==='monsters');
 expect(monsters).toHaveLength(30);
 const ids=new Set<string>();
 for(const monster of monsters){
  const loot=huntLoot(monster)!;
  const html=renderToStaticMarkup(createElement(MemoryRouter,{},createElement(HuntLootReference,{loot,records})));
  expect(html).not.toMatch(/Карточка недоступна|Не подтвержден|Цена по книге|Вес по книге/);
  const related=records.filter(m=>m.section==='materials'&&m.related?.includes(monster.id));
  expect(loot.parts.map(p=>p.id).sort()).toEqual(related.map(p=>p.id).sort());
  for(const p of loot.parts){
   ids.add(p.id);
   expect(html).toContain(encodeURIComponent(p.id));
   expect(html).toContain('+'+p.dc);
   expect(html).toContain(p.limit===null?'Не указан':p.limit+' шт.');
  }
  for(const p of loot.essences)expect(html).toContain(encodeURIComponent(p.id));
 }
 expect(ids.size).toBe(53);
});
test('Мембраны зависят от формы, а отделённый глаз не повышает СЛ',()=>{
 expect(['hexa','dodeca','icosa'].map(v=>find('polyhedrooze:'+v).parts.find(p=>p.id.endsWith(':membrane'))?.limit)).toEqual([6,12,20]);
 const young=find('broodmother:5');
 expect(young.parts.find(p=>p.id.endsWith(':detached-eye'))).toMatchObject({dc:0,limit:1});
 expect(young.parts.find(p=>p.id.endsWith(':eye'))).toMatchObject({dc:5,limit:3});
 expect(young.essences).toEqual([]);
 expect(young.warning).toContain('6 и 8');
 expect(find('broodmother:17').essences.map(p=>p.id)).toEqual(['heliana:essence:potent','heliana:essence:mythic']);
});

test('Материал возвращает именно к выбранной форме охоты, чужой донор игнорируется',async()=>{
 const {huntMaterialAction}=await import('../src/encyclopedia/huntLoot');
 const membrane=records.find(r=>r.id==='heliana:polyhedrooze:membrane')!;
 expect(huntMaterialAction(membrane,records.find(r=>r.id==='polyhedrooze:icosa'))).toContain('helianaVariant=icosa&helianaPart=membrane');
 expect(huntMaterialAction(membrane,records.find(r=>r.id==='broodmother:17'))).toBeUndefined();
 for(const donor of records.filter(r=>r.source==='heliana-en-v2'&&r.section==='monsters')){
  const h=huntLoot(donor)!;
  for(const p of [...h.parts,...h.essences]){
   const card=records.find(r=>r.id===p.id&&r.section==='materials')!;
   const action=huntMaterialAction(card,donor)!;
   expect(action).toContain(donor.action!);
   const query=new URLSearchParams(action.split('?')[1]);
   if(h.essences.includes(p)){
    expect(query.get('helianaEssence')).toBe(p.id.split(':')[2]);
    expect(query.has('helianaPart')).toBe(false);
   }else{
    expect(query.get('helianaPart')).toBe(p.id.split(':')[2]);
    expect(new URLSearchParams(card.action!.split('?')[1]).get('helianaPart')).toBe(p.id.split(':')[2]);
   }
  }
 }
});
