import { NextResponse } from "next/server";
import { Resend } from "resend";
import { AL_AQSA_TOPIC, UMRAH_TOPIC, contactTopics, services, site } from "@/content/site";
import { tour } from "@/content/tour";
import { umrah, umrahDownloadUrl } from "@/content/umrah";
import {
  isRetreatSubmission,
  toContactInput,
  validateContact,
} from "@/lib/contact";

/**
 * The contact endpoint. Two emails go out per submission:
 *
 *   1. the submission itself, to Imam Shuaib;
 *   2. an acknowledgement, to whoever sent it.
 *
 * Everything here runs server-side on purpose. The form validates too, but a
 * form's validation is a courtesy to the person typing — it is not a control,
 * because anyone can POST straight to this route. So the same
 * `validateContact` runs again here, and the honeypot is re-checked here.
 *
 * ⚠️ NEEDS TWO THINGS IN THE ENVIRONMENT:
 *   RESEND_API_KEY   — from resend.com. Never commit it; .env*.local is
 *                      gitignored, and on Vercel it goes in Project Settings.
 *   CONTACT_FROM     — optional. Defaults to the site address. Resend will
 *                      refuse to send until the sending domain is verified by
 *                      DNS, so before that is done set this to Resend's
 *                      onboarding@resend.dev to test the flow end to end.
 *
 * Without the key the route answers 503 and the form says so plainly, rather
 * than showing a success state for a message that went nowhere.
 */

const FROM = process.env.CONTACT_FROM ?? `Imam Shuaib <${site.email}>`;

/**
 * What the visitor is told when a send fails.
 *
 * Deliberately not the provider's own message. Resend says things like "API
 * key is invalid", which is true, useless to the person typing, and a detail
 * about our infrastructure they should not be handed. The real reason goes to
 * the server log; the visitor gets the one thing they can act on.
 */
const SEND_FAILED = `We could not send that just now. Please try again in a moment, or email ${site.email} directly.`;

/** Programme ids are opaque; the email should name the thing in English. */
const LABELS = new Map<string, string>([
  ...services.map((s) => [s.id, s.title] as [string, string]),
  ...contactTopics.map((t) => [t.id, t.label] as [string, string]),
  [UMRAH_TOPIC, "'Umrah guide download"],
]);

/**
 * A single burst from one address cannot drain the send quota.
 *
 * In-memory, so it is per-instance and resets on a cold start — real
 * protection would be a shared store. It is here because it costs nothing and
 * stops the obvious loop; it is not a substitute for Resend's own limits.
 */
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 3;
const hits = new Map<string, number[]>();

function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5_000) hits.clear(); // crude ceiling; this map is not a cache
  return recent.length > MAX_PER_WINDOW;
}

/** Escapes before interpolating into the HTML body of an email. */
const esc = (v: string) =>
  v
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** Subjects are a single header line; newlines have no business in one. */
const oneLine = (v: string) => v.replace(/[\r\n]+/g, " ").trim();

export async function POST(request: Request) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    return NextResponse.json(
      {
        ok: false,
        reason: "not-configured",
        message: `Email is not set up on this site yet, so nothing was sent. Please email ${site.email} or send a text to ${site.phone}.`,
      },
      { status: 503 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, reason: "bad-request" }, { status: 400 });
  }

  const input = toContactInput((k) => body[k]);

  // Hidden from people and from assistive tech, so only a bot fills it in.
  // Answer 200 so the bot learns nothing from the difference.
  if (input.website) return NextResponse.json({ ok: true });

  const errors = validateContact(input);
  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ ok: false, reason: "invalid", errors }, { status: 422 });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (rateLimited(ip)) {
    return NextResponse.json(
      {
        ok: false,
        reason: "rate-limited",
        message: "That is a lot of messages at once. Please try again shortly.",
      },
      { status: 429 },
    );
  }

  const isRetreat = isRetreatSubmission(input.program);
  const isAlAqsa = input.program === AL_AQSA_TOPIC;
  const isUmrah = input.program === UMRAH_TOPIC;
  const topic = LABELS.get(input.program) ?? "Something else";
  const resend = new Resend(key);

  const rows: [string, string][] = [
    ["Name", input.name],
    ["Email", input.email],
    ["Phone", input.phone || "—"],
    ["About", topic],
  ];

  // The tour asks who is travelling, because that is what decides rooms,
  // flights and whether the Three Cities extension is workable at all.
  if (isAlAqsa) {
    rows.push(["Adults", input.adults]);
    rows.push(["Children", input.children]);
    if (input.cityCountry) rows.push(["City and country", input.cityCountry]);
    rows.push(["Option", input.tourOption || "Not stated"]);
  }

  if (input.outcome) rows.push(["Hoping to be clearer on", input.outcome]);
  if (!isUmrah)
    rows.push([isAlAqsa ? "Questions" : "Message", input.message || "—"]);

  // A literal, stable token so these can be filtered in a mail client
  // without relying on the subject line's wording — "tagged al-aqsa-tour,
  // so I can tell them apart", 18 October.
  if (input.program) rows.push(["Programme tag", input.program]);

  const text = rows.map(([k, v]) => `${k}: ${v}`).join("\n\n");
  const html = rows
    .map(
      ([k, v]) =>
        `<p style="margin:0 0 16px"><strong>${esc(k)}</strong><br>${esc(v).replace(/\n/g, "<br>")}</p>`,
    )
    .join("");

  try {
    // The submission. reply-to is the sender, so replying in a mail client
    // goes to them rather than back to this address.
    const notify = await resend.emails.send({
      from: FROM,
      to: [site.email],
      replyTo: input.email,
      subject: oneLine(
        isRetreat
          ? `Anchored reservation — ${input.name}`
          : isAlAqsa
            ? `Al-Aqsa registration — ${input.name}`
            : isUmrah
              ? `'Umrah guide sign-up — ${input.name}`
              : `${topic} — ${input.name}`,
      ),
      text,
      html,
    });

    if (notify.error) {
      console.error("[contact] notification failed:", notify.error.message);
      return NextResponse.json(
        { ok: false, reason: "send-failed", message: SEND_FAILED },
        { status: 502 },
      );
    }

    // The acknowledgement. Imam Shuaib's wording for a reservation; a
    // reservation promise would be wrong for someone asking about a nikah,
    // so the general case gets its own.
    const ackText = isRetreat
      ? "JazakAllah Khair. Imam Shuaib will be in touch within 24 hours to confirm your seat and arrange the deposit."
      : isAlAqsa
        ? "JazakAllah Khair! You’ve taken the first step. Expect a personal message from Imam Shuaib within 24 hours."
        : "JazakAllah Khair. Your message has reached Imam Shuaib and he will be in touch shortly.";

    // The Al-Aqsa letter is his, written out on 18 October, and it has a
    // job the generic acknowledgement does not: getting the person into the
    // WhatsApp group where the package is announced. The date comes from
    // tour.datesPlain rather than being typed again, so when the dates move
    // the letter moves with them.
    const firstName = input.name.trim().split(/\s+/)[0];
    const group = tour.whatsappGroup;

    const alAqsaLines = [
      `Assalamu Alaikum ${firstName},`,
      "",
      `Thank you for registering your interest in the Journey to Al-Aqsa with Imam Shuaib, tentatively ${tour.datesPlain}.`,
      "",
      "Next step: join our private WhatsApp group for travellers. Package details, pricing and registration will be announced there first.",
      "",
      `${group.cta}: ${group.url}`,
      "",
      "With Du'as,",
      site.legalName,
      `imamshuaib.com | WhatsApp ${site.phone}`,
    ].join("\n");

    const alAqsaHtml =
      `<p style="margin:0 0 20px">Assalamu Alaikum ${esc(firstName)},</p>` +
      `<p style="margin:0 0 20px">Thank you for registering your interest in the Journey to Al-Aqsa with Imam Shuaib, tentatively ${esc(tour.datesPlain)}.</p>` +
      `<p style="margin:0 0 24px">Next step: join our private WhatsApp group for travellers. Package details, pricing and registration will be announced there first.</p>` +
      // Inline styles only: every class is stripped by a good number of mail
      // clients, and a button that arrives unstyled is just a bare URL.
      `<p style="margin:0 0 28px"><a href="${esc(group.url)}" style="display:inline-block;background:#1c1a17;color:#fbf8f2;text-decoration:none;padding:14px 26px;border-radius:999px;font-weight:600">${esc(group.cta)}</a></p>` +
      `<p style="margin:0;color:#4a453f">With Du'as,<br>${esc(site.legalName)}<br>` +
      `imamshuaib.com | WhatsApp ${esc(site.phone)}</p>`;

    // The 'Umrah guide: the same three links the thank-you screen shows,
    // so someone who closed the tab still has them — 19 December.
    const links = [
      umrah.downloads.guide,
      umrah.downloads.cardImage,
      umrah.downloads.cardPdf,
    ].map((d) => ({ label: d.label, url: umrahDownloadUrl(d.href) }));

    const umrahLines = [
      `Assalamu Alaikum ${firstName},`,
      "",
      umrah.thanks.title,
      "",
      ...links.map((l) => `${l.label}: ${l.url}`),
      "",
      umrah.thanks.help,
      "",
      umrah.thanks.dua,
      "",
      "With Du'as,",
      site.legalName,
      "imamshuaib.com",
    ].join("\n");

    const umrahHtml =
      `<p style="margin:0 0 20px">Assalamu Alaikum ${esc(firstName)},</p>` +
      `<p style="margin:0 0 24px;font-weight:700">${esc(umrah.thanks.title)}</p>` +
      links
        .map(
          (l) =>
            `<p style="margin:0 0 14px"><a href="${esc(l.url)}" style="display:inline-block;background:#1c1a17;color:#fbf8f2;text-decoration:none;padding:13px 24px;border-radius:999px;font-weight:600">${esc(l.label)}</a></p>`,
        )
        .join("") +
      `<p style="margin:20px 0;color:#4a453f;font-size:14px">${esc(umrah.thanks.help)}</p>` +
      `<p style="margin:0 0 24px;font-style:italic">${esc(umrah.thanks.dua)}</p>` +
      `<p style="margin:0;color:#4a453f">With Du'as,<br>${esc(site.legalName)}<br>imamshuaib.com</p>`;

    const ack = await resend.emails.send({
      from: FROM,
      to: [input.email],
      replyTo: site.email,
      subject: isRetreat
        ? "Your Anchored reservation"
        : isAlAqsa
          ? "You’ve taken the first step toward Al-Aqsa"
          : isUmrah
            ? "Your ‘Umrah Companion: guide and pocket card"
            : `Thank you for writing to ${site.name}`,
      text: isAlAqsa
        ? alAqsaLines
        : isUmrah
          ? umrahLines
          : `${ackText}\n\n— ${site.legalName}\n${site.email}\n${site.phone}`,
      html: isAlAqsa
        ? alAqsaHtml
        : isUmrah
          ? umrahHtml
          : `<p style="margin:0 0 20px">${esc(ackText)}</p>` +
          `<p style="margin:0;color:#4a453f">— ${esc(site.legalName)}<br>` +
          `${esc(site.email)}<br>${esc(site.phone)}</p>`,
    });

    // The submission is already delivered at this point, so a failed
    // acknowledgement must not be reported to the sender as a failed send —
    // that would have them submit a second time.
    if (ack.error) {
      console.error("[contact] acknowledgement failed:", ack.error.message);
    }

    return NextResponse.json({ ok: true, acknowledged: !ack.error });
  } catch (err) {
    console.error("[contact] unexpected error:", err);
    return NextResponse.json(
      { ok: false, reason: "send-failed", message: SEND_FAILED },
      { status: 502 },
    );
  }
}
