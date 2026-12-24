import { chromium, type Browser, type Page } from "playwright-core";
import { createServer, type ViteDevServer } from "vite";

const VIEW = { width: 360, height: 640 }; // CSS pixels, the shape of a phone video (9:16)

/** Opens the studio page in Chrome, without a window. */
export class Darkroom {
  private constructor(
    private readonly server: ViteDevServer,
    private readonly browser: Browser,
    readonly page: Page,
  ) {}

  /** @param width of the pictures in pixels */
  static async open(width: number): Promise<Darkroom> {
    const server = await createServer({ server: { port: 5199, hmr: false, watch: null }, logLevel: "error" });
    await server.listen();
    const browser = await chromium.launch({
      // Set CHROME if Chrome is not in the usual place.
      ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" }),
      // Servers have no graphics card. This lets the processor draw.
      args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
    });
    const page = await browser.newPage({ viewport: VIEW, deviceScaleFactor: width / VIEW.width });
    page.on("pageerror", (error) => console.error(error));
    await page.goto(`${server.resolvedUrls!.local[0]!}studio.html`);
    await page.waitForFunction(() => "desk" in window);
    return new Darkroom(server, browser, page);
  }

  async close(): Promise<void> {
    await this.browser.close();
    await this.server.close();
  }
}
