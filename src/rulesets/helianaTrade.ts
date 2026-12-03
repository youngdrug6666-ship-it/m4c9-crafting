import { privateTable } from "../privateRuntime/tables";
const settlements = privateTable<{ maximum: number; modifier: number; reset: string; }[]>("src/rulesets/helianaTrade.ts#settlements@2e906c10a70a");

export function helianaTraderOffer(investigation: number, persuasion: number, population?: number) {
  if (![investigation, persuasion].every(Number.isSafeInteger) ||
      (population !== undefined && (!Number.isSafeInteger(population) || population < 1))) {
    throw new Error('Проверьте итоги проверок и численность поселения');
  }
  const settlement = population === undefined ? undefined : settlements.find(row => population <= row.maximum);
  const total = investigation + persuasion + (settlement?.modifier ?? 0);
  const offer = total <= 10 ? undefined :
    total <= 25 ? { buyer: 50, seller: 150 } :
    total <= 50 ? { buyer: 100, seller: 100 } : { buyer: 120, seller: 80 };
  return { total, offer, modifier: settlement?.modifier, reset: settlement?.reset };
}
export const helianaEssenceTrade = privateTable<{ readonly frail: readonly [number, number]; readonly robust: readonly [number, number]; readonly potent: readonly [number, number]; readonly mythic: readonly [number, number]; readonly deific: readonly [number, number]; }>("src/rulesets/helianaTrade.ts#helianaEssenceTrade@39d1cc39b830");

export const helianaTradeDemand = privateTable<{ readonly beast: number; readonly humanoid: number; readonly celestial: number; readonly dragon: number; }>("src/rulesets/helianaTrade.ts#helianaTradeDemand@112a08abd746");

export function helianaTradeValue(
  component: number | keyof typeof helianaEssenceTrade,
  supplies: boolean,
  demand?: keyof typeof helianaTradeDemand,
) {
  if (typeof component === 'number' && ![5, 10, 15, 20, 25].includes(component)) {
    throw new Error('Укажите книжную СЛ компонента');
  }
  const sell = typeof component === 'number'
    ? component * (supplies ? 3 : 2) * (demand ? helianaTradeDemand[demand] : 1)
    : helianaEssenceTrade[component][supplies ? 1 : 0];
  return { sell, buy: sell * 2 };
}

// EN PDF 116: manufacturing and enchanting quirks change market value additively.
export function helianaQuirkValue(baseGp: number, boons: number, flaws: number, commissioned: boolean) {
  if (!Number.isFinite(baseGp) || baseGp < 0 ||
      ![boons, flaws].every(count => Number.isSafeInteger(count) && count >= 0 && count <= 6)) {
    throw new RangeError('Укажите цену и число особенностей двух проверок крафта');
  }
  const percent = commissioned ? 0 : (boons - flaws) * 10;
  return { percent, gp: baseGp * (100 + percent) / 100 };
}
