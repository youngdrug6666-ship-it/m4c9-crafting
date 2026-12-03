import {beforeEach,beforeAll,it,expect} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime} from '../src/privateRuntime/tables';
import data from '../src/publicData/fiveSystems.json';
beforeAll(()=>installPublicRuntime());
beforeEach(()=>{globalThis.indexedDB=new IDBFactory();});
it('loads exact five-system counts without importing or seeding personal stores',async()=>{
 const {loadPlayerCatalog}=await import('../src/player/catalog');
 const {records,errors}=await loadPlayerCatalog();expect(errors).toEqual([]);
 const expected:Record<string,number[]>={'hamund-v1-ru':[483,290,924,483],'hamund-v2-ru':[276,96,224,276],'hamund-v3-ru':[160,139,363,226],'heliana-en-v2':[420,30,267,420],'kibbles-ru':[210,0,327,210]};
 for(const [source,counts] of Object.entries(expected))expect(['items','monsters','materials','recipes'].map(section=>records.filter(r=>r.source===source&&r.section===section).length)).toEqual(counts);
 expect(new Set(records.map(r=>r.section+':'+r.id)).size).toBe(records.length);
 const {captureSession}=await import('../src/private/sessionBackup');const saved=await captureSession();
 expect(saved.workspace.campaigns).toEqual([]);expect(saved.harvest).toBeUndefined();expect(saved.harvestV2).toBeUndefined();expect(saved.harvestV3).toBeUndefined();expect(saved.hamundCraftV3).toBeUndefined();expect(saved.helianaRecipes).toBeUndefined();
});
it('keeps personal overlays, repeated imports and unrelated campaigns intact',async()=>{
 const {availableV2Catalog}=await import('../src/publicData/library');const {importV2Catalog,parseV2Catalog,loadV2Catalog}=await import('../src/private/hamundV2Catalog');
 const base=parseV2Catalog(JSON.stringify(data.harvestV2));const personal=structuredClone(base);personal.records[0].sourceNotes=['Заметка мастера'];
 await importV2Catalog(personal);await importV2Catalog(personal);
 expect((await availableV2Catalog()).records).toHaveLength(base.records.length);expect((await availableV2Catalog()).records[0].sourceNotes).toEqual(['Заметка мастера']);
 expect(await loadV2Catalog()).toEqual(personal);
 const {loadWorkspace}=await import('../src/storage/workspace');expect((await loadWorkspace()).campaigns).toEqual([]);
});
it('retains explicit source holds even if an old personal row predates a hold',async()=>{
 const {overlay}=await import('../src/publicData/library');const held={id:'same',blockedReason:'Требуется уточнение источника'};
 expect(overlay([held],[{id:'same'}],r=>r.id)[0]).toMatchObject(held);
});
it('contains no campaign, OCR or source-book prose payload',()=>{
 expect(Object.keys(data)).not.toEqual(expect.arrayContaining(['workspace','books','digital']));
 const text=JSON.stringify(data);expect(text).not.toContain('"sourceOriginal"');expect(text).not.toContain('"craftReferenceOriginal"');expect(text).not.toContain('"previousSignature"');
});
