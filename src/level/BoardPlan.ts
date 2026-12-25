/** What a special road is about: danger, safety, or luck. Each one has its own colour. */
export type RoadMood = "risk" | "safe" | "luck";

/** A board over the start of a special road, and arrows on the way to it. */
export interface BoardPlan {
  /** Metres from the slingshot. */
  at: number;
  x: number;
  /** Of the road under it, m. */
  width: number;
  text: string;
  mood: RoadMood;
}
