import { Surface } from "../../physics/Surface";
import { SugarStrip } from "../pieces/flat";
import { CarPark, CoinStorm, IcingRiver, MarshmallowLeap } from "../pieces/power";
import { CakeBridge, Fork, LuckyRoads, SwingingFloor, UpperFloor } from "../pieces/special";
import { DoubleJump, RushHour, Slalom, SugarJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** Level 10. Everything flies further up here. */
export const moonCake = new StreetDesigner({
  id: "moon-cake",
  name: "Moon Cake",
  about: "Low gravity, no wind, giant jumps",
  theme: "moon",
  medals: [21000, 40000, 60000],
  gravity: 6.2,
  air: 0,
  road: Surface.MoonDust,
  seed: 107,
  kit: STREET_KITS.moon,
  toughness: 1,
})
  .hill({ steep: 0.35, flat: -0.01, climb: 8, climbGrade: 0.09 }, new SugarJump(), new CarPark())
  .hill({ steep: 0.35, flat: -0.015, climb: 9, climbGrade: 0.09 }, new LuckyRoads(), new UpperFloor())
  .hill({ steep: 0.36, flat: -0.02, climb: 10, climbGrade: 0.09 }, new DoubleJump(), new MarshmallowLeap(), new SugarStrip())
  .hill({ steep: 0.35, flat: -0.02, climb: 11, climbGrade: 0.09 }, new Slalom(), new CakeBridge())
  .hill({ steep: 0.36, flat: -0.025, climb: 11, climbGrade: 0.09 }, new SugarJump(), new SwingingFloor())
  .hill({ steep: 0.36, flat: -0.025, climb: 12, climbGrade: 0.09 }, new LuckyRoads(), new CoinStorm(), new IcingRiver())
  .hill({ steep: 0.37, flat: -0.025, climb: 12, climbGrade: 0.09 }, new RushHour(), new Fork())
  .hill({ steep: 0.37, flat: -0.02, climb: 6, climbGrade: 0.09 }, new SugarJump(), new UpperFloor())
  .encore()
  .finish();
