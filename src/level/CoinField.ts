import { Vector3 } from "three";
import { PickupField, type Pickup } from "./PickupField";

export interface CoinRow {
  from: number;
  to: number;
  fromX: number;
  toX: number;
  count: number;
  /** Extra height, for coins that hang over a jump. */
  lift?: number;
}

export type Coin = Pickup;

export class CoinField extends PickupField<Coin> {
  constructor(rows: readonly CoinRow[], heightAt: (x: number, s: number) => number) {
    super(rows.flatMap((row) => CoinField.string(row, heightAt)));
  }

  /** The coins of one row, like pearls on a string. */
  private static string({ from, to, fromX, toX, count, lift = 0 }: CoinRow, heightAt: (x: number, s: number) => number): Coin[] {
    return Array.from({ length: count }, (_, i) => {
      const t = count === 1 ? 0 : i / (count - 1);
      const s = from + (to - from) * t;
      const x = fromX + (toX - fromX) * t;
      const arc = lift * 4 * t * (1 - t);
      return { position: new Vector3(x, heightAt(x, s) + 0.75 + arc, -s), taken: false };
    });
  }
}
