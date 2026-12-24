import { Surface } from "../../physics/Surface";
import { CrateWall, IcingRun, ParkedMess, SmashAlley, SugarStrip, Zigzag } from "../pieces/flat";
import { DoubleJump, RushHour, Slalom, SugarJump, WaffleJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** Level 8. More sugar pads than any other street. */
export const nightFair = new StreetDesigner({
  id: "night-fair",
  name: "Night Fair",
  about: "Long, fast and crowded",
  theme: "night",
  medals: [15000, 31000, 54000],
  road: Surface.Asphalt,
  seed: 58,
  kit: STREET_KITS.night,
})
  .hill({ steep: 0.3, flat: -0.005, climb: 8 }, new RushHour(), new SugarStrip())
  .hill({ steep: 0.29, flat: -0.015, climb: 9 }, new SugarJump(), new SmashAlley(), new Zigzag())
  .hill({ steep: 0.29, flat: -0.02, climb: 10 }, new Slalom(), new CrateWall(), new SugarStrip())
  .hill({ steep: 0.29, flat: -0.02, climb: 11 }, new DoubleJump(), new ParkedMess(), new SmashAlley())
  .hill({ steep: 0.29, flat: -0.02, climb: 11 }, new RushHour(), new IcingRun(), new CrateWall())
  .hill({ steep: 0.29, flat: -0.02, climb: 12 }, new WaffleJump(), new SugarStrip(), new Zigzag())
  .hill({ steep: 0.295, flat: -0.025, climb: 12 }, new SugarJump(), new ParkedMess(), new SmashAlley())
  .hill({ steep: 0.295, flat: -0.025, climb: 12 }, new Slalom(), new SugarStrip(), new CrateWall())
  .hill({ steep: 0.3, flat: -0.025, climb: 7 }, new SugarJump(), new IcingRun(), new SmashAlley())
  .finish();
