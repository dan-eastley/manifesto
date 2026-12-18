import { ClerkProvider } from "@clerk/nextjs";
import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Figtree, Fraunces } from "next/font/google";
import { t } from "@/config/i18n";
import { Providers } from "@/ui/providers/Providers";
import { C } from "@/ui/palette";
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
/** Every screen is per-user and auth-gated — never prerender. */
export const dynamic = "force-dynamic";

export const viewport: Viewport = { themeColor: C.paper, width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="en" className={`${serif.variable} ${sans.variable}`}>
        <body>
          <Providers>{children}</Providers>
          {/* Vercel Web Analytics: cookie-free page views; only reports on Vercel deployments. */}
          <Analytics />
        </body>
      </html>
    </ClerkProvider>
  );
}
