import { mkdir } from "node:fs/promises";
import sharp from "sharp";
import { STREETS } from "../../src/level/streets";
import { DailyStreet } from "../../src/level/streets/DailyStreet";
import { Darkroom } from "./Darkroom";
import { Script } from "./Script";

/** Takes the small pictures for the street list and the Looks sheet from the game itself. */
const PLACES: Record<string, number> = { "bakery-hill": 150, "winter-market": 150, "harbour-run": 118, "farm-road": 232, "night-fair": 118 };

await Promise.all(["public/streets", "public/toppings"].map((folder) => mkdir(folder, { recursive: true })));
for (const { id, theme } of STREETS) {
  const room = await Darkroom.open(720);
  const { booking } = new Script(DailyStreet.dayOf(new Date(0)), id, 15);
  await room.page.evaluate((order) => window.desk.open(order), { ...booking, outfit: {}, mods: { band: 6, studs: 6, glaze: 4 } });
  await room.page.evaluate((metres) => window.studio.postcard(metres), PLACES[id]!);
  await sharp(await room.page.screenshot()).extract({ left: 40, top: 366, width: 640, height: 640 }).resize(224).webp({ quality: 80 }).toFile(`public/streets/${theme}.webp`);
  await room.close();
}

const room = await Darkroom.open(360);
for (const [shape, address] of await room.page.evaluate(() => window.desk.photos())) {
  await sharp(Buffer.from(address.slice(address.indexOf(",") + 1), "base64")).webp({ quality: 88 }).toFile(`public/toppings/${shape}.webp`);
}
await room.close();
