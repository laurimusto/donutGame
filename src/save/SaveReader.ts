import type { TapeSave } from "../game/ghosts/TapeShelf";
import type { StreetRecords } from "../game/ScoreBook";
import type { TimeRecords } from "../game/TimeBook";
import type { TripSave } from "../game/trip/RoadTrip";
import type { ControlId } from "../input/controls/Control";
import type { SaveData } from "./SaveStore";

type Loose = Record<string, unknown>;

const FIRST_STREET = "bakery-hill";

/** Turns saved text back into data. Saves can be old, broken or edited by hand. */
export class SaveReader {
  /** Broken or foreign text gives null. */
  static read(text: string | null): SaveData | null {
    if (!text) return null;
    try {
      const data = SaveReader.object(JSON.parse(text));
      if (data.version === 1) return SaveReader.fromVersion1(data);
      return data.version === 2 ? SaveReader.fromVersion2(data) : null;
    } catch {
      return null;
    }
  }

  /** Version 1 knew one street and one best distance. Nobody loses progress. */
  private static fromVersion1(data: Loose): SaveData {
    const best = SaveReader.count(data.best);
    return {
      ...SaveReader.basics(data),
      street: FIRST_STREET,
      trip: null,
      records: best ? { [FIRST_STREET]: { furthest: best, top: [{ score: best, distance: best, day: "" }] } } : {},
      tapes: {},
      lessons: [],
      times: {},
      challenges: {},
      secrets: [],
      control: "swipe",
      feel: 1,
      crumbs: {},
      missions: { done: [], progress: {} },
      wardrobe: { bought: [], worn: {} },
      goods: { owned: [], receipts: [] },
      dailyBonus: "",
      shape: [],
    };
  }

  private static fromVersion2(data: Loose): SaveData {
    const missions = SaveReader.object(data.missions);
    const goods = SaveReader.object(data.goods);
    const wardrobe = SaveReader.object(data.wardrobe);
    return {
      ...SaveReader.basics(data),
      street: SaveReader.text(data.street) || FIRST_STREET,
      trip: SaveReader.trip(data.trip),
      records: SaveReader.records(data.records),
      tapes: SaveReader.tapes(data.tapes),
      lessons: SaveReader.texts(data.lessons),
      times: SaveReader.times(data.times),
      challenges: SaveReader.textLists(data.challenges),
      secrets: SaveReader.texts(data.secrets),
      control: SaveReader.control(data),
      feel: [0, 1, 2].includes(data.feel as number) ? (data.feel as number) : 1,
      crumbs: SaveReader.crumbs(data.crumbs),
      missions: { done: SaveReader.texts(missions.done), progress: SaveReader.numbers(missions.progress) },
      wardrobe: { bought: SaveReader.texts(wardrobe.bought), worn: SaveReader.textMap(wardrobe.worn) },
      goods: { owned: SaveReader.texts(goods.owned), receipts: SaveReader.texts(goods.receipts) },
      dailyBonus: SaveReader.text(data.dailyBonus),
      // Saves from before the rolling pin have none.
      shape: Array.isArray(data.shape) ? data.shape.filter((radius) => Number.isFinite(radius)) : [],
    };
  }

  private static basics(data: Loose): Pick<SaveData, "version" | "coins" | "runs" | "mods" | "muted"> {
    return {
      version: 2,
      coins: SaveReader.count(data.coins),
      runs: SaveReader.count(data.runs),
      mods: SaveReader.numbers(data.mods),
      muted: data.muted === true,
    };
  }

  /** Until version 0.6.0 there was the finger, and a switch for tilting. */
  private static control({ control, tilts }: Loose): ControlId {
    if (control === "swipe" || control === "buttons" || control === "tilt") return control;
    return tilts === true ? "tilt" : "swipe";
  }

  private static records(value: unknown): StreetRecords {
    const records: StreetRecords = {};
    for (const [street, raw] of Object.entries(SaveReader.object(value))) {
      const record = SaveReader.object(raw);
      const top = (Array.isArray(record.top) ? record.top : []).map(SaveReader.object).map((entry) => ({
        score: SaveReader.count(entry.score),
        distance: SaveReader.count(entry.distance),
        day: SaveReader.text(entry.day),
      }));
      records[street] = { furthest: SaveReader.count(record.furthest), top: top.sort((a, b) => b.score - a.score).slice(0, 5) };
    }
    return records;
  }

  /** Saves from before the ghosts have none. */
  private static tapes(value: unknown): Record<string, TapeSave> {
    const tapes = Object.entries(SaveReader.object(value)).map(([street, raw]) => {
      const { day, edition, marks } = SaveReader.object(raw);
      return [street, { day: SaveReader.text(day), edition: SaveReader.count(edition), marks: Array.isArray(marks) ? marks.filter(Number.isFinite) : [] }];
    });
    return Object.fromEntries(tapes) as Record<string, TapeSave>;
  }

  /** Saves from before the time records have none. */
  private static times(value: unknown): TimeRecords {
    const times = Object.entries(SaveReader.object(value)).flatMap(([street, raw]) => {
      const { seconds, splits, edition } = SaveReader.object(raw);
      const isTime = typeof seconds === "number" && Number.isFinite(seconds) && seconds > 0;
      return isTime ? [[street, { seconds, splits: Array.isArray(splits) ? splits.filter(Number.isFinite) : [], edition: SaveReader.count(edition) }]] : [];
    });
    return Object.fromEntries(times) as TimeRecords;
  }

  private static textLists(value: unknown): Record<string, string[]> {
    return Object.fromEntries(Object.entries(SaveReader.object(value)).map(([key, list]) => [key, SaveReader.texts(list)]));
  }

  private static crumbs(value: unknown): Record<string, number[]> {
    const crumbs = Object.entries(SaveReader.object(value)).map(([street, found]) => [street, Array.isArray(found) ? found.filter(Number.isInteger) : []]);
    return Object.fromEntries(crumbs) as Record<string, number[]>;
  }

  /** Saves from before the road trips have none. A trip without donuts is over. */
  private static trip(value: unknown): TripSave | null {
    const trip = SaveReader.object(value);
    const donuts = SaveReader.count(trip.donuts);
    if (donuts === 0) return null;
    return {
      seed: SaveReader.count(trip.seed),
      stop: Math.max(1, SaveReader.count(trip.stop)),
      donuts,
      banked: SaveReader.count(trip.banked),
      here: SaveReader.count(trip.here),
      taken: SaveReader.texts(trip.taken),
      isChoosing: trip.isChoosing === true,
    };
  }

  private static object(value: unknown): Loose {
    return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Loose) : {};
  }

  private static count(value: unknown): number {
    return Math.max(0, Math.floor(Number(value) || 0));
  }

  private static text(value: unknown): string {
    return typeof value === "string" ? value : "";
  }

  private static texts(value: unknown): string[] {
    return Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
  }

  private static textMap(value: unknown): Record<string, string> {
    const entries = Object.entries(SaveReader.object(value)).filter(([, item]) => typeof item === "string");
    return Object.fromEntries(entries) as Record<string, string>;
  }

  private static numbers(value: unknown): Record<string, number> {
    const entries = Object.entries(SaveReader.object(value)).filter(([, item]) => Number.isFinite(item));
    return Object.fromEntries(entries) as Record<string, number>;
  }
}
