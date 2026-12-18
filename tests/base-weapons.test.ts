import {it,expect} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {baseWeaponProfiles,findBaseWeaponProfiles,resolveBaseWeaponIds,weaponPropertyRules,specialWeaponRules} from '../src/encyclopedia/baseWeapon';
import {itemDescriptions,findItemDescription} from '../src/encyclopedia/descriptions';
import BaseWeaponReference from '../src/components/BaseWeaponReference';
it('preserves all reviewed 2014 weapon table rows, units and different spear-family profiles',()=>{
 expect(baseWeaponProfiles).toHaveLength(37);
 expect(new Set(baseWeaponProfiles.map(p=>p.id)).size).toBe(37);
 const [spear,lance,pike]=findBaseWeaponProfiles(['spear','lance','pike']);
 expect([spear.damage,lance.damage,pike.damage]).toEqual(['1d6','1d12','1d10']);expect(spear.versatileDamage).toBe('1d8');
 const dart=findBaseWeaponProfiles(['dart'])[0];expect(dart.purchasePrice).toEqual({amount:5,currency:'cp'});expect(dart.weightLb).toBe(.25);
 for(const row of baseWeaponProfiles)expect(row.references).toContainEqual({bookId:'srd-5.1',edition:'2014',pdfPage:66});
});
it('does not replace source dashes with zero or fixed damage with a fake dice expression',()=>{
 expect(findBaseWeaponProfiles(['net'])[0].damage).toBeNull();
 expect(findBaseWeaponProfiles(['sling'])[0].weightLb).toBeNull();
 expect(findBaseWeaponProfiles(['blowgun'])[0].damage).toBe('1');
 const net=renderToStaticMarkup(createElement(BaseWeaponReference,{ids:['net']}));
 expect(net).toContain('Урон в таблице не указан');expect(net).not.toContain('Базовый урон: 0');
});
it('keeps 2014 heavy, loading, lance and net exceptions',()=>{
 expect(weaponPropertyRules.heavy).toContain('Маленького');expect(weaponPropertyRules.heavy).not.toContain('Сил');
 expect(weaponPropertyRules.loading).toContain('только один боеприпас');
 expect(specialWeaponRules(findBaseWeaponProfiles(['lance'])[0]).join(' ')).toContain('не верхом');
 const net=specialWeaponRules(findBaseWeaponProfiles(['net'])[0]).join(' ');
 expect(net).toContain('бесформенных');expect(net).toContain('КД 10');expect(net).toContain('лишь одну атаку');
});
it('does not silently select a variable weapon or mutate the recipe through a generic family',()=>{
 const all=baseWeaponProfiles.map(p=>p.id);
 expect(resolveBaseWeaponIds(all,['hamund-v3-item-spear-plus-one'])).toEqual(['spear']);
 expect(resolveBaseWeaponIds(all,['hamund-v2-item-greataxe-plus-one'])).toEqual(['greataxe']);
 expect(resolveBaseWeaponIds(['lance'],['hamund-v3-item-spear-plus-one'])).toEqual([]);
 const html=renderToStaticMarkup(createElement(BaseWeaponReference,{ids:all}));
 expect(html).toContain('Выберите оружие');expect(html).not.toContain('Базовый урон:');
});
it('retains exact source links and known partial holds after a weapon-base dependency is closed',()=>{
 const lance=findItemDescription('hamund-v3-craft-isolation-spear')!;
 expect(lance.baseWeaponProfileIds).toEqual(['lance']);expect(lance.verificationStatus).toBe('confirmed');
 const artifact=findItemDescription('hamund-v3-craft-artifact-demogorgon-spine')!;
 expect(artifact.verificationStatus).toBe('confirmed');
 expect(artifact.references).toContainEqual(expect.objectContaining({bookId:'mtof-2018',printedPage:144}));
 expect(artifact.spells).toHaveLength(8);
 expect(artifact.effects.join(' ')).toContain('Безумие Демогоргона');
 expect(findItemDescription('hamund-v3-item-artifact-baphomet-head')!.verificationStatus).toBe('confirmed');
 for(const row of itemDescriptions)for(const id of row.baseWeaponProfileIds??[])expect(findBaseWeaponProfiles([id]),row.itemId).toHaveLength(1);
});
it('keeps unknown profiles empty and labels normal prices separately from magic-item costs',()=>{
 expect(findBaseWeaponProfiles(['missing'])).toEqual([]);
 expect(renderToStaticMarkup(createElement(BaseWeaponReference,{ids:['missing']}))).toBe('');
 expect(findBaseWeaponProfiles(['spear','spear'])).toHaveLength(1);
 const html=renderToStaticMarkup(createElement(BaseWeaponReference,{ids:['dagger']}));
 expect(html).toContain('не подтверждённые цена или вес магического предмета');
});
