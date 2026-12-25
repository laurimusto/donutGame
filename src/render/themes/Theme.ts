import type { Color, ColorRepresentation } from "three";
import type { SceneryPart } from "../scenery/SceneryPart";
import type { SkyName, SurfaceName, TextureList } from "../TextureLibrary";

/** Sun, sky and air. */
export interface LightMood {
  sky: SkyName;
  /** Brightness of the sky in reflections. */
  skyGlow: readonly [number, number, number];
  /** Direction towards the sun. Does not have to be length 1. */
  sun: readonly [number, number, number];
  sunColour: string;
  sunPower: number;
  /** Light from above and from the ground, where the sun does not reach. */
  above: string;
  below: string;
  fill: number;
  haze: string;
  hazeFrom: number;
  exposure: number;
  reflections: number;
  /** A lamp that travels with the donut, for the night. 0 = none. */
  donutLamp: number;
  /** What glossy things reflect: road, houses on the right, houses on the left. */
  mirror: readonly [string, string, string];
}

/** One column of the land beside the road. */
export interface LandPoint {
  /** Metres from where the pavement ends. */
  x: number;
  /** Height above the road, metres. */
  lift: number;
  shade: number;
}

export interface GroundStyle {
  walk: SurfaceName;
  /** Colour over the road. Leave it out to see the road as it is. */
  roadTint?: Color;
  walkTint: ColorRepresentation;
  curbTint: string;
  land: SurfaceName;
  landTint: Color;
  /** Take only light and dark from the picture, and the colour from `landTint`. */
  isLandTinted: boolean;
  /** Shape of the land, from the pavement outwards. */
  landRight: readonly LandPoint[];
  landLeft: readonly LandPoint[];
  /** White lines and zebra crossings. */
  hasMarkings: boolean;
  /** How dark the tyre tracks are, 0..1. */
  tracks: number;
  /** Ground around the cup at the end. */
  finish: SurfaceName | "water";
}

export interface HouseStyle {
  plaster: readonly string[];
  siding: readonly string[];
  /** Share of plaster, siding and brick houses. */
  mix: readonly [number, number, number];
  accents: readonly string[];
  roof: SurfaceName;
  roofTint: ColorRepresentation;
  /** Share of windows with the light on. */
  lit: number;
}

export interface PlantStyle {
  tree: "leafy" | "spruce";
  /** Take only light and dark from the leaf picture, and the colour from the lists below. */
  isTinted: boolean;
  /** One for each kind of tree. For a spruce: needles, then snow. */
  leaves: readonly Color[];
  hedge: Color;
}

/** Everything that makes a street look like itself. Rules and physics stay the same. */
export interface Theme {
  textures: TextureList;
  light: LightMood;
  ground: GroundStyle;
  houses: HouseStyle;
  plants: PlantStyle;
  fence: string;
  lampsLit: boolean;
  weather: "snow" | "leaves" | "rain" | "embers" | null;
  /** Everything beside and above the road. */
  parts: () => readonly SceneryPart[];
}
