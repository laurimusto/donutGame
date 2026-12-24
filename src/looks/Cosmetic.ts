/** Three things a donut can wear. None of them changes how it rolls. */
export type Slot = "icing" | "topping" | "trail";

export type Unlock =
  | { by: "start" }
  | { by: "coins"; price: number }
  /** Free, after this many medals in total. */
  | { by: "medals"; count: number };

interface Cosmetic {
  id: string;
  name: string;
  unlock: Unlock;
}

export interface Icing extends Cosmetic {
  slot: "icing";
  colour: string;
  /** Colour with a lot of butter glaze. */
  wet: string;
  /** Multiplies the dough texture. */
  dough: string;
  sprinkles: readonly string[];
  /** 0 = sugar, 1 = metal. */
  metal?: number;
  /** Colours that change with the angle, 0..1. */
  shimmer?: number;
  /** Light of its own, 0..1. */
  glow?: number;
  /** All colours around the ring. */
  isRainbow?: boolean;
}

export type ToppingShape = "none" | "cherry" | "marshmallow" | "berry" | "cookie" | "cane" | "star" | "strawberry" | "candle" | "minidonut" | "crown";

export interface Topping extends Cosmetic {
  slot: "topping";
  shape: ToppingShape;
  /** How many of them sit around the ring. */
  count: number;
}

export type TrailShape = "none" | "lump" | "heart" | "star" | "bubble" | "paper" | "flake";

export interface Trail extends Cosmetic {
  slot: "trail";
  shape: TrailShape;
  colours: readonly string[];
  /** Pieces for each metre. */
  density: number;
  /** Metres. */
  size: number;
  /** Seconds. */
  life: number;
  /** m/s² up. Negative = falls. */
  rise: number;
  /** Shines in the dark. */
  isBright?: boolean;
}

export type AnyCosmetic = Icing | Topping | Trail;
export type Outfit = { icing: Icing; topping: Topping; trail: Trail };
