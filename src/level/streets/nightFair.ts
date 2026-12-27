import { Surface } from "../../physics/Surface";
import { CrateWall, SugarStrip } from "../pieces/flat";
import { NarrowPassage } from "../pieces/narrow";
import { CakeBridge, Fork, LuckyRoads, SwingingFloor, UpperFloor } from "../pieces/special";
import { TunnelRun } from "../pieces/tunnel";
import { DoubleJump, RushHour, Slalom, SugarJump, WaffleJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** Level 8. More sugar pads than any other street. */
export const nightFair = new StreetDesigner({
  id: "night-fair",
  name: "Night Fair",
  about: "Long, fast and crowded",
  theme: "night",
  medals: [14000, 35000, 70000],
  road: Surface.Asphalt,
  sight: 130,
  seed: 58,
  kit: STREET_KITS.night,
  toughness: 0.7,
})
  .hill({ steep: 0.3, flat: -0.005, climb: 8 }, new RushHour(), new LuckyRoads())
  .hill({ steep: 0.29, flat: -0.015, climb: 9 }, new SugarJump(), new UpperFloor())
  .hill({ steep: 0.29, flat: -0.02, climb: 10 }, new Slalom(), new CrateWall(), new SugarStrip())
  .hill({ steep: 0.29, flat: -0.02, climb: 11 }, new DoubleJump(), new CakeBridge())
  .hill({ steep: 0.29, flat: -0.02, climb: 11 }, new LuckyRoads(), new TunnelRun())
  .hill({ steep: 0.29, flat: -0.02, climb: 12 }, new WaffleJump(), new SwingingFloor())
  .hill({ steep: 0.295, flat: -0.025, climb: 12 }, new SugarJump(), new Fork())
  .hill({ steep: 0.295, flat: -0.025, climb: 12 }, new LuckyRoads(), new SugarStrip(), new NarrowPassage())
  .hill({ steep: 0.3, flat: -0.025, climb: 7 }, new SugarJump(), new UpperFloor())
  .encore()
  .finish();
