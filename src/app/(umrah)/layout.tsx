import type { Viewport } from "next";
import Link from "next/link";
import { umrah } from "@/content/umrah";
import { Logo } from "@/components/layout/Logo";
import { SkipLink } from "@/components/layout/SkipLink";
import { Container } from "@/components/ui/Container";

/**
 * /umrah runs outside the site chrome, like /aqsa and /anchored: people arrive
 * by scanning a QR code on a phone, and the only thing to do is the form.
 */
export const viewport: Viewport = {
  themeColor: "#fbf8f2",
  colorScheme: "light",
};

export default function UmrahLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="bg-ivory">
      <SkipLink />

      <header className="pt-6 sm:pt-8">
        <Container className="flex max-w-3xl items-center justify-between gap-4">
          <Logo />
          <Link
            href="/"
            className="font-sans text-xs font-semibold tracking-[0.1em] text-gold-800 uppercase hover:text-charcoal"
          >
            imamshuaib.com
          </Link>
        </Container>
      </header>

      <main id="main" tabIndex={-1}>
        {children}
      </main>

      <footer className="border-t border-line py-10">
        <Container className="max-w-3xl text-center">
          <p className="mx-auto max-w-xl font-sans text-sm/relaxed text-muted">
            {umrah.footer.text}{" "}
            <a
              href={umrah.footer.href}
              className="font-semibold text-gold-800 underline underline-offset-4 hover:text-charcoal"
            >
              {umrah.footer.link}
            </a>
          </p>
        </Container>
      </footer>
    </div>
  );
}
