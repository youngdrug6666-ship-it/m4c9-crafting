import { expect, test } from 'vitest';
import { findItemDescription } from '../src/encyclopedia/descriptions';

test('Эффекты общие, источники сумок и амулетов остаются раздельными', () => {
  for (const [id, page, phrase] of [
    ['1-craft-frost-bag-ghast-hide',149,'не засчитываются'],
    ['1-craft-frost-bag-ghoul-hide',149,'не засчитываются'],
    ['1-craft-frost-bag-frost-giant-tongue',149,'не засчитываются'],
    ['2-craft-frost-bag-frost-tongue',149,'не засчитываются'],
    ['3-craft-frost-bag-maurezhi',149,'не засчитываются'],
    ['2-craft-drow-amulet-choldrith',141,'спасброска Ловкости'],
    ['3-craft-drow-amulet-arachnomancer',141,'спасброска Ловкости'],
    ['1-craft-speak-plants-needle',181,'последние сутки'],
    ['3-craft-singing-skull',181,'последние 10 дней'],
  ] as const) {
    const card = findItemDescription('hamund-v'+id)!;
    expect(card.references[0].bookId).toBe('hamund-v'+id[0]+'-ru');
    expect(card.references).toContainEqual({bookId:'srd-5.1',edition:'2014',pdfPage:page});
    expect(card.effects.join(' ')).toContain(phrase);
    expect(card.verificationStatus).toBe('confirmed');
  }
});

test('Справка не заменяет неизвестные параметры или условия предмета', () => {
  const potion = findItemDescription('hamund-v1-craft-detect-thoughts')!;
  expect(potion.verificationStatus).toBe('partial');
  expect(potion.effects.join(' ')).toContain('СЛ зелья не указана');
  const powder = findItemDescription('hamund-v3-item-darkness-powder')!;
  expect(powder.effects.join(' ')).toContain('5 применений');
  expect(powder.effects.join(' ')).not.toMatch(/концентрац|60 футов/i);
  const wand = findItemDescription('hamund-v1-item-confusion-wand')!;
  expect(wand.effects.join(' ')).toContain('СЛ 15');
  expect(wand.effects.join(' ')).toContain('9–10');
});
