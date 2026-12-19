import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { site } from "@/content/site";
import { umrah } from "@/content/umrah";
import { Container } from "@/components/ui/Container";
import { UmrahForm } from "@/components/umrah/UmrahForm";

/**
 * ⚠️ This URL is printed as a QR code in the guide. Never move this route.
 *
 * The share preview is the pocket card itself (1080×2340), per Imam Shuaib.
 */
const description = umrah.sub;

export const metadata: Metadata = {
  title: { absolute: `${umrah.title} — Imam Shuaib` },
  description,
  alternates: { canonical: umrah.path },
  openGraph: {
    type: "website",
    siteName: site.name,
    title: `${umrah.title} — free guide and pocket card`,
    description,
    url: `${site.url}${umrah.path}`,
    locale: "en_US",
    images: [
      {
        url: umrah.downloads.cardImage.href,
        width: 1080,
        height: 2340,
        alt: "Your 'Umrah Pocket Card: the Talbiyah, the du'a between the Yemeni Corner and the Black Stone, and the du'a on Safa and Marwah",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${umrah.title} — free guide and pocket card`,
    description,
    images: [umrah.downloads.cardImage.href],
  },
};

export default function UmrahPage() {
  return (
    <>
      {/* Hero */}
      <section className="pt-12 pb-10 sm:pt-16">
        <Container className="max-w-3xl text-center">
          <p className="text-eyebrow font-semibold text-gold-700 uppercase">
            {umrah.eyebrow}
          </p>
          <h1 className="mt-5 text-[clamp(2.25rem,1.6rem+3vw,3.75rem)]/[1.05] font-bold tracking-[-0.025em] text-charcoal">
            {umrah.title}
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lead text-body">
            {umrah.sub}
          </p>
          <a
            href="#get"
            className="mt-8 inline-flex min-h-12 items-center justify-center rounded-pill bg-charcoal px-7 py-3 font-sans text-[0.9375rem] font-semibold text-ivory transition-colors duration-300 hover:bg-gold-700"
          >
            {umrah.formTitle}
          </a>
        </Container>
      </section>

      {/* What you'll receive */}
      <section aria-labelledby="receive" className="pb-12">
        <Container className="max-w-3xl">
          <h2 id="receive" className="text-h2 font-bold text-charcoal">
            {umrah.receiveTitle}
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {umrah.cards.map((c) => (
              <li
                key={c.title}
                className="rounded-card border border-line border-t-[3px] border-t-gold-700 bg-surface p-6 shadow-card"
              >
                <h3 className="text-h3 font-bold text-charcoal">{c.title}</h3>
                <p className="mt-3 text-[0.9375rem]/relaxed text-body">
                  {c.body}
                </p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Form */}
      <section id="get" aria-labelledby="get-title" className="scroll-mt-4 pb-16">
        <Container className="max-w-3xl">
          <div className="mx-auto max-w-lg rounded-card border border-line bg-surface p-6 shadow-card sm:p-9">
            <h2 id="get-title" className="text-h2 font-bold text-charcoal">
              {umrah.formTitle}
            </h2>
            <div className="mt-6">
              <UmrahForm />
            </div>
          </div>
        </Container>
      </section>

      {/* About */}
      <section aria-labelledby="about-title" className="border-t border-line py-16">
        <Container className="max-w-3xl">
          <div className="grid items-start gap-8 sm:grid-cols-[13rem_1fr] sm:gap-10">
            <Image
              src="/images/imam-shuaib-portrait.png"
              alt="Imam Shuaib, in a grey thobe and cream kufi"
              width={637}
              height={638}
              sizes="(min-width: 640px) 13rem, 60vw"
              className="mx-auto w-3/5 max-w-[16rem] rounded-[1.5rem] object-cover sm:w-full"
            />
            <div>
              <h2 id="about-title" className="text-h2 font-bold text-charcoal">
                {umrah.about.title}
              </h2>
              <p className="mt-4 font-display text-h3 font-bold text-gold-700">
                {umrah.about.lead}
              </p>
              <p className="mt-4 text-[0.9375rem]/relaxed text-body sm:text-base/relaxed">
                {umrah.about.bio}
              </p>
            </div>
          </div>
        </Container>
      </section>

      {/* Al-Aqsa banner */}
      <section className="pb-16">
        <Container className="max-w-3xl">
          <div className="flex flex-col items-start gap-5 rounded-card bg-charcoal p-7 sm:flex-row sm:items-center sm:justify-between sm:p-9">
            <p className="font-display text-h3 font-bold text-ivory">
              {umrah.aqsa.line}
            </p>
            <Link
              href={umrah.aqsa.href}
              className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-pill bg-gold-500 px-7 py-3 font-sans text-[0.9375rem] font-semibold text-charcoal transition-colors duration-300 hover:bg-gold-300"
            >
              {umrah.aqsa.cta}
            </Link>
          </div>
        </Container>
      </section>
    </>
  );
}
