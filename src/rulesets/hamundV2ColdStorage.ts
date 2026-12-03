/** PDF6/88: storage stops decomposition. The special collection clock is time since death. */
export function coldStorageTimeline(elapsedMinutes: number, storedMinutes: number) {
  if (![elapsedMinutes, storedMinutes].every(n=>Number.isFinite(n)&&n>=0) || storedMinutes>elapsedMinutes) {
    throw new Error('Время хранения должно быть между нулём и временем после смерти');
  }
  const decayMinutes=elapsedMinutes-storedMinutes;
  return {
    decayMinutes,
    specialWindowOpen: elapsedMinutes<=1,
    guidance: [
      { minutes:60, text:'Шкура становится непригодной.' },
      { minutes:1440, text:'Кровь и мягкие ткани вроде глаз непригодны.' },
      { minutes:4320, text:'Внутренние органы разложились.' },
      { minutes:10080, text:'Мягкие ткани непригодны; твёрдые материалы обычно сохраняются.' },
    ].filter(stage=>decayMinutes>=stage.minutes).map(stage=>stage.text),
  };
}
