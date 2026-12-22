import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Archivo, Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import PullToRefresh from "@/components/PullToRefresh";

const display = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-display", display: "swap" });
const body = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.PUBLIC_SITE_URL || "http://localhost:3000"),
  // Name under the icon when added to an iPhone home screen; opens without Safari's bars.
  appleWebApp: { title: "Originalz", capable: true, statusBarStyle: "black" },
};

export const viewport: Viewport = { themeColor: "#0d0d0f", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <body>
        {children}
        <PullToRefresh />
        {/* Cookie-free page views (no consent banner needed); only reports on Vercel. */}
        <Analytics />
      </body>
    </html>
  );
}
