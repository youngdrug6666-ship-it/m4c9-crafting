import {it,expect} from 'vitest';
import {installPublicRuntime} from '../src/privateRuntime/tables';
import {findItemDescription} from '../src/encyclopedia/descriptions';

it('keeps variant names distinct without repeating the family name',async()=>{
 installPublicRuntime();
 const {helianaDisplayName,linkedRecipeDisplayName}=await import('../src/data/dndsu2014');
 const name=helianaDisplayName({id:'figurine-of-wondrous-power-obsidian-steed',name:'Figurine of Wondrous Power: Obsidian Steed'});
 expect(name).toBe('Статуэтка чудесной силы — обсидиановый скакун');
 expect(linkedRecipeDisplayName('kibbles-enchanting-a70cd85df667','Статуэтка Чудесной Силы (Обсидиановый скакун)')).toBe(name);
 expect(helianaDisplayName({id:'1st-level-spell-scroll',name:'1st-level Spell Scroll'})).toBe('Свиток заклинания — 1-й уровень');
 expect(helianaDisplayName({id:'unknown',name:'Custom',localizedName:'Особый'})).toBe('Особый');
});
it('keeps generic recipes separate from each specific item',()=>{
 for(const [suffix,count] of [['4317e9d05aa9',4],['796733750de0',4],['4f6612c17687',10]] as const){
  const root=findItemDescription('kibbles-enchanting-'+suffix);
  expect(new Set(root?.variantIds).size).toBe(count);
  for(const id of root!.variantIds!) expect(findItemDescription(id)?.itemId).toBe(id);
 }
 expect(findItemDescription('kibbles-enchanting-ac12cdaf4c8c')?.englishName).toBe('Crystal Ball of Telepathy');
 expect(findItemDescription('kibbles-enchanting-91bc12f88220')?.englishName).toBe('Crystal Ball of Mind Reading');
});
