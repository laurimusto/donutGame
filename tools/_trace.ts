import { Run } from "../src/game/Run";
import { Level } from "../src/level/Level";
import { STREETS } from "../src/level/streets";
import { MOD_CATALOGUE } from "../src/mods/catalogue";
import { ModLoadout } from "../src/mods/ModLoadout";
import { seededRandom } from "../src/seededRandom";
import { Bot } from "./Bot";
const [i, lv, skill, seed, from, to] = process.argv.slice(2).map(Number) as [number, number, number, number, number, number];
const plan = STREETS[i]!;
const level = new Level(plan);
level.luck = seededRandom(seed); level.reset();
const run = new Run(level, new ModLoadout(MOD_CATALOGUE, Object.fromEntries(MOD_CATALOGUE.map(({ id }) => [id, lv]))).build());
const near = (at: number) => at > from - 5 && at < to + 5;
console.log("obstacles", level.obstacles.filter((o) => near(o.at)).map((o) => `${o.plan.kind}@${o.at.toFixed(0)},${o.x.toFixed(1)}±${o.halfSpan.toFixed(1)}`).join(" "));
console.log("lanes", plan.lanes.filter((l) => l.to > from && l.from < to).map((l) => `${l.from.toFixed(0)}-${l.to.toFixed(0)},${l.x.toFixed(1)}`).join(" "), "pads", plan.pads.filter((p) => near(p.at)).map((p) => `${p.at.toFixed(0)},${p.x.toFixed(1)}`).join(" "), "ramps", plan.ramps.filter((p) => near(p.at)).map((p) => `${p.at.toFixed(0)},${p.x.toFixed(1)}`).join(" "), "bubbles", plan.powerUps.filter((p) => near(p.at)).map((p) => `${p.kind}${p.at.toFixed(0)},${p.x.toFixed(1)}`).join(" "), "bridges", plan.bridges.filter((b) => b.at < to && b.at + b.length > from).map((b) => `${b.at.toFixed(0)}-${(b.at + b.length).toFixed(0)},${b.x.toFixed(1)}`).join(" "), "gates", plan.gates.filter((g) => near(g.at)).map((g) => g.at.toFixed(0)).join(" "));
const bot = new Bot(run, skill, seededRandom(seed * 7));
run.hold(1, 0); run.release();
let t = 0, next = from;
while (run.phase !== "over" && !run.reachedCup && t < 200) {
  bot.think(1 / 60); run.advance(1 / 60); t += 1 / 60;
  const s = -run.donut.position.z;
  if (s > to) break;
  if (s >= next) { next = s + 3; console.log(`s ${s.toFixed(0)} x ${run.donut.position.x.toFixed(2)} vx ${run.donut.velocity.x.toFixed(1)} v ${run.donut.speed.toFixed(1)} goal ${(bot as unknown as { goal: number }).goal.toFixed(1)} steer ${run.steering.steer.toFixed(2)} ${run.world.footing.isRolling ? "" : "AIR"} ${run.world.footing.surface.name} saves ${run.tally.saves} ${run.bridge ? "UP" : ""}`); }
}
