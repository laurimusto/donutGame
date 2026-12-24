/** What the donut rolls on. Factors are relative to dry asphalt. */
export class Surface {
  private constructor(
    readonly name: string,
    /** Multiplies the donut's grip. Low = it slides. */
    readonly gripFactor: number,
    /** Multiplies the donut's rolling resistance. High = it slows down. */
    readonly dragFactor: number,
  ) {}

  static readonly Asphalt = new Surface("asphalt", 1, 1);
  static readonly Cobbles = new Surface("cobbles", 0.9, 1.9);
  static readonly Pavement = new Surface("pavement", 1, 1.25);
  static readonly Snow = new Surface("snow", 0.55, 1.2);
  static readonly Planks = new Surface("planks", 0.9, 1.3);
  static readonly Gravel = new Surface("gravel", 0.7, 1.55);
  static readonly Icing = new Surface("icing", 0.2, 0.35);
  static readonly Waffle = new Surface("waffle", 1.1, 1);
  static readonly Wall = new Surface("wall", 0.5, 0);
}
