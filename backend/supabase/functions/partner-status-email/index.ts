// partner-status-email — tells a hotel / homestay partner what happened after staff reviewed them, and what
// to do next. Called by the admin panels (app + website) right after review_partner / review_listing.
//
// POST { kind: 'partner', id }   → partner approved ("now create your listing") / sent back / suspended
// POST { kind: 'listing', slug } → listing live ("you're on the website") / sent back / paused
// Caller must be signed in with role = 'admin'. Reads the CURRENT status from the database, so it can't be
// used to send a message that doesn't match what staff actually decided.
import '@supabase/functions-js/edge-runtime.d.ts';
import { adminClient, cors, json, userFromRequest } from '../_shared/supabase.ts';
import { lastEmailError, sendEmail } from '../_shared/email.ts';
import { COMPANY_EMAIL, SITE, WHATSAPP, renderEmail, type EmailParts } from '../_shared/emailTemplate.ts';
import { pushToUser } from '../_shared/push.ts';

const first = (n: string | null | undefined) => (n ?? '').trim().split(/\s+/)[0] || 'there';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);

  const admin = adminClient();
  const user = await userFromRequest(req, admin);
  if (!user) return json({ error: 'Please sign in.' }, 401);
  const { data: me } = await admin.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (me?.role !== 'admin') return json({ error: 'Staff only.' }, 403);

  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return json({ error: 'Send JSON.' }, 400);
  }

  let to = '';
  let ownerId: string | null = null;
  let subject = '';
  let push: { title: string; body: string } | null = null;
  let mail: EmailParts | null = null;
  const help = { label: 'WhatsApp us', href: `https://wa.me/${WHATSAPP}`, tone: 'whatsapp' as const };

  if (b.kind === 'partner' && typeof b.id === 'string') {
    const { data: p } = await admin.from('partners').select('*').eq('id', b.id).maybeSingle();
    if (!p) return json({ error: 'Partner not found.' }, 404);
    to = p.email; ownerId = p.owner_id;
    const hi = `Namaste ${first(p.owner_name)},`;
    if (p.status === 'approved') {
      subject = `You're approved — now create your listing · ${p.business_name}`;
      push = { title: 'You’re approved! 🎉', body: 'Next step: create your listing (photos, rooms, prices) so guests can book you.' };
      mail = {
        preheader: 'Next step: add photos, rooms and prices so guests can find and book you.',
        title: `Welcome aboard, ${p.business_name}!`,
        intro: `${hi} your partner account is approved — you're now a verified Mountain Planet partner. One more step and guests can find and book you on our website and app.`,
        buttons: [{ label: 'Create your listing', href: `${SITE}/partner` }, help],
        steps: [
          { done: true, text: 'Partner application submitted' },
          { done: true, text: 'Approved by Mountain Planet' },
          { done: false, text: 'Create your listing: photos, description, amenities, room types and prices' },
          { done: false, text: 'Tap “Submit for review” — we check it, usually within a few hours' },
          { done: false, text: 'You go live on the website and app and start getting bookings' },
        ],
        note: { label: 'Tip', text: 'Listings with 8+ bright photos and clear room prices get far more bookings. You can also do all of this from the Mountain Planet app → Partner login.' },
        footerLine: `Questions? Reply to this email or write to ${COMPANY_EMAIL}.`,
      };
    } else if (p.status === 'rejected') {
      subject = `Please update your application · ${p.business_name}`;
      push = { title: 'Your application needs a change', body: p.review_note ?? 'Open Partner login to see what to fix.' };
      mail = {
        preheader: 'A small fix is needed before we can approve you.',
        title: 'Your application needs a change',
        intro: `${hi} thanks for applying. Before we can approve ${p.business_name}, please fix the point below and send your application again.`,
        note: { label: 'What to fix', text: p.review_note ?? 'Please check your details and documents.' },
        buttons: [{ label: 'Update my application', href: `${SITE}/partner` }, help],
      };
    } else if (p.status === 'suspended') {
      subject = `Your partner account is paused · ${p.business_name}`;
      push = { title: 'Partner account paused', body: p.review_note ?? 'Contact us to find out more.' };
      mail = {
        preheader: 'Your listing is hidden for now.',
        title: 'Your partner account is paused',
        intro: `${hi} your listing is hidden from guests for now.${p.review_note ? '' : ' Please contact us to sort it out.'}`,
        ...(p.review_note ? { note: { label: 'Reason', text: p.review_note } } : {}),
        buttons: [help],
      };
    } else return json({ ok: true, sent: false, reason: `status ${p.status}` });
  } else if (b.kind === 'listing' && typeof b.slug === 'string') {
    const { data: s } = await admin.from('stays').select('slug, name, status, review_note, partner_id, partners(owner_id, owner_name, email)').eq('slug', b.slug).maybeSingle();
    const p = (Array.isArray(s?.partners) ? s?.partners[0] : s?.partners) as { owner_id: string; owner_name: string | null; email: string } | null;
    if (!s || !p) return json({ error: 'Listing not found.' }, 404);
    to = p.email; ownerId = p.owner_id;
    const hi = `Namaste ${first(p.owner_name)},`;
    const note = (s as { review_note?: string | null }).review_note ?? null;
    if (s.status === 'live') {
      subject = `${s.name} is live on Mountain Planet 🎉`;
      push = { title: 'Your listing is live! 🎉', body: `${s.name} is now on the website and app. Keep your calendar up to date.` };
      mail = {
        preheader: 'Guests can now find and book you on the website and app.',
        title: `${s.name} is live!`,
        intro: `${hi} great news — your listing is approved and guests can now find and book you on the Mountain Planet website and app.`,
        buttons: [{ label: 'See my listing', href: `${SITE}/stays/${s.slug}` }, { label: 'Open partner portal', href: `${SITE}/partner`, tone: 'plain' }],
        steps: [
          { done: true, text: 'Listing approved and live' },
          { done: false, text: 'Keep your prices and closed dates up to date (Rates & availability)' },
          { done: false, text: 'Accept new booking requests within 2 hours' },
        ],
      };
    } else if (s.status === 'rejected') {
      subject = `Please update your listing · ${s.name}`;
      push = { title: 'Your listing needs a change', body: note ?? 'Open Partner login to see what to fix.' };
      mail = {
        preheader: 'A small fix is needed before your listing goes live.',
        title: 'Your listing needs a change',
        intro: `${hi} thanks for sending ${s.name}. Please fix the point below and submit it again — then we'll put it live.`,
        note: { label: 'What to fix', text: note ?? 'Please check your photos, description and room prices.' },
        buttons: [{ label: 'Edit my listing', href: `${SITE}/partner` }, help],
      };
    } else if (s.status === 'paused') {
      subject = `Your listing is paused · ${s.name}`;
      push = { title: 'Listing paused', body: note ?? 'Contact us to find out more.' };
      mail = {
        preheader: 'Your listing is hidden from guests for now.',
        title: 'Your listing is paused',
        intro: `${hi} ${s.name} is hidden from guests for now.`,
        ...(note ? { note: { label: 'Reason', text: note } } : {}),
        buttons: [help],
      };
    } else return json({ ok: true, sent: false, reason: `status ${s.status}` });
  } else {
    return json({ error: 'Send { kind: "partner", id } or { kind: "listing", slug }.' }, 400);
  }

  if (push) await pushToUser(admin, ownerId, push.title, push.body, { url: '/partner' });
  const sent = to && mail ? await sendEmail(to, subject, renderEmail(mail)) : false;
  return json({ ok: true, sent, ...(sent ? {} : { error: to ? lastEmailError : 'partner has no email' }) });
});
