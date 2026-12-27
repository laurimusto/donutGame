import { Surface } from "../../physics/Surface";
import { NarrowPassage } from "../pieces/narrow";
import { WaffleStairs } from "../pieces/party";
import { CoinStorm, IcingRiver, MarshmallowLeap } from "../pieces/power";
import { CakeBridge, LuckyRoads, SwingingFloor, UpperFloor } from "../pieces/special";
import { DoubleJump, Slalom, SugarJump, WaffleJump } from "../pieces/steep";
import { TunnelRun } from "../pieces/tunnel";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** Thin air, high jumps, and thunder clouds that take it personally. */
export const skyRoad = new StreetDesigner({
  id: "cloud-nine",
  name: "Cloud Nine",
  about: "A waffle road in the sky. Do not look down",
  theme: "sky",
  medals: [13500, 38000, 68000],
  road: Surface.Waffle,
  air: 0.7,
  lift: 1.25,
  wind: { side: 2.2, along: 0 },
  seed: 911,
  kit: STREET_KITS.sky,
  toughness: 0.6,
})
  .hill({ steep: 0.3, flat: 0, climb: 9 }, new WaffleJump(), new WaffleStairs())
  .hill({ steep: 0.3, flat: -0.005, climb: 10 }, new LuckyRoads(), new UpperFloor())
  .hill({ steep: 0.3, flat: -0.008, climb: 11 }, new SugarJump(), new MarshmallowLeap(), new CoinStorm())
  .hill({ steep: 0.3, flat: -0.01, climb: 12 }, new DoubleJump(), new SwingingFloor())
  .hill({ steep: 0.3, flat: -0.01, climb: 12 }, new Slalom(), new TunnelRun())
  .hill({ steep: 0.31, flat: -0.01, climb: 12 }, new LuckyRoads(), new NarrowPassage(), new IcingRiver())
  .hill({ steep: 0.31, flat: -0.012, climb: 13 }, new WaffleJump(), new CakeBridge())
  .hill({ steep: 0.31, flat: -0.01, climb: 8 }, new SugarJump(), new UpperFloor())
  .encore()
  .finish();
