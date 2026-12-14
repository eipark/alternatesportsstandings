import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Analytics } from "@/components/Analytics";
import { SITE_X } from "@/lib/handles";

const sans = localFont({ src: [{ path: "../assets/fonts/inter-500.ttf", weight: "500" }, { path: "../assets/fonts/inter-700.ttf", weight: "700" }], variable: "--f-text" });
const mono = localFont({ src: [{ path: "../assets/fonts/jetbrains-mono-500.ttf", weight: "500" }, { path: "../assets/fonts/jetbrains-mono-800.ttf", weight: "800" }], variable: "--f-num" });
const dots = localFont({ src: [{ path: "../assets/fonts/doto-700.ttf", weight: "700" }, { path: "../assets/fonts/doto-900.ttf", weight: "900" }], variable: "--f-display" });

const site = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "Alternate Sports Standings", template: "%s · Alternate Sports Standings" },
  applicationName: "Alternate Sports Standings",
  description: "Sports standings re-scored under different point systems.",
  twitter: { site: `@${SITE_X}` },
};
export const viewport: Viewport = { themeColor: "#08080a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} ${dots.variable}`}>
      <body>{children}<Analytics /></body>
    </html>
  );
}
