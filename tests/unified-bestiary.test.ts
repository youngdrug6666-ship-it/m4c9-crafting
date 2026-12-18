import {test,expect} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime} from '../src/privateRuntime/tables';
import species from '../src/encyclopedia/trackerSpecies.json';

test('Сохраняются старые ссылки, UUID трекера, отдельные разновидности и все пять каталогов',async()=>{
 globalThis.indexedDB=new IDBFactory();
 installPublicRuntime();
 const {loadUnifiedCatalog,loadPlayerCatalog}=await import('../src/player/catalog');
 const old=await loadPlayerCatalog();
 const {records,errors}=await loadUnifiedCatalog();
 expect(errors).toEqual([]);
 const creatures=records.filter(r=>r.section==='monsters');
 const index=new Map(creatures.map(r=>[r.id,r]));
 expect(index.size).toBe(creatures.length);
 expect(index.size).toBe(3577);
 expect(old.records.filter(r=>r.section==='monsters')).toHaveLength(569);
 const other=records.filter(r=>r.section!=='monsters');
 const previous=old.records.filter(r=>r.section!=='monsters');
 expect(other.length).toBe(previous.length);
 const before=new Map(previous.map(r=>[r.section+":"+r.id,r]));
 expect(other.filter(r=>JSON.stringify(r)!==JSON.stringify(before.get(r.section+":"+r.id))).map(r=>r.id).slice(0,10)).toEqual([]);
 for(const r of old.records.filter(r=>r.section==='monsters')){
  expect(index.get(r.id)).toMatchObject({name:r.name,source:r.source});
  expect(index.get(r.id)?.action).toEqual(r.action);
 }
 const uids=creatures.flatMap(r=>r.tracker?.uids??[]);
 expect(uids.length).toBe(3396+119);
 expect(new Set(uids).size).toBe(uids.length);
 for(const row of species)expect(index.get(row.match??row.id)?.tracker?.uids).toEqual(row.uids);
 expect(index.get('hamund-v1-zombie')?.tracker).toBeDefined();
 expect(creatures.filter(r=>r.name==='Зомби')).toHaveLength(1);
 expect(creatures.filter(r=>r.name==='Дерро').length).toBeGreaterThan(1);
 expect(creatures.every(r=>r.source!=='tracker'||!r.action)).toBe(true);
},30000);
test('Все профили проверены по таблицам, подтверждения ведут к собственному донору',async()=>{
 globalThis.indexedDB=new IDBFactory();
 installPublicRuntime();
 const {loadUnifiedCatalog}=await import('../src/player/catalog');
 const {profiles,anatomyStatus}=await import('../src/encyclopedia/anatomyStatus');
 const {harvestType}=await import('../src/encyclopedia/anatomy');
 const {records}=await loadUnifiedCatalog();
 const monsters=records.filter(r=>r.section==='monsters');
 const materials=new Map(records.filter(r=>r.section==='materials').map(r=>[r.id,r]));
 const errors:string[]=[];
 expect(Object.keys(profiles).length).toBe(monsters.length);
 for(const m of monsters){
  const p=profiles[m.id];
  if(!p||p.type!==harvestType(m.creatureType)){errors.push(m.id);continue}
  for(const key of Object.keys(p.parts)){
   const part=materials.get('heliana:'+p.type+':'+key);
   if(!part){errors.push(m.id+key);continue}
   const info=anatomyStatus(m,part);
   if(!info?.reason||info.evidence&&!materials.get(info.evidence)?.related?.includes(m.id))errors.push(m.id+key);
  }
 }
 expect(errors.slice(0,10)).toEqual([]);
 const wolf=profiles['tracker-0GnA6FBdPjnfgNqc'];
 expect(wolf.parts.egg[0]).toBe('excluded');
 expect(wolf.parts.pelt[0]).toBe('plausible');
 expect(wolf.parts.chitin[0]).toBe('excluded');
 expect(profiles['hamund-v1-skeleton'].parts['undying-heart'][0]).toBe('excluded');
 expect(profiles['hamund-v1-specter'].parts.bone[0]).toBe('excluded');
 expect(profiles['hamund-v1-ankheg'].parts.chitin[0]).toBe('confirmed');
},30000);
test('Быстрый расчёт Хелианы и запись дают одинаковую добычу, повтор исключён',async()=>{
 globalThis.indexedDB=new IDBFactory();
 installPublicRuntime();
 const {emptyWorkspace,createCampaign}=await import('../src/features/engine');
 const {availableHelianaHarvestText}=await import('../src/publicData/library');
 const {parseHelianaTypeHarvest}=await import('../src/private/helianaHarvestCatalog');
 const {confirmHelianaTypeHarvest}=await import('../src/rulesets/helianaHarvestInventory');
 const rows=parseHelianaTypeHarvest((await availableHelianaHarvestText())!);
 const attempt:Parameters<typeof confirmHelianaTypeHarvest>[3]={creatureName:'Анхег',creatureType:'monstrosity',size:'large',challenge:2,orderedMaterialIds:['heliana:monstrosity:chitin','heliana:monstrosity:eye'],assessment:10,carving:10,helpers:[],secondsAfterDeath:60,interrupted:false,diedOnHomePlane:true,diedInMagicCircle:false};
 const now='2026-01-01T00:00:00Z';
 const initial=createCampaign(emptyWorkspace(),'test','Тест');
 const saved=confirmHelianaTypeHarvest(initial,'test','body',attempt,rows,now);
 expect(saved.campaigns[0].entries.map(r=>r.materialId)).toEqual([attempt.orderedMaterialIds[0]]);
 expect(confirmHelianaTypeHarvest(saved,'test','body',attempt,rows,now)).toBe(saved);
 expect(confirmHelianaTypeHarvest(initial,'test','late',{...attempt,secondsAfterDeath:61},rows,now).campaigns[0].entries).toEqual([]);
 expect(initial.campaigns[0].history).toHaveLength(0);
});
