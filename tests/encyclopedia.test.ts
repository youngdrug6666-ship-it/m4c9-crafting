import {it,expect} from 'vitest';
import {findItemDescription,itemDescriptions,toItemDescription} from '../src/encyclopedia/descriptions';
import sourceDescriptions from '../src/encyclopedia/itemDescriptions.json';
import {hasCompleteDescription} from '../src/encyclopedia/types';
it('resolves all four confirmed elemental recipes without matching unrelated names',()=>{
 for(const element of ['air','water','earth','fire'])expect(findItemDescription('hamund-v3-craft-elemental-bracers-'+element)?.itemId).toBe('hamund-v3-item-elemental-bracers');
 expect(findItemDescription('unverified-elemental-bracers-copy')).toBeUndefined();
});
it('preserves personal publication and pending review without promoting imported descriptions',()=>{
 const row={...sourceDescriptions[0],verificationStatus:'awaiting-review' as const,publicationStatus:'personal-only' as const};
 const description=toItemDescription(row);
 expect(description.verificationStatus).toBe('awaiting-review');
 expect(description.publicationStatus).toBe('personal-only');
 expect(hasCompleteDescription(description)).toBe(false);
});
it('keeps exact identity, attunement restrictions and continuation-page provenance',()=>{
 const necklace=findItemDescription('necklace-of-prayer-beads')!;
 expect(necklace.attunement).toMatchObject({status:'confirmed',value:{required:true,restrictions:'Только жрец, друид или паладин.'}});
 expect(findItemDescription('manual-of-golems')!.references.map(row=>row.pdfPage)).toEqual([229,230]);
 expect(findItemDescription('mirror-of-life-trapping')!.references.map(row=>row.pdfPage)).toEqual([230,231]);
 expect(findItemDescription('luck-blade')!.russianName).toBe('Клинок удачи');
 expect(findItemDescription('luck-blade')!.alternativeNames).toContain('Меч удачи');
 expect(new Set(sourceDescriptions.map(row=>row.itemId)).size).toBe(sourceDescriptions.length);
 expect(new Set(sourceDescriptions.flatMap(row=>row.aliases)).size).toBe(sourceDescriptions.flatMap(row=>row.aliases).length);
});
it('keeps Hamund I item properties separate from similar official items and never matches an empty English name',()=>{
 const dagger=findItemDescription('hamund-v1-craft-life-stealing-dagger')!;
 expect(dagger.references[0]).toMatchObject({bookId:'hamund-v1-ru',pdfPage:164});
 expect(dagger.effects.join(' ')).toContain('5 урона');
 expect(findItemDescription('hamund-v1-craft-teleport-stone-arcanaloth')?.itemId).toBe('hamund-v1-item-teleport-stone');
 expect(findItemDescription('hamund-v1-craft-stone-cutting-xorn-tooth-simple')?.itemId).toBe('hamund-v1-item-stone-cutting-weapon');
 expect(findItemDescription('unverified-magic-item','')).toBeUndefined();
 expect(()=>toItemDescription({...sourceDescriptions[0],source:'Unknown book',verificationStatus:'confirmed',publicationStatus:'public'})).toThrow('Unknown reference source');
});
it('retains the source Angelic Robe transformation ceiling and replacement statistics',()=>{
 const robe=findItemDescription('hamund-v1-craft-angel-robe-held')!;
 expect(robe.effects.join(' ')).toContain('ПО не выше вашего уровня персонажа');
 expect(robe.effects.join(' ')).toContain('они заменяются показателями новой формы');
 expect(robe.effects.join(' ')).not.toContain('ПО 1 или ниже');
 expect(robe.references[0]).toMatchObject({bookId:'hamund-v1-ru',pdfPage:155});
});
it('shows known powers while retaining exact source holds instead of inventing a DC or revival exception',()=>{
 for(const id of ['hamund-v1-craft-divine-justice-held','hamund-v1-craft-desert-tyrant-amulet']){
  const record=findItemDescription(id)!;expect(record.verificationStatus).toBe('partial');
  expect(hasCompleteDescription(record)).toBe(false);expect(record.effects.length).toBeGreaterThan(1);
 }
 const justice=findItemDescription('hamund-v1-craft-divine-justice-held')!;
 expect(justice.effects.join(' ')).not.toMatch(/СЛ\s+\d/);
});
it('does not count missing provenance, incomplete fields or publication holds as complete',()=>{
 const record=itemDescriptions[0];expect(hasCompleteDescription(record)).toBe(true);
 expect(hasCompleteDescription({...record,references:[]})).toBe(false);
 expect(hasCompleteDescription({...record,attunement:{status:'missing',reason:'Not extracted'}})).toBe(false);
 expect(hasCompleteDescription({...record,publicationStatus:'unresolved'})).toBe(false);
 expect(hasCompleteDescription({...record,verificationStatus:'awaiting-review'})).toBe(false);
});
it('keeps Hamund I dragon rarity variants and donor-dependent breath separate',()=>{
 const bolt=findItemDescription('hamund-v1-craft-dragon-bolt-young-white')!;
 const ancient=findItemDescription('hamund-v1-craft-dragon-bolt-ancient-white')!;
 expect(bolt.itemId).not.toBe(ancient.itemId);
 expect(bolt.effects.join(' ')).toContain('1к8');expect(ancient.effects.join(' ')).toContain('3к8');
 expect(bolt.effects.join(' ')).toContain('30-процентный');
 const wand=findItemDescription('hamund-v1-craft-dragon-wand-adult-white')!;
 expect(wand.attunement).toMatchObject({status:'confirmed',value:{required:true,restrictions:'Требуется настройка заклинателем.'}});
 expect(wand.effects.join(' ')).toContain('2 кубик');
 const stone=findItemDescription('hamund-v1-craft-dragon-stone-adult-held')!;
 expect(stone.verificationStatus).toBe('confirmed');expect(hasCompleteDescription(stone)).toBe(true);
 expect(stone.breathProfiles).toHaveLength(10);
 expect(stone.effects.join(' ')).toContain('перезарядка 6');
});
it('projects source item powers without unblocking donor identity or inventing checks',()=>{
 const guard=findItemDescription('hamund-v1-craft-guardian-armor-held')!;
 expect(guard.effects.join(' ')).toContain('округлением вверх');
 expect(guard.effects.join(' ')).toContain('60 футов');
 expect(findItemDescription('hamund-v1-craft-devilish-fuel')!.effects.join(' ')).toContain('Ловкости СЛ 11');
 expect(findItemDescription('hamund-v1-craft-slaad-doublet-gray')!.effects.join(' ')).toContain('короткого отдыха');
 expect(findItemDescription('hamund-v1-craft-dragon-turtle-jelly')!.effects.join(' ')).toContain('10к4 + 20');
});
it('retains source potion doses, duration omissions and nonstandard reaction timing',()=>{
 expect(findItemDescription('hamund-v1-craft-rapport-myconid-sprout-spores')!.effects.join(' ')).toContain('4 дозы');
 const reflex=findItemDescription('hamund-v1-craft-reflexes')!;
 expect(reflex.effects.join(' ')).toContain('на каждом ходу');expect(reflex.effects.join(' ')).toContain('СЛ 15');
 const ancient=findItemDescription('hamund-v1-craft-dragon-strength-ancient-white')!;
 expect(ancient.effects.join(' ')).toContain('12к4 + 24');
 for(const id of ['hamund-v1-craft-polluted-breath-potion','hamund-v1-craft-rage','hamund-v1-craft-detect-thoughts']){
  const row=findItemDescription(id)!;expect(row.verificationStatus).toBe('partial');expect(hasCompleteDescription(row)).toBe(false);
 }
 expect(findItemDescription('hamund-v1-craft-winter-repose-yeti-eye')!.effects.join(' ')).toContain('При недобровольном');
 expect(findItemDescription('hamund-v1-craft-winter-repose-yeti-eye')!.effects.join(' ')).toContain('при успехе вместо');
});

it('retains the giant ring, plane-bound tracking and original lens recharge limits',()=>{
 const ring=findItemDescription('hamund-v1-craft-storm-giant-growth-ring')!;
 expect(ring.effects.join(' ')).toContain('7 дней');expect(ring.effects.join(' ')).toContain('12к8');
 expect(findItemDescription('hamund-v1-craft-depths-lens')!.effects.join(' ')).toContain('1к8 зарядов');
 expect(findItemDescription('hamund-v1-craft-guardian-wings-androsphinx')!.effects.join(' ')).toContain('короткого отдыха');
 expect(findItemDescription('hamund-v1-craft-dracolich-censer-held')!.effects.join(' ')).toContain('на том же плане');
 const crown=findItemDescription('hamund-v1-craft-celestial-crown-held')!;
 expect(hasCompleteDescription(crown)).toBe(false);expect(crown.effects.join(' ')).toContain('нет правила восстановления зарядов');
});
it('keeps once-per-rest cold powers separate from always-on bonuses and uncommon weapon effects',()=>{
 const frost=findItemDescription('hamund-v1-craft-frost-weapon')!.effects.join(' ');
 expect(frost).toContain('+2');expect(frost).toContain('короткого отдыха');expect(frost).toContain('Результат 20');
 const claw=findItemDescription('hamund-v1-craft-frost-claw-yeti')!.effects.join(' ');
 expect(claw).toContain('1к6');expect(claw).toContain('не даёт бонуса');
 expect(findItemDescription('hamund-v1-craft-dragon-bone-ancient-white')!.effects.join(' ')).toContain('дополнительно 10 урона');
 expect(findItemDescription('hamund-v1-craft-guarding-antennae-young-remorhaz-antennae')!.effects.join(' ')).toContain('16 часов');
 expect(findItemDescription('hamund-v1-craft-petrifying-dagger')!.verificationStatus).toBe('partial');
});
it('keeps charged coatings, spell immunity costs and hour-per-charge item effects source-specific',()=>{
 const flame=findItemDescription('hamund-v1-craft-salamander-flame')!.effects.join(' ');expect(flame).toContain('3 дозы');expect(flame).toContain('1 минуту');
 const paste=findItemDescription('hamund-v1-craft-dragon-attraction-paste-white')!.effects.join(' ');expect(paste).toContain('5 доз');expect(paste).toContain('24 часа');
 expect(findItemDescription('hamund-v1-craft-medusa-whip')!.effects.join(' ')).toContain('Каждый час');
 expect(findItemDescription('hamund-v1-craft-ocean-lord-pillow')!.itemId).not.toBe(findItemDescription('hamund-v1-craft-ocean-lord-coating')!.itemId);
 expect(findItemDescription('hamund-v1-craft-distorted-time-cloak-androsphinx')!.verificationStatus).toBe('partial');
 const staff=findItemDescription('hamund-v1-craft-repeated-healing-staff')!.effects.join(' ');expect(staff).toContain('удвоенного первоначального');
});
it('keeps reference-only ships, consumable hearts, mundane liquids and duplicate-title objects distinct',()=>{
 expect(findItemDescription('hamund-v1-craft-titanic-ship')!.effects.join(' ')).toContain('200 тонн');
 expect(findItemDescription('hamund-v1-craft-undead-hand')!.effects.join(' ')).toContain('5 временных');
 expect(findItemDescription('hamund-v1-craft-warming-waterskin')!.effects.join(' ')).toContain('100 °C');
 expect(findItemDescription('hamund-v1-craft-domination-chain')!.effects.join(' ')).toContain('Одновременно');
 expect(findItemDescription('hamund-v1-craft-sensory-potion')!.verificationStatus).toBe('partial');
 const tunic=findItemDescription('hamund-v1-craft-kraken-tunic')!.effects.join(' ');expect(tunic).toContain('+3');expect(tunic).toContain('5 футов');
});
it('keeps the final Hamund I shield, poison and variable breath facts without activating held crafting',()=>{
 const helm=findItemDescription('hamund-v1-craft-medusa-helmet')!.effects.join(' ');expect(helm).toContain('суммарно 1 минута');expect(helm).toContain('Провал на 5');
 const poison=findItemDescription('hamund-v1-craft-chuul-caress-poison')!.effects.join(' ');expect(poison).toContain('до 10');expect(poison).toContain('СЛ 13');
 expect(findItemDescription('hamund-v1-craft-poison-lung')!.effects.join(' ')).toContain('18 часов');
 const fury=findItemDescription('hamund-v1-craft-dragon-fury-held')!;expect(fury.rarity).toMatchObject({status:'confirmed',value:'varies'});expect(fury.effects.join(' ')).toContain('16к6');
 expect(findItemDescription('hamund-v1-craft-basilisk-gaze-poison')!.verificationStatus).toBe('partial');
});

it('keeps second-volume properties and fraction-shell expiry separate from first-volume namesakes',()=>{
 const second=findItemDescription('hamund-v2-craft-mind-flayer-amulet')!;
 expect(second.references[0]).toMatchObject({bookId:'hamund-v2-ru',pdfPage:70});
 expect(second.effects.join(' ')).toContain('4 согласных');
 expect(second.itemId).not.toBe(findItemDescription('hamund-v1-craft-mind-flayer-amulet')!.itemId);
 const shield=findItemDescription('hamund-v2-craft-antimagic-shield')!.effects.join(' ');
 expect(shield).toContain('1 месяц');expect(shield).toContain('2000 зм');
 expect(findItemDescription('hamund-v2-craft-drow-amulet-choldrith')!.itemId).toBe(findItemDescription('hamund-v2-craft-drow-amulet')!.itemId);
 expect(findItemDescription('hamund-v2-craft-harp-of-winter-tempo')!.attunement).toMatchObject({status:'confirmed',value:{required:true,restrictions:'Требуется настройка бардом.'}});
});

it('retains the second-volume manufacturing bases and distinct organ effects',()=>{
 const fire=findItemDescription('hamund-v2-craft-fireburst-armor-plate')!;
 expect(fire.effects.join(' ')).toContain('3к6');expect(fire.effects.join(' ')).toContain('более 10 галлонов');
 expect(fire.effects.join(' ')).toContain('24 часа');
 expect(fire.itemId).toBe(findItemDescription('hamund-v2-craft-fireburst-armor-ring-mail')!.itemId);
 const paper=findItemDescription('hamund-v2-craft-demonic-parchment')!.effects.join(' ');
 expect(paper).toContain('появления демона');expect(paper).not.toContain('Девяти Уровней');
 expect(findItemDescription('hamund-v1-craft-devilish-parchment')!.effects.join(' ')).toContain('Девяти Уровней');
 expect(findItemDescription('hamund-v2-craft-boundless-intellect-potion')!.effects.join(' ')).toContain('2 степени истощения');
 expect(findItemDescription('hamund-v2-craft-aggression-cap')!.effects.join(' ')).toContain('успешная');
 const lens=findItemDescription('hamund-v2-craft-blood-hunter-lens')!.effects.join(' ');expect(lens).toContain('6 часов');expect(lens).toContain('10 минут');
});
it('keeps second-volume rays, reaction gains and explicit crafting holds distinct',()=>{
 const tiny=findItemDescription('hamund-v2-craft-gazer-eyestalk-wand-3')!;
 expect(tiny.effects.join(' ')).toContain('3к6');expect(tiny.attunement).toMatchObject({status:'confirmed',value:{required:false}});
 expect(findItemDescription('hamund-v2-craft-gauth-eyestalk-wand-1')!.effects.join(' ')).toContain('1к4 заряда');
 expect(findItemDescription('hamund-v2-craft-mindwitness-eyestalk-wand-3')!.effects.join(' ')).toContain('6к8');
 expect(findItemDescription('hamund-v2-craft-necrotic-cloak')!.effects.join(' ')).toContain('ЧИСЛУ');
 expect(findItemDescription('hamund-v2-craft-ulitharid-helm')!.effects.join(' ')).toContain('4к12');
 const swarm=findItemDescription('hamund-v2-craft-swarm-charms')!;
 expect(swarm.effects.join(' ')).toContain('4 связанных');expect(swarm.verificationStatus).toBe('partial');
 expect(findItemDescription('hamund-v2-craft-healer-bane-poison')!.verificationStatus).toBe('partial');
});

it('keeps ring variants distinct from potions and preserves non-renewable absorption capacity',()=>{
 const ring=findItemDescription('ring-of-resistance-acid')!;const potion=findItemDescription('potion-of-resistance-acid')!;
 expect(ring.itemId).not.toBe(potion.itemId);expect(ring.attunement).toMatchObject({status:'confirmed',value:{required:true}});
 expect(potion.attunement).toMatchObject({status:'confirmed',value:{required:false}});
 expect(findItemDescription('rod-of-absorption')!.effects.join(' ')).toContain('пожизненный лимит');
 expect(findItemDescription('rod-of-absorption')!.references.map(r=>r.pdfPage)).toEqual([239,240]);
 expect(findItemDescription('rod-of-rulership')!.references.map(r=>r.pdfPage)).toEqual([240,241]);
 expect(findItemDescription('robe-of-stars')!.effects.join(' ')).toContain('На закате');
 expect(findItemDescription('ring-of-regeneration')!.effects.join(' ')).toContain('не поднимает с 0');
 expect(findItemDescription('ring-of-shooting-stars')!.effects.join(' ')).toContain('2 — 5к4');
});

it('prefers exact source and variant identities over a generic English family title',()=>{
 expect(findItemDescription('recipe-wrapper','Ring of Resistance',['ring-of-resistance-cold'])!.itemId).toBe('ring-of-resistance-cold');
 expect(findItemDescription('source-wrapper','Dagger of Venom',['hamund-v1-craft-life-stealing-dagger'])!.itemId).toBe('hamund-v1-item-life-stealing-dagger');
 expect(findItemDescription('unverified-copy','')).toBeUndefined();
});

it('connects exact giant-strength aliases and explicit source property families without merging their values',()=>{
 for(const [giant,strength] of [['hill',21],['frost',23],['stone',23],['fire',25],['cloud',27],['storm',29]]){
  const row=findItemDescription('potion-of-giant-strength-'+giant)!;expect(row.itemId).toBe('potion-of-'+giant+'-giant-strength');expect(row.effects[0]).toContain(String(strength));
 }
 const bags=findItemDescription('bag-of-tricks-any')!;expect(bags.variantIds).toHaveLength(3);
 expect(bags.effects.join(' ')).toContain('серая');expect(bags.effects.join(' ')).toContain('бежевая');
 expect(findItemDescription('crystal-ball')!.variantIds).toHaveLength(3);
 for(const family of [bags,findItemDescription('crystal-ball')!])for(const id of family.variantIds!)expect(findItemDescription(id)).toBeDefined();
});
it('keeps official plus-one properties linked only to explicitly verified outputs and flight recovery rules distinct',()=>{
 const axe=findItemDescription('hamund-v2-craft-battleaxe-plus-one')!;
 expect(axe.itemId).toBe('plus-1-weapon');expect(axe.references[0]).toMatchObject({bookId:'srd-5.1',pdfPage:250,edition:'2014'});
 expect(findItemDescription('plus-2-weapon')!.effects.join(' ')).toContain('+2');
 expect(findItemDescription('winged-boots')!.effects.join(' ')).toContain('12 часов');
 expect(findItemDescription('wings-of-flying')!.effects.join(' ')).toContain('1к12 часов');
 expect(findItemDescription('hamund-v2-craft-divided-control-staff')!.effects.join(' ')).toContain('6 зарядов');
 expect(findItemDescription('hamund-v2-craft-divided-control-staff')!.references[0]).toMatchObject({bookId:'hamund-v2-ru',pdfPage:79});
});

it('Зелье сахуагина разделяет временное действие и три постоянные черты мутации',()=>{
 const potion=findItemDescription('hamund-v1-craft-sahuagin-held')!;
 expect(hasCompleteDescription(potion)).toBe(true);
 expect(potion.references).toContainEqual({bookId:'srd-5.1',edition:'2014',pdfPage:343});
 expect(potion.summary).toContain('10 минут');
 expect(potion.effects[1]).toContain('СЛ 10');
 expect(potion.effects[1]).toContain('40 футов');
 expect(potion.effects[2]).toContain('всех рукопашных атак');
 expect(potion.effects[3]).toContain('раз в 4 часа');
 expect(potion.effects[4]).toContain('120 футов');
 expect(potion.effects[5]).toContain('Высшим восстановлением');
});
