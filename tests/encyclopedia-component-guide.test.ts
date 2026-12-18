import {test,expect} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime} from '../src/privateRuntime/tables';
import data from '../src/publicData/fiveSystems.json';

test('Heliana — совместные пометки опасности и кулинарии сохраняются для старых библиотек',async()=>{
 globalThis.indexedDB=new IDBFactory();
 installPublicRuntime();
 const {parseHelianaTypeHarvest}=await import('../src/private/helianaHarvestCatalog');
 const {helianaHarvestConsequences}=await import('../src/rulesets/helianaHarvestHazards');
 const {helianaEdibleKind}=await import('../src/rulesets/helianaCooking');
 const raw=JSON.stringify(data.helianaTypeHarvest);
 const rows=parseHelianaTypeHarvest(raw);
 expect(parseHelianaTypeHarvest(raw.replaceAll('vE+','E+'))).toEqual(rows);
 const both=rows.filter(r=>r.volatile&&helianaEdibleKind(r));
 expect(both.map(r=>r.materialId).sort()).toEqual(['heliana:giant:heart','heliana:plant:pouch-of-pollen','heliana:plant:pouch-of-spores','heliana:undead:undying-heart']);
 for(const [started,harvested,count] of [[true,false,4],[false,false,0],[true,true,0]] as const){
  expect(helianaHarvestConsequences(both.map(r=>({...r,started,harvested})),undefined,false).volatileCandidates).toHaveLength(count);
 }
 const {loadPlayerCatalog}=await import('../src/player/catalog');
 const {records,errors}=await loadPlayerCatalog();
 expect(errors).toEqual([]);
 const byId=new Map(records.map(r=>[r.id,r]));
 for(const row of rows){
  const guide=byId.get(row.materialId)?.componentGuide;
  expect(guide?.summary,row.materialId).toContain(String(row.componentDc));
  expect(guide?.summary).not.toContain('undefined');
  expect(Boolean(guide?.hazard),row.materialId).toBe(row.volatile);
 }
});

test('Справочник Heliana — все материалы, местность, пределы охот и риски',async()=>{
 globalThis.indexedDB=new IDBFactory();
 installPublicRuntime();
 const {loadPlayerCatalog}=await import('../src/player/catalog');
 const {records,errors}=await loadPlayerCatalog();
 expect(errors).toEqual([]);
 const materials=records.filter(x=>x.source==='heliana-en-v2'&&x.section==='materials');
 expect(materials).toHaveLength(300);
 for(const m of materials){
   expect(m.componentGuide?.summary,m.id).toBeTruthy();
   expect(JSON.stringify(m.componentGuide),m.id).not.toMatch(/undefined|NaN/);
 }
 const resources=materials.filter(m=>m.componentGuide?.terrain);
 expect(resources).toHaveLength(28);
 for(const r of resources)expect(r.componentGuide?.terrain).toHaveLength(11);
 const guide=(id:string)=>materials.find(m=>m.id==='heliana:'+id)?.componentGuide;
 expect(guide('polyhedrooze:membrane')?.summary).toContain('граней');
 expect(guide('broodmother:detached-eye')?.summary).toContain('СЛ 0');
 expect(guide('broodmother:eye')?.hazard).toContain('Телосложения');
 expect(guide('koboldzilla:lifespark')?.hazard).toBeTruthy();
});

test('Кибблз — базовая добыча соответствует таблице, особое мясо заменяет обычное',async()=>{
 const {basicYieldGuide}=await import('../src/encyclopedia/kibblesBasicGuide');
 const {basicMaterials,kibblesMeatGrades}=await import('../src/rulesets/kibblesBasic');
 for(const item of [...Object.values(basicMaterials),...kibblesMeatGrades]){
  expect(basicYieldGuide(item.id)?.summary).toMatch(/СЛ [0-9]+, [0-9]+/);
 }
 expect(basicYieldGuide(basicMaterials.scraps.id)?.summary).toContain('Маленький — СЛ 12, 1к4');
 expect(basicYieldGuide('kibbles-rare-meat')?.summary).toContain('ПО от 10');
 expect(basicYieldGuide('kibbles-rare-meat')?.summary).toContain('заменить до половины');
 expect(basicYieldGuide('kibbles-glass-vial')).toBeUndefined();
});
