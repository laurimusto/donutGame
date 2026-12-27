import { Surface } from "../../physics/Surface";
import { SmashAlley } from "../pieces/flat";
import { BowlingLane, BubbleChain, WaffleStairs } from "../pieces/party";
import { CoinStorm, IcingRiver, IcingSlide } from "../pieces/power";
import { CakeBridge, LuckyRoads, SwingingFloor, UpperFloor } from "../pieces/special";
import { DoubleJump, SugarJump } from "../pieces/steep";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** The secret street: what a donut dreams of at night. */
export const midnightFridge = new StreetDesigner({
  id: "midnight-fridge",
  name: "Midnight Fridge",
  about: "What a donut dreams of. You were never here",
  theme: "dream",
  medals: [20000, 50000, 90000],
  gravity: 5.4,
  road: Surface.Chocolate,
  coinWorth: 2,
  seed: 512,
  kit: STREET_KITS.dream,
  toughness: 0.5,
})
  .hill({ steep: 0.31, flat: -0.01, climb: 8, climbGrade: 0.09 }, new IcingSlide(), new BubbleChain())
  .hill({ steep: 0.31, flat: -0.01, climb: 9, climbGrade: 0.09 }, new LuckyRoads(), new CoinStorm())
  .hill({ steep: 0.32, flat: -0.015, climb: 10, climbGrade: 0.09 }, new DoubleJump(), new UpperFloor())
  .hill({ steep: 0.31, flat: -0.015, climb: 10, climbGrade: 0.09 }, new SugarJump(), new BowlingLane(), new WaffleStairs())
  .hill({ steep: 0.32, flat: -0.015, climb: 11, climbGrade: 0.09 }, new LuckyRoads(), new CakeBridge())
  .hill({ steep: 0.32, flat: -0.02, climb: 11, climbGrade: 0.09 }, new IcingSlide(), new IcingRiver(), new SmashAlley())
  .hill({ steep: 0.33, flat: -0.015, climb: 6, climbGrade: 0.09 }, new SugarJump(), new SwingingFloor())
  .encore()
  .finish();
