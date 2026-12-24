import { Surface } from "../../physics/Surface";
import { CrateWall, IcingRun, ParkedMess, SmashAlley, SugarStrip, Zigzag } from "../pieces/flat";
import { CarPark, CoinStorm, IcingRiver, IcingSlide, MarshmallowLeap } from "../pieces/power";
import { DoubleJump, RushHour, Slalom, SugarJump, WaffleJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** Level 7. Water rolls well and holds badly. */
export const rainyAvenue = new StreetDesigner({
  id: "rainy-avenue",
  name: "Rainy Avenue",
  about: "Wet road: fast, but it slides",
  theme: "rain",
  medals: [13000, 36000, 62000],
  road: Surface.Wet,
  seed: 71,
  kit: STREET_KITS.rain,
})
  .hill({ steep: 0.29, flat: -0.005, climb: 9 }, new Slalom(), new IcingRun())
  .hill({ steep: 0.28, flat: -0.01, climb: 10 }, new RushHour(), new ParkedMess(), new CoinStorm())
  .hill({ steep: 0.29, flat: -0.015, climb: 11 }, new WaffleJump(), new CrateWall(), new SugarStrip())
  .hill({ steep: 0.28, flat: -0.015, climb: 11 }, new IcingSlide(), new CarPark(), new SmashAlley())
  .hill({ steep: 0.29, flat: -0.02, climb: 12 }, new DoubleJump(), new Zigzag())
  .hill({ steep: 0.28, flat: -0.02, climb: 12 }, new Slalom(), new MarshmallowLeap(), new ParkedMess())
  .hill({ steep: 0.3, flat: -0.02, climb: 13 }, new RushHour(), new IcingRiver(), new CrateWall())
  .hill({ steep: 0.3, flat: -0.02, climb: 7 }, new SugarJump(), new SmashAlley())
  .finish();
