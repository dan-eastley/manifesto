import { ClerkProvider } from "@clerk/nextjs";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import { Figtree, Fraunces } from "next/font/google";
import { t } from "@/config/i18n";
import { Providers } from "@/ui/providers/Providers";
import { C } from "@/ui/palette";
import landscape from "@/ui/svg/landscapes/5_70s_backgrounds.svg";
import "./globals.css";

const serif = Fraunces({ subsets: ["latin"], variable: "--font-serif", display: "swap" });
const sans = Figtree({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  title: t("app.name"),
  description: t("welcome.tagline"),
  applicationName: t("app.name"),
  // Add to Home Screen (v1.3): opens full-screen with its own icon (app/apple-icon.png).
  appleWebApp: { capable: true, title: t("app.name"), statusBarStyle: "default" },
};
/*
 * No `force-dynamic`: every screen renders its per-user data on the client (tRPC), so the
 * HTML shell is the same for everyone and can be prerendered and served from the CDN.
 * Auth is still checked per request by middleware.ts before the shell is sent.
 */

export const viewport: Viewport = { themeColor: C.paper, width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // The landscape behind every screen is the largest paint: fetch it alongside the CSS.
  preload(landscape.src, { as: "image", fetchPriority: "high" });
  return (
    <ClerkProvider>
      <html
        lang="en"
        className={`${serif.variable} ${sans.variable}`}
        style={{ "--landscape": `url("${landscape.src}")` } as React.CSSProperties}
      >
        <body>
          <Providers>{children}</Providers>
          {/* Vercel Web Analytics: cookie-free page views; only reports on Vercel deployments. */}
          <Analytics />
          {/* Speed Insights: real-user Core Web Vitals per route; only reports on Vercel deployments. */}
          <SpeedInsights />
        </body>
      </html>
    </ClerkProvider>
  );
}
