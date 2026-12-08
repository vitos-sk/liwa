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

type Mail = {
  serviceName: string;
  date: string;
  time: string;
  name: string;
  phone: string;
  email: string | null;
  cancelToken: string | null;
};

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const layout = (
  body: string,
) => `<!doctype html><html lang="de"><body style="margin:0;background:#F4EFE7;font-family:Helvetica,Arial,sans-serif;color:#2A221C">
<div style="max-width:520px;margin:0 auto;padding:40px 24px">
<p style="font-family:Georgia,serif;font-size:28px;margin:0 0 24px;color:#9A7442;font-style:italic">Liwa</p>
${body}
<p style="margin:40px 0 0;font-size:13px;color:#7A6E63;line-height:1.6">${esc(SALON.name)}<br>${esc(SALON.street)}, ${SALON.zip} Freiburg<br>${esc(SALON.phone)}</p>
</div></body></html>`;

export async function sendBookingEmails(m: Mail): Promise<void> {
  if (!resend || !from) return;
  const when = `${formatLongDate(m.date)}, ${m.time} Uhr`;
  const jobs: Promise<unknown>[] = [];

  if (salonInbox) {
    jobs.push(
      resend.emails.send({
        from,
        to: salonInbox,
        subject: `Neuer Termin: ${m.serviceName}, ${when}`,
        html: layout(`<h1 style="font-size:20px;margin:0 0 16px">Neuer Online-Termin</h1>
<p style="line-height:1.7;margin:0">
<strong>${esc(m.serviceName)}</strong><br>${esc(when)}<br><br>
${esc(m.name)}<br><a href="tel:${esc(m.phone.replace(/[^+0-9]/g, ""))}" style="color:#9A7442">${esc(m.phone)}</a>
${m.email ? `<br>${esc(m.email)}` : ""}</p>
<p style="margin:24px 0 0"><a href="${SITE_URL}/admin" style="color:#9A7442">Alle Termine ansehen →</a></p>`),
        ...(m.email ? { replyTo: m.email } : {}),
      }),
    );
  }

  if (m.email) {
    const cancel = m.cancelToken
      ? `<p style="margin:24px 0 0;font-size:14px;color:#7A6E63">Sie können nicht? <a href="${SITE_URL}/termin/stornieren?t=${m.cancelToken}" style="color:#9A7442">Termin stornieren</a></p>`
      : "";
    jobs.push(
      resend.emails.send({
        from,
        to: m.email,
        subject: `Ihr Termin bei LIWA: ${when}`,
        html: layout(`<h1 style="font-size:20px;margin:0 0 16px">Danke, ${esc(m.name)}!</h1>
<p style="line-height:1.7;margin:0">Ihr Termin ist eingetragen:<br><strong>${esc(m.serviceName)}</strong><br>${esc(when)}</p>
<p style="line-height:1.7;margin:16px 0 0">Wir freuen uns auf Sie.</p>${cancel}`),
      }),
    );
  }

  const results = await Promise.allSettled(jobs);
  results.forEach((r) => r.status === "rejected" && console.error("[email] failed", r.reason));
}
