/** The shape of the street from house to house, in metres from the middle. */
export class StreetSection {
  /** Half of the road between the curbs. */
  static readonly ROAD = 6.2;
  static readonly CURB_WIDTH = 0.28;
  static readonly CURB_HEIGHT = 0.12;
  /** House walls. The donut cannot go further. */
  static readonly WALL = 9.6;

  static isRoad(x: number): boolean {
    return Math.abs(x) < StreetSection.ROAD;
  }

  /** Height above the middle of the road. */
  static heightAt(x: number): number {
    const t = (Math.abs(x) - StreetSection.ROAD) / StreetSection.CURB_WIDTH;
    return StreetSection.CURB_HEIGHT * Math.min(1, Math.max(0, t));
  }

  static slopeAt(x: number): number {
    const t = (Math.abs(x) - StreetSection.ROAD) / StreetSection.CURB_WIDTH;
    if (t <= 0 || t >= 1) return 0;
    return (Math.sign(x) * StreetSection.CURB_HEIGHT) / StreetSection.CURB_WIDTH;
  }
}
