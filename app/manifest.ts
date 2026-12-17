import type { MetadataRoute } from "next";
import { t } from "@/config/i18n";
import { C } from "@/ui/palette";

/**
 * Web app manifest (v1.3): lets Manifesto be added to a phone's home screen and open
 * full-screen like an app. No service worker — it stays an online app (DECISIONS.md).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: t("app.name"),
    short_name: t("app.name"),
    description: t("welcome.tagline"),
    start_url: "/home",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: C.paper,
    theme_color: C.paper,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
