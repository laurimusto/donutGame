import type { Run } from "../src/game/Run";

/** A simple player. Used to check the level and the prices, not in the game. */
export class Bot {
  private wobble = 0;
  private nextWobble = 0;

  constructor(
    private readonly run: Run,
    /** 0 = random line, 1 = plans ahead well. */
    private readonly skill = 1,
    private readonly random: () => number = Math.random,
  ) {}

  play(pull = 1, maxSeconds = 240): Run {
    const { run } = this;
    run.hold(pull, 0);
    run.release();
    const dt = 1 / 60;
    for (let t = 0; t < maxSeconds && run.phase !== "over"; t += dt) {
      if (t > this.nextWobble) {
        this.nextWobble = t + 1.4;
        this.wobble = (this.random() * 2 - 1) * 4 * (1 - this.skill);
      }
      this.steer();
      this.useFizz();
      this.hopOver();
      run.advance(dt);
    }
    return run;
  }

  private steer(): void {
    const { donut, steering } = this.run;
    const s = -donut.position.z;
    const ahead = s + 5 + donut.speed * 0.9;
    const goal = this.bestLine(ahead) + this.wobble;
    const drift = donut.velocity.x * 0.75;
    steering.steer = (goal - donut.position.x - drift) / 1.6;
  }

  private bestLine(s: number): number {
    const { plan } = this.run.level;
    const smash = this.run.donut.mass > 110 ? 1.5 : -2;
    let best = 0;
    let bestScore = -Infinity;
    for (let x = -4.2; x <= 4.2; x += 0.3) {
      let score = -Math.abs(x - this.run.donut.position.x) * 0.25;
      for (const lane of plan.lanes) if (s > lane.from && s < lane.to && Math.abs(x - lane.x) < 0.5) score += 2;
      for (const ramp of plan.ramps) if (s > ramp.at - 12 && s < ramp.at + 6 && Math.abs(x - ramp.x) < 0.8) score += 1.5;
      for (const car of plan.vehicles) if (Math.abs(s - car.at) < 9 && Math.abs(x - car.x) < 2.3) score -= 8;
      for (const prop of plan.props) if (Math.abs(s - prop.at) < 6 && Math.abs(x - prop.x) < 0.9) score += smash;
      if (score > bestScore) [best, bestScore] = [x, score];
    }
    return best;
  }

  /** Hops when a parked car is right in front. */
  private hopOver(): void {
    const { donut, hop, level } = this.run;
    const s = -donut.position.z;
    const time = 0.4;
    for (const car of level.plan.vehicles) {
      const gap = car.at - 2.4 - s;
      if (gap > 0 && gap < donut.speed * time && Math.abs(car.x - donut.position.x) < 1.6) hop.request();
    }
  }

  /** Saves the soda for climbs, where the donut is about to stop. */
  private useFizz(): void {
    const { donut, fizz, level } = this.run;
    const s = -donut.position.z;
    if (s > 30 && donut.speed < 7 && level.hills.slopeAt(s) > -0.03) fizz.fire();
  }
}
