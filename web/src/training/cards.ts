/** Display of a dealt combo, e.g. "AhKd" → A♥ K♦: purely presentational, no poker logic. */

const SUITS: Readonly<Record<string, { symbol: string; red: boolean }>> = {
  s: { symbol: "♠", red: false },
  h: { symbol: "♥", red: true },
  d: { symbol: "♦", red: true },
  c: { symbol: "♣", red: false },
};

export interface Card {
  rank: string;
  symbol: string;
  red: boolean;
}

/** Cards of a combo written rank then suit letter ("AhKd"); unknown suits are kept as is. */
export function parseCards(cards: string): Card[] {
  const parsed: Card[] = [];
  for (let i = 0; i + 1 < cards.length; i += 2) {
    const rank = cards[i] ?? "";
    const suit = cards[i + 1] ?? "";
    const known = SUITS[suit];
    parsed.push({ rank, symbol: known?.symbol ?? suit, red: known?.red ?? false });
  }
  return parsed;
}

/** Accessible text of a combo, e.g. "AhKd" → "A♥ K♦". */
export function cardsText(cards: string): string {
  return parseCards(cards)
    .map((card) => card.rank + card.symbol)
    .join(" ");
}
