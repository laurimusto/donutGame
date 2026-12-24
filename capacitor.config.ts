import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "io.github.laurimusto.donutdownhill",
  appName: "Donut Downhill",
  webDir: "dist",
  zoomEnabled: false,
  ios: {
    contentInset: "never",
    scrollEnabled: false,
    allowsLinkPreview: false,
    backgroundColor: "#b9d6ea",
  },
};

export default config;
