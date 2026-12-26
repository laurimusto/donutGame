import { Surface } from "../../physics/Surface";
import { IcingRun } from "../pieces/flat";
import { CarPark, CoinStorm, MarshmallowLeap } from "../pieces/power";
import { CakeBridge, Fork, LuckyRoads, SwingingFloor, UpperFloor } from "../pieces/special";
import { DoubleJump, RushHour, Slalom, SugarJump, WaffleJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** Level 5. Sand eats speed, but every hill gives a lot of it. */
export const cinnamonCanyon = new StreetDesigner({
  id: "cinnamon-canyon",
  name: "Cinnamon Canyon",
  about: "Sand holds you. Sometimes too much",
  theme: "desert",
  medals: [8500, 24000, 50000],
  road: Surface.Sand,
  seed: 57,
  kit: STREET_KITS.desert,
  toughness: 0.4,
})
  .hill({ steep: 0.36, flat: 0.01, climb: 10 }, new LuckyRoads(), new CarPark())
  .hill({ steep: 0.35, flat: 0, climb: 12 }, new WaffleJump(), new UpperFloor())
  .hill({ steep: 0.36, flat: 0, climb: 12 }, new DoubleJump(), new MarshmallowLeap(), new IcingRun())
  .hill({ steep: 0.35, flat: -0.005, climb: 13 }, new Slalom(), new Fork())
  .hill({ steep: 0.37, flat: 0, climb: 13 }, new LuckyRoads(), new SwingingFloor())
  .hill({ steep: 0.36, flat: -0.005, climb: 14 }, new RushHour(), new CakeBridge())
  .hill({ steep: 0.37, flat: 0, climb: 8 }, new SugarJump(), new CoinStorm())
  .encore()
  .finish();
