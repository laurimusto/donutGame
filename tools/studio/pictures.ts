import { mkdir } from "node:fs/promises";
import sharp from "sharp";
import { STREETS } from "../../src/level/streets";
import { DailyStreet } from "../../src/level/streets/DailyStreet";
import { collage } from "./collage";
import { Darkroom } from "./Darkroom";
import { Script } from "./Script";

/** Takes the small pictures for the street list and the Looks sheet from the game itself. Name streets to do only those. */
const PLACES: Record<string, number> = {
  "bakery-hill": 150,
  "winter-market": 150,
  "candy-forest": 330,
  "harbour-run": 210,
  "cinnamon-canyon": 150,
  "farm-road": 145,
  "rainy-avenue": 230,
  "night-fair": 118,
  "lava-cake-peak": 92,
  "moon-cake": 150,
  "donut-beach": 85,
  "foggy-moor": 110,
  "frozen-lake": 40,
  "midnight-fridge": 85,
  "toy-room": 150,
  "neon-arcade": 96,
  "cloud-nine": 84,
};

await Promise.all(["public/streets", "public/toppings"].map((folder) => mkdir(folder, { recursive: true })));
const wanted = process.argv.slice(2);
for (const { id, theme } of STREETS.filter((street) => wanted.length === 0 || wanted.includes(street.id))) {
  const room = await Darkroom.open(720);
  const { booking } = new Script(DailyStreet.dayOf(new Date(0)), id, 15);
  await room.page.evaluate((order) => window.desk.open(order), { ...booking, outfit: {}, mods: { pin: 10, band: 6, studs: 6, glaze: 4 } });
  await room.page.evaluate((metres) => window.studio.postcard(metres), PLACES[id]!);
  await sharp(await room.page.screenshot()).extract({ left: 40, top: 366, width: 640, height: 640 }).resize(224).webp({ quality: 80 }).toFile(`public/streets/${theme}.webp`);
  await room.close();
}
// A road trip has no street of its own, so its picture shows some of the places.
await collage(["candy", "desert", "night"].map((theme) => `public/streets/${theme}.webp`), "public/streets/trip.webp");
await collage(["neon", "sky", "toys"].map((theme) => `public/streets/${theme}.webp`), "public/streets/endless.webp");

const room = await Darkroom.open(360);
for (const [shape, address] of await room.page.evaluate(() => window.desk.photos())) {
  await sharp(Buffer.from(address.slice(address.indexOf(",") + 1), "base64")).webp({ quality: 88 }).toFile(`public/toppings/${shape}.webp`);
}
await room.close();
