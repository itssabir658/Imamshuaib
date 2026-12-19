"use client";

import { useEffect, useRef, useState } from "react";
import { UMRAH_TOPIC, site } from "@/content/site";
import { umrah } from "@/content/umrah";
import { Field } from "@/components/forms/Field";
import {
  type ContactErrors as Errors,
  toContactInput,
  validateContact,
} from "@/lib/contact";

/**
 * The /umrah sign-up. Three required fields, then the downloads.
 *
 * Posts to the same /api/contact route as the Al-Aqsa registrations, so each
 * sign-up reaches info@imamshuaib.com the same way, and the sender gets the
 * three links by email as well.
 *
 * The files are only linked from the thank-you state below and from that
 * email — never from the page before submit.
 */
export function UmrahForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const thanks = useRef<HTMLDivElement>(null);
  const attempts = useRef(0);

  const errorCount = Object.keys(errors).length;
  useEffect(() => {
    if (errorCount === 0) return;
    form.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
  }, [errorCount, errors, attempts.current]);

  // Bring the downloads into view on a phone, where the form may have been
  // scrolled half off screen while typing.
  useEffect(() => {
    if (status !== "sent") return;
    thanks.current?.focus();
    thanks.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [status]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const input = toContactInput((k) => data.get(k));
    if (input.website) return;

    attempts.current += 1;
    const next = validateContact(input);
    setErrors(next);
    setSubmitError(null);
    if (Object.keys(next).length > 0) return;

    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        errors?: Errors;
        message?: string;
      };

      if (res.ok && payload.ok) {
        setStatus("sent");
        return;
      }
      if (res.status === 422 && payload.errors) {
        setErrors(payload.errors);
        setStatus("idle");
        return;
      }
      setStatus("idle");
      setSubmitError(
        payload.message ??
          `Something went wrong sending that. Please try again, or email ${site.email}.`,
      );
    } catch {
      setStatus("idle");
      setSubmitError(
        `We could not reach the server. Check your connection and try again, or email ${site.email}.`,
      );
    }
  }

  if (status === "sent") return <Thanks ref={thanks} />;

  const sending = status === "sending";

  return (
    <form
      ref={form}
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-5"
    >
      <input type="hidden" name="program" value={UMRAH_TOPIC} />

      <Field label="Name" required error={errors.name}>
        {(p) => <input {...p} name="name" type="text" autoComplete="name" />}
      </Field>

      <Field label="Email" required error={errors.email}>
        {(p) => (
          <input
            {...p}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
          />
        )}
      </Field>

      <Field label="WhatsApp or text number" required error={errors.phone}>
        {(p) => (
          <input
            {...p}
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
          />
        )}
      </Field>

      {/* Honeypot: hidden from people and from assistive tech. */}
      <div aria-hidden="true" className="hidden">
        <label>
          Website
          <input name="website" type="text" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {submitError ? (
        <p role="alert" className="text-sm text-gold-800">
          {submitError}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={sending}
        className="mt-1 inline-flex min-h-13 w-full items-center justify-center rounded-pill bg-charcoal px-7 py-3.5 font-sans text-[0.9375rem] font-semibold text-ivory transition-colors duration-300 hover:bg-gold-700 disabled:opacity-60"
      >
        {sending ? "Sending…" : umrah.button}
      </button>

      <p className="text-center text-xs text-muted">{umrah.fine}</p>
    </form>
  );
}

function Thanks({ ref }: { ref: React.Ref<HTMLDivElement> }) {
  const d = umrah.downloads;
  const share = `https://wa.me/?text=${encodeURIComponent(umrah.shareText)}`;
  const primary =
    "inline-flex min-h-13 w-full items-center justify-center rounded-pill bg-charcoal px-6 py-3.5 text-center font-sans text-[0.9375rem] font-semibold text-ivory transition-colors duration-300 hover:bg-gold-700";
  const secondary =
    "inline-flex min-h-12 w-full items-center justify-center rounded-pill border border-charcoal px-6 py-3 text-center font-sans text-[0.9375rem] font-semibold text-charcoal transition-colors duration-300 hover:bg-charcoal hover:text-ivory";

  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="status"
      className="scroll-mt-6 outline-none"
    >
      <h3 className="font-display text-h3 font-bold text-charcoal">
        {umrah.thanks.title}
      </h3>

      <div className="mt-6 flex flex-col gap-3">
        <a href={d.guide.href} download className={primary}>
          {d.guide.label}
        </a>
        {/* Opened rather than downloaded, so a phone shows the image itself
            and press-and-hold offers "Save to Photos". */}
        <a
          href={d.cardImage.href}
          target="_blank"
          rel="noopener"
          className={secondary}
        >
          {d.cardImage.label}
        </a>
        <a href={d.cardPdf.href} download className={secondary}>
          {d.cardPdf.label}
        </a>
      </div>

      <p className="mt-5 text-sm/relaxed text-muted">{umrah.thanks.help}</p>

      {/* The image itself, so press-and-hold works right here. Plain <img>:
          it has to be the original PNG for "Save to Photos", not a resized
          optimiser copy. */}
      <img
        src={d.cardImage.href}
        alt="Your 'Umrah Pocket Card: the three du'as with their meanings, and the counting rules for tawaf and Sa'i"
        width={1080}
        height={2340}
        loading="lazy"
        className="mx-auto mt-5 w-full max-w-[20rem] rounded-xl border border-line shadow-card"
      />

      <p className="mt-6 border-l-2 border-gold-500 pl-4 font-sans text-[0.9375rem]/relaxed text-body italic">
        {umrah.thanks.dua}
      </p>

      <a
        href={share}
        target="_blank"
        rel="noopener"
        className="mt-7 inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-pill bg-[#1f7a4d] px-6 py-3 font-sans text-[0.9375rem] font-semibold text-white transition-colors duration-300 hover:bg-[#17603c]"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="currentColor">
          <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.05-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.62.71.23 1.36.2 1.87.12.57-.08 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.9-9.88a9.83 9.83 0 0 1 9.88 9.9c0 5.45-4.44 9.88-9.89 9.88m8.41-18.3A11.8 11.8 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.9 0-3.17-1.24-6.16-3.48-8.4" />
        </svg>
        {umrah.thanks.share}
      </a>

      <p className="mt-4 text-center text-xs text-muted">
        We&rsquo;ve also emailed you these links.
      </p>
    </div>
  );
}
