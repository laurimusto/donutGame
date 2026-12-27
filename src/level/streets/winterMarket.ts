import { Surface } from "../../physics/Surface";
import { IcingRun, ParkedMess, SmashAlley, SugarStrip, Zigzag } from "../pieces/flat";
import { CakeBridge, Fork, LuckyRoads, UpperFloor } from "../pieces/special";
import { RushHour, Slalom, SugarJump, WaffleJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** Level 2. Snow holds the donut back and lets it slide sideways. */
export const winterMarket = new StreetDesigner({
  id: "winter-market",
  name: "Winter Market",
  about: "Half the grip, twice the drama",
  theme: "winter",
  medals: [2500, 24000, 48000],
  road: Surface.Snow,
  spareCrashes: 1,
  seed: 12,
  kit: STREET_KITS.winter,
  toughness: 0.1,
})
  .hill({ steep: 0.31, flat: 0.03, climb: 5 }, new WaffleJump(), new SmashAlley(), new UpperFloor())
  .hill({ steep: 0.295, flat: 0.02, climb: 6 }, new LuckyRoads(), new IcingRun(), new SugarStrip())
  .hill({ steep: 0.29, flat: 0.015, climb: 7 }, new RushHour(), new CakeBridge())
  .hill({ steep: 0.29, flat: 0.01, climb: 7 }, new SugarJump(), new ParkedMess(), new Fork())
  .hill({ steep: 0.295, flat: 0.005, climb: 8 }, new Slalom(), new UpperFloor())
  .hill({ steep: 0.3, flat: 0.005, climb: 5 }, new LuckyRoads(), new Zigzag())
  .encore()
  .finish();
