import { Capacitor } from "@capacitor/core";
import "@fontsource/bagel-fat-one/latin.css";
import { AdBreaks } from "./ads/AdBreaks";
import { createAds } from "./ads/createAds";
import { SoundKit } from "./audio/SoundKit";
import { Game } from "./game/Game";
import { RivalTapes } from "./game/ghosts/RivalTapes";
import { PlayerProfile } from "./game/PlayerProfile";
import { TripRoute } from "./game/trip/TripRoute";
import { ControlKit } from "./input/controls/ControlKit";
import { DragInput } from "./input/DragInput";
import { Keyboard } from "./input/Keyboard";
import { Tilt } from "./input/Tilt";
import { Level } from "./level/Level";
import { STREETS } from "./level/streets";
import { DailyStreet } from "./level/streets/DailyStreet";
import { EndlessStreet } from "./level/streets/EndlessStreet";
import { donutSchool } from "./level/streets/donutSchool";
import { MOD_CATALOGUE } from "./mods/catalogue";
import { createHaptics } from "./platform/Haptics";
import { createLeaderboard } from "./platform/Leaderboard";
import { createSharer } from "./platform/Sharer";
import { StepCounter, stepSender } from "./platform/StepCounter";
import { GameScene } from "./render/GameScene";
import { TextureLibrary } from "./render/TextureLibrary";
import { BrowserSaveStore, NativeSaveStore } from "./save/stores";
import { PRODUCTS, SMALL_BAG } from "./shop/catalogue";
import { createShop } from "./shop/createShop";
import { Till } from "./shop/Till";
import { Curtain } from "./ui/Curtain";
import "./ui/ui.css";

/** Creates every object once and connects them. No game rules live here. */
async function boot(): Promise<void> {
  const curtain = new Curtain(document.querySelector<HTMLElement>("#loading")!);
  const canvas = document.querySelector<HTMLCanvasElement>("#view")!;
  const store = Capacitor.isNativePlatform() ? new NativeSaveStore() : new BrowserSaveStore();

  try {
    const [saved] = await Promise.all([store.load(), document.fonts.load('64px "Bagel Fat One"').catch(() => [])]);
    const profile = new PlayerProfile(MOD_CATALOGUE, saved);
    const daily = DailyStreet.today();
    const journey = EndlessStreet.fresh();
    const planOf = (street: string) => {
      if (street === DailyStreet.ID) return daily.plan;
      if (street === EndlessStreet.ID) return journey.world(1);
      return (street === TripRoute.ID ? profile.trip?.stop.plan : profile.atlas.find(street)) ?? STREETS[0]!;
    };
    // Whoever has never rolled starts at school.
    const isNew = saved === null || (profile.runs === 0 && !profile.lessons.knows(donutSchool.id));
    const level = new Level(isNew ? donutSchool : planOf(profile.street));
    const rivalTapes = new RivalTapes("ghosts/");
    // The shop and the ads get ready while the pictures load.
    const [scene, , shop, ads] = await Promise.all([
      GameScene.create(canvas, new TextureLibrary("textures/"), level, (done) => (curtain.progress = done)),
      rivalTapes.load(level.plan.id),
      createShop(PRODUCTS),
      createAds(document.body),
    ]);
    const till = new Till(shop, PRODUCTS, SMALL_BAG, profile, () => store.save(profile.toSave()));
    const keyboard = new Keyboard(window);
    const tilt = new Tilt(window);
    const steps = new StepCounter(stepSender(import.meta.env.VITE_COUNT_URL ?? ""), profile.lessons);
    const game = new Game({
      level,
      daily,
      journey,
      scene,
      profile,
      store,
      rivalTapes,
      till,
      curtain,
      sound: new SoundKit(profile.muted),
      input: new DragInput(canvas),
      keyboard,
      controls: new ControlKit(tilt, keyboard),
      ads,
      breaks: new AdBreaks(profile),
      haptics: createHaptics(),
      leaderboard: createLeaderboard(),
      sharer: createSharer(import.meta.env.VITE_SHARE_LINK ?? ""),
      steps,
      uiRoot: document.querySelector<HTMLElement>("#ui")!,
    });

    window.addEventListener("resize", () => scene.stage.resize());
    window.addEventListener("pointerup", () => {
      game.sound.unlock();
      // An iPhone only lets a page feel the tilt after a tap, every time it is opened.
      if (profile.control === "tilt") void tilt.turnOn();
    });
    // iOS may take the graphics memory back while the app is in the background.
    canvas.addEventListener("webglcontextlost", () => location.reload());
    document.addEventListener("visibilitychange", () => (document.hidden ? game.pause() : game.resume()));
    if (import.meta.env.DEV) Object.assign(window, { game });
    game.start();
    curtain.rise();
    if (isNew) {
      steps.welcome();
      await store.save(profile.toSave());
    }
  } catch (error) {
    console.error(error);
    curtain.fail("The 3D view could not start. Close the game and open it again.");
  }
}

void boot();
