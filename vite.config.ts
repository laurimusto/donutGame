import { defineConfig } from "vitest/config";

export default defineConfig({
  // Relative paths, so the same build runs inside the iOS app and on any web host.
  base: "./",
  build: {
    target: "safari15", // the oldest iOS that Capacitor 8 supports
    chunkSizeWarningLimit: 1200,
    assetsInlineLimit: 0,
  },
  test: { include: ["tests/**/*.test.ts"] },
});
