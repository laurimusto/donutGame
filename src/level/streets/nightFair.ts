import { Surface } from "../../physics/Surface";
import { CrateWall, IcingRun, ParkedMess, SmashAlley, SugarStrip, Zigzag } from "../pieces/flat";
import { DoubleJump, RushHour, Slalom, SugarJump, WaffleJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** Level 5. The longest street, and the fastest one. */
export const nightFair = new StreetDesigner({
  id: "night-fair",
  name: "Night Fair",
  about: "Long, fast and crowded",
  theme: "night",
  medals: [5000, 14000, 25000],
  road: Surface.Asphalt,
  seed: 58,
  kit: STREET_KITS.night,
})
  .hill({ steep: 0.17, flat: -0.005 }, new RushHour(), new SugarStrip())
  .hill({ steep: 0.16, flat: -0.015 }, new SugarJump(), new SmashAlley(), new Zigzag())
  .hill({ steep: 0.16, flat: -0.02 }, new Slalom(), new CrateWall(), new SugarStrip())
  .hill({ steep: 0.16, flat: -0.02 }, new DoubleJump(), new ParkedMess(), new SmashAlley())
  .hill({ steep: 0.16, flat: -0.02 }, new RushHour(), new IcingRun(), new CrateWall())
  .hill({ steep: 0.16, flat: -0.02 }, new WaffleJump(), new SugarStrip(), new Zigzag())
  .hill({ steep: 0.165, flat: -0.025 }, new SugarJump(), new ParkedMess(), new SmashAlley())
  .hill({ steep: 0.165, flat: -0.025 }, new Slalom(), new SugarStrip(), new CrateWall())
  .hill({ steep: 0.17, flat: -0.025 }, new SugarJump(), new IcingRun(), new SmashAlley())
  .finish();
