import { DailyStreet } from "../level/streets/DailyStreet";
import type { GameActions, GameView } from "./GameUi";
import { ICONS } from "./icons";
import { IcingEdge } from "./IcingEdge";
import { RoadTrip } from "../game/trip/RoadTrip";
import { TripRoute } from "../game/trip/TripRoute";
import { crumbRow, donutRow, medalRow, Panel } from "./Panel";
import { RECIPE_ICONS } from "./recipeIcons";

/** First screen: the street, the next one to beat, and how to start. */
export class TitlePanel extends Panel {
  constructor(parent: HTMLElement, actions: GameActions) {
    super(
      parent,
      "section",
      "title-panel",
      `<header><h1>Donut Downhill</h1></header>
       <button class="round sound" data-sound></button>
       <button class="street" data-streets>
         <b></b><span class="medal-slot"></span><small></small><span class="mix" role="img"></span>
       </button>
       <ul class="goals" aria-label="Missions"></ul>
       <div class="power" aria-hidden="true"><i></i><b></b></div>
       <div class="foot">
         <p class="hint"><span class="finger">${ICONS.finger}</span>Pull the donut back, then let go<small>Swipe to the side to look around</small></p>
         <nav>
           <button class="btn plain small" data-map>Streets<i class="badge" hidden></i></button>
           <button class="btn plain small" data-kitchen>Upgrades<i class="badge" hidden></i></button>
           <button class="btn plain small" data-looks>Looks</button>
         </nav>
       </div>`,
    );
    this.find("header").prepend(new IcingEdge(74, 58, 12).element);
    this.onTap("[data-streets]", actions.openOverview);
    this.onTap("[data-map]", actions.openStreets);
    this.onTap("[data-kitchen]", actions.openKitchen);
    this.onTap("[data-looks]", actions.openLooks);
    this.onTap("[data-sound]", () => this.showSound(actions.toggleSound()));
  }

  refresh({ profile, daily, outing }: GameView): void {
    this.write(".street b", outing.title);
    this.write(".street small", outing.notes);
    const medals = medalRow(outing.rivals?.beatenBy(profile.scores.best(outing.id)) ?? 0);
    const crumbs = profile.runs > 0 && outing.plan.crumbs ? crumbRow(profile.crumbs.on(outing.id)) : "";
    this.find(".medal-slot").innerHTML = outing.donuts === null ? medals + crumbs : donutRow(outing.donuts, RoadTrip.DONUTS);

    // The very first screen stays empty, so nothing gets in the way of the donut. On a road trip the recipes stand here.
    this.showMix(outing.recipes);
    const missions = profile.runs > 0 && outing.donuts === null ? profile.missions.open : [];
    this.find(".goals").innerHTML = missions
      .map(({ mission, share }) => `<li style="--share:${share.toFixed(3)}"><i></i><span>${mission.text}</span></li>`)
      .join("");
    this.find("[data-kitchen] .badge").hidden = !profile.canBuySomething;
    const waitsDaily = profile.runs >= 3 && profile.scores.best(DailyStreet.ID) === 0 && profile.isDailyBonusOpen(daily.day);
    const waitsTrip = profile.atlas.isOpen(TripRoute.ID) && !profile.trip && profile.scores.best(TripRoute.ID) === 0;
    this.find("[data-map] .badge").hidden = !waitsDaily && !waitsTrip;
    this.showSound(profile.muted);
  }

  /** How far the band is pulled, 0..1. Hides the words while the player aims. */
  set power(pull: number) {
    this.root.classList.toggle("aiming", pull > 0.04);
    this.find(".power").style.setProperty("--pull", pull.toFixed(3));
    this.write(".power b", pull >= 0.99 ? "Full power" : `${Math.round(pull * 100)}%`);
  }

  /** The player turns the camera: everything that is in the way fades out. */
  set isLooking(isLooking: boolean) {
    this.root.classList.toggle("looking", isLooking);
  }

  /** The recipes in the dough of a road trip. */
  private showMix(recipes: GameView["outing"]["recipes"]): void {
    const mix = this.find(".mix");
    mix.hidden = recipes.length === 0;
    mix.classList.toggle("many", recipes.length > 7);
    mix.setAttribute("aria-label", `Recipes: ${recipes.map(({ recipe }) => recipe.title).join(", ")}`);
    mix.innerHTML = recipes.map(({ recipe, count }) => `<span>${RECIPE_ICONS[recipe.icon]}${count > 1 ? `<i>${count}</i>` : ""}</span>`).join("");
  }

  private showSound(muted: boolean): void {
    const button = this.find("[data-sound]");
    button.innerHTML = muted ? ICONS.soundOff! : ICONS.soundOn!;
    button.setAttribute("aria-label", muted ? "Turn sound on" : "Turn sound off");
  }
}
