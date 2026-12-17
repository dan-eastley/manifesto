import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata, Viewport } from "next";
import { Figtree, Fraunces } from "next/font/google";
import { t } from "@/config/i18n";
import { Providers } from "@/ui/providers/Providers";
import "./globals.css";

const serif = Fraunces({ subsets: ["latin"], variable: "--font-serif", display: "swap" });
const sans = Figtree({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = { title: t("app.name"), description: t("welcome.tagline") };
/** Every screen is per-user and auth-gated — never prerender. */
export const dynamic = "force-dynamic";

export const viewport: Viewport = { themeColor: "#EEF0EC", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="en" className={`${serif.variable} ${sans.variable}`}>
        <body>
          <Providers>{children}</Providers>
        </body>
      </html>
    </ClerkProvider>
  );
}
