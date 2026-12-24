import { Preferences } from "@capacitor/preferences";
import { SaveReader } from "./SaveReader";
import type { SaveData, SaveStore } from "./SaveStore";

const KEY = "donut-downhill";

/** For browsers. A private window may forbid storage: then nothing is kept. */
export class BrowserSaveStore implements SaveStore {
  async load(): Promise<SaveData | null> {
    try {
      return SaveReader.read(localStorage.getItem(KEY));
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
    return SaveReader.read((await Preferences.get({ key: KEY })).value);
  }

  async save(data: SaveData): Promise<void> {
    await Preferences.set({ key: KEY, value: JSON.stringify(data) });
  }
}
