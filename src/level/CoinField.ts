import { Vector3 } from "three";

export interface CoinRow {
  from: number;
  to: number;
  fromX: number;
  toX: number;
  count: number;
  /** Extra height, for coins that hang over a jump. */
  lift?: number;
}

export interface Coin {
  readonly position: Vector3;
  taken: boolean;
}

export class CoinField {
  readonly coins: Coin[] = [];

  constructor(rows: readonly CoinRow[], heightAt: (x: number, s: number) => number) {
    for (const { from, to, fromX, toX, count, lift = 0 } of rows) {
      for (let i = 0; i < count; i++) {
        const t = count === 1 ? 0 : i / (count - 1);
        const s = from + (to - from) * t;
        const x = fromX + (toX - fromX) * t;
        const arc = lift * 4 * t * (1 - t);
        this.coins.push({ position: new Vector3(x, heightAt(x, s) + 0.75 + arc, -s), taken: false });
      }
    }
  }

  /** Takes every coin within `reach` metres of the donut centre and returns them. */
  collect(donut: Vector3, reach: number): Coin[] {
    return this.coins.filter((coin) => {
      if (coin.taken || Math.abs(coin.position.z - donut.z) > reach) return false;
      coin.taken = coin.position.distanceTo(donut) < reach;
      return coin.taken;
    });
  }

  reset(): void {
    for (const coin of this.coins) coin.taken = false;
  }
}
