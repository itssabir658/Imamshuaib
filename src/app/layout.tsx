import type { Metadata, Viewport } from "next";
import { Figtree, Montserrat } from "next/font/google";
import { site } from "@/content/site";
import { GlassFilters } from "@/components/ui/GlassFilters";
import "./globals.css";

/**
 * Display and headings — Figtree (SIL Open Font License 1.1), served by
 * next/font/google so nothing is committed. It replaced Gilroy on 19 December
 * for licensing; see FONTS.md.
 *
 * Only the weights the pages render: `font-synthesis-weight: none` in
 * globals.css means a missing weight silently renders in the nearest loaded
 * one rather than failing visibly.
 *   500 — the pull-quotes
 *   700 — every heading, the stat figures, and the mobile nav
 */
const figtree = Figtree({
  subsets: ["latin"],
  weight: ["500", "700"],
  display: "swap",
  variable: "--font-figtree",
});

/**
 * Body and UI — Montserrat. No `weight` key, so next/font serves the single
 * variable file covering 100–900; smaller than the 400/500/600 static cuts
 * the components would otherwise need.
 */
const montserrat = Montserrat({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-montserrat",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — ${site.tagline}`,
    template: `%s — ${site.name}`,
  },
  description: site.description,
  keywords: [
    "Imam Shuaib",
    "Islamic coaching",
    "Qur'an tafsir",
    "relationship counselling",
    "Muslim community",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: site.name,
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    url: site.url,
    locale: "en_US",
    images: [
      {
        url: "/images/imam-shuaib-reading-quran.webp",
        width: 1707,
        height: 2560,
        alt: "Imam Shuaib seated with an open Qur'an",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  // The warm stone ground the whole site now runs on, so the browser chrome
  // on a phone matches the page rather than the teal it used to be.
  themeColor: "#fbf8f2",
  colorScheme: "light",
};

/** schema.org Person + WebSite, per the SEO items in §2 and §7. */
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${site.url}#person`,
      name: site.legalName,
      alternateName: site.name,
      jobTitle: "Imam, educator and counsellor",
      description: site.description,
      url: site.url,
      email: `mailto:${site.email}`,
      image: `${site.url}/images/imam-shuaib-reading-quran.webp`,
      sameAs: [
        site.social.youtube,
        site.social.instagram,
        site.social.facebook,
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${site.url}#website`,
      url: site.url,
      name: site.name,
      description: site.description,
      inLanguage: "en",
      publisher: { "@id": `${site.url}#person` },
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${figtree.variable} ${montserrat.variable}`}
    >
      <body>
        {/* SVG filter defs only, no visual output — safe at the root so both
            route groups reference the same filters. The site chrome lives in
            (site)/layout.tsx, because the Al-Aqsa landing page deliberately
            runs without the main navigation. */}
        <GlassFilters />
        {children}
        <script
          type="application/ld+json"
          // Static, author-controlled JSON — no user input reaches this string.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </body>
    </html>
  );
}
