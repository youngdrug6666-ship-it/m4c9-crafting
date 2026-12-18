import type {PlayerRecord} from '../src/player/catalog';
import {beforeAll,expect,test} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime} from '../src/privateRuntime/tables';

let records:PlayerRecord[];
beforeAll(async()=>{
 globalThis.indexedDB=new IDBFactory();
 installPublicRuntime();
 const {loadPlayerCatalog}=await import('../src/player/catalog');
 const result=await loadPlayerCatalog();
 expect(result.errors).toEqual([]);
 records=result.records;
},30000);
test('Три тома подтверждают анатомию, тип без органа не даёт подтверждения',async()=>{
 const {anatomyEvidence,anatomicalComponents,harvestType}=await import('../src/encyclopedia/anatomy');
 const monsters=records.filter(r=>r.section==='monsters');
 expect(monsters.filter(m=>m.creatureType&&!harvestType(m.creatureType))).toEqual([]);
 const chitin=records.find(r=>r.id==='heliana:monstrosity:chitin')!;
 const proof=anatomyEvidence(chitin,monsters,records);
 expect([...proof.keys()].sort()).toEqual(['hamund-v1-ankheg','hamund-v2-tlincalli','hamund-v3-kruthik-hive-lord']);
 expect(proof.has('hamund-v1-mezzoloth')).toBe(false);
 expect(anatomyEvidence(chitin,monsters,[]).size).toBe(0);
 expect(anatomyEvidence(chitin,monsters,records.filter(x=>x.source!=='hamund-v2-ru')).size).toBe(2);
 expect(anatomyEvidence({...chitin,source:'kibbles-ru'},monsters,records).size).toBe(0);
 const components=records.filter(r=>r.source==='heliana-en-v2'&&r.section==='materials'&&r.creatureType);
 const forward=new Set<string>(),reverse=new Set<string>();
 const lootRows=records.filter(r=>r.section==='materials'&&r.harvest);
 const donorTypes=new Map(monsters.map(m=>[m,harvestType(m.creatureType)]));
 for(const part of components){
  for(const [id,origin] of anatomyEvidence(part,monsters.filter(m=>donorTypes.get(m)===part.creatureType),lootRows)){
   forward.add(id+'|'+part.id);
   if(part.id.endsWith(':pouch-of-claws'))expect(origin.name).toMatch(/^Коготь /);
   if(part.id.endsWith(':pouch-of-scales'))expect(origin.name).toMatch(/^Чешу/);
  }
 }
 for(const donor of monsters){
  const loot=lootRows.filter(r=>r.related?.includes(donor.id));
  for(const part of anatomicalComponents(donor,loot,components))reverse.add(donor.id+'|'+part.id);
 }
 expect(forward.size).toBeGreaterThanOrEqual(557);
 expect(reverse).toEqual(forward);
 expect(forward.has('hamund-v1-treant|heliana:plant:bark')).toBe(true);
 expect(forward.has('hamund-v1-chuul|heliana:aberration:pouch-of-claws')).toBe(false);
 for(const row of proof.values())expect(row.name).toMatch(/^Хитин /);
});
