import { Surface } from "../../physics/Surface";
import { CrateWall, IcingRun, ParkedMess, SmashAlley, SugarStrip, Zigzag } from "../pieces/flat";
import { DoubleJump, RushHour, Slalom, SugarJump, WaffleJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

const designer = new StreetDesigner({
  id: "harbour-run",
  name: "Harbour Run",
  about: "Big jumps, wooden jetty, barrels",
  theme: "harbour",
  medals: [6500, 22000, 45000],
  road: Surface.Asphalt,
  seed: 31,
  kit: STREET_KITS.harbour,
})
  .hill({ steep: 0.3, flat: 0.005, climb: 7 }, new SugarJump(), new CrateWall())
  .hill({ steep: 0.29, flat: -0.005, climb: 8 }, new WaffleJump(), new Zigzag(), new SmashAlley())
  .hill({ steep: 0.29, flat: -0.01, climb: 9 }, new DoubleJump(), new CrateWall(), new SugarStrip());

const jetty = designer.length;

/** Level 4. Jump after jump, then a jetty of rough planks. */
export const harbourRun = designer
  .hill({ steep: 0.285, flat: -0.01, climb: 9 }, new Slalom(), new IcingRun(), new ParkedMess())
  .hill({ steep: 0.29, flat: -0.015, climb: 10 }, new SugarJump(), new SugarStrip(), new CrateWall())
  .hill({ steep: 0.29, flat: -0.015, climb: 10 }, new RushHour(), new SmashAlley(), new Zigzag())
  .hill({ steep: 0.3, flat: -0.015, climb: 6 }, new SugarJump(), new CrateWall())
  .pave(jetty, Surface.Planks)
  .finish();
