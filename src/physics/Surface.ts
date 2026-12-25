/** What the donut rolls on. Factors are relative to dry asphalt. */
export class Surface {
  private constructor(
    readonly name: string,
    /** Multiplies the donut's grip. Low = it slides. */
    readonly gripFactor: number,
    /** Multiplies the donut's rolling resistance. High = it slows down. */
    readonly dragFactor: number,
    /** Multiplies the donut's bounciness. 0 = it lands dead. */
    readonly bounceFactor = 1,
  ) {}

  static readonly Asphalt = new Surface("asphalt", 1, 1);
  static readonly Cobbles = new Surface("cobbles", 0.9, 1.9);
  static readonly Pavement = new Surface("pavement", 1, 1.25);
  static readonly Snow = new Surface("snow", 0.55, 1.2);
  static readonly Planks = new Surface("planks", 0.9, 1.3);
  static readonly Gravel = new Surface("gravel", 0.7, 1.55);
  static readonly Wet = new Surface("wet", 0.5, 0.8);
  static readonly Chocolate = new Surface("chocolate", 0.85, 1.15);
  /** It holds the donut well, and slows it down. */
  static readonly Sand = new Surface("sand", 1.05, 1.62);
  static readonly Ice = new Surface("ice", 0.3, 0.45);
  /** Glowing rock. It grips, and it burns. */
  static readonly Lava = new Surface("lava", 0.9, 2.2, 0.4);
  static readonly Basalt = new Surface("basalt", 0.95, 1.35);
  static readonly MoonDust = new Surface("moondust", 1.3, 1.8);
  static readonly Icing = new Surface("icing", 0.2, 0.35);
  static readonly Waffle = new Surface("waffle", 1.1, 1);
  /** Sticky: it holds the donut back, but it does not slide. */
  static readonly Syrup = new Surface("syrup", 1.15, 14, 0);
  static readonly Wall = new Surface("wall", 0.5, 0);
  /** Sacks of flour: soft, and dusty enough to slide along. */
  static readonly Flour = new Surface("flour", 0.06, 0, 0);
  /** The inside of the cup: smooth, so a spinning donut cannot climb out again. */
  static readonly Porcelain = new Surface("porcelain", 0.04, 0, 0);
}
