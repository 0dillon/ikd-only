import type { Metadata, Viewport } from "next";
import { Geist, Newsreader } from "next/font/google";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import { AuthProvider } from "@/components/auth";
import { Shell } from "@/components/shell";
import { getDb } from "@/lib/db";
import { APP_URL, HAS_SUPABASE } from "@/lib/env";

const geist = Geist({ subsets: ["latin", "latin-ext"], variable: "--font-geist" });
const newsreader = Newsreader({ subsets: ["latin", "latin-ext"], variable: "--font-newsreader", adjustFontFallback: false });

const description = "Spots, weekend events and small group linkups in Ikorodu.";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: { default: "Outside IKD", template: "%s | Outside IKD" },
  description,
  applicationName: "Outside IKD",
  appleWebApp: { capable: true, title: "Outside IKD", statusBarStyle: "default" },
  openGraph: { siteName: "Outside IKD", type: "website", description },
};

export const viewport: Viewport = { themeColor: "#faf9f6", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { me } = await getDb();
  return (
    <html lang="en" className={`${geist.variable} ${newsreader.variable}`}>
      <body>
        <AuthProvider me={me ? { id: me.id, name: me.display_name, isAdmin: me.is_admin } : null} demo={!HAS_SUPABASE}>
          <Shell>{children}</Shell>
        </AuthProvider>
      </body>
    </html>
  );
}
