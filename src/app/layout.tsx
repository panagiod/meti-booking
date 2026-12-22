import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Toaster } from "sileo";
import { CookieNotice } from "@/components/legal/cookie-notice";
import { QueryProvider } from "@/components/providers/query-provider";
import { AuthProvider } from "@/components/providers/auth-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { LocaleProvider } from "@/components/providers/locale-provider";
import { getSiteUrl, siteConfig } from "@/lib/site-config";
import "./globals.css";
import "@/styles/studio.css";

// Vendored so `next build` never fetches Google Fonts. Google sometimes
// returns extensionless /l/font URLs, which Next 16.3 Turbopack cannot load.
const dmSans = localFont({
  src: "../fonts/dm-sans.woff2",
  variable: "--font-dm-sans",
  weight: "100 1000",
  display: "swap",
});

const notoSans = localFont({
  src: "../fonts/noto-sans.woff2",
  variable: "--font-noto-sans",
  weight: "400 600",
  display: "swap",
});

const cormorant = localFont({
  src: "../fonts/cormorant-garamond.woff2",
  variable: "--font-cormorant",
  weight: "400 600",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

const ebGaramond = localFont({
  src: "../fonts/eb-garamond.woff2",
  variable: "--font-eb-garamond",
  weight: "400 600",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

const jetbrainsMono = localFont({
  src: "../fonts/jetbrains-mono.woff2",
  variable: "--font-jetbrains",
  weight: "100 800",
  display: "swap",
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  applicationName: siteConfig.siteName,
  title: {
    default: siteConfig.seoTitle,
    template: `%s | ${siteConfig.siteName}`,
  },
  description:
    "Physiotherapist and Clinical Pilates instructor. Reformer sessions in small groups — personalized care, safe movement, lasting results. Book online.",
  alternates: {
    canonical: siteUrl,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  icons: {
    icon: [
      { url: "/icon-96.png", sizes: "96x96", type: "image/png" },
      { url: "/icon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
  },
  manifest: "/manifest.json",
  openGraph: {
    title: siteConfig.seoTitle,
    description:
      "Physiotherapist and Clinical Pilates instructor. Reformer sessions in small groups — personalized care, safe movement, lasting results.",
    siteName: siteConfig.siteName,
    type: "website",
    url: siteUrl,
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "MeTi Reformer Studio — Book sessions online",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.seoTitle,
    description:
      "Physiotherapist and Clinical Pilates instructor. Reformer sessions in small groups — personalized care, safe movement, lasting results.",
    images: ["/og-image.png"],
  },
  metadataBase: new URL(siteUrl),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fdfcfa",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="el"
      suppressHydrationWarning
      className={`${dmSans.variable} ${notoSans.variable} ${cormorant.variable} ${ebGaramond.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "WebSite",
                  name: siteConfig.siteName,
                  alternateName: ["MeTi Reformer Studio", siteConfig.name],
                  url: siteUrl,
                },
                {
                  "@type": ["LocalBusiness", "ExerciseGym"],
                  name: siteConfig.siteName,
                  alternateName: ["MeTi Reformer Studio", siteConfig.name],
                  description:
                    "Physiotherapist and Clinical Pilates instructor. Reformer sessions in small groups in Limassol.",
                  url: siteUrl,
                  telephone: siteConfig.phone,
                  email: siteConfig.email,
                  hasMap: siteConfig.mapsUrl,
                  geo: {
                    "@type": "GeoCoordinates",
                    latitude: siteConfig.mapsLat,
                    longitude: siteConfig.mapsLng,
                  },
                  image: `${siteUrl}/images/hero.jpg`,
                  priceRange: "€10",
                  currenciesAccepted: "EUR",
                  address: {
                    "@type": "PostalAddress",
                    streetAddress: "60A Christoforou Giatrou",
                    addressLocality: "Agios Ioannis Pitsilias",
                    postalCode: "4071",
                    addressRegion: "Limassol",
                    addressCountry: "CY",
                  },
                  openingHoursSpecification: [
                    {
                      "@type": "OpeningHoursSpecification",
                      dayOfWeek: ["Tuesday", "Thursday"],
                      opens: "15:45",
                      closes: "18:45",
                    },
                    {
                      "@type": "OpeningHoursSpecification",
                      dayOfWeek: "Saturday",
                      opens: "08:00",
                      closes: "13:30",
                    },
                  ],
                },
              ],
            }),
          }}
        />
      </head>
      <body className="min-h-full flex flex-col font-sans">
        <ThemeProvider>
          <QueryProvider>
            <LocaleProvider>
              <AuthProvider>
                {children}
                <CookieNotice />
              </AuthProvider>
            </LocaleProvider>
          </QueryProvider>
        </ThemeProvider>
        <Toaster position="top-right" theme="system" />
      </body>
    </html>
  );
}
