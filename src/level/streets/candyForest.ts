import { Surface } from "../../physics/Surface";
import { SmashAlley, SugarStrip, Zigzag } from "../pieces/flat";
import { CarPark, CoinStorm, IcingRiver, IcingSlide, MarshmallowLeap } from "../pieces/power";
import { DoubleJump, RushHour, SugarJump, WaffleJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** Level 3. The most icing of all streets. */
export const candyForest = new StreetDesigner({
  id: "candy-forest",
  name: "Candy Forest",
  about: "Chocolate road, rivers of icing",
  theme: "candy",
  medals: [4500, 19000, 35000],
  road: Surface.Chocolate,
  seed: 23,
  kit: STREET_KITS.candy,
})
  .hill({ steep: 0.3, flat: 0.01, climb: 6 }, new IcingSlide(), new SmashAlley())
  .hill({ steep: 0.29, flat: 0, climb: 8 }, new WaffleJump(), new IcingRiver(), new CoinStorm())
  .hill({ steep: 0.3, flat: -0.005, climb: 8 }, new DoubleJump(), new CarPark())
  .hill({ steep: 0.29, flat: 0, climb: 9 }, new SugarJump(), new Zigzag(), new MarshmallowLeap())
  .hill({ steep: 0.3, flat: -0.005, climb: 9 }, new RushHour(), new IcingRiver(), new SugarStrip())
  .hill({ steep: 0.31, flat: 0, climb: 6 }, new IcingSlide(), new CoinStorm())
  .finish();
