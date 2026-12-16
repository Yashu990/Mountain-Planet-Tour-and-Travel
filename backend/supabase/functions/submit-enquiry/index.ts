// submit-enquiry — emails a "Plan a trip" request to the Mountain Planet team and a confirmation to the traveller (not stored).
//
// POST { name, email, phone?, country?, startDate?, travellers?, budget?, tours?: string[], message?, website? }
//   → 200 { ok: true, id, emailed }   |   400 { error }   |   429 { error }
//
// Secrets (supabase secrets set ...):
//   RESEND_API_KEY        optional — without it the enquiry is stored but not emailed
//   ENQUIRY_TO_EMAIL      where enquiries go (default info@mountainplanetnepal.com)
//   ENQUIRY_FROM_EMAIL    verified sender, e.g. "Mountain Planet <app@mountainplanetnepal.com>"
import '@supabase/functions-js/edge-runtime.d.ts';
import { adminClient, cors, json, userFromRequest } from '../_shared/supabase.ts';
import { TEAM_EMAIL, sendEmail } from '../_shared/email.ts';
import { enquiryEmails } from '../_shared/enquiryEmails.ts';

const MAX_PER_HOUR = 5;
const sentAt = new Map<string, number[]>();

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Send the enquiry as JSON.' }, 400);
  }

  // Honeypot: real people never fill this field.
  if (str(body.website, 200)) return json({ ok: true, id: null, emailed: false });

  const name = str(body.name, 80);
  const email = str(body.email, 200).toLowerCase();
  if (!name) return json({ error: 'Please add your name.' }, 400);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: 'Please add a valid email so we can reply.' }, 400);

  const admin = adminClient();

  // Simple abuse guard: a handful of enquiries per email address per hour (kept in memory —
  // enquiries are not stored in the database).
  const now = Date.now();
  const recent = (sentAt.get(email) ?? []).filter((t) => now - t < 60 * 60 * 1000);
  if (recent.length >= MAX_PER_HOUR) return json({ error: 'We already have your recent requests — our team will reply soon.' }, 429);
  sentAt.set(email, [...recent, now]);

  // Keep only tour slugs that exist.
  const wanted = Array.isArray(body.tours) ? body.tours.filter((s): s is string => typeof s === 'string').slice(0, 20) : [];
  let tourRows: { slug: string; title: string; img: string; days: number; price_usd: number }[] = [];
  if (wanted.length) {
    const { data } = await admin.from('tours').select('slug, title, img, days, price_usd').in('slug', wanted);
    tourRows = data ?? [];
  }

  const user = await userFromRequest(req, admin);
  const row = {
    user_id: user?.id ?? null,
    name,
    email,
    country: str(body.country, 60) || null,
    start_date: str(body.startDate, 60) || null,
    travellers: str(body.travellers, 20) || null,
    budget: str(body.budget, 40) || null,
    tour_slugs: tourRows.map((t) => t.slug),
    message: str(body.message, 4000) || null,
    source: 'app',
  };

  // Not stored in the database: the email to the team is the record of the enquiry.
  const id = crypto.randomUUID();

  // Email the team, then a confirmation to the traveller.
  const mail = enquiryEmails({ name, email, phone: str(body.phone, 30), row, tourRows, id });
  const emailed = await sendEmail(TEAM_EMAIL, mail.team.subject, mail.team.html, email);
  if (!emailed) return json({ error: 'Could not send your request. Please try again or message us on WhatsApp.' }, 502);
  await sendEmail(email, mail.guest.subject, mail.guest.html, TEAM_EMAIL);

  return json({ ok: true, id, emailed });
});
