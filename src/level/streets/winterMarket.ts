import { Surface } from "../../physics/Surface";
import { IcingRun, ParkedMess, SmashAlley, SugarStrip, Zigzag } from "../pieces/flat";
import { DoubleJump, RushHour, Slalom, SugarJump, WaffleJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** Level 2. Snow holds the donut back and lets it slide sideways. */
export const winterMarket = new StreetDesigner({
  id: "winter-market",
  name: "Winter Market",
  about: "Snow: half the grip, long slides",
  theme: "winter",
  medals: [2000, 8500, 16500],
  road: Surface.Snow,
  seed: 12,
  kit: STREET_KITS.winter,
})
  .hill({ steep: 0.19, flat: 0.03 }, new WaffleJump(), new SmashAlley())
  .hill({ steep: 0.175, flat: 0.02 }, new DoubleJump(), new IcingRun(), new SugarStrip())
  .hill({ steep: 0.17, flat: 0.015 }, new RushHour(), new SmashAlley(), new Zigzag())
  .hill({ steep: 0.17, flat: 0.01 }, new SugarJump(), new ParkedMess(), new IcingRun())
  .hill({ steep: 0.175, flat: 0.005 }, new Slalom(), new SmashAlley(), new SugarStrip())
  .hill({ steep: 0.18, flat: 0.005 }, new SugarJump(), new Zigzag())
  .finish();
