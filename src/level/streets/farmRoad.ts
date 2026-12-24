import { Surface } from "../../physics/Surface";
import { CrateWall, IcingRun, ParkedMess, SmashAlley, SugarStrip, Zigzag } from "../pieces/flat";
import { DoubleJump, RushHour, Slalom, SugarJump, WaffleJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** Level 4. Gravel eats speed, so every sugar pad counts. */
export const farmRoad = new StreetDesigner({
  id: "farm-road",
  name: "Farm Road",
  about: "Gravel, pumpkins and hay bales",
  theme: "autumn",
  medals: [4000, 12000, 21500],
  road: Surface.Gravel,
  seed: 44,
  kit: STREET_KITS.autumn,
})
  .hill({ steep: 0.19, flat: 0.035 }, new Slalom(), new SmashAlley(), new SugarStrip())
  .hill({ steep: 0.18, flat: 0.02 }, new WaffleJump(), new IcingRun(), new SmashAlley())
  .hill({ steep: 0.175, flat: 0.015 }, new RushHour(), new Zigzag(), new SugarStrip())
  .hill({ steep: 0.175, flat: 0.01 }, new DoubleJump(), new SmashAlley(), new ParkedMess())
  .hill({ steep: 0.18, flat: 0.005 }, new SugarJump(), new IcingRun(), new CrateWall())
  .hill({ steep: 0.18, flat: 0.0 }, new Slalom(), new SugarStrip(), new SmashAlley())
  .hill({ steep: 0.18, flat: 0.0 }, new SugarJump(), new Zigzag(), new SmashAlley())
  .hill({ steep: 0.19, flat: -0.005 }, new RushHour(), new IcingRun())
  .finish();
