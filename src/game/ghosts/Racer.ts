import type { Medal } from "../Rivals";
import type { RunTape } from "./RunTape";

/** Somebody who rolls next to the player. You see them, but you cannot touch them. */
export interface Racer {
  readonly name: string;
  /** The medal it holds, or null for an old run of the player. */
  readonly medal: Medal | null;
  readonly tape: RunTape;
}
