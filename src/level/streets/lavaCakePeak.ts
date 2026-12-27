import { Surface } from "../../physics/Surface";
import { SmashAlley } from "../pieces/flat";
import { CoinStorm, IcingRiver, MarshmallowLeap } from "../pieces/power";
import { NarrowPassage } from "../pieces/narrow";
import { CakeBridge, Fork, LuckyRoads, SwingingFloor, UpperFloor } from "../pieces/special";
import { TunnelRun } from "../pieces/tunnel";
import { DoubleJump, RushHour, Slalom, SugarJump, WaffleJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** Level 9. Only a strong donut gets over these climbs. */
export const lavaCakePeak = new StreetDesigner({
  id: "lava-cake-peak",
  name: "Lava Peak",
  about: "Preheated to 1200 degrees",
  theme: "lava",
  medals: [17000, 44000, 85000],
  road: Surface.Basalt,
  lift: 1.18,
  seed: 93,
  kit: STREET_KITS.lava,
  toughness: 0.85,
})
  .hill({ steep: 0.35, flat: -0.005, climb: 12 }, new SugarJump(), new UpperFloor())
  .hill({ steep: 0.35, flat: -0.01, climb: 13 }, new LuckyRoads(), new MarshmallowLeap(), new CoinStorm())
  .hill({ steep: 0.36, flat: -0.01, climb: 14 }, new WaffleJump(), new CakeBridge())
  .hill({ steep: 0.35, flat: -0.015, climb: 15 }, new Slalom(), new IcingRiver(), new NarrowPassage())
  .hill({ steep: 0.36, flat: -0.015, climb: 15 }, new DoubleJump(), new SwingingFloor())
  .hill({ steep: 0.36, flat: -0.015, climb: 16 }, new LuckyRoads(), new TunnelRun(), new SmashAlley())
  .hill({ steep: 0.37, flat: -0.02, climb: 16 }, new SugarJump(), new Fork())
  .hill({ steep: 0.37, flat: -0.015, climb: 16 }, new RushHour(), new IcingRiver())
  .hill({ steep: 0.38, flat: -0.01, climb: 8 }, new SugarJump(), new UpperFloor())
  .encore()
  .finish();
