import type { LevelPlan } from "./LevelPlan";

/** Something that makes a street easier or harder than the others. */
export interface Trait {
  /** Also the name of its picture. */
  readonly id: string;
  /** Two or three words for the list of streets. */
  readonly text: string;
  readonly isGood: boolean;
  /** Looks at the numbers of the street, so the list can never promise something that is not there. */
  holds(street: LevelPlan): boolean;
}

/** To add one, write one more line. Good ones first. */
const TRAITS: readonly Trait[] = [
  { id: "jump", text: "Giant jumps", isGood: true, holds: ({ gravity = 9.81 }) => gravity < 8 },
  { id: "lift", text: "Hot air: higher jumps", isGood: true, holds: ({ lift = 1 }) => lift > 1 },
  { id: "coins", text: "Coins pay more", isGood: true, holds: ({ coinWorth = 1 }) => coinWorth > 1 },
  { id: "tailwind", text: "Wind from behind", isGood: true, holds: ({ wind }) => (wind?.along ?? 0) > 0 },
  { id: "soft", text: "Forgives a crash", isGood: true, holds: ({ spareCrashes = 0 }) => spareCrashes > 0 },
  { id: "dry", text: "Fast, dry road", isGood: true, holds: ({ road }) => road.name === "asphalt" },
  { id: "grip", text: "Grips well", isGood: true, holds: ({ road }) => road.gripFactor > 1 },
  { id: "far", text: "Rolls far", isGood: true, holds: ({ road }) => road.dragFactor < 0.9 },
  { id: "slip", text: "Slippery", isGood: false, holds: ({ road }) => road.gripFactor < 0.75 },
  { id: "slow", text: "Rolls slowly", isGood: false, holds: ({ road }) => road.dragFactor >= 1.4 },
  { id: "lava", text: "Lava burns", isGood: false, holds: ({ lava = [] }) => lava.length > 0 },
  { id: "sight", text: "Hard to see", isGood: false, holds: ({ sight }) => sight !== undefined },
  { id: "wind", text: "Side wind", isGood: false, holds: ({ wind }) => Boolean(wind?.side) },
  { id: "swing", text: "Swinging balls", isGood: false, holds: ({ obstacles }) => obstacles.some(({ rope }) => rope !== undefined) },
  { id: "saucer", text: "Things fly low", isGood: false, holds: ({ obstacles }) => obstacles.some(({ kind }) => kind === "ufo" || kind === "storm") },
  { id: "steep", text: "Steep climbs", isGood: false, holds: ({ id }) => id === "bakery-hill" },
  { id: "sticky", text: "Sticky road", isGood: false, holds: ({ road }) => road.name === "chocolate" },
];

/** What is good and what is bad about a street, good things first. */
export const traitsOf = (street: LevelPlan): readonly Trait[] => TRAITS.filter((trait) => trait.holds(street)).slice(0, 3);
