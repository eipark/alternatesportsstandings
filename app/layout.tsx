import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Analytics } from "@/components/Analytics";

const barlow = localFont({ src: [{ path: "../assets/fonts/barlow-latin-500-normal.woff", weight: "500" }, { path: "../assets/fonts/barlow-latin-700-normal.woff", weight: "700" }], variable: "--f-text" });
const cond = localFont({ src: [{ path: "../assets/fonts/barlow-condensed-latin-600-normal.woff", weight: "600" }, { path: "../assets/fonts/barlow-condensed-latin-800-normal.woff", weight: "800" }], variable: "--f-display" });

const site = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "ASS · Alternate Sports Standings", template: "%s · ASS" },
  applicationName: "ASS",
  description: "Sports standings re-scored under different point systems.",
};
export const viewport: Viewport = { themeColor: "#0a0f1d" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${barlow.variable} ${cond.variable}`}>
      <body>{children}<Analytics /></body>
    </html>
  );
}
