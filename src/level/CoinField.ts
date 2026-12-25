import { Vector3 } from "three";
import { PickupField, type HeightAt, type Pickup } from "./PickupField";

export interface CoinRow {
  from: number;
  to: number;
  fromX: number;
  toX: number;
  count: number;
  /** Extra height, for coins that hang over a jump. */
  lift?: number;
  /** On the upper floor of a bridge. */
  isUp?: boolean;
}

export type Coin = Pickup;

export class CoinField extends PickupField<Coin> {
  /** @param more coins that belong to something else, such as a lucky gate */
  constructor(rows: readonly CoinRow[], heightAt: HeightAt, more: readonly Coin[] = []) {
    super([...rows.flatMap((row) => CoinField.string(row, heightAt)), ...more]);
  }

  /** The coins of one row, like pearls on a string. */
  private static string({ from, to, fromX, toX, count, lift = 0, isUp }: CoinRow, heightAt: HeightAt): Coin[] {
    return Array.from({ length: count }, (_, i) => {
      const t = count === 1 ? 0 : i / (count - 1);
      const s = from + (to - from) * t;
      const x = fromX + (toX - fromX) * t;
      const arc = lift * 4 * t * (1 - t);
      return { position: new Vector3(x, heightAt(x, s, isUp) + 0.75 + arc, -s), taken: false };
    });
  }
}
