import { STREETS } from "../src/level/streets";
import { WayFinder } from "../src/level/WayFinder";
import { bakeryHill } from "../src/level/streets/bakeryHill";
for (const plan of [bakeryHill, ...STREETS]) {
  const row = [1.3, 1.1, 0.9, 0.7, 0.55].map((c) => `${c}:${new WayFinder(plan, c).isOpen}`);
  const km = plan.length / 1000;
  const n = (list: readonly unknown[]) => (list.length / km).toFixed(0).padStart(3);
  console.log(plan.id.padEnd(16), plan.length, row.join(" "), "solid/km", n(plan.obstacles), "bubbles/km", n(plan.powerUps), "syrup", n(plan.syrup), "bridges", plan.bridges.length, "gates", plan.gates.length);
}
