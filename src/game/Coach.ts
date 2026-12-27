import type { DonutMod } from "../mods/DonutMod";
import type { ModLoadout } from "../mods/ModLoadout";
import type { Run } from "./Run";

export interface Advice {
  /** What went wrong, in one short sentence. */
  text: string;
  /** The upgrade that fixes it. */
  mod: DonutMod;
}

interface Trouble {
  mod: string;
  text: string;
  happened(run: Run): boolean;
}

/** Worst trouble first. */
const TROUBLES: readonly Trouble[] = [
  { mod: "crust", text: "Your donut broke. A crust holds it together.", happened: (run) => run.isShredded },
  { mod: "crust", text: "A crash ended your run.", happened: (run) => run.endedByCrash },
  { mod: "pin", text: "Your donut is lumpy: it hops and slides.", happened: (run) => run.spec.kneading < 0.4 },
  { mod: "jelly", text: "You fell through a hole. Jump right before it.", happened: (run) => run.tally.holes > 0 },
  { mod: "studs", text: "You fell off a bridge. Sharper steering helps.", happened: (run) => run.tally.falls > run.tally.holes },
  { mod: "band", text: "The start was too weak.", happened: (run) => !run.reachedCup && run.distance < 260 },
  { mod: "dough", text: "The things you hit took your speed.", happened: ({ world }) => world.energy.biggest === "crashes" },
  { mod: "studs", text: "You slid sideways a lot.", happened: ({ world }) => world.energy.biggest === "sliding" },
  { mod: "posts", text: "You needed more speed for the climb.", happened: (run) => !run.reachedCup && run.steepness < 0 },
  { mod: "glaze", text: "Rolling ate your speed.", happened: (run) => !run.reachedCup },
  { mod: "runway", text: "A faster start gets you further.", happened: (run) => !run.reachedCup },
  { mod: "fizz", text: "You ran out of speed on flat road.", happened: (run) => !run.reachedCup },
  { mod: "gold", text: "Your coins could be worth more.", happened: (run) => run.tally.coins >= 25 },
  { mod: "honey", text: "You rolled past a lot of coins.", happened: () => true },
];

/** Looks at a run and says which upgrade would have helped most. */
export class Coach {
  constructor(private readonly loadout: ModLoadout) {}

  /** Null when everything that could help is already at the top level. */
  advise(run: Run): Advice | null {
    for (const { mod: id, text, happened } of TROUBLES) {
      const mod = this.loadout.catalogue.find((candidate) => candidate.id === id);
      if (mod && !this.loadout.isMaxed(mod) && happened(run)) return { text, mod };
    }
    return null;
  }
}
