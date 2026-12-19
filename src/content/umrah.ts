import { site } from "./site";

/**
 * /umrah — the free 'Umrah guide. Wording is Imam Shuaib's, 19 December,
 * kept verbatim.
 *
 * ⚠️ THE URL IS PRINTED AS A QR CODE in the guide PDF and cannot change.
 * Do not move this route.
 *
 * The three files live in /public/umrah. They are linked only from the
 * thank-you screen and the confirmation email, never from the page itself.
 */

const file = (name: string) => `/umrah/${name}`;

export const umrah = {
  path: "/umrah",
  eyebrow: "Free for every pilgrim",
  title: "Your \u2018Umrah Companion",
  sub: "The heart and the rites, step by step. A gift from Imam Shuaib Mansoori to every guest of Allah.",

  receiveTitle: "What you\u2019ll receive",
  cards: [
    {
      title: "The full guide",
      body: "8 pages, made for your phone. Ihram, tawaf, Sa\u2019i and completion, with diagrams, the key du\u2019as in Arabic, and how to prepare your heart before you go.",
    },
    {
      title: "The pocket card",
      body: "One image with the three du\u2019as you\u2019ll need most, their meanings, and the counting rules for tawaf and Sa\u2019i. Save it to your Photos; it opens faster than a PDF in the Haram.",
    },
  ],

  formTitle: "Get your free copy",
  button: "Send me the guide",
  fine: "No spam. Unsubscribe anytime.",

  thanks: {
    title: "JazakAllah Khair! Your guide is ready.",
    help: "iPhone: press and hold the image, then tap \u201cSave to Photos\u201d. Android: press and hold, then tap \u201cDownload image\u201d.",
    dua: "If this guide benefited you, make du\u2019a for me at the Ka\u2019bah that Allah forgives my sins.",
    share: "Share on WhatsApp",
  },

  shareText:
    "Assalamu Alaikum! A free 'Umrah guide and pocket card from Imam Shuaib Mansoori, made for your phone: imamshuaib.com/umrah",

  downloads: {
    guide: {
      label: "Download the full guide (PDF)",
      href: file("Your-Umrah-Companion-Imam-Shuaib.pdf"),
    },
    cardImage: {
      label: "Save the pocket card (image)",
      href: file("Umrah-Pocket-Card-Imam-Shuaib.png"),
    },
    cardPdf: {
      label: "Pocket card (PDF)",
      href: file("Umrah-Pocket-Card-Imam-Shuaib.pdf"),
    },
  },

  about: {
    title: "About Imam Shuaib",
    lead: "Engineer. Scholar. Imam.",
    bio: "Shuaib Mansoori studied the classical sciences of Islam one-on-one under senior scholars, and earned his Associate\u2019s Degree in Islamic Studies at AlMaghrib Institute. Over 16 years of service have made him a trusted voice for families, professionals and young men alike. A former Utility Asset Management Consultant, he coaches Muslim men in faith and leadership, and leads journeys to Umrah and Masjid Al-Aqsa. He founded Guidance for Generations (G4G) to support scholars across the West, many of whom are forced by financial strain to leave their positions. When they can stay, communities get to keep their guides. His gift is connection: every khutbah, class and retreat becomes a conversation that transforms lives.",
  },

  aqsa: {
    line: "Journey with Imam Shuaib to Masjid Al-Aqsa.",
    cta: "Learn more",
    href: "/aqsa",
  },

  footer: {
    text: "This guide is shared freely through Guidance for Generations (G4G), a registered Canadian charity sustaining scholars:",
    link: "g4gfuture.com",
    href: "https://g4gfuture.com",
  },
} as const;

/** Absolute, for the email. */
export const umrahDownloadUrl = (href: string) => `${site.url}${href}`;
