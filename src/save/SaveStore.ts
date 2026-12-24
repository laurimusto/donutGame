import type { ModLevels } from "../mods/ModLoadout";

export interface SaveData {
  version: 1;
  coins: number;
  best: number;
  runs: number;
  mods: ModLevels;
  muted: boolean;
}

/** Where progress is kept. The game does not care how. */
export interface SaveStore {
  load(): Promise<SaveData | null>;
  save(data: SaveData): Promise<void>;
}
