import { ShapeBench, type ShapeIdea } from "../mods/ShapeBench";
import type { Outline } from "../physics/Outline";
import type { GameActions, GameView } from "./GameUi";
import { Sheet } from "./Panel";

const DRAWING = 40; // px

/** Below the donut on the bench: how well it rolls, and shapes to start from. */
export class BenchPanel extends Sheet {
  constructor(parent: HTMLElement, actions: GameActions) {
    super(
      parent,
      "bench",
      { depth: 58, drips: 26, seed: 29 },
      `<header><h2>Shape your donut</h2></header>
       <div class="body">
         <p class="lead">Drag the edge of the donut in or out.</p>
         <p class="ride"><span>Smooth ride</span><i><b></b></i><em></em></p>
         <p class="lead" data-hold></p>
         <div class="ideas">${ShapeBench.IDEAS.map((idea, i) => `<button data-idea="${i}">${BenchPanel.draw(idea.outline)}<span>${idea.title}</span></button>`).join("")}</div>
       </div>
       <footer><button class="btn" data-leave>Roll</button><button class="btn plain" data-back>Upgrades</button></footer>`,
    );
    this.onTap("[data-leave]", actions.roll);
    this.onTap("[data-back]", actions.openKitchen);
    ShapeBench.IDEAS.forEach((idea: ShapeIdea, i) => this.onTap(`[data-idea="${i}"]`, () => actions.takeShape(idea)));
  }

  refresh({ profile }: GameView): void {
    const { kneading, outline } = profile.loadout.build();
    const smooth = Math.round(ShapeBench.smoothness(outline) * 100);
    this.write(".ride em", `${smooth}%`);
    this.find(".ride i b").style.width = `${smooth}%`;
    const holds = Math.round(kneading * 100);
    this.write("[data-hold]", holds < 100 ? `The dough springs back: it keeps ${holds}% of your shape. A better rolling pin holds more.` : "Your rolling pin holds the whole shape.");
  }

  /** A small donut with this outline. */
  private static draw(outline: Outline): string {
    const middle = DRAWING / 2;
    const ring = (size: number, bend: number) => {
      const points = Array.from({ length: 60 }, (_, i) => {
        const angle = (i / 60) * Math.PI * 2;
        const radius = size * (1 + (outline.at(angle) - 1) * bend);
        return `${(middle + Math.sin(angle) * radius).toFixed(1)} ${(middle - Math.cos(angle) * radius).toFixed(1)}`;
      });
      return `M${points.join("L")}Z`;
    };
    // A bit stronger than in real life, or you could not see it at this size.
    return `<svg viewBox="0 0 ${DRAWING} ${DRAWING}" aria-hidden="true"><path fill="#d9964a" d="${ring(17.5, 1.7)}"/><path fill="#ef6a9b" fill-rule="evenodd" d="${ring(15, 1.7)}${ring(5.4, 1)}"/><path fill="#fff8fa" d="${ring(5, 1)}"/></svg>`;
  }
}
