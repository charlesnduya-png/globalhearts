import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Providers } from "@/components/layout/Providers";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL || "https://global-hearts-sage.vercel.app";

const siteTitle = "Global Hearts — The Best Dating Site in the World";
const siteDescription =
  "Global Hearts is the best dating site in the world. Match, chat, video call, and find love with singles in 190+ countries. Join free and connect worldwide.";

export const metadata: Metadata = {
  title: {
    default: siteTitle,
    template: "%s | Global Hearts",
  },
  description: siteDescription,
  applicationName: "Global Hearts",
  keywords: [
    "best dating site in the world",
    "best dating site",
    "global dating",
    "international dating",
    "online dating",
    "worldwide dating",
    "dating app",
    "find love",
    "singles",
    "match",
    "video dating",
    "Global Hearts",
  ],
  authors: [{ name: "Global Hearts" }],
  creator: "Global Hearts",
  publisher: "Global Hearts",
  metadataBase: new URL(siteUrl),
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    url: siteUrl,
    siteName: "Global Hearts",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/icon.svg",
        width: 512,
        height: 512,
        alt: "Global Hearts — The Best Dating Site in the World",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: ["/icon.svg"],
  },
  alternates: {
    canonical: siteUrl,
    languages: {
      en: siteUrl,
      es: siteUrl,
      fr: siteUrl,
      de: siteUrl,
      pt: siteUrl,
      ja: siteUrl,
      zh: siteUrl,
      ar: siteUrl,
      hi: siteUrl,
      sw: siteUrl,
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "Global Hearts",
    statusBarStyle: "black-translucent",
  },
  category: "dating",
};

export const viewport: Viewport = {
  themeColor: "#f43f5e",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: "Global Hearts",
        description: siteDescription,
        inLanguage: "en",
      },
      {
        "@type": "WebApplication",
        "@id": `${siteUrl}/#app`,
        name: "Global Hearts",
        description: siteDescription,
        url: siteUrl,
        applicationCategory: "DatingApplication",
        operatingSystem: "Web",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      },
    ],
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
