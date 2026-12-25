/** Keys that are held down. For playing on a computer. */
export class Keyboard {
  private readonly held = new Set<string>();
  onPress: ((key: string) => void) | null = null;

  constructor(target: Window) {
    target.addEventListener("keydown", (event) => {
      // A button that was just clicked still listens to these two. All other keys belong to the game.
      const isForButton = event.target instanceof HTMLButtonElement && (event.code === "Space" || event.code === "Enter");
      if (event.repeat || isForButton) return;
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
