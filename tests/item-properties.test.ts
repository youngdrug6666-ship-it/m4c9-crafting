import {it,expect} from 'vitest';
import {itemProperties} from '../src/player/itemProperties';
it('keeps the four healing variants distinct and does not invent properties for other potions',()=>{
 for(const [id,dice] of [['potion-of-healing','2d4 + 2'],['potion-of-healing-greater','4d4 + 4'],['potion-of-healing-superior','8d4 + 8'],['potion-of-healing-supreme','10d4 + 20']]) {
  expect(itemProperties(id)?.effects.join(' ')).toContain(dice);
  expect(itemProperties(id)?.attunement).toBe(false);
 }
 expect(itemProperties('potion-of-climbing')?.effects.join(' ')).toContain('скорость лазания равна скорости ходьбы');
 expect(itemProperties('potion-of-climbing')?.effects.join(' ')).not.toContain('восстанавливает');
 expect(itemProperties('unverified-potion-of-climbing-copy')).toBeUndefined();
});
it('shows source-specific defensive and elemental conditions without changing crafting rules',()=>{
 expect(itemProperties('bracers-of-defense')?.effects.join(' ')).toContain('+2');
 const elemental=itemProperties('hamund-v3-item-elemental-bracers');
 expect(elemental?.source).toContain('Hamund III');expect(elemental?.attunement).toBe(true);
 expect(elemental?.effects.join(' ')).toContain('не удваивается');
 expect(itemProperties('oathbow')?.effects.join(' ')).toContain('3d6');
});

it('preserves partial review status in the shared card projection',()=>{
 expect(itemProperties('hamund-v1-craft-rage')?.incomplete).toBe(true);
 expect(itemProperties('hamund-v1-craft-storm-call')?.incomplete).toBe(false);
});

it('keeps known powers visible when a source field is missing instead of treating unknown as false',()=>{
 const bow=itemProperties('reference-hamund-v2-shadow-hunter-bow')!;
 expect(bow.effects.join(' ')).toContain('+1');expect(bow.attunement).toBeUndefined();expect(bow.incomplete).toBe(true);
});
it('uses original Hamund III attunement and preserves the Spirit Hunter limits',()=>{
 const spirit=itemProperties('hamund-v3-craft-spirit-hunter-amulet')!;
 expect(spirit.attunement).toBe(true);
 expect(spirit.effects.join(' ')).toContain('1d10');
 expect(spirit.effects.join(' ')).toContain('до следующего рассвета');
 const mind=itemProperties('hamund-v3-item-expanded-consciousness-amulet')!;
 expect(mind.attunement).toBe(true);
 expect(mind.effects.join(' ')).toContain('2d8');
 expect(mind.effects.join(' ')).toContain('максимальное');
});
it('keeps Hamund III rest limits distinct and does not award a whole hull for one plate',()=>{
 const tiamat=itemProperties('hamund-v3-craft-blessing-of-tiamat-red')!;
 expect(tiamat.effects.join(' ')).toContain('короткого отдыха');
 expect(tiamat.effects.join(' ')).toContain('2d8');
 const raven=itemProperties('hamund-v3-craft-raven-queen-blessing-shadow-dancer')!;
 expect(raven.effects.join(' ')).toContain('1d12');
 expect(raven.effects.join(' ')).toContain('короткого или продолжительного');
 const hull=itemProperties('hamund-v3-item-astral-hull-plating')!;
 expect(hull.effects.join(' ')).toContain('две чешуйки на каждые 10 футов');
 const blessing=itemProperties('hamund-v3-item-blessing-of-diirinka');
 expect(blessing?.incomplete).toBe(false);
 expect(blessing?.effects.at(-1)).toContain('20');
 expect(itemProperties('hamund-v3-item-antimagic-crystal')?.effects.join(' ')).toContain('150 футов');
});
it('keeps Hamund III consumption requirements separate from crafting and original recovery rules',()=>{
 const gestalt=itemProperties('hamund-v3-craft-gestalt-adult-oblex')!;
 expect(gestalt.effects.join(' ')).toContain('при употреблении');
 expect(gestalt.effects.join(' ')).toContain('6 часов');
 const geryon=itemProperties('hamund-v3-item-geryons-malice')!;
 expect(geryon.effects.join(' ')).toContain('короткого или продолжительного');
 const quiver=itemProperties('hamund-v3-item-thundering-quiver')!;
 expect(quiver.effects.join(' ')).toContain('все остальные существа');
 expect(quiver.effects.join(' ')).toContain('СЛ 20');
});
it('retains the English original alongside the translated source for corrected Hamund III properties',async()=>{
 const {findItemDescription}=await import('../src/encyclopedia/descriptions');
 const d=findItemDescription('hamund-v3-item-spirit-hunter-amulet')!;
 expect(d.references).toContainEqual({bookId:'hamund-v3-en',edition:'1.0',pdfPage:82,printedPage:81});
 expect(d.references[0].pdfPage).toBe(104);
});
it('preserves source disagreements rather than guessing a crown ruling or restoring rejected rarity',()=>{
 expect(itemProperties('hamund-v3-item-crown-of-draconic-dominion')?.incomplete).toBe(true);
 expect(itemProperties('hamund-v3-item-crown-of-draconic-dominion')?.effects.join(' ')).toContain('1 час');
 expect(itemProperties('hamund-v3-item-crown-of-draconic-dominion')?.effects.join(' ')).toContain('24 часа');
 expect(itemProperties('hamund-v3-craft-boneclaw-censer')?.effects.join(' ')).toContain('10 минут');
});
it('keeps original necro-gauntlet damage and hunter attunement while retaining companion reference facts',()=>{
 const gloves=itemProperties('hamund-v3-craft-necrogloves-deathlock')!;
 expect(gloves.effects.join(' ')).toContain('1d8');
 expect(gloves.effects.join(' ')).not.toContain('1d6');
 expect(itemProperties('hamund-v3-craft-hunter-lenses')?.attunement).toBe(false);
 expect(itemProperties('hamund-v3-craft-possessed-doll')?.effects.join(' ')).toContain('500 фунтов');
 expect(itemProperties('hamund-v3-item-safe-harbor-cloak')?.effects.join(' ')).toContain('не расходует дневной час');
});
it('keeps English staff and flute corrections and leaves missing save DC explicit',()=>{
 const staff=itemProperties('hamund-v3-craft-malevolence-staff')!;
 expect(staff.effects.join(' ')).not.toContain('ведьмин снаряд');
 expect(staff.effects.join(' ')).toContain('значением Интеллекта');
 const flute=itemProperties('hamund-v3-craft-deceivers-flute')!;
 expect(flute.effects.join(' ')).toContain('изменение внешности — 2');
 expect(flute.effects.join(' ')).not.toContain('смена обличья');
 expect(itemProperties('hamund-v3-item-dark-reach-helm')?.effects.join(' ')).toContain('СЛ дополнительных спасбросков');
 const furyHelm=itemProperties('hamund-v3-item-demonic-fury-helm');
 expect(furyHelm?.page).toBe(124);
 expect(furyHelm?.effects.join(' ')).toContain('6 минут');
});
it('keeps artifact creation narrative-dependent and preserves all original property source pages',async()=>{
 const {findItemDescription}=await import('../src/encyclopedia/descriptions');
 const armor=findItemDescription('hamund-v3-craft-artifact-yeenoghu-hide')!;
 expect(armor.verificationStatus).toBe('confirmed');
 expect(armor.effects.join(' ')).toContain('зависит от сюжета и решения мастера');
 expect(armor.references.filter(r=>r.bookId==='hamund-v3-en').map(r=>r.pdfPage)).toEqual([101,102,26,28]);
 expect(armor.effects.join(' ')).toContain('убит Сердцерубом');
 expect(armor.effects.join(' ')).toContain('до трёх атак');
 const helm=findItemDescription('hamund-v3-craft-artifact-baphomet-head')!;
 expect(helm.effects.join(' ')).toContain('убит Мясником');
 expect(helm.effects.join(' ')).toContain('того же типа');
 const amulet=itemProperties('hamund-v3-craft-artifact-grazzt-heart')!;
 expect(amulet.effects.join(' ')).toContain('100 лет');
 expect(amulet.incomplete).toBe(true);
});
it('keeps all eight Hamund III artifacts available as partial references without fabricated standard craft requirements',async()=>{
 const {findItemDescription}=await import('../src/encyclopedia/descriptions');
 const slugs=['grazzt-heart','yeenoghu-hide','fraz-urbluu-head','orcus-wings','demogorgon-spine','zuggtmoy-stalk','juiblex-particle','baphomet-head'];
 for(const slug of slugs){const d=findItemDescription('hamund-v3-craft-artifact-'+slug)!;
  expect(d,slug).toBeDefined();expect(d.verificationStatus,slug).toBe(['yeenoghu-hide','baphomet-head','juiblex-particle','orcus-wings','demogorgon-spine','zuggtmoy-stalk','fraz-urbluu-head'].includes(slug)?'confirmed':'partial');
  expect(d.rarity.status==='confirmed'&&d.rarity.value,slug).toBe('artifact');
  expect(d.effects.join(' '),slug).toContain('зависит от сюжета и решения мастера');
 }
 const orb=findItemDescription('hamund-v3-craft-artifact-juiblex-particle')!;
 expect(orb.effects.join(' ')).toContain('огнём ИЛИ излучением');
 const scepter=findItemDescription('hamund-v3-craft-artifact-zuggtmoy-stalk')!;
 expect(scepter.effects.join(' ')).toContain('опутывающий удар, опутывание');
});
it('resolves exact official Hamund III variants without changing materials or inventing a base weapon',()=>{
 for(const [id,bonus] of [['weapon-plus-one-bludgeoning','+1'],['weapon-plus-two-piercing','+2'],['weapon-plus-three-slashing','+3']]){
  const properties=itemProperties('hamund-v3-item-'+id)!;
  expect(properties.effects.join(' ')).toContain(bonus);expect(properties.source).toBe('SRD 5.1');
 }
 expect(itemProperties('hamund-v3-item-ogre-power-gauntlets')?.effects.join(' ')).toContain('19');
 expect(itemProperties('hamund-v3-craft-ice-hunter-potion')?.effects.join(' ')).toContain('1d10');
 expect(itemProperties('hamund-v3-craft-space-worm-potion')?.effects.join(' ')).toContain('100 футов');
});
it('labels the English original as the same readable volume instead of an unknown source',async()=>{
 const {sourceName}=await import('../src/data/catalog');
 expect(sourceName('hamund-v3-en')).toBe(sourceName('hamund-v3-ru'));
});
it('shows ordinary heavy armor profiles without treating purchase price as crafting cost or STR as a wear ban',()=>{
 const plate=itemProperties('hamund-v3-craft-plate-armor-mundane')!;
 const splint=itemProperties('hamund-v3-craft-splint-armor-mundane')!;
 expect(plate.effects.join(' ')).toContain('КД 18');
 expect(splint.effects.join(' ')).toContain('КД 17');
 expect(plate.effects.join(' ')).toContain('1500 зм');
 expect(splint.effects.join(' ')).toContain('200 зм');
 expect(plate.effects.join(' ')).toContain('уменьшает вашу скорость на 10 футов');
 expect(plate.effects.join(' ')).toContain('не является стоимостью изготовления');
 expect(plate.attunement).toBe(false);
});
