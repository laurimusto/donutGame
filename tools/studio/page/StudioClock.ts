interface Alarm {
  at: number;
  ring: () => void;
}

/**
 * Time that only moves when the film asks for it. It drives the timers and the
 * CSS animations of the page, so a slow computer makes the same film.
 */
export class StudioClock {
  private time = 0;
  private nextId = 1;
  private readonly alarms = new Map<number, Alarm>();

  constructor() {
    const { alarms } = this;
    window.setTimeout = ((ring: () => void, wait = 0) => {
      alarms.set(this.nextId, { at: this.time + wait / 1000, ring });
      return this.nextId++;
    }) as unknown as typeof window.setTimeout;
    window.clearTimeout = ((id: number) => void alarms.delete(id)) as typeof window.clearTimeout;
  }

  /** Seconds since the start of the film. */
  get now(): number {
    return this.time;
  }

  advance(dt: number): void {
    this.time += dt;
    for (const [id, { at, ring }] of [...this.alarms]) {
      if (at > this.time) continue;
      this.alarms.delete(id);
      ring();
    }
    for (const animation of document.getAnimations()) {
      const end = Number(animation.effect?.getComputedTiming().endTime ?? 0);
      const at = Number(animation.currentTime ?? 0) + dt * 1000;
      animation.pause();
      if (at >= end) animation.finish();
      else animation.currentTime = at;
    }
  }
}
