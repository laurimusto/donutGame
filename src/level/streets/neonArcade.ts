import { Surface } from "../../physics/Surface";
import { NarrowPassage } from "../pieces/narrow";
import { BowlingLane, BubbleChain } from "../pieces/party";
import { IcingRiver, IcingSlide } from "../pieces/power";
import { CakeBridge, Fork, LuckyRoads, SwingingFloor, UpperFloor } from "../pieces/special";
import { DoubleJump, RushHour, Slalom, SugarJump } from "../pieces/steep";
import { TunnelRun } from "../pieces/tunnel";
import { StreetDesigner } from "../StreetDesigner";
import { STREET_KITS } from "../StreetKits";

/** Fast, narrow, and full of flying saucers. */
export const neonArcade = new StreetDesigner({
  id: "neon-arcade",
  name: "Neon Arcade",
  about: "Insert coin. Avoid everything",
  theme: "neon",
  medals: [18000, 42000, 80000],
  road: Surface.Asphalt,
  seed: 1984,
  kit: STREET_KITS.neon,
  toughness: 0.8,
})
  .hill({ steep: 0.32, flat: -0.005, climb: 10 }, new Slalom(), new TunnelRun())
  .hill({ steep: 0.32, flat: -0.009, climb: 12 }, new SugarJump(), new UpperFloor())
  .hill({ steep: 0.32, flat: -0.010, climb: 13 }, new LuckyRoads(), new NarrowPassage(), new BowlingLane())
  .hill({ steep: 0.32, flat: -0.010, climb: 14 }, new IcingSlide(), new SwingingFloor())
  .hill({ steep: 0.32, flat: -0.011, climb: 14 }, new RushHour(), new BubbleChain())
  .hill({ steep: 0.33, flat: -0.011, climb: 15 }, new DoubleJump(), new CakeBridge())
  .hill({ steep: 0.33, flat: -0.013, climb: 15 }, new LuckyRoads(), new Fork())
  .hill({ steep: 0.33, flat: -0.013, climb: 15 }, new Slalom(), new NarrowPassage(), new IcingRiver())
  .hill({ steep: 0.34, flat: -0.010, climb: 8 }, new SugarJump(), new UpperFloor())
  .encore()
  .finish();
