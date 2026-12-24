import { Preferences } from "@capacitor/preferences";
import type { SaveData, SaveStore } from "./SaveStore";

const KEY = "donut-downhill";

/** Turns saved text back into data. Broken or foreign text gives null. */
export function parseSave(text: string | null): SaveData | null {
  if (!text) return null;
  try {
    const data = JSON.parse(text) as Partial<SaveData>;
    if (data.version !== 1) return null;
    const count = (value: unknown) => Math.max(0, Math.floor(Number(value) || 0));
    return {
      version: 1,
      coins: count(data.coins),
      best: count(data.best),
      runs: count(data.runs),
      mods: typeof data.mods === "object" && data.mods ? data.mods : {},
      muted: data.muted === true,
    };
  } catch {
    return null;
  }
}

/** For browsers. A private window may forbid storage: then nothing is kept. */
export class BrowserSaveStore implements SaveStore {
  async load(): Promise<SaveData | null> {
    try {
      return parseSave(localStorage.getItem(KEY));
    } catch {
      return null;
    }
  }

  async save(data: SaveData): Promise<void> {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      // Playing still works, only without saved progress.
    }
  }
}

/** For the iOS app. iOS may clear web storage, but not these preferences. */
export class NativeSaveStore implements SaveStore {
  async load(): Promise<SaveData | null> {
    return parseSave((await Preferences.get({ key: KEY })).value);
  }

  async save(data: SaveData): Promise<void> {
    await Preferences.set({ key: KEY, value: JSON.stringify(data) });
  }
}
