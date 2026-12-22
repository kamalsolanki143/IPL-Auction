import type { Metadata, Viewport } from "next";
import { Outfit, Barlow_Condensed, JetBrains_Mono } from "next/font/google";
import { Providers } from "@/components/Providers";
import "./globals.css";
import "./landing.css";
import "./live-console.css";
import "./phase-one.css";
import "./phase-two.css";

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://ipl-auction.vercel.app"),
  title: {
    default: "IPL 2028 Mega Auction — Season 21 Live Auction Desk",
    template: "%s | IPL 2028 Mega Auction",
  },
  description:
    "Official broadcast-style Season 21 Mega Auction console. Hybrid fast bidding with automatic IPL increment slabs, 1–100 player points, set intro fanfare, 3-2-1 call countdown, uniform ₹50–200 Cr purses, and offline auto-save.",
  keywords: ["IPL", "2028", "Season 21", "mega auction", "live auction desk", "cricket"],
  authors: [{ name: "IPL 2028 Mega Auction Desk" }],
  creator: "IPL 2028 Mega Auction Desk",
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://ipl-auction.vercel.app",
    siteName: "IPL 2028 Mega Auction Desk",
    title: "IPL 2028 Mega Auction — Season 21 Live Auction Desk",
    description:
      "Season 21 Mega Auction broadcast desk with real player portraits, country flags, points directory, live leaderboard, auto-increment slabs, and manual 3-2-1 hammer countdown.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "IPL 2028 Mega Auction Desk",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "IPL 2028 Mega Auction — Season 21 Live Auction Desk",
    description: "Broadcast-grade live auction desk for Season 21.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
    apple: "/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#05080c",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} ${barlowCondensed.variable} ${jetbrainsMono.variable}`}
    >
      <body style={{ background: "#05080c", color: "#f2f5f7" }}>
        <div className="page-grain" aria-hidden="true" />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
