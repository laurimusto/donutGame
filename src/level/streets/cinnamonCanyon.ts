import { Surface } from "../../physics/Surface";
import { CrateWall, IcingRun, SmashAlley, SugarStrip } from "../pieces/flat";
import { CarPark, CoinStorm, MarshmallowLeap } from "../pieces/power";
import { DoubleJump, RushHour, Slalom, SugarJump, WaffleJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** Level 5. Sand eats speed, but every hill gives a lot of it. */
export const cinnamonCanyon = new StreetDesigner({
  id: "cinnamon-canyon",
  name: "Cinnamon Canyon",
  about: "Deep sand and the steepest hills",
  theme: "desert",
  medals: [8500, 24000, 50000],
  road: Surface.Sand,
  seed: 57,
  kit: STREET_KITS.desert,
})
  .hill({ steep: 0.36, flat: 0.01, climb: 10 }, new SugarJump(), new CarPark())
  .hill({ steep: 0.35, flat: 0, climb: 12 }, new WaffleJump(), new CoinStorm(), new SugarStrip())
  .hill({ steep: 0.36, flat: 0, climb: 12 }, new DoubleJump(), new MarshmallowLeap())
  .hill({ steep: 0.35, flat: -0.005, climb: 13 }, new Slalom(), new CrateWall(), new IcingRun())
  .hill({ steep: 0.37, flat: 0, climb: 13 }, new SugarJump(), new CarPark())
  .hill({ steep: 0.36, flat: -0.005, climb: 14 }, new RushHour(), new SmashAlley(), new MarshmallowLeap())
  .hill({ steep: 0.37, flat: 0, climb: 8 }, new SugarJump(), new CoinStorm())
  .finish();
