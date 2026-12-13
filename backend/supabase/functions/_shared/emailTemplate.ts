// Branded HTML emails (table layout + inline styles so Gmail, Outlook and phones all show them the same).
// Every value passed in as text is escaped here; only `html` fields are trusted.
import { esc } from './email.ts';

export const SITE = (Deno.env.get('SITE_URL') || 'https://mountainplanetwebiste.vercel.app').replace(/\/$/, '');
export const WHATSAPP = '9779717538293';
export const WHATSAPP_DISPLAY = '+977 971-7538293';
export const COMPANY_EMAIL = 'mountainplanetnepal1@gmail.com';
const ADDRESS = 'Shibhungal Galli, Kathmandu, Nepal 44600';

const C = {
  bg: '#EAF1F8',
  content: '#FFFFFF',
  heading: '#13263A',
  body: '#56606B',
  brand: '#1A5FA8',
  card: '#F3F7FB',
  divider: '#E2E9F1',
  highlightBg: '#FFF1E4',
  highlightText: '#8A3A0B',
  done: '#1A8A4A',
};
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";

export interface EmailParts {
  preheader: string;
  title: string;
  intro?: string;
  buttons?: { label: string; href: string; tone?: 'brand' | 'whatsapp' | 'plain' }[];
  steps?: { done: boolean; text: string }[];
  callout?: { img?: string; title: string; lines: string[]; link?: string };
  rows?: [string, string][];
  columns?: [{ label: string; lines: string[] }, { label: string; lines: string[] }];
  note?: { label: string; text: string };
  faqTitle?: string;
  faq?: { q: string; a: string }[];
  highlight?: { html: string };
  footerLine?: string;
}

const p = (t: string, extra = '') => `<p style="margin:0 0 14px;font-family:${SANS};font-size:15px;line-height:1.6;color:${C.body};${extra}">${t}</p>`;
const divider = () => `<tr><td style="padding:8px 32px"><div style="border-top:1px solid ${C.divider};font-size:0;line-height:0">&nbsp;</div></td></tr>`;
const section = (inner: string, pad = '0 32px 20px') => `<tr><td style="padding:${pad}">${inner}</td></tr>`;
const lines = (xs: string[]) => xs.map(esc).join('<br>');

function button(b: NonNullable<EmailParts['buttons']>[number]) {
  const bg = b.tone === 'whatsapp' ? '#1DA851' : b.tone === 'plain' ? '#FFFFFF' : C.brand;
  const fg = b.tone === 'plain' ? C.brand : '#FFFFFF';
  const border = b.tone === 'plain' ? `border:2px solid ${C.brand};` : '';
  return `<a href="${esc(b.href)}" style="display:inline-block;margin:0 8px 10px 0;padding:13px 26px;background:${bg};${border}color:${fg};border-radius:999px;font-family:${SANS};font-size:15px;font-weight:bold;text-decoration:none">${esc(b.label)}</a>`;
}

export function renderEmail(e: EmailParts): string {
  const out: string[] = [];

  // header + title
  out.push(section(`<a href="${SITE}"><img src="${SITE}/logo-full.png" width="132" alt="Mountain Planet Nepal" style="display:block;border:0;width:132px;height:auto"></a>`, '28px 32px 8px'));
  out.push(section(`<h1 style="margin:12px 0 12px;font-family:${SERIF};font-size:30px;line-height:1.2;font-weight:normal;color:${C.heading}">${esc(e.title)}</h1>${e.intro ? p(esc(e.intro)) : ''}`, '0 32px 6px'));
  if (e.buttons?.length) out.push(section(e.buttons.map(button).join(''), '4px 32px 14px'));

  // steps
  if (e.steps?.length) {
    out.push(section(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${e.steps.map((s, i) => `
      <tr>
        <td width="34" valign="top" style="padding:0 0 ${i === e.steps!.length - 1 ? 0 : 14}px">
          <div style="width:24px;height:24px;border-radius:50%;text-align:center;line-height:24px;font-family:${SANS};font-size:13px;font-weight:bold;${s.done ? `background:${C.done};color:#fff` : `background:#fff;color:${C.body};border:2px solid ${C.divider};line-height:20px;width:20px;height:20px`}">${s.done ? '&#10003;' : i + 1}</div>
        </td>
        <td valign="top" style="padding:2px 0 ${i === e.steps!.length - 1 ? 0 : 14}px;font-family:${SANS};font-size:15px;line-height:1.5;color:${s.done ? C.heading : C.body}">${esc(s.text)}</td>
      </tr>`).join('')}</table>`, '8px 32px 22px'));
  }

  if (e.callout || e.rows?.length) out.push(divider());

  // trip callout
  if (e.callout) {
    const c = e.callout;
    out.push(section(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.card};border-radius:12px"><tr>
      ${c.img ? `<td width="96" valign="top" style="padding:14px 0 14px 14px"><img src="${esc(c.img)}" width="80" height="80" alt="" style="display:block;width:80px;height:80px;object-fit:cover;border-radius:8px;border:0"></td>` : ''}
      <td valign="middle" style="padding:14px 16px;font-family:${SANS};font-size:14px;line-height:1.55;color:${C.body}"><b style="font-family:${SERIF};font-size:17px;font-weight:bold;color:${C.heading}">${esc(c.title)}</b><br>${lines(c.lines)}${c.link ? `<br><a href="${esc(c.link)}" style="color:${C.brand};font-weight:bold;text-decoration:none">View trip &rarr;</a>` : ''}</td>
    </tr></table>`, '14px 32px 16px'));
  }

  // detail rows
  if (e.rows?.length) {
    out.push(section(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${e.rows.map(([k, v], i) => `
      <tr><td style="padding:9px 0;${i ? `border-top:1px solid ${C.divider};` : ''}font-family:${SANS};font-size:14px;color:${C.body}">${esc(k)}</td>
      <td align="right" style="padding:9px 0;${i ? `border-top:1px solid ${C.divider};` : ''}font-family:${SANS};font-size:14px;font-weight:bold;color:${C.heading}">${esc(v)}</td></tr>`).join('')}</table>`, '0 32px 18px'));
  }

  // two cards side by side (they stack on narrow phones because each is an inline-block)
  if (e.columns) {
    const card = (c: { label: string; lines: string[] }) => `<div style="display:inline-block;vertical-align:top;width:100%;max-width:262px;margin:0 0 10px;box-sizing:border-box;padding:16px 18px;background:${C.card};border-radius:12px;font-family:${SANS};font-size:14px;line-height:1.6;color:${C.heading}"><div style="font-size:11px;font-weight:bold;letter-spacing:1.4px;color:${C.brand};margin-bottom:4px">${esc(c.label)}</div>${lines(c.lines)}</div>`;
    out.push(section(`<div style="font-size:0">${card(e.columns[0])}<div style="display:inline-block;width:12px"></div>${card(e.columns[1])}</div>`, '0 32px 12px'));
  }

  // free-text note from the traveller
  if (e.note) {
    out.push(section(`<div style="padding:14px 18px;border-left:4px solid ${C.brand};background:${C.card};border-radius:0 12px 12px 0;font-family:${SANS};font-size:14px;line-height:1.6;color:${C.heading}"><div style="font-size:11px;font-weight:bold;letter-spacing:1.4px;color:${C.brand};margin-bottom:4px">${esc(e.note.label)}</div>${esc(e.note.text).replace(/\n/g, '<br>')}</div>`, '0 32px 18px'));
  }

  // questions
  if (e.faq?.length) {
    out.push(divider());
    out.push(section(`<h2 style="margin:10px 0 6px;font-family:${SERIF};font-size:21px;font-weight:normal;color:${C.heading}">${esc(e.faqTitle ?? 'Common questions')}</h2>${e.faq.map((f) => `
      <div style="padding:12px 0;border-bottom:1px solid ${C.divider}"><div style="font-family:${SANS};font-size:15px;font-weight:bold;color:${C.heading};margin-bottom:4px">${esc(f.q)}</div><div style="font-family:${SANS};font-size:14px;line-height:1.6;color:${C.body}">${esc(f.a)}</div></div>`).join('')}`, '6px 32px 18px'));
  }

  if (e.highlight) {
    out.push(section(`<div style="padding:13px 18px;background:${C.highlightBg};border-radius:12px;text-align:center;font-family:${SANS};font-size:14px;line-height:1.5;color:${C.highlightText}">${e.highlight.html}</div>`, '4px 32px 26px'));
  }

  const footer = `
    <tr><td style="padding:22px 32px 30px;text-align:center;font-family:${SANS};font-size:12.5px;line-height:1.7;color:#8A939D">
      ${e.footerLine ? `${esc(e.footerLine)}<br><br>` : ''}
      <b style="letter-spacing:1.2px;color:${C.heading}">MOUNTAIN PLANET NEPAL</b> · ${esc(ADDRESS)}<br>
      <a href="${SITE}/explore" style="color:${C.brand};text-decoration:none">Trips</a> ·
      <a href="${SITE}/yatra" style="color:${C.brand};text-decoration:none">Yatra</a> ·
      <a href="https://wa.me/${WHATSAPP}" style="color:${C.brand};text-decoration:none">WhatsApp ${WHATSAPP_DISPLAY}</a>
    </td></tr>`;

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(e.title)}</title></head>
<body style="margin:0;padding:0;background:${C.bg}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(e.preheader)}${'&#8204;&nbsp;'.repeat(40)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg}"><tr><td align="center" style="padding:28px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${C.content};border-radius:12px;overflow:hidden">
    <tr><td style="height:6px;background:${C.brand};font-size:0;line-height:0">&nbsp;</td></tr>
    ${out.join('\n')}
  </table>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">${footer}</table>
</td></tr></table>
</body></html>`;
}

/** Turn the "Key: value" lines the website puts in an enquiry message into rows, plus any other text. */
export function splitMessage(message: string): { rows: [string, string][]; rest: string } {
  const rows: [string, string][] = [];
  const rest: string[] = [];
  for (const line of message.split('\n')) {
    const m = line.match(/^([A-Za-z][A-Za-z /]{1,28}):\s*(.+)$/);
    if (m) rows.push([m[1].trim(), m[2].trim()]);
    else if (line.trim() && !/^Sent from the /.test(line)) rest.push(line.trim());
  }
  return { rows, rest: rest.join('\n') };
}
