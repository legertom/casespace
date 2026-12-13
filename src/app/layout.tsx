import type { Metadata } from "next";
import { DM_Sans, Source_Serif_4 } from "next/font/google";
import { PUBLIC_DESCRIPTION } from "@/lib/public-meta";
import "./globals.css";

/*
 * Clever's brand faces are ABC Arizona Mix (headlines) and Messina Sans
 * (body), both licensed. These are the closest free stand-ins. To use the
 * real ones, swap these two loaders for `next/font/local` pointing at the
 * licensed files and keep the same `variable` names — nothing else in the
 * app names a font. See docs/concepts/look-and-feel.md.
 */
const bodyFont = DM_Sans({
  subsets: ["latin"],
  variable: "--font-body",
});

const displayFont = Source_Serif_4({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-display",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://clever-casespace.vercel.app"),
  title: {
    default: "Casespace",
    template: "%s · Casespace",
  },
  description: PUBLIC_DESCRIPTION,
  openGraph: {
    // og:title stays "Casespace" even on /signin (whose tab title is
    // "Sign in · Casespace") — the unfurl should name the app, not the door.
    title: "Casespace",
    description: PUBLIC_DESCRIPTION,
    siteName: "Casespace",
    type: "website",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Casespace",
    description: PUBLIC_DESCRIPTION,
  },
};

/** schema.org record for AI scrapers and search engines. */
const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Casespace",
  description: PUBLIC_DESCRIPTION,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  creator: { "@type": "Organization", name: "Clever" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${bodyFont.variable} ${displayFont.variable}`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
        />
        {children}
      </body>
    </html>
  );
}
