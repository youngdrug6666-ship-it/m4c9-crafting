import {it,expect} from 'vitest';
import {itemDescriptions} from '../src/encyclopedia/descriptions';
import {sourceFinding,translatedEffect,translationFinding,omissionPage} from '../src/encyclopedia/itemLimitations';

it('keeps translation uncertainties separate from original omissions and shows the relevant effect once',()=>{
 const entries=itemDescriptions.filter(row=>translationFinding(row.itemId));
 expect(entries.length).toBeGreaterThan(0);
 for(const row of entries){
   expect(sourceFinding(row.itemId)).toBeUndefined();
   const notes=[...new Set([row.summary,...row.effects])].map(text=>translatedEffect(row.itemId,text)).filter(Boolean);
   expect(notes,row.itemId).toHaveLength(1);
   expect(notes[0]?.text).toBeTruthy();
   expect(notes[0]?.text).not.toMatch(/приложени[еям]/i);
 }
});

it('retains the original source for each verified omission and all eight staff spell references',()=>{
 for(const row of itemDescriptions.filter(x=>omissionPage(x.itemId))){
   expect(row.references.some(ref=>ref.pdfPage===omissionPage(row.itemId)&&
     ref.bookId===(row.itemId==='broodslinger'?'heliana-en-v2':'hamund-v3-en')),row.itemId).toBe(true);
 }
 const staff=itemDescriptions.find(row=>row.itemId==='hamund-v3-item-demonic-tongue-staff');
 expect(staff?.spells).toHaveLength(8);
 expect(staff?.spells?.map(spell=>spell.name)).toEqual(expect.arrayContaining(['Заточение','Превращение']));
});

it('separates the abbreviated table from the unspecified combined bonus',()=>{
 for(const [id,page,finding] of [
  ['kibbles-psionics-4c373be98b4d',64,'table-only'],
  ['kibbles-enchanting-0ac0939fc5ed',78,'target-interpretation']
 ] as const){
  const item=itemDescriptions.find(row=>row.itemId===id)!;
  expect(item.references).toContainEqual(expect.objectContaining({bookId:'kibbles-en-free',pdfPage:page}));
  expect(sourceFinding(id)).toBe(finding);
  expect(translationFinding(id)).toBeUndefined();
 }
});

it('не смешивает пробелы русского текста с пропусками английского оригинала',()=>{
 for(const [suffix,issue] of [['horror-skull-held','translation-omission'],['mystery-lenses','translation-ambiguity']] as const){
  const id='hamund-v1-item-'+suffix;
  expect(translationFinding(id)).toBe(issue);
  expect(omissionPage(id)).toBeUndefined();
  expect(itemDescriptions.find(x=>x.itemId===id)?.verificationStatus).toBe('partial');
 }
});
