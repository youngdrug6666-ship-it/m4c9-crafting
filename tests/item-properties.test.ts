import {it,expect} from 'vitest';
import {itemProperties} from '../src/player/itemProperties';
it('keeps the four healing variants distinct and does not invent properties for other potions',()=>{
 for(const [id,dice] of [['potion-of-healing','2d4 + 2'],['potion-of-healing-greater','4d4 + 4'],['potion-of-healing-superior','8d4 + 8'],['potion-of-healing-supreme','10d4 + 20']]) {
  expect(itemProperties(id)?.effects.join(' ')).toContain(dice);
  expect(itemProperties(id)?.attunement).toBe(false);
 }
 expect(itemProperties('potion-of-climbing')).toBeUndefined();
});
it('shows source-specific defensive and elemental conditions without changing crafting rules',()=>{
 expect(itemProperties('bracers-of-defense')?.effects.join(' ')).toContain('+2');
 const elemental=itemProperties('hamund-v3-item-elemental-bracers');
 expect(elemental?.source).toContain('Hamund III');expect(elemental?.attunement).toBe(true);
 expect(elemental?.effects.join(' ')).toContain('не удваивается');
 expect(itemProperties('oathbow')?.effects.join(' ')).toContain('3d6');
});
