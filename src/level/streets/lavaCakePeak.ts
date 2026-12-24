import { Surface } from "../../physics/Surface";
import { CrateWall, ParkedMess, SmashAlley, SugarStrip, Zigzag } from "../pieces/flat";
import { CarPark, CoinStorm, IcingRiver, IcingSlide, MarshmallowLeap } from "../pieces/power";
import { DoubleJump, RushHour, Slalom, SugarJump, WaffleJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** Level 9. Only a strong donut gets over these climbs. */
export const lavaCakePeak = new StreetDesigner({
  id: "lava-cake-peak",
  name: "Lava Peak",
  about: "Hot rock and the longest climbs",
  theme: "lava",
  medals: [18000, 40000, 68000],
  road: Surface.Basalt,
  seed: 93,
  kit: STREET_KITS.lava,
})
  .hill({ steep: 0.35, flat: -0.005, climb: 12 }, new SugarJump(), new SmashAlley())
  .hill({ steep: 0.35, flat: -0.01, climb: 13 }, new RushHour(), new MarshmallowLeap(), new CoinStorm())
  .hill({ steep: 0.36, flat: -0.01, climb: 14 }, new WaffleJump(), new CarPark())
  .hill({ steep: 0.35, flat: -0.015, climb: 15 }, new Slalom(), new IcingRiver(), new CrateWall())
  .hill({ steep: 0.36, flat: -0.015, climb: 15 }, new DoubleJump(), new SugarStrip(), new MarshmallowLeap())
  .hill({ steep: 0.36, flat: -0.015, climb: 16 }, new IcingSlide(), new ParkedMess(), new SmashAlley())
  .hill({ steep: 0.37, flat: -0.02, climb: 16 }, new SugarJump(), new CarPark(), new CoinStorm())
  .hill({ steep: 0.37, flat: -0.015, climb: 16 }, new RushHour(), new IcingRiver())
  .hill({ steep: 0.38, flat: -0.01, climb: 8 }, new SugarJump(), new Zigzag())
  .finish();
