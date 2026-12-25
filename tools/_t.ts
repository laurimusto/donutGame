import { STREETS } from "../src/level/streets";
import { donutSchool } from "../src/level/streets/donutSchool";
import { traitsOf } from "../src/level/traits";
for (const p of [...STREETS, donutSchool]) console.log(p.id.padEnd(16), p.length, "pads/km", (p.pads.length/p.length*1000).toFixed(1), "lava", p.lava?.length ?? "-", "|", traitsOf(p).map((t) => (t.isGood ? "+" : "-") + t.text).join(", "));
