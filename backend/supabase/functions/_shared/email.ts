// Email for enquiries and bookings. Two ways to send, checked in this order:
//   1. Gmail (or any SMTP server): set SMTP_USER and SMTP_PASS (a Gmail *App Password*, not your
//      normal password). SMTP_HOST defaults to smtp.gmail.com and SMTP_PORT to 465.
//   2. Resend (https://resend.com): set RESEND_API_KEY.
// With neither set, nothing is sent and sendEmail() returns false; the request is still stored.
import nodemailer from 'npm:nodemailer@6.9.16';

export const TEAM_EMAIL = Deno.env.get('ENQUIRY_TO_EMAIL') || Deno.env.get('SMTP_USER') || 'info@mountainplanetnepal.com';
const FROM = Deno.env.get('ENQUIRY_FROM_EMAIL') ?? 'Mountain Planet App <onboarding@resend.dev>';

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Simple two-column table of label/value rows. Values are escaped. */
export const table = (rows: [string, string][]) =>
  `<table cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">${rows
    .map(([k, v]) => `<tr><td style="color:#8F8D84;vertical-align:top"><b>${esc(k)}</b></td><td>${esc(v).replace(/\n/g, '<br>')}</td></tr>`)
    .join('')}</table>`;

/** Why the last send failed (for admin-only diagnostics). */
export let lastEmailError = '';

export async function sendEmail(to: string, subject: string, html: string, replyTo?: string): Promise<boolean> {
  if (Deno.env.get('SMTP_USER') && Deno.env.get('SMTP_PASS')) return sendSmtp(to, subject, html, replyTo);
  const key = Deno.env.get('RESEND_API_KEY');
  if (!key) { lastEmailError = 'No email provider configured (SMTP_USER/SMTP_PASS or RESEND_API_KEY).'; return false; }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM, to: [to], subject, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
    });
    if (!res.ok) { lastEmailError = `resend ${res.status}: ${await res.text()}`; console.error('resend failed', lastEmailError); }
    return res.ok;
  } catch (e) {
    console.error('resend error', e);
    return false;
  }
}

/**
 * Gmail / SMTP. Supabase blocks outgoing ports 25 and 587, so use 465 (SSL), which Gmail supports.
 * Gmail always sends "from" the signed-in account, so the sender is SMTP_USER; replies go to the traveller.
 */
async function sendSmtp(to: string, subject: string, html: string, replyTo?: string): Promise<boolean> {
  const user = Deno.env.get('SMTP_USER')!;
  const port = Number(Deno.env.get('SMTP_PORT') ?? 465);
  try {
    const transport = nodemailer.createTransport({
      host: Deno.env.get('SMTP_HOST') ?? 'smtp.gmail.com',
      port,
      secure: port === 465,
      auth: { user, pass: Deno.env.get('SMTP_PASS')!.replace(/\s+/g, '') },
    });
    await transport.sendMail({
      from: `${Deno.env.get('SMTP_FROM_NAME') ?? 'Mountain Planet Website'} <${user}>`,
      to,
      subject,
      html,
      ...(replyTo ? { replyTo } : {}),
    });
    return true;
  } catch (e) {
    lastEmailError = e instanceof Error ? e.message : String(e);
    console.error('smtp error', lastEmailError);
    return false;
  }
}
