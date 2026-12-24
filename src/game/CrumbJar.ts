/** The golden crumbs that the player has found, street by street. */
export class CrumbJar {
  private readonly found = new Map<string, Set<number>>();

  constructor(saved: Record<string, number[]> = {}) {
    for (const [street, crumbs] of Object.entries(saved)) this.found.set(street, new Set(crumbs));
  }

  on(street: string): ReadonlySet<number> {
    return this.found.get(street) ?? new Set();
  }

  get total(): number {
    return [...this.found.values()].reduce((sum, { size }) => sum + size, 0);
  }

  /** Returns false for one that is already in the jar. */
  add(street: string, crumb: number): boolean {
    const crumbs = this.found.get(street) ?? new Set();
    this.found.set(street, crumbs);
    if (crumbs.has(crumb)) return false;
    crumbs.add(crumb);
    return true;
  }

  toJSON(): Record<string, number[]> {
    return Object.fromEntries([...this.found].map(([street, crumbs]) => [street, [...crumbs].sort()]));
  }
}
