import {beforeAll,it,expect} from 'vitest';
import {installPublicRuntime} from '../src/privateRuntime/tables';
beforeAll(()=>installPublicRuntime());
it('finds the existing dishes and confirmed rules without routing reference users into tools',async()=>{
 const {searchReferenceEntries}=await import('../src/encyclopedia/referenceSearch');
 for(const query of ['Keyebob','Шашлычок из глаз']){
  const found=searchReferenceEntries(query);
  expect(found.some(row=>row.group==='dishes'&&row.url==='/cooking?dish=keyebob')).toBe(true);
  expect(found.every(row=>!row.url.startsWith('/kitchen'))).toBe(true);
 }
 expect(searchReferenceEntries('оценка').some(row=>row.group==='rules'&&row.url==='/rules?source=hamund-v1-ru')).toBe(true);
 expect(searchReferenceEntries('')).toEqual([]);
});
it('uses the existing 2014 spell terminology in reference effects without changing numeric conditions',async()=>{
 const {referenceEffectText}=await import('../src/encyclopedia/referenceText');
 expect(referenceEffectText('Detect Magic, радиус 180 фт.')).toBe('Обнаружение магии, радиус 180 фт.');
 expect(referenceEffectText('Feather Fall · PDF 151')).toBe('Падение пёрышком');
 expect(referenceEffectText('Unknown Homebrew Spell, СЛ 17')).toContain('СЛ 17');
});
