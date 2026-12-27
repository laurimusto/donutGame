import { Surface } from "../../physics/Surface";
import { IcingRun, SmashAlley, SugarStrip } from "../pieces/flat";
import { CoinStorm, MarshmallowLeap } from "../pieces/power";
import { CakeBridge, LuckyRoads, SwingingFloor, UpperFloor } from "../pieces/special";
import { DoubleJump, Slalom, SugarJump, WaffleJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** Sand slows the donut down, and the wind makes up for it. */
export const donutBeach = new StreetDesigner({
  id: "donut-beach",
  name: "Donut Beach",
  about: "Deep sand, and a wind that means well",
  theme: "beach",
  medals: [6000, 28000, 50000],
  road: Surface.Sand,
  wind: { side: 0, along: 2.6 },
  seed: 204,
  kit: STREET_KITS.beach,
  toughness: 0.25,
})
  .hill({ steep: 0.35, flat: 0.02, climb: 7 }, new SugarJump(), new CoinStorm())
  .hill({ steep: 0.34, flat: 0.015, climb: 8 }, new LuckyRoads(), new UpperFloor())
  .hill({ steep: 0.35, flat: 0.01, climb: 9 }, new WaffleJump(), new IcingRun(), new SmashAlley())
  .hill({ steep: 0.35, flat: 0.01, climb: 10 }, new Slalom(), new CakeBridge())
  .hill({ steep: 0.35, flat: 0.01, climb: 10 }, new DoubleJump(), new MarshmallowLeap(), new SugarStrip())
  .hill({ steep: 0.36, flat: 0.01, climb: 6 }, new LuckyRoads(), new SwingingFloor())
  .encore()
  .finish();
