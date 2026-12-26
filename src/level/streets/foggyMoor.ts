import { Surface } from "../../physics/Surface";
import { CrateWall, IcingRun, SugarStrip, Zigzag } from "../pieces/flat";
import { CoinStorm, IcingRiver } from "../pieces/power";
import { CakeBridge, Fork, LuckyRoads, UpperFloor } from "../pieces/special";
import { DoubleJump, RushHour, Slalom, SugarJump, WaffleJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** You see a car when you can smell it. That is why the coins pay so well. */
export const foggyMoor = new StreetDesigner({
  id: "foggy-moor",
  name: "Foggy Moor",
  about: "You see a car when you can smell it",
  theme: "fog",
  medals: [12000, 31000, 55000],
  road: Surface.Cobbles,
  sight: 62,
  coinWorth: 1.75,
  seed: 311,
  kit: STREET_KITS.fog,
  toughness: 0.5,
})
  .hill({ steep: 0.33, flat: 0.02, climb: 8 }, new WaffleJump(), new CoinStorm())
  .hill({ steep: 0.33, flat: 0.015, climb: 9 }, new LuckyRoads(), new CakeBridge())
  .hill({ steep: 0.33, flat: 0.01, climb: 10 }, new Slalom(), new IcingRun(), new SugarStrip())
  .hill({ steep: 0.33, flat: 0.01, climb: 10 }, new SugarJump(), new Fork())
  .hill({ steep: 0.33, flat: 0.005, climb: 11 }, new RushHour(), new UpperFloor())
  .hill({ steep: 0.33, flat: 0.005, climb: 11 }, new LuckyRoads(), new IcingRiver(), new CrateWall())
  .hill({ steep: 0.34, flat: 0, climb: 7 }, new DoubleJump(), new Zigzag(), new CoinStorm())
  .encore()
  .finish();
