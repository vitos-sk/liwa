import "server-only";
import { Resend } from "resend";
import { SALON, SITE_URL } from "./site";
import { formatLongDate } from "./time";

/**
 * E-Mails über Resend. Ohne RESEND_API_KEY werden keine Mails verschickt (Demo/Entwicklung).
 * RESEND_FROM muss eine bei Resend verifizierte Domain nutzen, z. B. "LIWA <termin@liwa-friseur.de>".
 */
const apiKey = process.env.RESEND_API_KEY;
const from = process.env.RESEND_FROM;
const salonInbox = process.env.SALON_NOTIFY_EMAIL;

const resend = apiKey ? new Resend(apiKey) : null;

export const manageUrl = (token: string) => `${SITE_URL}/termin/verwalten?t=${token}`;

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const GOLD = "#8E6A3A";

const layout = (
  body: string,
) => `<!doctype html><html lang="de"><body style="margin:0;background:#F4EFE7;font-family:Helvetica,Arial,sans-serif;color:#2A221C">
<div style="max-width:520px;margin:0 auto;padding:40px 24px">
<p style="font-family:Georgia,serif;font-size:28px;margin:0 0 24px;color:${GOLD};font-style:italic">Liwa</p>
${body}
<p style="margin:40px 0 0;font-size:13px;color:#6F6358;line-height:1.6">${esc(SALON.name)}<br>${esc(SALON.street)}, ${SALON.zip} Freiburg<br>${esc(SALON.phone)}</p>
</div></body></html>`;

const button = (href: string, label: string) =>
  `<a href="${href}" style="display:inline-block;background:#B8925A;color:#1C1714;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:999px;margin:4px 8px 4px 0">${esc(label)}</a>`;

const card = (title: string, when: string) =>
  `<div style="background:#FBF8F3;border-radius:16px;padding:16px 20px;margin:20px 0"><strong>${esc(title)}</strong><br><span style="color:#6F6358">${esc(when)}</span></div>`;

const whenOf = (date: string, time: string) => `${formatLongDate(date)}, ${time} Uhr`;

async function send(jobs: (Promise<unknown> | null)[]) {
  const results = await Promise.allSettled(jobs.filter(Boolean) as Promise<unknown>[]);
  results.forEach((r) => r.status === "rejected" && console.error("[email] failed", r.reason));
}

type Mail = {
  serviceName: string;
  date: string;
  time: string;
  name: string;
  phone: string;
  email: string | null;
  token: string | null;
};

const salonMail = (subject: string, html: string, replyTo?: string | null) =>
  resend && from && salonInbox
    ? resend.emails.send({ from, to: salonInbox, subject, html: layout(html), ...(replyTo ? { replyTo } : {}) })
    : null;

const customerMail = (to: string | null, subject: string, html: string) =>
  resend && from && to ? resend.emails.send({ from, to, subject, html: layout(html) }) : null;

const contactLines = (m: Pick<Mail, "name" | "phone" | "email">) =>
  `${esc(m.name)}<br><a href="tel:${esc(m.phone.replace(/[^+0-9]/g, ""))}" style="color:${GOLD}">${esc(m.phone)}</a>${m.email ? `<br>${esc(m.email)}` : ""}`;

const manageBlock = (token: string | null) =>
  token
    ? `<p style="margin:24px 0 0">${button(manageUrl(token), "Termin verschieben")}<a href="${manageUrl(token)}" style="color:${GOLD};font-size:14px">Stornieren</a></p>`
    : "";

export async function sendBookingEmails(m: Mail): Promise<void> {
  const when = whenOf(m.date, m.time);
  await send([
    salonMail(
      `Neuer Termin: ${m.serviceName}, ${when}`,
      `<h1 style="font-size:20px;margin:0 0 16px">Neuer Online-Termin</h1>${card(m.serviceName, when)}<p style="line-height:1.7;margin:0">${contactLines(m)}</p>
<p style="margin:24px 0 0"><a href="${SITE_URL}/admin" style="color:${GOLD}">Alle Termine ansehen →</a></p>`,
      m.email,
    ),
    customerMail(
      m.email,
      `Ihr Termin bei LIWA: ${when}`,
      `<h1 style="font-size:20px;margin:0 0 8px">Danke, ${esc(m.name.split(" ")[0])}!</h1>
<p style="line-height:1.7;margin:0">Ihr Termin ist eingetragen. Am Vortag erinnern wir Sie kurz per E-Mail.</p>
${card(m.serviceName, when)}${manageBlock(m.token)}`,
    ),
  ]);
}

export async function sendRescheduleEmails(m: Mail & { previous: { date: string; time: string } }) {
  const when = whenOf(m.date, m.time);
  const old = whenOf(m.previous.date, m.previous.time);
  await send([
    salonMail(
      `Verschoben: ${m.name}, jetzt ${when}`,
      `<h1 style="font-size:20px;margin:0 0 16px">Termin verschoben</h1>${card(m.serviceName, when)}
<p style="color:#6F6358;margin:0 0 16px">vorher: <s>${esc(old)}</s></p><p style="line-height:1.7;margin:0">${contactLines(m)}</p>`,
    ),
    customerMail(
      m.email,
      `Neuer Termin bei LIWA: ${when}`,
      `<h1 style="font-size:20px;margin:0 0 8px">Termin verschoben</h1>
<p style="line-height:1.7;margin:0">Alles klar, Ihr Termin ist jetzt hier:</p>${card(m.serviceName, when)}${manageBlock(m.token)}`,
    ),
  ]);
}

export async function sendCancelEmails(m: Omit<Mail, "token">) {
  const when = whenOf(m.date, m.time);
  await send([
    salonMail(
      `Storniert: ${m.name}, ${when}`,
      `<h1 style="font-size:20px;margin:0 0 16px">Termin storniert</h1>${card(m.serviceName, when)}<p style="line-height:1.7;margin:0">${contactLines(m)}</p>`,
    ),
    customerMail(
      m.email,
      `Termin storniert: ${when}`,
      `<h1 style="font-size:20px;margin:0 0 8px">Ihr Termin ist storniert</h1>${card(m.serviceName, when)}
<p style="line-height:1.7;margin:0">Danke, dass Sie Bescheid gegeben haben.</p><p style="margin:24px 0 0">${button(`${SITE_URL}/#termin`, "Neuen Termin buchen")}</p>`,
    ),
  ]);
}

export async function sendReminder(m: Mail): Promise<boolean> {
  if (!resend || !from || !m.email) return false;
  try {
    await resend.emails.send({
      from,
      to: m.email,
      subject: `Morgen um ${m.time} Uhr bei LIWA`,
      html: layout(`<h1 style="font-size:20px;margin:0 0 8px">Bis morgen, ${esc(m.name.split(" ")[0])}!</h1>
<p style="line-height:1.7;margin:0">Kurze Erinnerung an Ihren Termin:</p>${card(m.serviceName, whenOf(m.date, m.time))}
<p style="line-height:1.7;margin:0">${esc(SALON.street)}, ${SALON.zip} Freiburg · <a href="${SALON.mapsUrl}" style="color:${GOLD}">Route</a></p>
<p style="line-height:1.7;margin:16px 0 0;color:#6F6358">Etwas dazwischengekommen? Bitte verschieben oder stornieren Sie kurz, dann kann jemand anderes den Platz nutzen.</p>
${manageBlock(m.token)}`),
    });
    return true;
  } catch (e) {
    console.error("[email] reminder failed", e);
    return false;
  }
}

export async function sendWaitlistNotice(w: {
  email: string;
  name: string | null;
  serviceId: string;
  serviceName: string;
  date: string;
  slots: string[];
}) {
  const link = `${SITE_URL}/?leistung=${encodeURIComponent(w.serviceId)}&datum=${w.date}#termin`;
  const times = w.slots.slice(0, 6).join(" · ");
  await send([
    customerMail(
      w.email,
      `Es ist etwas frei: ${formatLongDate(w.date)}`,
      `<h1 style="font-size:20px;margin:0 0 8px">${w.name ? `${esc(w.name.split(" ")[0])}, gute` : "Gute"} Nachricht!</h1>
<p style="line-height:1.7;margin:0">Am ${esc(formatLongDate(w.date))} ist gerade ein Platz frei geworden.</p>
${card(w.serviceName, times)}
<p style="margin:0">${button(link, "Jetzt buchen")}</p>
<p style="line-height:1.6;margin:16px 0 0;color:#6F6358;font-size:13px">Wer zuerst bucht, bekommt den Platz. Sie erhalten diese Nachricht nur einmal.</p>`,
    ),
  ]);
}
