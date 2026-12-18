import {test,expect} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {installPublicRuntime} from '../src/privateRuntime/tables';
import {findCreatureMetadata} from '../src/encyclopedia/creatures';

test('Бестиарий отличает шаблоны, базовый ПО Воло и варианты охоты',async()=>{
 globalThis.indexedDB=new IDBFactory();
 installPublicRuntime();
 const {loadPlayerCatalog}=await import('../src/player/catalog');
 const {records,errors}=await loadPlayerCatalog();
 expect(errors).toEqual([]);
 const monsters=records.filter(r=>r.section==='monsters');
 const get=(id:string)=>monsters.find(x=>x.id===id)!;
 const v2=monsters.filter(r=>r.source==='hamund-v2-ru');
 expect(v2).toHaveLength(96);
 for(const row of v2){
   expect(findCreatureMetadata(row.id)?.references.some(ref=>ref.bookId==='vgm-2016'&&ref.printedPage)).toBe(true);
   expect(row.size&&row.creatureType&&row.challenge&&row.aliases).toBeTruthy();
 }
 expect(get('hamund-v2-morkoth')).toMatchObject({challenge:'11',note:expect.stringContaining('логове ПО 12')});
 expect(get('hamund-v2-bheur-hag')).toMatchObject({challenge:'7',note:expect.stringContaining('ковена ПО 9')});
 expect(get('hamund-v2-cranium-rat-swarm')).toMatchObject({challenge:'5',size:'medium'});
 expect(get('hamund-v2-cranium-rat').size).toBe('tiny');
 const variable=monsters.filter(x=>x.creatureContext);
 expect(variable).toHaveLength(15);
 for(const row of variable)expect(row.challenge).toBeUndefined();
 expect(get('hamund-v1-half-red-dragon').size).toBeUndefined();
 expect(get('hamund-v1-mephit').creatureContext?.challengeLabel).toContain('1/4');
 expect(get('broodmother:5')).toMatchObject({size:'large',challenge:'6',note:expect.stringContaining('ПО 8')});
 expect(get('broodmother:17').note).toContain('22');
 expect(get('koboldzilla:20')).toMatchObject({size:'gargantuan',creatureType:'construct',challenge:'27'});
});
