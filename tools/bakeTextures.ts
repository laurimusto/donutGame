import { fileURLToPath } from "node:url";
import { Brick, Icing, Plaster, RoofTiles, Siding, Wood } from "./textures/buildings";
import { Dough } from "./textures/Dough";
import { Leaves, RoadPaint } from "./textures/Leaves";
import { Sky } from "./textures/Sky";
import { Asphalt, Cobbles, Grass, Pavement } from "./textures/street";
import { TextureBaker } from "./textures/TextureBaker";

/** `npm run textures` bakes everything. Add names to bake only those. */
const folder = fileURLToPath(new URL("../public/textures", import.meta.url));
const baker = new TextureBaker(folder);
const only = process.argv.slice(2);

const timed = async (name: string, work: () => Promise<void>) => {
  if (only.length && !only.includes(name)) return;
  const start = performance.now();
  await work();
  console.log(`${name.padEnd(10)} ${((performance.now() - start) / 1000).toFixed(1)} s`);
};

for (const Material of [Dough, Icing, Asphalt, Cobbles, Pavement, Grass, Brick, Plaster, Siding, RoofTiles, Wood]) {
  const texture = new Material();
  await timed(texture.name, () => baker.bake(texture));
}
await timed("leaves", () => baker.save(new Leaves()));
await timed("paint", () => baker.save(new RoadPaint()));
await timed("sky", () => baker.save(new Sky()));
