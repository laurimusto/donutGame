import { Surface } from "../../physics/Surface";
import { seededRandom } from "../../seededRandom";
import type { HillPoint } from "../HeightProfile";
import type { LevelPlan } from "../LevelPlan";
import { StreetSection } from "../StreetSection";
import { StreetSketch } from "../StreetSketch";
import { STREET_KITS } from "../StreetKits";

const LENGTH = 800;
const sketch = new StreetSketch(seededRandom(4), STREET_KITS.spring);

// 1. Steering: follow the coins.
sketch.coins(34, 54, 0, -2.6);
sketch.coins(58, 78, -2.4, 2.4);
sketch.coins(82, 100, 2.4, 0);
// 2. Icing pushes.
sketch.lane(156, 198, 0, 1.3);
sketch.coins(160, 196, 0);
// 3. A bubble that makes the donut giant, and cars to flatten.
sketch.bubble(262, 0, "giant");
for (const [at, x] of [[292, -1.8], [296, 1.9], [310, 0]] as const) sketch.solid(at, x);
// 4. A bridge with rails and one hole.
const bridge = sketch.bridge(396, 0, { name: "Jump!", length: 74, halfWidth: 2.4, hasRails: true, gaps: [{ at: 42, length: 2.4 }] });
sketch.coinsOn(bridge, bridge.top - 6, bridge.to - 6);
// 5. Three doors.
sketch.gate(554);
// 6. Syrup.
sketch.puddle(668, 682, -1.6, 2.6);
sketch.coins(662, 688, 3);

/** Down all the way, so nobody gets stuck. */
const hills: HillPoint[] = [[-40, 1.4], [-14, 0.45], [4, 0], [22, -2], [60, -6.5], [LENGTH, -6.5 - (LENGTH - 60) * 0.062], [LENGTH + 30, -40]];

/**
 * The first street of every new player. It shows one thing at a time and forgives
 * everything. It has no medals, and it is not one of the streets of the list.
 */
export const donutSchool: LevelPlan = {
  id: "school",
  name: "Donut School",
  about: "One minute, no homework",
  theme: "spring",
  medals: [0, 0, 0],
  length: LENGTH,
  road: Surface.Asphalt,
  hills,
  paving: [],
  spareCrashes: 99,
  hasFixedPowerUps: true,
  lanes: [...sketch.lanes, { from: 738, to: LENGTH - 5, x: 0, halfWidth: 1.2 }],
  syrup: sketch.syrup,
  ramps: [],
  pads: [],
  powerUps: sketch.powerUps,
  props: [
    { kind: "cone", at: 70, x: -StreetSection.ROAD + 1 },
    { kind: "cup", at: 746, x: -2.6 },
    { kind: "cup", at: 747, x: 2.6 },
    { kind: "crate", at: 760, x: -3.4 },
  ],
  obstacles: sketch.obstacles,
  coins: [...sketch.coinRows, { from: 742, to: LENGTH - 10, fromX: 0, toX: 0, count: 10 }],
  bridges: sketch.bridges,
  gates: sketch.gates,
  walls: sketch.walls,
  boards: sketch.boards,
  tips: [
    { at: 14, text: "{steer}. Follow the coins" },
    { at: 126, text: "Pink icing pushes you. Stay on it" },
    { at: 220, text: "Bubbles give you a power. Catch this one" },
    { at: 276, text: "You are huge. Cars are pancakes now" },
    { at: 340, text: "Up we go. There is a hole in this bridge" },
    { at: 400, text: "{jump} to jump, now!" },
    { at: 482, text: "Three doors. Pick one, only luck decides" },
    { at: 612, text: "Brown puddles are syrup. Go around" },
    { at: 716, text: "There is your coffee. Dive in!" },
  ],
};
