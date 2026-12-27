/** Things to say. One pile for each moment, and never the same one twice in a row. */
export class QuipPile {
  private last = "";

  constructor(private readonly lines: readonly string[]) {}

  pick(random: () => number = Math.random): string {
    const fresh = this.lines.filter((line) => line !== this.last);
    this.last = fresh[Math.floor(random() * fresh.length)] ?? this.last;
    return this.last;
  }
}

const loading = new QuipPile([
  "Ironing the asphalt",
  "Teaching cars to stand still",
  "Counting sprinkles. Lost count. Again",
  "Warming up the coffee",
  "Asking the Croissant to stop showing off",
  "Hiding golden crumbs. Badly",
  "Buttering the corners",
  "Checking the hole. Still there",
  "Bribing the pigeons",
  "Negotiating with gravity",
]);

const crash = new QuipPile([
  "The car is fine. Thanks for asking",
  "Insurance does not cover pastry",
  "That was parked there on purpose",
  "Five second rule. Go, go, go",
  "Physics 1, donut 0",
  "Somewhere, a pigeon is very happy",
  "You found the car. With your face",
  "Modern art. Untitled, icing on metal",
]);

const stop = new QuipPile([
  "The donut needed a moment",
  "Breakfast, but further down the road",
  "It was the journey. The journey was short",
  "Out of sugar",
  "The coffee is getting cold",
  "Technically you invented roadside snacks",
  "Even bread rises. So will you",
]);

const fall = new QuipPile([
  "The floor was optional, apparently",
  "There is a reason holes belong in donuts, not bridges",
  "You took the express lane down",
  "Hole in one",
]);

const burn = new QuipPile([
  "Well done. Too well done",
  "Now it is a biscuit",
  "Extra crispy was not on the menu",
  "The lava says: needs salt",
]);

const cup = new QuipPile([
  "The coffee never saw it coming",
  "Dunked. Politely",
  "Breakfast of champions",
  "Ten out of ten baristas are furious",
  "Do not eat this. It has been on the road",
  "The mug asks for a rematch",
]);

const idle = new QuipPile([
  "The donut is getting stale. No pressure",
  "Any day now",
  "Bagel says you are scared",
  "It will not roll itself. We tried",
  "Fun fact: the hole is calorie-free",
]);

const shred = new QuipPile([
  "Good news: more donuts. Bad news: smaller",
  "Sharing size",
  "The birds send their thanks",
  "Now available as cereal",
  "Some assembly required",
  "A crust would have helped. Just saying",
]);

export const QUIPS = { loading, shred, crash, stop, fall, burn, cup, idle } as const;
