import { mkdir, rm, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { DailyStreet } from "../../src/level/streets/DailyStreet";
import { Darkroom } from "./Darkroom";
import { Reel } from "./Reel";
import { Script } from "./Script";

/**
 * Films a short vertical clip for TikTok, Reels and Shorts.
 *   npm run clip                          today's Daily Street
 *   npm run clip -- --street night-fair   another street
 *   npm run clip -- --stills 1,4,9        only pictures at these seconds, to look first
 */
const { values } = parseArgs({
  options: {
    street: { type: "string", default: DailyStreet.ID },
    day: { type: "string", default: DailyStreet.dayOf(new Date()) },
    seconds: { type: "string", default: "15" },
    width: { type: "string", default: "1080" },
    out: { type: "string", default: "clips" },
    stills: { type: "string" },
  },
});
const FPS = 30;
const CARD_SECONDS = 2.6;

const script = new Script(values.day, values.street, Number(values.seconds));
const room = await Darkroom.open(Number(values.width));
const file = `${values.out}/${values.day}-${values.street}`;

/** The next picture of the film. The last one says that the film is over. */
const advance = (isSeen: boolean) =>
  room.page.evaluate(([fps, card, seen]) => window.studio.advance(fps, card, seen), [FPS, CARD_SECONDS, isSeen] as const);
const picture = () => room.page.screenshot({ type: "jpeg", quality: 92 });

async function takeStills(seconds: readonly number[]): Promise<void> {
  const wanted = new Set(seconds.map((second) => Math.round(second * FPS)));
  for (let i = 0; i <= Math.max(...wanted); i++) {
    const goesOn = await advance(wanted.has(i));
    if (wanted.has(i)) await writeFile(`${file}-${(i / FPS).toFixed(1)}s.jpg`, await picture());
    if (!goesOn) break;
  }
}

async function film(): Promise<void> {
  const reel = new Reel(`${file}.silent.mp4`, FPS);
  let goesOn = true;
  for (let i = 0; goesOn; i++) {
    goesOn = await advance(true);
    await reel.add(await picture());
    if (i % FPS === 0) console.log(`${i / FPS} s filmed`);
  }
  await reel.finish();
  await writeFile(`${file}.wav`, Buffer.from(await room.page.evaluate(() => window.studio.develop()), "base64"));
  await Reel.addSound(`${file}.silent.mp4`, `${file}.wav`, `${file}.mp4`);
  await Promise.all([rm(`${file}.silent.mp4`), rm(`${file}.wav`)]);
  console.log(`${file}.mp4`);
}

try {
  await mkdir(values.out, { recursive: true });
  await room.page.evaluate((booking) => window.desk.open(booking), script.booking);
  const take = await room.page.evaluate(() => window.studio.rehearse());
  console.log(`${take.score} points, ${take.seconds.toFixed(1)} s in ${take.cuts.length} parts`);
  if (values.stills) await takeStills(values.stills.split(",").map(Number));
  else {
    await film();
    await writeFile(`${file}.txt`, script.caption(take));
  }
} finally {
  await room.close();
}
