import { Capacitor } from "@capacitor/core";
import "@fontsource/bagel-fat-one/latin.css";
import { Game } from "./game/Game";
import { PlayerProfile } from "./game/PlayerProfile";
import { DragInput } from "./input/DragInput";
import { Keyboard } from "./input/Keyboard";
import { bakeryHill } from "./level/bakeryHill";
import { Level } from "./level/Level";
import { MOD_CATALOGUE } from "./mods/catalogue";
import { createHaptics } from "./platform/Haptics";
import { GameScene } from "./render/GameScene";
import { TextureLibrary } from "./render/TextureLibrary";
import { BrowserSaveStore, NativeSaveStore } from "./save/stores";
import "./ui/ui.css";

const RING_LENGTH = 276.5; // px, length of the loading ring

/** Creates every object once and connects them. No game rules live here. */
async function boot(): Promise<void> {
  const loading = document.querySelector<HTMLElement>("#loading")!;
  const ring = loading.querySelector<SVGCircleElement>(".icing")!;
  const canvas = document.querySelector<HTMLCanvasElement>("#view")!;
  const store = Capacitor.isNativePlatform() ? new NativeSaveStore() : new BrowserSaveStore();

  try {
    const [textures, saved] = await Promise.all([
      TextureLibrary.load("textures/", (done) => (ring.style.strokeDashoffset = String(RING_LENGTH * (1 - done)))),
      store.load(),
      document.fonts.load('64px "Bagel Fat One"').catch(() => []),
    ]);
    const level = new Level(bakeryHill);
    const scene = new GameScene(canvas, textures, level);
    const game = new Game({
      level,
      scene,
      store,
      profile: new PlayerProfile(MOD_CATALOGUE, saved),
      input: new DragInput(canvas),
      keyboard: new Keyboard(window),
      haptics: createHaptics(),
      uiRoot: document.querySelector<HTMLElement>("#ui")!,
    });

    window.addEventListener("resize", () => scene.stage.resize());
    window.addEventListener("pointerup", () => game.sound.unlock());
    // iOS may take the graphics memory back while the app is in the background.
    canvas.addEventListener("webglcontextlost", () => location.reload());
    document.addEventListener("visibilitychange", () => (document.hidden ? game.pause() : game.resume()));
    await scene.stage.warmUp(textures);
    if (import.meta.env.DEV) Object.assign(window, { game });
    game.start();
    loading.classList.add("done");
  } catch (error) {
    console.error(error);
    loading.querySelector("span")!.textContent = "The 3D view could not start. Close the game and open it again.";
  }
}

void boot();
