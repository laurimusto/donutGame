import { Capacitor } from "@capacitor/core";
import { Haptics as Taptic, ImpactStyle } from "@capacitor/haptics";

type Tap = "light" | "medium" | "heavy";

/** Small knocks you feel in your hand. */
export interface Haptics {
  tap(strength: Tap): void;
}

class PhoneHaptics implements Haptics {
  private static readonly STYLES = { light: ImpactStyle.Light, medium: ImpactStyle.Medium, heavy: ImpactStyle.Heavy };

  tap(strength: Tap): void {
    void Taptic.impact({ style: PhoneHaptics.STYLES[strength] }).catch(() => {});
  }
}

class NoHaptics implements Haptics {
  tap(): void {}
}

export function createHaptics(): Haptics {
  return Capacitor.isNativePlatform() ? new PhoneHaptics() : new NoHaptics();
}
