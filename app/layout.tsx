import type { Metadata, Viewport } from "next";
import { Outfit, Barlow_Condensed, JetBrains_Mono } from "next/font/google";
import { Providers } from "@/components/Providers";
import "./globals.css";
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
    default: "IPL Auction Simulator 2027",
    template: "%s | IPL Auction Simulator",
  },
  description:
    "Build a championship IPL squad one bid at a time. Broadcast-grade 3D auction simulation with intelligent AI rivals, real-time bidding tension, and full squad telemetry.",
  keywords: ["IPL", "auction", "simulator", "cricket", "fantasy", "2027", "T20", "franchise"],
  authors: [{ name: "IPL Auction Simulator" }],
  creator: "IPL Auction Simulator",
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://ipl-auction.vercel.app",
    siteName: "IPL Auction Simulator 2027",
    title: "IPL Auction Simulator 2027",
    description:
      "Build a championship IPL squad one bid at a time. Broadcast-grade 3D auction simulation with intelligent AI rivals.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "IPL Auction Simulator 2027",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "IPL Auction Simulator 2027",
    description: "Build a championship IPL squad one bid at a time.",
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
