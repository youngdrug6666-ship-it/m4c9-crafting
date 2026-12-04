export const gameSystems = ['hamund','heliana','kibbles'] as const;
export type GameSystem = typeof gameSystems[number];

export function isSystemEnabled(campaign: {gameSystems?: readonly GameSystem[]} | undefined, system: GameSystem) {
  return campaign?.gameSystems?.includes(system) ?? true;
}

export function systemForBook(book: string): GameSystem | undefined {
  if (book.startsWith('hamund-v')) return 'hamund';
  if (book === 'heliana-en-v2') return 'heliana';
  if (book === 'kibbles-ru') return 'kibbles';
}
