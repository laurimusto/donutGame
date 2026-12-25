/** What the game has explained already. It says everything only once. */
export class Lessons {
  private readonly known: Set<string>;

  constructor(known: readonly string[] = []) {
    this.known = new Set(known);
  }

  /** True only for the first time that anybody asks about this topic. */
  isNew(topic: string): boolean {
    if (this.known.has(topic)) return false;
    this.known.add(topic);
    return true;
  }

  knows(topic: string): boolean {
    return this.known.has(topic);
  }

  toJSON(): string[] {
    return [...this.known];
  }
}
