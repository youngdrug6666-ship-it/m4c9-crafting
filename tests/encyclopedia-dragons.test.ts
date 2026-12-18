import { expect, test } from 'vitest';
import { findItemDescription } from '../src/encyclopedia/descriptions';

test('Драконьи предметы сохраняют вид, возраст и отдельные правила перезарядки', () => {
  const metals = ['brass','bronze','copper','gold','silver'];
  function variant(key: string) {
    const id = 'hamund-v1-item-dragon-' + key;
    const item = findItemDescription(id)!;
    expect(item.itemId).toBe(id);
    expect(findItemDescription(id.replace('-item-', '-craft-'))).toBe(item);
    expect(item.verificationStatus).toBe('confirmed');
    return item.effects.join(' ');
  }
  for (const color of [...metals,'red','blue','white','green','black']) {
    const text = variant('stone-' + color);
    expect(text).toContain('перезарядка 6');
    expect(text).toMatch(/СЛ \d+.*\d+к\d+ урона/);
  }
  for (const [i, age] of ['wyrmling','young','adult','ancient'].entries()) {
    for (const metal of metals) {
      const text = variant('favor-' + age + '-' + metal + '-dragon');
      expect(text).toContain('1к4 часов');
      expect(text).toContain('длиной ' + (metal === 'bronze' ? 30 : [15,30,60,90][i]) + ' футов');
      if (metal === 'brass') expect(text).toContain(['1 минуту','5 минут','10 минут','10 минут'][i]);
      if (metal === 'bronze') expect(text).toContain('на ' + [30,40,60,60][i] + ' футов');
    }
  }
  const adult=findItemDescription('hamund-v1-craft-dragon-stone-adult-held')!;
  expect(adult.verificationStatus).toBe('confirmed');
  expect(adult.breathProfiles).toHaveLength(10);
  expect(JSON.stringify(adult.breathProfiles)+adult.effects.join(' ')).not.toMatch(/навсегда|24 часа подряд/);
  for(const color of [...metals,'red','blue','white','green','black']){
    const other=findItemDescription('hamund-v1-item-dragon-stone-'+color)!;
    const profile=adult.breathProfiles!.find(p=>other.russianName.endsWith(p.name.toLowerCase()));
    expect(profile?.traits).toContain(other.effects[2]);
    expect(profile?.traits[0]).toContain(other.effects[3].split('.')[0]);
    expect(profile?.traits[0].toLowerCase()).toContain(other.effects[1].match(/сопротивление урону (.+?) и возможность/)![1]);
    expect(other.effects.join(' ')).toContain('24 часа подряд');
  }
});
