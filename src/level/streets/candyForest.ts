import { Surface } from "../../physics/Surface";
import { SmashAlley } from "../pieces/flat";
import { CarPark, IcingRiver, IcingSlide, MarshmallowLeap } from "../pieces/power";
import { CakeBridge, Fork, LuckyRoads, SwingingFloor, UpperFloor } from "../pieces/special";
import { RushHour, SugarJump, WaffleJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** Level 3. The most icing of all streets. */
export const candyForest = new StreetDesigner({
  id: "candy-forest",
  name: "Candy Forest",
  about: "Chocolate road, rivers of icing",
  theme: "candy",
  medals: [4500, 28000, 62000],
  road: Surface.Chocolate,
  coinWorth: 1.5,
  seed: 23,
  kit: STREET_KITS.candy,
  toughness: 0.2,
})
  .hill({ steep: 0.3, flat: 0.01, climb: 6 }, new IcingSlide(), new SmashAlley(), new Fork())
  .hill({ steep: 0.29, flat: 0, climb: 8 }, new WaffleJump(), new UpperFloor())
  .hill({ steep: 0.3, flat: -0.005, climb: 8 }, new LuckyRoads(), new CarPark())
  .hill({ steep: 0.29, flat: 0, climb: 9 }, new SugarJump(), new CakeBridge(), new MarshmallowLeap())
  .hill({ steep: 0.3, flat: -0.005, climb: 9 }, new RushHour(), new IcingRiver())
  .hill({ steep: 0.31, flat: 0, climb: 6 }, new LuckyRoads(), new SwingingFloor())
  .encore()
  .finish();
