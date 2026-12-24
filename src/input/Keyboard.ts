/** Keys that are held down. For playing on a computer. */
export class Keyboard {
  private readonly held = new Set<string>();
  onPress: ((key: string) => void) | null = null;

  constructor(target: Window) {
    target.addEventListener("keydown", (event) => {
      if (event.repeat || event.target instanceof HTMLButtonElement) return;
      this.held.add(event.code);
      this.onPress?.(event.code);
    });
    target.addEventListener("keyup", (event) => this.held.delete(event.code));
    target.addEventListener("blur", () => this.held.clear());
  }

  /** -1 = left, 1 = right, 0 = nothing pressed. */
  get steer(): number {
    const left = this.held.has("ArrowLeft") || this.held.has("KeyA");
    const right = this.held.has("ArrowRight") || this.held.has("KeyD");
    return Number(right) - Number(left);
  }
}
