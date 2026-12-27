import type { DonutSpec } from "../mods/DonutSpec";

/** What rolls, and three things it can wear. Only the body changes how it rolls. */
export type Slot = "body" | "icing" | "topping" | "trail";

/** Things you can win but not buy: medals, golden crumbs, and cups on one road trip. */
export type Trophy = "medals" | "crumbs" | "cups";

export type Unlock =
  | { by: "start" }
  | { by: "coins"; price: number }
  /** Free, after this many of them. */
  | { by: Trophy; count: number }
  /** Nobody is told how. The hint is all there is. */
  | { by: "secret"; hint: string };

interface Cosmetic {
  id: string;
  name: string;
  unlock: Unlock;
}

export type BodyShape = "donut" | "bagel" | "cookie" | "cinnamon" | "bun" | "cheese" | "tyre" | "cosmic";

export interface Body extends Cosmetic {
  slot: "body";
  shape: BodyShape;
  good: string;
  bad: string;
  /** Changes the numbers of the donut a little. */
  bake: (spec: DonutSpec) => void;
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
  /** All colours around the ring, `bands` times. Pale or bright. */
  rainbow?: { saturation: number; light: number; bands: number };
}

export type ToppingShape = "none" | "cherry" | "marshmallow" | "berry" | "cookie" | "cane" | "star" | "strawberry" | "candle" | "minidonut" | "crown" | "cone" | "nugget";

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

export type AnyCosmetic = Body | Icing | Topping | Trail;
export type Outfit = { body: Body; icing: Icing; topping: Topping; trail: Trail };
