import { expect, test } from 'vitest';
import { findItemDescription } from '../src/encyclopedia/descriptions';

test('Таблицы к100 охватывают все результаты по одному разу, включая 00', () => {
  for (const id of ['bag-of-beans', 'wand-of-wonder']) {
    const item = findItemDescription(id)!;
    const rolls = item.effects.flatMap(line => {
      const match = /^(\d{2})(?:–(\d{2}))? — /.exec(line);
      if (!match) return [];
      const start = Number(match[1]) || 100;
      const end = Number(match[2] ?? match[1]) || 100;
      expect(end).toBeGreaterThanOrEqual(start);
      return Array.from({length: end - start + 1}, (_, i) => start + i);
    });
    expect(rolls).toEqual(Array.from({length:100}, (_, i) => i + 1));
  }
});

test('Карточки предметов открываются через связанные рецепты без потери условий', () => {
  for (const [id, text] of [
    ['apparatus-of-the-crab', '900 футов'],
    ['orb-of-dragonkind', '40 миль'],
    ['rod-of-alertness', 'Эфирного плана'],
    ['wind-fan', 'спасбросок Силы СЛ 13'],
  ]) {
    const item = findItemDescription('', '', [id])!;
    expect(item.itemId).toBe(id);
    expect(item.effects.join(' ')).toContain(text);
    expect(item.verificationStatus).toBe('confirmed');
  }
});
