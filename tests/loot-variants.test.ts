import {it,expect} from 'vitest';
import {groupLootVariants,lootPropertyCards} from '../src/encyclopedia/lootVariants';
import {findMaterialProperties} from '../src/encyclopedia/materials';
import {findItemDescription} from '../src/encyclopedia/descriptions';
import type {PlayerRecord} from '../src/player/catalog';
const rows=Array.from({length:10},(_,i)=>({id:'hamund-v1-beholder-eyestalk-'+(i+1),name:'Стебель '+(i+1),section:'materials',source:'hamund-v1-ru',related:['hamund-v1-beholder'],harvest:{dc:20,quantity:1}} as PlayerRecord));
it('groups one random stalk without adding quantities or changing actual identities',()=>{
 const groups=groupLootVariants(rows);expect(groups).toHaveLength(1);expect(groups[0].variants).toEqual(rows);
 expect(groups[0].note).toContain('1к10');expect(groups[0].variants.every(row=>row.harvest?.quantity===1)).toBe(true);
 expect(groupLootVariants([rows[2]])[0].variants).toEqual([rows[2]]);
 expect(groupLootVariants(rows.map(row=>({...row,source:'hamund-v2-ru'})))).toHaveLength(10);
 expect(new Set(groups[0].variants.map(row=>row.id)).size).toBe(10);
});
it('shows the shared ritual once while retaining each stalk and its references',()=>{
 const group=groupLootVariants(rows)[0];
 expect(lootPropertyCards(group).map(card=>card.name)).toEqual([group.name]);
 expect(group.variants).toHaveLength(10);
 for(const {id} of rows){
  const props=findMaterialProperties(id)!;
  expect(props.references).toContainEqual(expect.objectContaining({bookId:'mm-2014',printedPage:160}));
  expect(props.independentUses.join(' ')).toContain('охраняет его 101 год');
  expect(props.independentUses.join(' ')).toContain('стоимость ритуала в описании не указаны');
 }
 const other={...rows[0],id:'hamund-v1-spectator-eyestalk-1'};
 expect(lootPropertyCards({...group,variants:[rows[0],other]})).toHaveLength(2);
});
it('keeps all ten beholder rays, different spectator DC and distinct recharge rules',()=>{
 const first=findItemDescription('hamund-v1-craft-eyestalk-wand-held')!;
 expect(first.effects.join(' ')).toContain('1к4 заряда');expect(first.effects.join(' ')).toContain('120 футов');
 const ids=['hamund-v1-craft-eyestalk-wand-held',...Array.from({length:9},(_,i)=>'hamund-v1-craft-beholder-eyestalk-wand-'+(i+2))];
 expect(new Set(ids.map(id=>findItemDescription(id)?.itemId)).size).toBe(10);
 expect(findItemDescription(ids[8])!.effects.join(' ')).toContain('45 (10к8)');
 expect(findItemDescription(ids[9])!.effects.join(' ')).toContain('Ловкости СЛ 16');
 const small=findItemDescription('hamund-v1-craft-small-eyestalk-wand-held')!;
 expect(small.effects.join(' ')).toContain('90 футов');expect(small.effects.join(' ')).toContain('Мудрости СЛ 13');
 expect(small.effects.join(' ')).not.toContain('1к4 заряда');
});
it('keeps oil doses and cloud capacity distinct from ingredients and resolves the exact bronze donor',()=>{
 expect(findItemDescription('hamund-v1-craft-lightning-oil')!.effects.join(' ')).toContain('3 дозы');
 expect(findItemDescription('hamund-v1-craft-cloud-platform-oil')!.effects.join(' ')).toContain('50 фунтов');
 const bronze=findItemDescription('hamund-v1-craft-dragon-favor-adult-bronze-dragon')!;
 expect(bronze.verificationStatus).toBe('confirmed');
 expect(bronze.references).toContainEqual(expect.objectContaining({bookId:'srd-5.1',pdfPage:294}));
 const effect=bronze.effects.join(' ');
 for(const value of ['взрослый бронзовый дракон','30 футов','Силы СЛ 19','60 футов','1к4 часов'])expect(effect).toContain(value);
 expect(findItemDescription('hamund-v1-item-sensory-potion')!.verificationStatus).toBe('partial');
});
