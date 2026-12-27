import { Vector3 } from "three";
import { vi } from "vitest";
import { Run, type RunListener } from "../../src/game/Run";
import { Level } from "../../src/level/Level";
import type { LevelPlan } from "../../src/level/LevelPlan";
import { DonutSpec } from "../../src/mods/DonutSpec";
import { Surface } from "../../src/physics/Surface";

/** A long, almost flat road with nothing on it. */
export const EMPTY_ROAD: LevelPlan = {
  id: "test", name: "Test", about: "", theme: "spring", medals: [1, 2, 3], length: 900, road: Surface.Asphalt,
  hills: [[-40, 0.4], [0, 0], [300, -3], [930, -9.3]],
  paving: [], lanes: [], syrup: [], ramps: [], pads: [], powerUps: [], props: [], obstacles: [], coins: [],
  bridges: [], gates: [], walls: [], boards: [],
};

export interface Roll {
  /** m/s */
  speed?: number;
  /** 1 = a round donut. */
  kneading?: number;
  x?: number;
  /** Metres from the slingshot. */
  from?: number;
}

/** A donut that already rolls down the empty road, with the things from `plan` on it. */
export function rolling(plan: Partial<LevelPlan> = {}, { speed = 15, kneading = 1, x = 0, from = 20 }: Roll = {}): Run {
  const spec = new DonutSpec();
  spec.kneading = kneading;
  const level = new Level({ ...EMPTY_ROAD, ...plan });
  const run = new Run(level, spec);
  run.hold(1, 0);
  run.release();
  while (run.band.isHooked) run.advance(1 / 240);
  const { donut } = run;
  donut.reset(new Vector3(x, level.hills.heightAt(from) + donut.shape.outerRadius, -from));
  donut.setMotion(new Vector3(0, 0, -speed), new Vector3(-speed / donut.shape.outerRadius, 0, 0));
  return run;
}

/** Rolls on for `seconds` as seen on the screen. `watch` looks at every frame. */
export const after = (run: Run, seconds: number, watch: (run: Run) => void = () => {}): Run => {
  for (let t = 0; t < seconds; t += 1 / 60) {
    run.advance(1 / 60);
    watch(run);
  }
  return run;
};

export const listen = (run: Run) => {
  const listener = {
    onCoin: vi.fn(), onSmash: vi.fn(), onPad: vi.fn(), onPowerUp: vi.fn(), onCrumb: vi.fn(), onCrush: vi.fn(), onStunt: vi.fn(),
    onBridge: vi.fn(), onLeap: vi.fn(), onTreasure: vi.fn(), onLuck: vi.fn(), onImpact: vi.fn(), onSave: vi.fn(), onShred: vi.fn(), onSplash: vi.fn(),
  } satisfies RunListener;
  run.listener = listener;
  return listener;
};
