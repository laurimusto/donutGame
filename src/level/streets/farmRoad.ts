import { Surface } from "../../physics/Surface";
import { CrateWall, IcingRun, ParkedMess, SmashAlley, SugarStrip, Zigzag } from "../pieces/flat";
import { DoubleJump, RushHour, Slalom, SugarJump, WaffleJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** Level 6. Gravel eats speed, so every sugar pad counts. */
export const farmRoad = new StreetDesigner({
  id: "farm-road",
  name: "Farm Road",
  about: "Gravel, pumpkins and hay bales",
  theme: "autumn",
  medals: [10500, 28000, 52000],
  road: Surface.Gravel,
  seed: 44,
  kit: STREET_KITS.autumn,
})
  .hill({ steep: 0.33, flat: 0.035, climb: 7 }, new Slalom(), new SmashAlley(), new SugarStrip())
  .hill({ steep: 0.32, flat: 0.02, climb: 8 }, new WaffleJump(), new IcingRun(), new SmashAlley())
  .hill({ steep: 0.315, flat: 0.015, climb: 9 }, new RushHour(), new Zigzag(), new SugarStrip())
  .hill({ steep: 0.315, flat: 0.01, climb: 9 }, new DoubleJump(), new SmashAlley(), new ParkedMess())
  .hill({ steep: 0.32, flat: 0.005, climb: 10 }, new SugarJump(), new IcingRun(), new CrateWall())
  .hill({ steep: 0.32, flat: 0.0, climb: 10 }, new Slalom(), new SugarStrip(), new SmashAlley())
  .hill({ steep: 0.32, flat: 0.0, climb: 10 }, new SugarJump(), new Zigzag(), new SmashAlley())
  .hill({ steep: 0.33, flat: -0.005, climb: 7 }, new RushHour(), new IcingRun())
  .finish();
