import {beforeAll,it,expect} from 'vitest';
import {installPublicRuntime} from '../src/privateRuntime/tables';
import type {PlayerRecord} from '../src/player/catalog';
beforeAll(()=>installPublicRuntime());
it('groups only explicit same-book families and preserves original records and deep links',async()=>{
 const {groupEquivalentItems}=await import('../src/player/itemMatches');
 const records:PlayerRecord[]=[
  {id:'clay',section:'items',name:'Компаньон',source:'hamund-v1-ru',familyId:'manual-companion',action:'/workshop?recipe=clay'},
  {id:'iron',section:'items',name:'Компаньон',source:'hamund-v1-ru',familyId:'manual-companion',action:'/workshop?recipe=iron'},
  {id:'foreign',section:'items',name:'Компаньон',source:'kibbles-ru',familyId:'manual-companion'},
  {id:'similar',section:'items',name:'Компаньон',source:'hamund-v1-ru'},
 ];
 const before=structuredClone(records);const {groups,representativeById}=groupEquivalentItems(records);
 expect(groups.get('clay')).toEqual([records[0],records[1]]);
 expect(groups.get('clay')![1]).toBe(records[1]);
 expect(representativeById.get('iron')).toBe('clay');
 expect(representativeById.has('foreign')).toBe(false);expect(representativeById.has('similar')).toBe(false);
 expect(records).toEqual(before);
});
