import {expect, test} from 'vitest';
import {findItemDescription} from '../src/encyclopedia/descriptions';
import {hasCompleteDescription} from '../src/encyclopedia/types';
import {findBaseWeaponProfiles} from '../src/encyclopedia/baseWeapon';

test('Варианты приложения Хелианы сохраняют исходную страницу и профили',()=>{
 const pages: Record<string,number> = {
  flooze:444,'bonze-s-bokken-wind-ripper':448,'sunwing-bow':453,'headbanger-lute':455,
  'mawling-maul':456,haemstrike:459,'painblinder-mycaxe':468,'hammer-time':478,
  'time-splitter':480,'claws-of-corruption':481,'tails-end':485,'pneuma-blade':492,
  'jaw-breakers':493,terrorasque:494
 };
 for(const [id,pdfPage] of Object.entries(pages)){
  const card=findItemDescription('', '',[id])!;
  expect(card.itemId).toBe(id);
  expect(card.references[0]).toMatchObject({bookId:'heliana-en-v2',edition:'v2.01',pdfPage});
  expect(hasCompleteDescription(card)).toBe(true);
  if(id==='claws-of-corruption'){
   expect(card.references.map(r=>r.pdfPage)).toEqual([481,110,122,123]);
   expect(card.effects.join(' ')).toContain('1к6 рубящего');
  }else{
   const profiles=findBaseWeaponProfiles(card.baseWeaponProfileIds);
   expect(profiles.length).toBeGreaterThan(0);
   expect(profiles.map(p=>p.id)).toEqual(card.baseWeaponProfileIds);
  }
 }
});
test('Настройка пары по желанию и отдельные условия редких вариантов',()=>{
 const pair=findItemDescription('jaw-breakers')!;
 expect(pair.attunement).toMatchObject({status:'confirmed',value:{required:false,restrictions:expect.stringContaining('один магический предмет')}});
 expect(pair.effects.join(' ')).toContain('25 футов');
 expect(findBaseWeaponProfiles(pair.baseWeaponProfileIds).every(p=>p.category.endsWith('-melee'))).toBe(true);
 expect(findItemDescription('time-splitter')!.effects.join(' ')).toContain('без концентрации');
 expect(findItemDescription('terrorasque')!.references[1].pdfPage).toBe(495);
 expect(findItemDescription('pneuma-blade')!.effects.join(' ')).toContain('двух восьмёрках');
});
