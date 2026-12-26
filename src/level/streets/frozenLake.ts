import { Surface } from "../../physics/Surface";
import { ParkedMess, SmashAlley, SugarStrip } from "../pieces/flat";
import { CoinStorm, MarshmallowLeap } from "../pieces/power";
import { CakeBridge, Fork, LuckyRoads, SwingingFloor, UpperFloor } from "../pieces/special";
import { DoubleJump, Slalom, SugarJump, WaffleJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** Ice: nothing slows the donut down, and nothing holds it either. */
export const frozenLake = new StreetDesigner({
  id: "frozen-lake",
  name: "Frozen Lake",
  about: "Brakes are a summer thing",
  theme: "ice",
  medals: [16000, 36000, 60000],
  road: Surface.Ice,
  seed: 427,
  kit: STREET_KITS.ice,
  toughness: 0.7,
})
  .hill({ steep: 0.3, flat: -0.012, climb: 9 }, new SugarJump(), new CakeBridge())
  .hill({ steep: 0.29, flat: -0.012, climb: 10 }, new LuckyRoads(), new CoinStorm())
  .hill({ steep: 0.3, flat: -0.014, climb: 11 }, new WaffleJump(), new UpperFloor())
  .hill({ steep: 0.29, flat: -0.014, climb: 12 }, new Slalom(), new SmashAlley(), new SugarStrip())
  .hill({ steep: 0.3, flat: -0.014, climb: 12 }, new DoubleJump(), new Fork())
  .hill({ steep: 0.29, flat: -0.014, climb: 13 }, new LuckyRoads(), new MarshmallowLeap(), new ParkedMess())
  .hill({ steep: 0.3, flat: -0.014, climb: 13 }, new SugarJump(), new SwingingFloor())
  .hill({ steep: 0.3, flat: -0.014, climb: 8 }, new WaffleJump(), new UpperFloor())
  .encore()
  .finish();
