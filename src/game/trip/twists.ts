import { Bridge } from "../../level/Bridge";
import type { CoinRow } from "../../level/CoinField";
import type { LevelPlan } from "../../level/LevelPlan";
import { LuckyGate } from "../../level/LuckyGate";
import type { ObstaclePlan } from "../../level/Obstacle";
import { CarPark, CoinStorm, IcingSlide, MarshmallowLeap } from "../../level/pieces/power";
import { BowlingLane, BubbleChain, WaffleStairs } from "../../level/pieces/party";
import { IcingRun, SmashAlley, Zigzag } from "../../level/pieces/flat";
import { DoubleJump, RushHour as NarrowGap, Slalom, SugarJump, WaffleJump } from "../../level/pieces/steep";
import { POWER_UP_KINDS } from "../../level/PowerUpField";
import { StreetSection } from "../../level/StreetSection";
import type { Bowl } from "./Recipe";
import { Twist, type StreetOrder } from "./Twist";

const REACH = StreetSection.ROAD - 1.7; // m from the middle, for things to pick up

/** Is this spot inside the way up to a bridge, or in a wall? */
const isWalledIn = ({ bridges, walls, gates }: LevelPlan, at: number, x: number): boolean =>
  bridges.some((bridge) => at > bridge.at - 2 && at < bridge.at + Bridge.RISE + 2 && Math.abs(x - bridge.x) < bridge.halfWidth + 1.4) ||
  walls.some((wall) => at > wall.from - 2 && at < wall.to + 2 && Math.abs(x - wall.x) < 1.2) ||
  gates.some((gate) => at > gate.at - 6 && at < gate.at + LuckyGate.LENGTH + 2);

/** The first street of every trip. */
export class EasyStart extends Twist {
  constructor() {
    super("easy", "Easy start", "Warm up your dough.");
  }
}

/** Cars drive in both directions. */
export class Traffic extends Twist {
  private static readonly LANE = 3.3; // m from the middle

  constructor() {
    super("traffic", "Traffic", "Today the cars are driving. Look ahead.");
  }

  override order(order: StreetOrder): void {
    order.special = []; // cars cannot drive over waffles, and not through walls
    order.steep = [new NarrowGap(), new Slalom(), new IcingSlide()];
    order.flat = [new IcingRun(), new CoinStorm(), new BubbleChain(), new Zigzag()];
  }

  override bend(street: LevelPlan, random: () => number): LevelPlan {
    const cars: ObstaclePlan[] = [];
    for (let at = 95; at < street.length - 95; at += 30 + random() * 24) {
      const isOncoming = random() < 0.6;
      const side = isOncoming ? -1 : 1;
      cars.push({
        kind: random() < 0.3 ? "van" : "hatchback",
        at: isOncoming ? at : Math.min(at, street.length - 240),
        x: side * (Traffic.LANE + (random() - 0.5) * 2),
        yaw: isOncoming ? 0 : Math.PI,
        drive: isOncoming ? -7 - random() * 5 : 4 + random() * 3,
      });
    }
    return { ...street, obstacles: cars, props: street.props.filter(({ x }) => Math.abs(x) < 1.4) };
  }
}

export class RushHour extends Twist {
  constructor() {
    super("rush", "Rush hour", "Parked cars everywhere. Find the gaps.");
  }

  override order(order: StreetOrder): void {
    const [start, end] = order.trouble.parked;
    order.trouble = { ...order.trouble, parked: [start * 1.3 + 12, end * 1.3 + 14] };
  }
}

export class IcedOver extends Twist {
  constructor() {
    super("iced", "Iced over", "Icing from curb to curb: fast and slippery.");
  }

  override bend(street: LevelPlan): LevelPlan {
    return { ...street, lanes: [{ from: 14, to: street.length - 4, x: 0, halfWidth: StreetSection.ROAD - 0.3 }] };
  }
}

export class LowGravity extends Twist {
  constructor() {
    super("float", "Low gravity", "You weigh half. Every jump goes far.");
  }

  override order(order: StreetOrder): void {
    order.look = { ...order.look, gravity: 5.2, air: 0.5 };
    order.kit = { ...order.kit, waffles: 0.7 };
    order.shape.climbGrade = 0.1;
  }
}

export class BubbleBath extends Twist {
  constructor() {
    super("bubbles", "Bubble bath", "Power-ups all the way down.");
  }

  override bend(street: LevelPlan, random: () => number): LevelPlan {
    const extra = [];
    for (let at = 26; at < street.length - 40; at += 15 + random() * 9) {
      const kind = POWER_UP_KINDS[Math.floor(random() * POWER_UP_KINDS.length)]!;
      const x = (random() * 2 - 1) * REACH;
      if (!isWalledIn(street, at, x)) extra.push({ kind, at, x });
    }
    return { ...street, powerUps: [...street.powerUps, ...extra] };
  }
}

export class ThickFog extends Twist {
  constructor() {
    super("fog", "Thick fog", "You see 60 metres. Stay awake.");
  }

  override bend(street: LevelPlan): LevelPlan {
    return { ...street, sight: 60 };
  }
}

export class CoinRain extends Twist {
  constructor() {
    super("coins", "Coin rain", "Coins from the start to the cup.");
  }

  override bend(street: LevelPlan, random: () => number): LevelPlan {
    const rows: CoinRow[] = [];
    for (let from = 20; from < street.length - 45; from += 30) {
      const to = from + 27;
      const solid = street.obstacles.filter(({ at }) => at > from - 4 && at < to + 4);
      // Coins should not lead into a car.
      const isFree = (x: number) => solid.every((car) => Math.abs(car.x - x) > 2.1) && ![from, (from + to) / 2, to].some((at) => isWalledIn(street, at, x));
      let x = 0;
      for (let tries = 0; tries < 12 && (tries === 0 || !isFree(x)); tries++) x = (random() * 2 - 1) * REACH;
      if (!isFree(x)) continue;
      for (const shift of [-0.55, 0.55]) rows.push({ from, to, fromX: x + shift, toX: x + shift, count: 9 });
    }
    return { ...street, coins: [...street.coins, ...rows] };
  }
}

/** How big or small the donut is baked today. */
abstract class OddSize extends Twist {
  protected abstract readonly size: number;

  override season({ spec }: Bowl): void {
    spec.ringRadius *= this.size;
    spec.tubeRadius *= this.size;
  }
}

export class GiantDay extends OddSize {
  protected readonly size = 1.7;

  constructor() {
    super("giant", "Giant day", "You are a giant. Flatten everything.");
  }

  override order(order: StreetOrder): void {
    const [start, end] = order.trouble.parked;
    order.trouble = { ...order.trouble, parked: [start + 22, end + 22] };
    order.flat = [new CarPark(), new SmashAlley(), new BowlingLane()];
  }
}

export class TinyDay extends OddSize {
  protected readonly size = 0.62;

  constructor() {
    super("tiny", "Tiny day", "You are tiny. Even a cone is a wall.");
  }

  override order(order: StreetOrder): void {
    order.shape = { ...order.shape, climb: order.shape.climb * 0.7 };
  }

  override season(bowl: Bowl): void {
    super.season(bowl);
    bowl.spec.density *= 1.6; // or the wind would stop it
  }
}

export class WaffleHouse extends Twist {
  constructor() {
    super("waffles", "Waffle house", "Waffles everywhere. Enjoy the view.");
  }

  override order(order: StreetOrder): void {
    order.steep = [new WaffleJump(), new DoubleJump(), new SugarJump()];
    order.flat = [new WaffleStairs(), new MarshmallowLeap(), new WaffleStairs()];
    order.shape = { ...order.shape, climb: order.shape.climb * 0.4 }; // landings cost speed
    const [start, end] = order.trouble.parked;
    order.trouble = { ...order.trouble, parked: [start * 0.6, end * 0.6] };
  }
}

export class FreeFall extends Twist {
  constructor() {
    super("fall", "Free fall", "Almost only downhill. Hold on.");
  }

  override order(order: StreetOrder): void {
    order.shape = { ...order.shape, steep: order.shape.steep + 0.04, flat: order.shape.flat + 0.05, climb: 2.6 };
  }
}

export const EASY_START = new EasyStart();

/** Every twist that can come after the first street. */
export const TWISTS: readonly Twist[] = [
  new Traffic(),
  new RushHour(),
  new IcedOver(),
  new LowGravity(),
  new BubbleBath(),
  new ThickFog(),
  new CoinRain(),
  new GiantDay(),
  new TinyDay(),
  new WaffleHouse(),
  new FreeFall(),
];
