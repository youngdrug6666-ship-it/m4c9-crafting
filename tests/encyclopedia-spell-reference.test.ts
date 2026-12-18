import {test,expect} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {findItemDescription,itemDescriptions} from '../src/encyclopedia/descriptions';
import {spellReferences} from '../src/encyclopedia/spellReferences';
import {hasCompleteDescription} from '../src/encyclopedia/types';
import ItemPropertyDetails from '../src/components/ItemPropertyDetails';

test('Обычные формы зверей показаны отдельно от исключений предметов',()=>{
 const bat=findItemDescription('cloak-of-the-bat')!;
 expect(bat.spells).toContain(spellReferences.polymorph);
 expect(bat.creatures?.[0].traits.join(' ')).toContain('полёт 30 футов');
 expect(bat.effects.join(' ')).toContain('Интеллект, Мудрость и Харизма');
 const wolf=findItemDescription('snow-wolf-cowl')!;
 expect(wolf.creatures?.map(c=>c.pages)).toEqual([[392,393],[371]]);
 const html=renderToStaticMarkup(createElement(ItemPropertyDetails,{id:wolf.itemId}));
 for(const text of ['Лютый волк','Зимний волк','100 хитов','75 хитов','37 хитов','без концентрации','имеют приоритет'])expect(html).toContain(text);
});

test('Магический Алмаз использует авторский заговор Кибблза без фиктивной страницы SRD',()=>{
 const item=findItemDescription('kibbles-enchanting-6a5214d18f44')!;
 expect(hasCompleteDescription(item)).toBe(true);
 expect(item.spells).toEqual([spellReferences.forceBolt]);
 expect(item.references.some(ref=>ref.bookId==='srd-5.1')).toBe(false);
 expect(item.references).toContainEqual(expect.objectContaining({bookId:'kibbles-casting',reviewId:'Force Bolt'}));
 const html=renderToStaticMarkup(createElement(ItemPropertyDetails,{id:item.itemId}));
 for(const part of ['Силовой снаряд','120 футов','2к4','4к4','6к4','8к4','Casting Compendium'])expect(html).toContain(part);
 expect(html).not.toContain('Неизвестный источник');
});

test('Связанные правила 2014 видны в карточках, страницы остаются в источниках',()=>{
 const rows=itemDescriptions.filter(x=>x.spells?.length);
 expect(rows.length).toBeGreaterThanOrEqual(16);
 for(const row of rows){
  const html=renderToStaticMarkup(createElement(ItemPropertyDetails,{id:row.itemId}));
  expect(html).toContain('Связанные заклинания');
  expect(html).not.toMatch(/PDF|пока не раскрыт/);
  for(const spell of row.spells!){
   expect(html).toContain(spell.effect);
   for(const [index,page] of spell.pages.entries())expect(row.references).toContainEqual(spell.source?
    {bookId:spell.source.bookId,edition:spell.source.edition,pdfPage:page,printedPage:spell.source.printedStart+index}:
    {bookId:'srd-5.1',edition:'2014',pdfPage:page});
  }
 }
 for(const spell of Object.values(spellReferences))expect(rows.some(r=>r.spells?.includes(spell))).toBe(true);
});
test('Исключения предметов не переносятся в общие заклинания',()=>{
 const pollen=findItemDescription('hamund-v1-item-faerie-dragon-pollen')!;
 expect(hasCompleteDescription(pollen)).toBe(true);
 expect(pollen.effects.join(' ')).toContain('без концентрации');
 expect(pollen.spells?.[0].duration).toContain('Концентрация');
 const skull=findItemDescription('hamund-v1-item-nightmare-skull-held')!;
 expect(skull.effects.join(' ')).toContain('7к8');
 expect(skull.spells?.[0].effect).toContain('5к8');
 expect(findItemDescription('hamund-v3-item-antimagic-crystal')?.effects.join(' ')).toContain('150 футов');
 expect(spellReferences.antimagicField.range).toContain('10 футов');
});
test('Линзы разделяют расход зарядов и уровень, удержание различает цели',()=>{
 const lenses=findItemDescription('hamund-v3-item-mind-wipe-lenses')!;
 expect(hasCompleteDescription(lenses)).toBe(true);
 expect(lenses.spells?.map(x=>x.level)).toEqual([1,1,5,8,8]);
 expect(lenses.effects.join(' ')).toContain('слабоумие — 9');
 expect(lenses.spells?.map(x=>x.name)).toEqual(lenses.ruleLinks?.map(x=>x.label));
 expect(spellReferences.holdMonster.effect).toContain('кроме нежити');
 expect(spellReferences.holdPerson.effect).toContain('гуманоид');
 expect(spellReferences.dominatePerson.duration).toContain('1 минуты');
 expect(spellReferences.dominateMonster.duration).toContain('1 часа');
});

test('Шлемы используют одни заклинания, но разные границы ПО дьяволов',()=>{
 const first=findItemDescription('hamund-v1-item-abyss-lord-helmet')!;
 const third=findItemDescription('hamund-v3-item-abyssal-ruler-helm')!;
 expect(first.effects.join(' ')).toContain('ПО не выше 20');
 expect(third.effects.join(' ')).toContain('ПО ниже 20');
 expect(first.spells).toEqual(third.spells);
 expect(first.spells?.map(s=>s.level)).toEqual([1,3,5,4]);
 for(const helmet of [first,third])expect(hasCompleteDescription(helmet)).toBe(true);
});
test('Чаша, посох и перо сохраняют исключения из общих правил',()=>{
 const bowl=findItemDescription('hamund-v3-item-water-control-bowl')!;
 expect(bowl.effects.join(' ')).toContain('СЛ 17');
 expect(bowl.effects.join(' ')).toContain('через 1 час');
 expect(bowl.spells?.[0].duration).toContain('10 минут');
 expect(bowl.spells?.[0].effect).toContain('50 × 50');
 const staff=findItemDescription('hamund-v3-item-malevolence-staff')!;
 expect(staff.spells?.map(s=>s.name)).toEqual(staff.ruleLinks?.map(r=>r.label));
 expect(staff.spells).toHaveLength(9);
 const quill=findItemDescription('hamund-v3-item-dragon-influence-quill')!;
 expect(quill.spells?.map(s=>s.name)).toEqual(quill.ruleLinks?.map(r=>r.label));
 expect(quill.spells?.[0].casting).toBe('1 час');
 expect(quill.effects.join(' ')).toContain('1 минуту');
 expect(quill.verificationStatus).toBe('partial');
});

test('Проклятия Хамунда II и кираса сохраняют особые условия при общей справке',()=>{
 const curses=itemDescriptions.filter(x=>x.itemId.includes('hamund-v2-')&&x.itemId.endsWith('-curse')&&x.effects.join(' ').includes('на самом предмете'));
 expect(curses.length).toBeGreaterThanOrEqual(5);
 for(const curse of curses){
  expect(curse.spells).toContain(spellReferences.removeCurse);
  expect(curse.effects.join(' ')).toContain('навсегда снимает');
 }
 expect(spellReferences.removeCurse.effect).toContain('остаётся проклятым');
 const armor=findItemDescription('hamund-v2-item-edge-breastplate')!;
 expect(armor.spells).toContain(spellReferences.resurrection);
 expect(armor.effects.join(' ')).toContain('освободить душу');
 expect(armor.verificationStatus).toBe('confirmed');
 const devourer=armor.creatures![0];
 expect(devourer.monsterId).toBe('hamund-v2-devourer');
 expect(devourer.traits[0]).toContain('Большое исчадие');
 expect(devourer.traits.join(' ')).toContain('25 хитов');
 expect(devourer.traits.join(' ')).toContain('44 (8к10) плюс 10');
 expect(armor.references.find(r=>r.bookId==='vgm-2016')).toMatchObject({printedPage:138,edition:'2016'});
 expect(armor.references.find(r=>r.bookId==='vgm-2016')?.pdfPage).toBeUndefined();
 const html=renderToStaticMarkup(createElement(ItemPropertyDetails,{id:'hamund-v2-craft-edge-breastplate'}));
 expect(html).toContain('#/monsters?entry=hamund-v2-devourer');
 expect(html).toContain('Руководство Воло по монстрам (2016)');
 expect(spellReferences.resurrection.components).toContain('1 000 зм');
 expect(spellReferences.greaterRestoration.components).toContain('100 зм');
});
test('Корона сохраняет ограничение Ухода в иной мир и неопределённое восстановление',()=>{
 const crown=findItemDescription('hamund-v1-item-celestial-crown-held')!;
 expect(crown.spells?.map(x=>x.level)).toEqual([5,7,7,8]);
 expect(crown.effects.join(' ')).toContain('только на себя');
 expect(crown.verificationStatus).toBe('partial');
});

test('Существо из предмета раскрывается без кампании и сохраняет исключения предмета',()=>{
 for(const [id,count,page] of [['hamund-v1-item-shadow-flame-oil-held',1,344],['hamund-v1-item-underbrush-wand',1,345],['robe-of-useful-items',2,388]] as const){
  const row=findItemDescription(id)!;
  expect(hasCompleteDescription(row)).toBe(true);
  expect(row.creatures).toHaveLength(count);
  expect(row.references).toContainEqual({bookId:'srd-5.1',edition:'2014',pdfPage:page});
  const html=renderToStaticMarkup(createElement(ItemPropertyDetails,{id}));
  for(const creature of row.creatures!){
   expect(html).toContain(creature.name);
   for(const trait of creature.traits)expect(html).toContain(trait);
   if(creature.monsterId)expect(html).toContain('#/monsters?entry='+creature.monsterId);
  }
  expect(html).not.toContain('пока не раскрыт');
 }
 const wand=findItemDescription('hamund-v1-item-underbrush-wand')!;
 expect(wand.effects.join(' ')).toContain('превышает 65');
 expect(wand.spells?.[0].effect).toContain('8к8');
 expect(findItemDescription('robe-of-useful-items')!.effects.join(' ')).toContain('СЛ 15 и атака +7');
});

test('Призванные существа сохраняют свои издания и особый порядок действий',()=>{
 const demon=findItemDescription('hamund-v1-item-shadow-amulet')!;
 const warrior=findItemDescription('hamund-v3-item-sword-wraith-commanders-blessing')!;
 expect(demon.references).toContainEqual({bookId:'mm-2014',edition:'2014',pdfPage:94,printedPage:92});
 expect(warrior.references).toContainEqual({bookId:'mtof-2018',edition:'2018',pdfPage:224,printedPage:222});
 for(const row of [demon,warrior]){
  const html=renderToStaticMarkup(createElement(ItemPropertyDetails,{id:row.itemId}));
  expect(row.references.some(r=>r.bookId==='srd-5.1')).toBe(false);
  expect(html).toContain('сразу после вас');
  expect(html).toContain(row.creatures![0].traits[0]);
  expect(hasCompleteDescription(row)).toBe(true);
 }
 expect(demon.creatures![0].traits.join(' ')).toContain('17 (4к6 + 3)');
 expect(warrior.creatures![0].traits.join(' ')).toContain('Смертельная ярость');
 expect(warrior.creatures![0].monsterId).toBeUndefined();
 expect(warrior.effects.join(' ')).toContain('нельзя разделать');
});

test('Облако сохраняет фиксированные СЛ отдельно от передачи проклятия персонажем',()=>{
 const cloud=findItemDescription('hamund-v1-item-lycanthropy-cloud-held')!;
 expect(cloud.verificationStatus).toBe('partial');
 expect(cloud.creatures?.map(c=>c.pages[0])).toEqual([191,190,190,192,193]);
 expect(cloud.effects[1]).toContain('волк — 12, кабан — 12, крыса — 11, медведь — 14, тигр — 13');
 expect(cloud.effects.join(' ')).toContain('бонус мастерства ликантропа');
 expect(cloud.creatures?.[3].traits.join(' ')).toContain('Сила минимум 19');
 expect(cloud.spells).toContain(spellReferences.removeCurse);
 expect(cloud.references.some(r=>r.bookId==='srd-5.1'&&r.pdfPage===190)).toBe(false);
});

test('Вечный прилив меняет только размер куба и сохраняет источник заговора',()=>{
 const tide=findItemDescription('hamund-v3-item-eternal-tide')!;
 expect(hasCompleteDescription(tide)).toBe(true);
 expect(tide.spells).toEqual([spellReferences.shapeWater]);
 expect(tide.spells![0].range).toBe('30 футов');
 expect(tide.spells![0].effect).toContain('не более двух');
 expect(tide.effects.join(' ')).toContain('50 футов');
 expect(tide.references).toContainEqual({bookId:'xanathar-2017',edition:'2017',printedPage:169,pdfPage:171});
 expect(tide.references.some(x=>x.bookId==='srd-5.1'&&x.pdfPage===170)).toBe(false);
});
test('Заклинания артефактов сохраняют ограничения самих предметов',()=>{
 const rows=itemDescriptions.filter(r=>r.artifactCounts&&r.itemId.startsWith('hamund-v3-item-artifact-'));
 expect(rows).toHaveLength(8);
 expect(rows.every(r=>r.spells?.length&&r.verificationStatus===(['yeenoghu-hide','baphomet-head','juiblex-particle','orcus-wings','demogorgon-spine','zuggtmoy-stalk','fraz-urbluu-head'].some(id=>r.itemId.endsWith(id))?'confirmed':'partial'))).toBe(true);
 const cloak=rows.find(r=>r.itemId.endsWith('orcus-wings'))!;
 expect(cloak.effects.join(' ')).toContain('17-го уровня');
 expect(cloak.spells).toContain(spellReferences.chillTouch);
 expect(cloak.spells).toEqual(expect.arrayContaining([spellReferences.animateDead,spellReferences.createUndead]));
 expect(cloak.effects.join(' ')).toContain('Сам плащ не даёт');
 expect(cloak.effects.join(' ')).toContain('бессрочно');
 expect(spellReferences.animateDead.effect).toContain('60 футов');
 expect(spellReferences.createUndead.effect).toContain('120 футов');
 expect(spellReferences.createUndead.effect).toContain('шести упырей, трёх вурдалаков или умертвий либо двух мумий');
 const staff=rows.find(r=>r.itemId.endsWith('demogorgon-spine'))!;
 expect(staff.spells).toEqual(expect.arrayContaining([spellReferences.majorImage,spellReferences.telekinesis,spellReferences.projectImage,spellReferences.confusion]));
 expect(staff.effects.join(' ')).toContain('концентрация не требуется');
 for(const page of [162,172,173,185])expect(staff.references.some(r=>r.bookId==='srd-5.1'&&r.pdfPage===page)).toBe(true);
 expect(rows.find(r=>r.itemId.endsWith('fraz-urbluu-head'))!.spells).toContain(spellReferences.projectImage);
 expect(spellReferences.chillTouch.effect).toContain('4к8 на 17-м');
});

test('Исправления PHB 2014 не подменяют особые условия Heliana и Хамунда',()=>{
 const symbiote=findItemDescription('broodslinger')!;
 const orb=findItemDescription('hamund-v3-item-artifact-juiblex-particle')!;
 for(const row of [orb,symbiote]){
  expect(row.references.some(r=>r.bookId==='phb-2014-errata'&&r.pdfPage===4)).toBe(true);
  expect(row.references.filter(r=>r.bookId==='srd-5.1'&&r.pdfPage===129)).toHaveLength(1);
  expect(row.spells).toContain(spellReferences.contagion);
  expect(row.spells).toContain(spellReferences.confusion);
 }
 expect(symbiote.effects.join(' ')).toContain('к6 вместо выбора');
 expect(orb.effects.join(' ')).toContain('компоненты не требуются');
 expect(spellReferences.contagion.effect).toContain('Третий провал снимает отравление');
 expect(spellReferences.disintegrate.effect).toContain('осталось 0 хитов');
});

test('Маска и скипетр связывают разные виды иллюзий и опутывания со своими правилами',()=>{
 const mask=findItemDescription('hamund-v3-craft-artifact-fraz-urbluu-head')!;
 const rod=findItemDescription('hamund-v3-craft-artifact-zuggtmoy-stalk')!;
 expect(mask.spells).toHaveLength(13);
 expect(mask.spells).toContain(spellReferences.alterSelf);
 expect(mask.spells).not.toContain(spellReferences.disguiseSelf);
 expect(mask.effects.join(' ')).toContain('сразу после вас');
 expect(mask.references).toContainEqual(expect.objectContaining({bookId:'phb-2014-errata',pdfPage:5}));
 expect(spellReferences.simulacrum.effect).toContain('конструкт');
 expect(rod.spells).toHaveLength(7);
 expect(rod.spells).toEqual(expect.arrayContaining([spellReferences.entangle,spellReferences.ensnaringStrike]));
 expect(rod.references).toContainEqual(expect.objectContaining({bookId:'mm-2014',printedPage:207,pdfPage:209}));
 expect(rod.effects.join(' ')).toContain('не крупнее Большого');
 expect(rod.effects.join(' ')).toContain('трёх провалов повторных');
 expect(spellReferences.plantGrowth.effect).toContain('вдвое больше пищи');
 expect(spellReferences.rayOfSickness.effect).toContain('спасбросок Телосложения');
});

test('Шлем Бафомета сохраняет условное применение и пороги Телепортации',()=>{
 const helm=findItemDescription('hamund-v3-craft-artifact-baphomet-head')!;
 expect(helm.spells).toEqual([spellReferences.dispelMagic,spellReferences.dominateBeast,spellReferences.huntersMark,spellReferences.maze,spellReferences.teleport]);
 expect(helm.effects.join(' ')).toMatch(/Если вы также настроены[^.]+один раз сотворить «Телепортацию»/);
 expect(spellReferences.maze.effect).toContain('проверку Интеллекта СЛ 20');
 expect(spellReferences.teleport.effect.match(/[0-9]+–[0-9]+/g)).toEqual([
  '01–05','06–13','14–24','25–100','01–33','34–43','44–53','54–100','01–43','44–53','54–73','74–100','01–50','51–100'
 ]);
 expect(helm.verificationStatus).toBe('confirmed');
 expect(helm.effects.join(' ')).toContain('на оба артефакта — на два');
});

test('Заряды амулета и свирели сверены независимо от уровня заклинания',()=>{
 for(const [suffix,ids,costs] of [
  ['usurper-amulet','animateDead burningHands confusion detectMagic flameStrike fly geas majorImage stinkingCloud suggestion wallOfFire',[3,1,4,1,5,3,5,3,3,2,4]],
  ['deceivers-flute','alterSelf animateDead bestowCurse confusion majorImage modifyMemory mislead nondetection sending',[2,3,3,4,3,5,5,3,3]]
 ] as const){
  const id='hamund-v3-craft-'+suffix;
  const row=findItemDescription(id)!;
  expect(row.verificationStatus).toBe('confirmed');
  expect(row.spells).toEqual(ids.split(' ').map(k=>spellReferences[k]));
  const html=renderToStaticMarkup(createElement(ItemPropertyDetails,{id}));
  const charges=[...row.effects[1].matchAll(/([а-яё ]+) — (\d+)/gi)];
  expect(charges.map(m=>Number(m[2]))).toEqual(costs);
  row.spells!.forEach((spell,i)=>{
   expect(charges[i][1].trim()).toBe(spell.name.toLowerCase());
   expect(html).toContain(spell.name);
  });
 }
 expect(findItemDescription('hamund-v3-craft-deceivers-flute')!.effects.join(' ')).toContain('уже очарованной этим словом');
});

test('Стихийные кольца сохраняют собственный набор правил без смешивания вариантов',()=>{
 for(const [element,extra] of Object.entries({
  air:['chainLightning','gustOfWind','windWall'],
  earth:['stoneShape','stoneskin','wallOfStone'],
  fire:['burningHands','fireball','wallOfFire'],
  water:['createOrDestroyWater','controlWater','iceStorm','wallOfIce']
 })){
  const row=findItemDescription('ring-of-elemental-command-'+element)!;
  expect(row.spells).toEqual(['dominateMonster',...extra].map(k=>spellReferences[k]));
  expect(row.effects.join(' ')).toContain('Если вы помогли');
  for(const s of row.spells!)expect(row.effects.join(' ')).toContain('«'+s.name+'»');
 }
 expect(findItemDescription('ring-of-elemental-command')!.spells).toBeUndefined();
 expect(findItemDescription('hamund-v1-item-drow-amulet')!.spells).toEqual([spellReferences.dancingLights,spellReferences.faerieFire,spellReferences.darkness]);
 expect(findItemDescription('hamund-v1-item-mystery-lenses')!.spells).toEqual([spellReferences.suggestion]);
});

test('Особенности применения не меняют базовое заклинание в других карточках',()=>{
 const beads=findItemDescription('necklace-of-prayer-beads')!;
 const orb=findItemDescription('orb-of-dragonkind')!;
 const staff=findItemDescription('staff-of-the-woodlands')!;
 for(const [row,count] of [[beads,7],[orb,7],[staff,9]] as const){
  expect(row.spells).toHaveLength(count);
  for(const entry of row.spells!)expect(row.effects.join(' ')).toContain('«'+entry.name+'»');
 }
 expect(beads.effects.join(' ')).toContain('2к8 хитов');
 expect(orb.effects.join(' ')).toContain('5к8 хитов');
 expect(spellReferences.cureWounds.level).toBe(1);
 expect(spellReferences.cureWounds.effect).toContain('1к8 хитов');
 expect(beads.effects.join(' ')).toContain('бонусным действием');
 expect(staff.effects.join(' ')).toContain('«Пробуждение разума» — 5');
 expect(spellReferences.awaken.casting).toBe('8 часов');
});

test('Два посоха сохраняют разные уровни одних заклинаний и полный состав вариантов',()=>{
 for(const [id,count,level] of [['staff-of-power',9,5],['staff-of-the-magi',19,7]] as const){
  const row=findItemDescription(id)!;
  const text=row.effects.join(' ');
  expect(row.spells).toHaveLength(count);
  expect(new Set(row.spells).size).toBe(count);
  expect(text).toContain('«Молния» '+level+'-го уровня');
  for(const entry of row.spells!)expect(text).toContain('«'+entry.name+'»');
  expect(row.spells).toEqual(expect.arrayContaining([spellReferences.fireball,spellReferences.lightningBolt]));
 }
 expect(spellReferences.fireball.level).toBe(3);
 expect(spellReferences.lightningBolt.level).toBe(3);
});

test('Шары имеют разные дополнительные свойства, а слежение остаётся общим',()=>{
 for(const [suffix,ids] of [['',['scrying']],['-of-true-seeing',['scrying']],['-of-telepathy',['scrying','suggestion']],['-of-mind-reading',['scrying','detectThoughts']]] as const){
  const row=findItemDescription('crystal-ball'+suffix)!;
  expect(row.spells).toEqual(ids.map(k=>spellReferences[k]));
  expect(row.effects.join(' ')).toContain('17');
 }
 expect(findItemDescription('kibbles-alchemy-66f5b30f779b')!.effects.join(' ')).toContain('13');
 expect(findItemDescription('hamund-v1-item-detect-thoughts')!.verificationStatus).toBe('partial');
 expect(findItemDescription('hamund-v1-item-siege-potion')!.verificationStatus).toBe('partial');
});
test('Четыре расходуемых камня не используют восстановление заряда на рассвете',()=>{
 for(const gem of ['blue-sapphire','emerald','red-corundum','yellow-diamond']){
  const row=findItemDescription('elemental-gem-'+gem)!;
  expect(row.spells).toEqual([spellReferences.conjureElemental]);
  expect(row.effects.join(' ')).toContain('теряет магические свойства');
 }
 for(const id of ['bowl-of-commanding-water-elementals','brazier-of-commanding-fire-elementals','censer-of-controlling-air-elementals','kibbles-enchanting-c86c5caae43e']){
  const row=findItemDescription(id)!;
  expect(row.spells).toContain(spellReferences.conjureElemental);
  expect(row.effects.join(' ')).toContain('рассвет');
 }
});

test('Второй бросок Палочки чудес не смешан с основной таблицей, связанные звери и магия раскрываются',()=>{
 const row=findItemDescription('wand-of-wonder')!;
 const html=renderToStaticMarkup(createElement(ItemPropertyDetails,{id:row.itemId}));
 expect(row.effects.join(' ')).toContain('01–25 — носорог, 26–50 — слон, 51–00 — крыса');
 expect(row.creatures?.map(c=>c.name)).toEqual(['Носорог','Слон','Крыса']);
 for(const c of row.creatures!)for(const trait of c.traits)expect(html).toContain(trait);
 for(const page of [180,181,371,372,387,388])expect(row.references.some(r=>r.bookId==='srd-5.1'&&r.pdfPage===page)).toBe(true);
 expect(row.spells).toEqual(expect.arrayContaining([spellReferences.slow,spellReferences.detectThoughts,spellReferences.enlargeReduce]));
 expect(spellReferences.slow.effect).toContain('На 11 и выше');
 expect(findItemDescription('ring-of-fungal-symbiosis')!.effects.join(' ')).toContain('спасбросок Телосложения');
});
