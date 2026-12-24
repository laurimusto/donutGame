import { TripRoute } from "../game/trip/TripRoute";
import { RoadTrip } from "../game/trip/RoadTrip";
import { thousands } from "../numbers";
import type { GameActions, GameView } from "./GameUi";
import { donutRow, Sheet } from "./Panel";
import { RECIPE_ICONS } from "./recipeIcons";

const cups = (count: number) => `${count} ${count === 1 ? "cup" : "cups"}`;

/** The road trip: how it goes, what is in the bowl, and the best one so far. */
export class TripPanel extends Sheet {
  constructor(parent: HTMLElement, actions: GameActions) {
    super(
      parent,
      "trip",
      { depth: 58, drips: 26, seed: 37 },
      `<header><h2>Road Trip</h2><span class="left"></span></header>
       <div class="body scroll">
         <p class="lead"></p>
         <p class="now"></p>
         <ul class="bowl" aria-label="Your recipes"></ul>
         <p class="record"></p>
         <p class="prize"></p>
         <button class="link" data-new>Start a new trip instead</button>
       </div>
       <footer><button class="btn" data-go></button><button class="btn plain" data-streets>Streets</button></footer>`,
    );
    this.onTap("[data-go]", actions.driveOn);
    this.onTap("[data-new]", actions.startTrip);
    this.onTap("[data-streets]", actions.openStreets);
  }

  refresh({ profile }: GameView): void {
    const { trip, scores } = profile;
    this.find(".left").innerHTML = trip ? donutRow(trip.donuts, RoadTrip.DONUTS) : "";
    this.write(
      ".lead",
      "Every street is new, and harder than the last one. After each cup you take a recipe along that changes how your donut rolls. " +
        `You have ${RoadTrip.DONUTS} donuts. Everyone starts with the same one.`,
    );
    this.find(".lead").hidden = Boolean(trip && trip.score > 0);
    this.find(".now").hidden = !trip;
    if (trip) this.write(".now", `Stop ${trip.stop.number}: ${trip.stop.twist.title}. ${thousands(trip.score)} points so far`);
    this.find(".bowl").innerHTML = (trip?.recipes ?? [])
      .map(({ recipe, count }) => `<li><span class="icon">${RECIPE_ICONS[recipe.icon]}</span><span><b>${recipe.title}${count > 1 ? ` ×${count}` : ""}</b><small>${recipe.text}</small></span></li>`)
      .join("");
    const best = scores.top(TripRoute.ID)[0];
    this.write(".record", best ? `Your best trip: ${thousands(best.score)} points, ${cups(best.distance)}` : "");
    const prize = profile.wardrobe.nextPrize("cups");
    this.write(".prize", prize ? `${cups(prize.count)} on one trip win a look: ${prize.look.name}` : "");
    this.write("[data-go]", trip ? "Drive on" : "Start");
    this.find("[data-new]").hidden = !trip || trip.score === 0;
  }
}
