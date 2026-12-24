import type { EndlessMissions } from "./EndlessMissions";
import type { Mission, RunFacts } from "./Mission";

export interface MissionSave {
  done: string[];
  progress: Record<string, number>;
}

export interface MissionStatus {
  mission: Mission;
  /** 0..1 */
  share: number;
}

const OPEN = 3;
/** So whoever only wants to roll always has one mission for that. */
const MOST_DETOURS = 2;

/** Keeps three missions open. A finished one makes room for the next. */
export class MissionBoard {
  private readonly done: Set<string>;
  private readonly progress: Map<string, number>;

  constructor(
    private readonly catalogue: readonly Mission[],
    saved: MissionSave = { done: [], progress: {} },
    /** What comes after the last one of the catalogue. */
    private readonly endless: EndlessMissions | null = null,
  ) {
    this.done = new Set(saved.done);
    this.progress = new Map(Object.entries(saved.progress));
  }

  get open(): MissionStatus[] {
    return this.openMissions.map((mission) => ({ mission, share: Math.min(1, this.progressOf(mission) / mission.goal) }));
  }

  get doneCount(): number {
    return this.done.size;
  }

  /** Looks at a run and returns the missions it finished. */
  review(run: RunFacts): Mission[] {
    const finished: Mission[] = [];
    for (const mission of this.openMissions) {
      const progress = mission.advance(this.progressOf(mission), run);
      this.progress.set(mission.id, progress);
      if (!mission.isDone(progress)) continue;
      finished.push(mission);
    }
    for (const { id } of finished) {
      this.done.add(id);
      this.progress.delete(id);
    }
    return finished;
  }

  toJSON(): MissionSave {
    return { done: [...this.done], progress: Object.fromEntries(this.progress) };
  }

  private get openMissions(): Mission[] {
    const open: Mission[] = [];
    const add = (mission: Mission) => {
      const hasRoom = !mission.isDetour || open.filter(({ isDetour }) => isDetour).length < MOST_DETOURS;
      if (open.length < OPEN && hasRoom && !this.done.has(mission.id)) open.push(mission);
    };
    this.catalogue.forEach(add);
    for (let i = 0; this.endless && open.length < OPEN; i++) {
      const mission = this.endless.at(i);
      // Whoever does not like one kind of mission does not get a second one of that kind.
      if (open.every(({ family }) => family !== mission.family)) add(mission);
    }
    return open;
  }

  private progressOf({ id }: Mission): number {
    return this.progress.get(id) ?? 0;
  }
}
