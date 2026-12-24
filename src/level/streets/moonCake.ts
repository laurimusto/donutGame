import { Surface } from "../../physics/Surface";
import { CrateWall, ParkedMess, SmashAlley, SugarStrip } from "../pieces/flat";
import { CarPark, CoinStorm, IcingRiver, IcingSlide, MarshmallowLeap } from "../pieces/power";
import { DoubleJump, RushHour, Slalom, SugarJump, WaffleJump } from "../pieces/steep";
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
})
  .hill({ steep: 0.35, flat: -0.01, climb: 8, climbGrade: 0.09 }, new SugarJump(), new CarPark())
  .hill({ steep: 0.35, flat: -0.015, climb: 9, climbGrade: 0.09 }, new WaffleJump(), new IcingRiver(), new CoinStorm())
  .hill({ steep: 0.36, flat: -0.02, climb: 10, climbGrade: 0.09 }, new DoubleJump(), new MarshmallowLeap())
  .hill({ steep: 0.35, flat: -0.02, climb: 11, climbGrade: 0.09 }, new Slalom(), new CrateWall(), new SugarStrip())
  .hill({ steep: 0.36, flat: -0.025, climb: 11, climbGrade: 0.09 }, new SugarJump(), new CarPark(), new SmashAlley())
  .hill({ steep: 0.36, flat: -0.025, climb: 12, climbGrade: 0.09 }, new IcingSlide(), new MarshmallowLeap(), new CoinStorm())
  .hill({ steep: 0.37, flat: -0.025, climb: 12, climbGrade: 0.09 }, new RushHour(), new ParkedMess(), new IcingRiver())
  .hill({ steep: 0.37, flat: -0.02, climb: 6, climbGrade: 0.09 }, new SugarJump(), new CoinStorm())
  .finish();
