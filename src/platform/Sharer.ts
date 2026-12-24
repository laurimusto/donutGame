import { Capacitor } from "@capacitor/core";
import { Share } from "@capacitor/share";

/** "copied": the player has to paste it. Null: closed, or not possible. */
export type ShareOutcome = "sent" | "copied" | null;

/** Sends a challenge to a friend. */
export interface Sharer {
  share(text: string): Promise<ShareOutcome>;
}

/** The share sheet of the phone. */
class PhoneSharer implements Sharer {
  constructor(private readonly link: string) {}

  async share(text: string): Promise<ShareOutcome> {
    try {
      await Share.share(this.link ? { text, url: this.link } : { text });
      return "sent";
    } catch {
      return null; // closed without sending
    }
  }
}

/** Phones have a share sheet in the browser too. Everywhere else the text is copied. */
class BrowserSharer implements Sharer {
  constructor(private readonly link: string) {}

  async share(text: string): Promise<ShareOutcome> {
    const message = [text, this.link].filter(Boolean).join(" ");
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ text: message });
        return "sent";
      }
    } catch (error) {
      if ((error as Error).name === "AbortError") return null; // the player closed it
    }
    return (await BrowserSharer.copy(message)) ? "copied" : null;
  }

  private static async copy(message: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(message);
      return true;
    } catch {
      // Inside a frame of another website only the old way is allowed.
      const field = document.createElement("textarea");
      field.value = message;
      field.style.cssText = "position:fixed;opacity:0;font-size:16px";
      document.body.append(field);
      field.select();
      const isCopied = document.execCommand("copy");
      field.remove();
      return isCopied;
    }
  }
}

/** @param link where friends can get the game. Empty until it has an address. */
export function createSharer(link: string): Sharer {
  return Capacitor.isNativePlatform() ? new PhoneSharer(link) : new BrowserSharer(link);
}
