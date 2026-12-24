import type { RunReport } from "../game/PlayerProfile";
import type { Recipe } from "../game/trip/Recipe";
import type { RoadTrip } from "../game/trip/RoadTrip";
import { thousands } from "../numbers";
import type { GameActions } from "./GameUi";
import { COIN, Sheet } from "./Panel";
import { RECIPE_ICONS } from "./recipeIcons";

const CARDS = 3;

/** After a cup on the road trip: three recipes, and what comes next. */
export class ChoicePanel extends Sheet {
  private offer: readonly Recipe[] = [];

  constructor(parent: HTMLElement, actions: GameActions) {
    super(
      parent,
      "choice",
      { depth: 62, drips: 27, seed: 19 },
      `<header><h2></h2><span class="purse">${COIN}<b></b></span></header>
       <div class="body">
         <p class="facts"></p>
         <ul class="done"></ul>
         <h3>Take one recipe along</h3>
         ${Array.from({ length: CARDS }, (_, i) => `<button class="recipe" data-card="${i}"><span class="icon"></span><span><b></b><small></small></span><em></em></button>`).join("")}
         <p class="ahead"></p>
       </div>`,
    );
    for (let i = 0; i < CARDS; i++) this.onTap(`[data-card="${i}"]`, () => this.offer[i] && actions.takeRecipe(this.offer[i]));
  }

  /** @param report the run that reached the cup, or null after a break */
  refresh(trip: RoadTrip, report: RunReport | null): void {
    this.offer = trip.offer;
    this.write("h2", `Stop ${trip.stop.number} done`);
    this.find(".purse").hidden = !report;
    this.write(".purse b", `+${thousands(report?.pay.total ?? 0)}`);
    this.write(".facts", `${report ? `+${thousands(report.score)} points. ` : ""}${thousands(trip.score)} on this trip`);
    this.find(".done").innerHTML = (report?.missions ?? []).map(({ text, reward }) => `<li><i></i><span>${text}</span><b>+${reward}</b></li>`).join("");
    const owned = new Map(trip.recipes.map(({ recipe, count }) => [recipe, count]));
    for (let i = 0; i < CARDS; i++) {
      const recipe = this.offer[i];
      const card = `[data-card="${i}"]`;
      this.find(card).hidden = !recipe;
      if (!recipe) continue;
      this.find(`${card} .icon`).innerHTML = RECIPE_ICONS[recipe.icon]!;
      this.write(`${card} b`, recipe.title);
      this.write(`${card} small`, recipe.text);
      const count = owned.get(recipe) ?? 0;
      this.write(`${card} em`, count ? `You have ${count}` : "");
    }
    const { twist } = trip.next;
    this.write(".ahead", `Next: ${twist.title}. ${twist.text}`);
  }
}
