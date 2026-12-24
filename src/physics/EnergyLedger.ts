export type EnergyLoss = "rolling" | "wind" | "sliding" | "crashes";

/** Book-keeping: where did the energy of the donut go? In joules. */
export class EnergyLedger {
  private readonly lost: Record<EnergyLoss, number> = { rolling: 0, wind: 0, sliding: 0, crashes: 0 };

  add(kind: EnergyLoss, joules: number): void {
    if (joules > 0) this.lost[kind] += joules;
  }

  get total(): number {
    return this.lost.rolling + this.lost.wind + this.lost.sliding + this.lost.crashes;
  }

  /** Part of all losses, 0..1. */
  share(kind: EnergyLoss): number {
    return this.total > 0 ? this.lost[kind] / this.total : 0;
  }

  get biggest(): EnergyLoss {
    const kinds = Object.keys(this.lost) as EnergyLoss[];
    return kinds.reduce((a, b) => (this.lost[b] > this.lost[a] ? b : a));
  }
}
