import type { TapeSave } from "../game/ghosts/TapeShelf";
import type { MissionSave } from "../game/missions/MissionBoard";
import type { TimeRecords } from "../game/TimeBook";
import type { TripSave } from "../game/trip/RoadTrip";
import type { ControlId } from "../input/controls/Control";
import type { StreetRecords } from "../game/ScoreBook";
import type { WardrobeSave } from "../looks/Wardrobe";
import type { ModLevels } from "../mods/ModLoadout";
import type { GoodsSave } from "../shop/Goods";

export interface SaveData {
  version: 2;
  coins: number;
  runs: number;
  mods: ModLevels;
  /** The outline the player drew, as shares of the radius. Empty = round. */
  shape: number[];
  muted: boolean;
  /** Street the player rolled on last. */
  street: string;
  /** The road trip that is still going on. */
  trip: TripSave | null;
  records: StreetRecords;
  /** The best run on every street. */
  tapes: Record<string, TapeSave>;
  /** What the game has explained already. */
  lessons: string[];
  /** Best times to the coffee. */
  times: TimeRecords;
  /** Challenges that are met, by street. */
  challenges: Record<string, string[]>;
  secrets: string[];
  /** How the player steers. */
  control: ControlId;
  /** How much one move of the hand does: 0 = calm, 1 = normal, 2 = quick. */
  feel: number;
  /** Golden crumbs that were found, by street. */
  crumbs: Record<string, number[]>;
  missions: MissionSave;
  wardrobe: WardrobeSave;
  goods: GoodsSave;
  /** Last day the Daily Street bonus was paid. */
  dailyBonus: string;
}

/** Where progress is kept. The game does not care how. */
export interface SaveStore {
  load(): Promise<SaveData | null>;
  save(data: SaveData): Promise<void>;
}
