import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Nocturna se distribuye como shell nativo sobre la web de producción.
 * `server.url` apunta al dominio real: no hay export estático porque la app
 * es SSR con Next.js App Router.
 */
const config: CapacitorConfig = {
  appId: "live.nocturna.app",
  appName: "Nocturna",
  webDir: "capacitor/www",
  ios: {
    contentInset: "never",
    scrollEnabled: true,
    backgroundColor: "#0A0A0A",
    limitsNavigationsToAppBoundDomains: false,
  },
  server: {
    url: "https://nocturna.live",
    cleartext: false,
    allowNavigation: [
      "nocturna.live",
      "*.nocturna.live",
      "js.stripe.com",
      "hooks.stripe.com",
      "checkout.stripe.com",
      "accounts.google.com",
      "*.google.com",
      "*.googleusercontent.com",
      "appleid.apple.com",
      "idmsa.apple.com",
    ],
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: "#0A0A0A",
      showSpinner: false,
    },
  },
};

export default config;
