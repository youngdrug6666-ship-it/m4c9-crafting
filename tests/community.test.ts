import {it,expect,beforeAll} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime,hasPrivateLibrary,hasRuleData,stagePrivateImport} from '../src/privateRuntime/tables';
beforeAll(()=>installPublicRuntime());
it('starts with a real public crafting catalog rather than demo records',async()=>{
 const {loadPlayerCatalog}=await import('../src/player/catalog');globalThis.indexedDB=new IDBFactory();
 const {records,errors}=await loadPlayerCatalog();expect(errors).toEqual([]);
 expect(records.filter(r=>r.section==='recipes')).toHaveLength(1615);
 expect(records.filter(r=>r.section==='materials')).toHaveLength(2209);
 expect(records.find(r=>r.section==='materials'&&r.id==='heliana:raw:mithral-ore')?.action).toBe('/workshop?activity=processing&helianaResource=mithral');
 expect(records.filter(r=>r.section==='monsters')).toHaveLength(555);
 const ankheg = records.find(row => row.section === 'monsters' && row.id === 'hamund-v1-ankheg');
 expect(ankheg).toMatchObject({aliases:'ankheg', source:'hamund-v1-ru', referenceUrl:expect.stringContaining('ankheg/')});
 expect(records.some(r=>r.id.startsWith('demo-'))).toBe(false);expect(hasPrivateLibrary()).toBe(false);expect(hasRuleData()).toBe(true);
 const ids=new Set(records.filter(r=>r.section==='materials').map(r=>r.id));
 expect(records.flatMap(r=>r.ingredients??[]).every(i=>ids.has(i.id))).toBe(true);
});
it('keeps public defaults out of personal storage and preserves repeat import',async()=>{
 const {listPersonalRecipes,listAvailableRecipes,importRecipeBatch}=await import('../src/private/recipeBatch');
 const {publicRecipes}=await import('../src/publicData/catalog');globalThis.indexedDB=new IDBFactory();
 expect(await listPersonalRecipes()).toEqual([]);expect(await listAvailableRecipes()).toHaveLength(210);
 const changed={...publicRecipes[0],sourceNote:'Personal provenance'};
 await importRecipeBatch({version:1,kind:'verified-recipe-batch',recipes:[changed]});
 await importRecipeBatch({version:1,kind:'verified-recipe-batch',recipes:[changed]});
 expect(await listPersonalRecipes()).toEqual([changed]);expect((await listAvailableRecipes())[0].sourceNote).toBe('Personal provenance');
});
it('rejects invalid full-library staging without changing campaigns',async()=>{
 globalThis.indexedDB=new IDBFactory();await expect(stagePrivateImport(JSON.stringify({version:1,kind:'m4c9-session-backup'}))).rejects.toThrow();
 const {loadWorkspace}=await import('../src/storage/workspace');expect((await loadWorkspace()).campaigns).toEqual([]);
});
it('records GM-defined loot once, preserves campaigns and keeps systems separate',async()=>{
 const {gmLoot}=await import('../src/components/GmHarvest');
 const {publicCreatures}=await import('../src/publicData/catalog');
 const {createCampaign,emptyWorkspace,applyHarvest}=await import('../src/features/engine');
 const result=gmLoot(publicCreatures[0].id,'Трофей мастера',2,'шт.',true,15,14);
 const material={id:result.lines[0].materialId,name:{ru:'Трофей мастера'},source:{bookId:'user-created'},origin:'user-created' as const,category:'Трофей',harvestEntryIds:[],recipeIds:[]};
 const state=createCampaign(createCampaign(emptyWorkspace(),'a','A'),'b','B');
 const next=applyHarvest(state,'a','encounter',result,{materials:[material]},'now');
 expect(next.campaigns[0].entries[0].quantity).toBe(2);expect(next.campaigns[0].entries[0].ruleSetId).toBe('gm-decision');
 expect(next.campaigns[1]).toEqual(state.campaigns[1]);
 const {parseWorkspace}=await import('../src/storage/workspace');expect(parseWorkspace(JSON.stringify(next))).toEqual(next);
 expect(applyHarvest(next,'a','encounter',result,{materials:[material]},'later')).toBe(next);
});
it('does not invent a check, turn missing quantities into usable zeroes or credit a failed roll',async()=>{
 const {gmLoot}=await import('../src/components/GmHarvest');const {publicCreatures}=await import('../src/publicData/catalog');const id=publicCreatures[0].id;
 expect(gmLoot(id,'Трофей',1,'шт.',true,5,15).lines).toEqual([]);
 expect(gmLoot(id,'Трофей',1,'шт.',true).outcome).toBe('success');
 expect(()=>gmLoot(id,'Трофей',0,'шт.',true)).toThrow();
 expect(()=>gmLoot(id,'Трофей',1,'шт.',true,10)).toThrow();
 expect(()=>gmLoot(id,'Трофей',1,'шт.',false)).toThrow();
});
