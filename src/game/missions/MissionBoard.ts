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

/** Keeps three missions open. A finished one makes room for the next. */
export class MissionBoard {
  private readonly done: Set<string>;
  private readonly progress: Map<string, number>;

  constructor(
    private readonly catalogue: readonly Mission[],
    saved: MissionSave = { done: [], progress: {} },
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
    return this.catalogue.filter(({ id }) => !this.done.has(id)).slice(0, OPEN);
  }

  private progressOf({ id }: Mission): number {
    return this.progress.get(id) ?? 0;
  }
}
