import { Surface } from "../../physics/Surface";
import { IcingRun, SmashAlley, SugarStrip, Zigzag } from "../pieces/flat";
import { NarrowPassage } from "../pieces/narrow";
import { CakeBridge, Fork, LuckyRoads, SwingingFloor, UpperFloor } from "../pieces/special";
import { DoubleJump, RushHour, Slalom, SugarJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** Level 6. Gravel eats speed, so every sugar pad counts. */
export const farmRoad = new StreetDesigner({
  id: "farm-road",
  name: "Farm Road",
  about: "Gravel, pumpkins and hay bales",
  theme: "autumn",
  medals: [10500, 34000, 66000],
  road: Surface.Gravel,
  spareCrashes: 1,
  seed: 44,
  kit: STREET_KITS.autumn,
  toughness: 0.5,
})
  .hill({ steep: 0.33, flat: 0.035, climb: 7 }, new Slalom(), new SmashAlley(), new UpperFloor())
  .hill({ steep: 0.32, flat: 0.02, climb: 8 }, new LuckyRoads(), new IcingRun(), new SugarStrip())
  .hill({ steep: 0.315, flat: 0.015, climb: 9 }, new RushHour(), new Fork())
  .hill({ steep: 0.315, flat: 0.01, climb: 9 }, new DoubleJump(), new CakeBridge())
  .hill({ steep: 0.32, flat: 0.005, climb: 10 }, new SugarJump(), new IcingRun(), new NarrowPassage())
  .hill({ steep: 0.32, flat: 0, climb: 10 }, new LuckyRoads(), new SwingingFloor())
  .hill({ steep: 0.32, flat: 0, climb: 10 }, new SugarJump(), new Zigzag(), new SmashAlley())
  .hill({ steep: 0.33, flat: -0.005, climb: 7 }, new RushHour(), new UpperFloor())
  .encore()
  .finish();
