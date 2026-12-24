/** One finger (or mouse) on the screen. Distances are in CSS pixels. */
export interface DragListener {
  /** `x`, `y`: where on the screen the finger touched down. */
  onDragStart?(x: number, y: number): void;
  /** `dx`, `dy`: how far the finger is from where it touched down. `x`, `y`: where it is now. */
  onDrag?(dx: number, dy: number, x: number, y: number): void;
  onDragEnd?(): void;
}

/** Turns touches on the 3D picture into simple drags. */
export class DragInput {
  listener: DragListener | null = null;
  private finger: number | null = null;
  private startX = 0;
  private startY = 0;

  constructor(surface: HTMLElement) {
    surface.addEventListener("pointerdown", (event) => this.down(event, surface));
    surface.addEventListener("pointermove", (event) => this.move(event));
    for (const name of ["pointerup", "pointercancel"] as const) {
      surface.addEventListener(name, (event) => this.up(event));
    }
    // Older iOS versions still scroll the page unless this is stopped.
    surface.addEventListener("touchmove", (event) => event.preventDefault(), { passive: false });
  }

  /** Makes the current finger position the new zero point. */
  recentre(dx: number): void {
    this.startX += dx;
  }

  private down(event: PointerEvent, surface: HTMLElement): void {
    if (this.finger !== null) return;
    this.finger = event.pointerId;
    this.startX = event.clientX;
    this.startY = event.clientY;
    try {
      surface.setPointerCapture(event.pointerId);
    } catch {
      // The finger is already gone. The up event will follow.
    }
    this.listener?.onDragStart?.(event.clientX, event.clientY);
  }

  private move(event: PointerEvent): void {
    if (event.pointerId !== this.finger) return;
    this.listener?.onDrag?.(event.clientX - this.startX, event.clientY - this.startY, event.clientX, event.clientY);
  }

  private up(event: PointerEvent): void {
    if (event.pointerId !== this.finger) return;
    this.finger = null;
    this.listener?.onDragEnd?.();
  }
}
