import {it,expect} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {baseArmorProfiles,findBaseArmorProfiles} from '../src/encyclopedia/baseArmor';
import {findItemDescription,itemDescriptions} from '../src/encyclopedia/descriptions';
import BaseArmorReference from '../src/components/BaseArmorReference';
it('preserves reviewed 2014 armor values and their source references',()=>{
 expect(baseArmorProfiles).toHaveLength(13);
 const plate=findBaseArmorProfiles(['plate'])[0];expect(plate.armorClass).toBe('18');expect(plate.purchasePriceGp).toBe(1500);expect(plate.weightLb).toBe(65);expect(plate.strengthForFullSpeed).toBe(15);
 const splint=findBaseArmorProfiles(['splint'])[0];expect(splint.armorClass).toBe('17');expect(splint.purchasePriceGp).toBe(200);
 expect(findBaseArmorProfiles(['hide'])[0].armorClass).toBe('12 + модификатор Ловкости (не более +2)');
 expect(findBaseArmorProfiles(['leather'])[0].armorClass).toBe('11 + модификатор Ловкости');
 for(const row of baseArmorProfiles){expect(row.references.every(r=>r.bookId==='srd-5.1'&&r.edition==='2014')).toBe(true);expect(row.references.map(r=>r.pdfPage)).toEqual(expect.arrayContaining([62,63,64]));}
});
it('does not substitute a profile for unknown IDs or repeat the same profile',()=>{
 expect(findBaseArmorProfiles(['unknown'])).toEqual([]);
 expect(findBaseArmorProfiles(['plate','unknown','plate'])).toHaveLength(1);
 expect(renderToStaticMarkup(createElement(BaseArmorReference,{ids:['unknown']}))).toBe('');
});
it('retains explicit book exceptions and distinguishes resolved base dependencies from unresolved artifact rules',()=>{
 const acrobat=findItemDescription('hamund-v3-craft-acrobat-plate')!;
 expect(acrobat.baseArmorProfileIds).toEqual(['plate']);expect(acrobat.verificationStatus).toBe('confirmed');
 expect(acrobat.effects.join(' ')).toContain('не требует минимальной Силы');
 expect(acrobat.effects.join(' ')).toContain('не накладывает помеху');
 expect(findItemDescription('hamund-v3-item-shadow-garb')!.baseArmorProfileIds).toEqual(['hide']);
 expect(findItemDescription('hamund-v3-item-artifact-yeenoghu-hide')!.verificationStatus).toBe('confirmed');
 for(const d of itemDescriptions)for(const id of d.baseArmorProfileIds??[])expect(findBaseArmorProfiles([id]),d.itemId).toHaveLength(1);
});
it('shows a normal specimen without claiming its price, weight or AC as the finished magic item',()=>{
 const html=renderToStaticMarkup(createElement(BaseArmorReference,{ids:['plate']}));
 expect(html).toContain('КД обычного образца: 18');expect(html).toContain('не подтверждённые цена или вес магического предмета');
 expect(html).toContain('скорость уменьшается на 10 футов');expect(html).not.toContain('pdfPage');
});
it('requires a choice for variable armor instead of silently choosing plate',()=>{
 const ids=findItemDescription('armor-plus-one')!.baseArmorProfileIds!;
 expect(ids).toHaveLength(12);
 const html=renderToStaticMarkup(createElement(BaseArmorReference,{ids}));
 expect(html).toContain('Выберите доспех');expect(html).not.toContain('КД обычного образца:');
});
it('keeps known book subtypes separate from the generic official armor family',async()=>{
 const {resolveBaseArmorIds}=await import('../src/encyclopedia/baseArmor');
 const all=baseArmorProfiles.filter(p=>p.category!=='shield').map(p=>p.id);
 expect(resolveBaseArmorIds(all,['hamund-v3-craft-studded-leather-plus-one'])).toEqual(['studded-leather']);
 expect(resolveBaseArmorIds(all,['hamund-v2-item-heavy-armor-plus-one-chainmail'])).toEqual(['chain-mail']);
 expect(resolveBaseArmorIds(all,['unknown'])).toEqual(all);
 expect(resolveBaseArmorIds(['plate'],['hamund-v3-item-studded-leather-plus-one'])).toEqual([]);
});
