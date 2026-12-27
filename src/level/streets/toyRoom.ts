import { Surface } from "../../physics/Surface";
import { SmashAlley } from "../pieces/flat";
import { BowlingLane, BubbleChain } from "../pieces/party";
import { CarPark, CoinStorm } from "../pieces/power";
import { CakeBridge, LuckyRoads, SwingingFloor, UpperFloor } from "../pieces/special";
import { DoubleJump, Slalom, SugarJump, WaffleJump } from "../pieces/steep";
import { TunnelRun } from "../pieces/tunnel";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** The donut is as small as it feels. Everything swings, and most of it falls over. */
export const toyRoom = new StreetDesigner({
  id: "toy-room",
  name: "Toy Room",
  about: "Nobody has tidied up since Christmas",
  theme: "toys",
  medals: [5500, 28000, 60000],
  road: Surface.Planks,
  spareCrashes: 1,
  seed: 1204,
  kit: STREET_KITS.toys,
  toughness: 0.3,
})
  .hill({ steep: 0.32, flat: 0.015, climb: 7 }, new Slalom(), new BowlingLane(), new SmashAlley())
  .hill({ steep: 0.31, flat: 0.01, climb: 8 }, new WaffleJump(), new TunnelRun())
  .hill({ steep: 0.32, flat: 0.01, climb: 8 }, new LuckyRoads(), new UpperFloor())
  .hill({ steep: 0.31, flat: 0.005, climb: 9 }, new SugarJump(), new CarPark(), new BowlingLane())
  .hill({ steep: 0.32, flat: 0.005, climb: 9 }, new DoubleJump(), new CakeBridge())
  .hill({ steep: 0.32, flat: 0.005, climb: 10 }, new LuckyRoads(), new BubbleChain(), new CoinStorm())
  .hill({ steep: 0.33, flat: 0, climb: 7 }, new Slalom(), new SwingingFloor())
  .encore()
  .finish();
