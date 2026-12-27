import { Surface } from "../../physics/Surface";
import { ParkedMess, SugarStrip } from "../pieces/flat";
import { IcingSlide, MarshmallowLeap } from "../pieces/power";
import { NarrowPassage } from "../pieces/narrow";
import { CakeBridge, Fork, LuckyRoads, SwingingFloor, UpperFloor } from "../pieces/special";
import { DoubleJump, RushHour, Slalom, SugarJump, WaffleJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** Level 7. Water rolls well and holds badly. */
export const rainyAvenue = new StreetDesigner({
  id: "rainy-avenue",
  name: "Rainy Avenue",
  about: "Fast, wet and mostly guessing",
  theme: "rain",
  medals: [13000, 36000, 62000],
  road: Surface.Wet,
  sight: 105,
  seed: 71,
  kit: STREET_KITS.rain,
  toughness: 0.6,
})
  .hill({ steep: 0.29, flat: -0.005, climb: 9 }, new Slalom(), new LuckyRoads())
  .hill({ steep: 0.28, flat: -0.005, climb: 10 }, new RushHour(), new UpperFloor())
  .hill({ steep: 0.29, flat: -0.01, climb: 11 }, new WaffleJump(), new NarrowPassage(), new SugarStrip())
  .hill({ steep: 0.28, flat: -0.01, climb: 11 }, new IcingSlide(), new SwingingFloor())
  .hill({ steep: 0.29, flat: -0.01, climb: 12 }, new DoubleJump(), new CakeBridge())
  .hill({ steep: 0.28, flat: -0.012, climb: 12 }, new LuckyRoads(), new MarshmallowLeap(), new ParkedMess())
  .hill({ steep: 0.3, flat: -0.012, climb: 13 }, new RushHour(), new Fork())
  .hill({ steep: 0.3, flat: -0.012, climb: 7 }, new SugarJump(), new UpperFloor())
  .encore()
  .finish();
