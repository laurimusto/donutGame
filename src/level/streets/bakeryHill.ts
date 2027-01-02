import { Surface } from "../../physics/Surface";
import { seededRandom } from "../../seededRandom";
import type { LevelPlan } from "../LevelPlan";
import { CakeBridge, Fork, LuckyRoads, UpperFloor } from "../pieces/special";
import { STREET_KITS } from "../StreetKits";
import { StreetSketch } from "../StreetSketch";

/** The special roads. Everything else is placed by hand, between them. */
const special = new StreetSketch(seededRandom(8), STREET_KITS.spring);
new UpperFloor(31).lay(special, 180, 1);
new LuckyRoads().lay(special, 414, 1);
new Fork().lay(special, 484, -1);
new CakeBridge().lay(special, 620, 1);
new UpperFloor(31).lay(special, 774, -1);

/**
 * Level 1. Distances are metres from the slingshot. The first 300 metres stay almost
 * empty: this is the first time that somebody rolls alone.
 */
export const bakeryHill: LevelPlan = {
  id: "bakery-hill",
  name: "Bakery Hill",
  about: "Dry road, steep hills, parked cars",
  theme: "spring",
  medals: [1200, 12000, 30000],
  length: 1180,
  road: Surface.Asphalt,
  // Steep hill, flat road, then up again. The donut needs the speed of one hill
  // to get over the next one, so a better donut gets further than the last one.
  hills: [
    [-40, 1.4],
    [-14, 0.45],
    [4, 0],
    [16, -1.9],
    [46, -11.5],
    [62, -14.1],
    [96, -14.8],
    [134, -10.2],
    [152, -13.1],
    [182, -22.7],
    [202, -25.9],
    [236, -26.6],
    [272, -21.5],
    [290, -24.4],
    [320, -34],
    [340, -37.2],
    [380, -37.6],
    [418, -31.3],
    [436, -34.2],
    [466, -44.1],
    [486, -47.3],
    [526, -47.3],
    [566, -40.7],
    [586, -43.9],
    [614, -53.4],
    [634, -56.6],
    [672, -56.6],
    [710, -50.2],
    [730, -53.4],
    [758, -62.9],
    [778, -66.1],
    [830, -66.1],
    [872, -59.2],
    [892, -62.4],
    [920, -71.9],
    [940, -75.1],
    [980, -75.4],
    [1018, -69.2],
    [1036, -72],
    [1066, -81.6],
    [1086, -84.8],
    [1180, -87.6],
    [1210, -88.5],
  ],
  paving: [{ from: 562, to: 1180, surface: Surface.Cobbles }],
  lanes: [
    { from: 14, to: 46, x: -3.35, halfWidth: 0.85 },
    { from: 90, to: 130, x: 0.5, halfWidth: 0.9 },
    { from: 376, to: 416, x: 2.85, halfWidth: 0.9 },
    { from: 578, to: 606, x: 3.2, halfWidth: 0.8 },
    { from: 724, to: 752, x: 3, halfWidth: 0.8 },
    { from: 984, to: 1014, x: 1.5, halfWidth: 0.9 },
    { from: 1128, to: 1174, x: 0, halfWidth: 1 },
    ...special.lanes,
  ],
  syrup: special.syrup,
  ramps: [
    { at: 42, x: 0, length: 5, height: 0.8, width: 3 },
    { at: 160, x: -2.5, length: 5, height: 1.1, width: 2.8 },
    { at: 300, x: 0, length: 5.5, height: 1.3, width: 3 },
    { at: 594, x: -2.5, length: 6, height: 1.4, width: 3 },
    { at: 738, x: -1.75, length: 6, height: 1.5, width: 3 },
  ],
  pads: [
    { at: 408, x: -2.75 },
    { at: 616, x: 0.25 },
    ...special.pads,
  ],
  powerUps: [
    // Right in the way: the first bubble teaches what bubbles do, and forgives the first crash.
    { kind: "shield", at: 25, x: 0 },
    { kind: "magnet", at: 132, x: -1.25 },
    { kind: "double", at: 344, x: 0.75 },
    { kind: "bounce", at: 392, x: -1.25 },
    { kind: "shield", at: 572, x: 2 },
    { kind: "giant", at: 774, x: 0.75 },
    { kind: "magnet", at: 942, x: 0 },
    ...special.powerUps,
  ],
  props: [
    { kind: "cup", at: 88, x: -2 },
    { kind: "cup", at: 89, x: -3 },
    { kind: "cup", at: 90, x: -3.95 },
    { kind: "cone", at: 146, x: 0.5 },
    { kind: "milk", at: 344, x: -2 },
    { kind: "crate", at: 404, x: 0.5 },
    { kind: "crate", at: 405, x: 1.6 },
    { kind: "milk", at: 570, x: -3.2 },
    { kind: "cup", at: 782, x: 0.5 },
    { kind: "cup", at: 783, x: 1.5 },
    { kind: "cone", at: 948, x: -3 },
    { kind: "cone", at: 948, x: 3 },
    { kind: "cone", at: 968, x: -3 },
    { kind: "cone", at: 968, x: 3 },
    ...special.props,
  ],
  obstacles: [
    { kind: "hatchback", at: 20, x: 5 },
    { kind: "van", at: 138, x: -4.7 },
    { kind: "van", at: 336, x: -4.6 },
    { kind: "hatchback", at: 376, x: -3, yaw: 1.2 },
    { kind: "hatchback", at: 412, x: 4.9 },
    { kind: "hatchback", at: 766, x: 4.9 },
    { kind: "hatchback", at: 934, x: -4.9 },
    ...special.obstacles,
  ],
  coins: [
    { from: 18, to: 44, fromX: -3.35, toX: -3.35, count: 6 },
    { from: 49, to: 66, fromX: 0, toX: 0, count: 5, lift: 1.5 },
    { from: 92, to: 128, fromX: 0.5, toX: 0.5, count: 7 },
    { from: 167, to: 184, fromX: -2.5, toX: -2.5, count: 5, lift: 1.5 },
    { from: 307, to: 330, fromX: 0, toX: 0, count: 7, lift: 1.9 },
    { from: 378, to: 414, fromX: 2.85, toX: 2.85, count: 8 },
    { from: 601, to: 625, fromX: -2.5, toX: -2.25, count: 7, lift: 2 },
    { from: 745, to: 769, fromX: -1.75, toX: -1.75, count: 7, lift: 2 },
    { from: 902, to: 928, fromX: -3.2, toX: -2, count: 7 },
    { from: 950, to: 976, fromX: 0, toX: 1.5, count: 6 },
    { from: 1040, to: 1070, fromX: -2, toX: 1.5, count: 7 },
    { from: 1130, to: 1172, fromX: 0, toX: 0, count: 10 },
    ...special.coinRows,
  ],
  bridges: special.bridges,
  gates: special.gates,
  walls: special.walls,
  boards: special.boards,
};
