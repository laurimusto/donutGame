import { Surface } from "../../physics/Surface";
import { CrateWall, ParkedMess, SmashAlley, SugarStrip, Zigzag } from "../pieces/flat";
import { CakeBridge, LuckyRoads, SwingingFloor, UpperFloor } from "../pieces/special";
import { TunnelRun } from "../pieces/tunnel";
import { DoubleJump, Slalom, SugarJump, WaffleJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

const designer = new StreetDesigner({
  id: "harbour-run",
  name: "Harbour Run",
  about: "Big jumps, wooden jetty, barrels",
  theme: "harbour",
  medals: [6500, 26000, 52000],
  road: Surface.Asphalt,
  wind: { side: -2.2, along: 0 },
  seed: 31,
  kit: STREET_KITS.harbour,
  toughness: 0.3,
})
  .hill({ steep: 0.3, flat: 0.005, climb: 7 }, new SugarJump(), new UpperFloor())
  .hill({ steep: 0.29, flat: -0.005, climb: 8 }, new WaffleJump(), new Zigzag(), new SmashAlley())
  .hill({ steep: 0.29, flat: -0.01, climb: 9 }, new LuckyRoads(), new CrateWall(), new SugarStrip());

const jetty = designer.length;

/** Level 4. Jump after jump, then a jetty of rough planks. */
export const harbourRun = designer
  .hill({ steep: 0.285, flat: -0.01, climb: 9 }, new Slalom(), new TunnelRun(), new SwingingFloor())
  .hill({ steep: 0.29, flat: -0.015, climb: 10 }, new SugarJump(), new CakeBridge())
  .hill({ steep: 0.29, flat: -0.015, climb: 10 }, new LuckyRoads(), new SmashAlley(), new ParkedMess())
  .hill({ steep: 0.3, flat: -0.015, climb: 6 }, new DoubleJump(), new UpperFloor())
  .pave(jetty, Surface.Planks)
  .encore()
  .finish();
