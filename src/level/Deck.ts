/** Deals things like cards: nothing comes back before everything has been dealt. */
export class Deck<Card> {
  private cards: Card[] = [];

  constructor(
    private readonly all: readonly Card[],
    private readonly random: () => number,
  ) {}

  deal(): Card {
    if (this.cards.length === 0) this.cards = [...this.all];
    return this.cards.splice(Math.floor(this.random() * this.cards.length), 1)[0]!;
  }
}
