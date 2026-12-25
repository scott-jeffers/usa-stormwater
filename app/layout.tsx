import type { Metadata } from "next";
import Link from "next/link";
import { IBM_Plex_Mono, Public_Sans } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import { SCALE_BOOT_SCRIPT } from "@/lib/scale";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";
import { DATASET_VERSION } from "@/lib/dataset";
import "./globals.css";

const sans = Public_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-public-sans",
});

// Code samples and file names only.
const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
});

import { SITE_NAME, SITE_URL } from "@/lib/site";
const DESCRIPTION =
  "Browse U.S. stormwater design manuals in one place. Key requirements from federal, state, county, and city documents—with the source quote for every field.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s · ${SITE_NAME}`,
  },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary",
    title: SITE_NAME,
    description: DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: SCALE_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-[calc(100vh/var(--k,1))] font-sans text-foreground antialiased">
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-[10px] focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-water-link focus:shadow"
        >
          Skip to content
        </a>
        <SiteHeader />
        <div className="page-wrap min-h-[calc(100svh/var(--k,1)-4.25rem)] pt-10 pb-20">
          <div id="content" data-pagefind-body>{children}</div>
        </div>
        <Footer />
      </body>
    </html>
  );
}

function Footer() {
  return (
    <footer data-pagefind-ignore="all" className="border-t border-edge bg-surface-muted">
      <div className="page-wrap flex flex-wrap items-start justify-between gap-4 pt-8 pb-10 text-sm text-fg-subtle">
        <p className="max-w-[70ch] leading-relaxed">
          Research, not regulation. Values are read from published manuals and may be out of date or misread; confirm against the
          agency&apos;s current manual before you design with one.{" "}
          <Link href="/about/" className="text-water-link">
            About the data
          </Link>
        </p>
        <p>
          <Link href="/data/" className="text-water-link">
            Dataset version {DATASET_VERSION}
          </Link>
          , CC BY 4.0
        </p>
        <p className="w-full max-w-[70ch] leading-relaxed">
          Found an error, a missing manual or an idea that would help? Email{" "}
          <a href="mailto:contact@stormwateratlas.com" className="text-water-link">
            contact@stormwateratlas.com
          </a>
          . We read everything.
        </p>
      </div>
    </footer>
  );
}
