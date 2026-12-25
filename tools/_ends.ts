import { Run } from "../src/game/Run";
import { Level } from "../src/level/Level";
import { STREETS } from "../src/level/streets";
import { MOD_CATALOGUE } from "../src/mods/catalogue";
import { ModLoadout } from "../src/mods/ModLoadout";
import { seededRandom } from "../src/seededRandom";
import { Bot } from "./Bot";
const which = process.argv[2]!.split(",").map(Number);
const lv = Number(process.argv[3] ?? 8);
const skill = Number(process.argv[4] ?? 0.9);
const n = Number(process.argv[5] ?? 16);
for (const i of which) {
  const plan = STREETS[i]!;
  const level = new Level(plan);
  const mods = Object.fromEntries(MOD_CATALOGUE.map(({ id }) => [id, lv]));
  const ends: string[] = [];
  const saves: string[] = [];
  let cups = 0, falls = 0, bridges = 0; const scores: number[] = [];
  for (let seed = 1; seed <= n; seed++) {
    level.luck = seededRandom(seed); level.reset();
    const run = new Run(level, new ModLoadout(MOD_CATALOGUE, mods).build());
    run.listener = { onCoin() {}, onSmash() {}, onPad() {}, onPowerUp() {}, onCrumb() {}, onCrush() {}, onStunt() {}, onImpact() {}, onSplash() {}, onBridge() {}, onLuck() {},
      onSave: () => { const s = -run.donut.position.z; const o = level.obstacles.filter((q) => Math.abs(q.at - s) < 4).sort((a, b) => Math.abs(a.x - run.donut.position.x) - Math.abs(b.x - run.donut.position.x))[0]; saves.push(`${s.toFixed(0)}${o ? o.plan.kind[0] + (o.motion ? "*" : "") : "?"}`); } };
    new Bot(run, skill, seededRandom(seed * 7)).play();
    scores.push(run.score); falls += run.tally.falls; bridges += run.tally.bridges;
    if (run.reachedCup) { cups++; continue; }
    const s = -run.donut.position.z;
    const o = level.obstacles.filter((q) => Math.abs(q.at - s) < 6).sort((a, b) => Math.abs(a.x - run.donut.position.x) - Math.abs(b.x - run.donut.position.x))[0];
    ends.push(`${run.distance.toFixed(0)}${run.endedByCrash ? "C" : "s"}${o ? o.plan.kind + (o.motion ? "*" : "") : ""}`);
  }
  scores.sort((a, b) => a - b);
  console.log(`${plan.id} lv${lv} skill ${skill}: cups ${cups}/${n}, bridges ${bridges}, falls ${falls}, score low ${scores[0]} mid ${scores[n >> 1]} top ${scores[n - 1]}\n  ends ${ends.sort((a, b) => parseInt(a) - parseInt(b)).join(" ")}\n  saves ${saves.sort((a, b) => parseInt(a) - parseInt(b)).join(" ")}`);
}
