import { Link } from 'react-router-dom';
import { Mail, MapPin, ArrowRight } from 'lucide-react';
import { CONTACT, SOCIAL } from '../data/tours';
import { waLink, WHATSAPP_DISPLAY } from '../data/services';
import { WhatsAppIcon } from './BookingWidget';

const WA_HELLO = 'Hello Mountain Planet Nepal, I would like to plan a trip.';

type FooterLink = { label: string; to: string; external?: boolean; icon?: 'facebook' | 'instagram' | 'email' | 'whatsapp' };

const columns: { h: string; links: FooterLink[] }[] = [
  {
    h: 'Mountain Planet Nepal',
    links: [
      { label: 'About Us', to: '/about' },
      { label: 'Our Story', to: '/#who-we-are' },
      { label: 'Why Choose Us', to: '/#why-us' },
      { label: 'Traveller Stories', to: '/stories' },
      { label: 'Become a Partner', to: '/partner' },
    ],
  },
  {
    h: 'Travel Services',
    links: [
      { label: 'Flights', to: '/flights' },
      { label: 'Hotels', to: '/stays' },
      { label: 'Homestays', to: '/homestays' },
      { label: 'Car Rentals', to: '/car-rentals' },
      { label: 'Holiday Packages', to: '/explore' },
      { label: 'Tours and Activities', to: '/activities' },
    ],
  },
  {
    h: 'Popular Destinations',
    links: [
      { label: 'Nepal', to: '/destinations' },
      { label: 'Pokhara', to: '/destinations/pokhara' },
      { label: 'Everest', to: '/destinations/everest' },
      { label: 'Kathmandu', to: '/destinations/kathmandu' },
      { label: 'Janakpur', to: '/destinations/janakpur' },
      { label: 'Temples & Heritage', to: '/heritage' },
      { label: 'Festivals of Nepal', to: '/festivals' },
    ],
  },
  {
    h: 'Customer Support',
    links: [
      { label: 'Contact Us', to: '/contact' },
      { label: 'WhatsApp', to: waLink(WA_HELLO), external: true, icon: 'whatsapp' },
      { label: 'FAQs', to: '/faq' },
      { label: 'Travel from India', to: '/nepal-travel-for-indians' },
      { label: 'Enquiry', to: '/plan' },
      { label: 'Photo credits', to: '/photo-credits' },
    ],
  },
  {
    h: 'Follow Us',
    links: [
      { label: 'Facebook', to: SOCIAL.facebook, external: true, icon: 'facebook' },
      { label: 'Instagram', to: SOCIAL.instagram, external: true, icon: 'instagram' },
      { label: 'Email', to: `mailto:${CONTACT.email}`, external: true, icon: 'email' },
    ],
  },
];

export function FacebookIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H7.9v3h2.6V21z" /></svg>;
}
export function InstagramIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" /></svg>;
}

function LinkIcon({ icon }: { icon?: FooterLink['icon'] }) {
  if (icon === 'facebook') return <FacebookIcon className="h-4 w-4 shrink-0" />;
  if (icon === 'instagram') return <InstagramIcon className="h-4 w-4 shrink-0" />;
  if (icon === 'email') return <Mail className="h-4 w-4 shrink-0" />;
  if (icon === 'whatsapp') return <WhatsAppIcon className="h-4 w-4 shrink-0" />;
  return null;
}

const linkCls = 'inline-flex items-center gap-2 text-[15px] text-ink-soft transition hover:text-forest-deep';

export default function Footer() {
  return (
    <footer id="contact" className="topo mt-24 border-t border-line bg-canvas text-ink-soft">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-6">
        {/* brand + quick contact */}
        <div className="grid gap-8 border-b border-line py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:items-center lg:gap-12">
          <div className="min-w-0">
            <Link to="/" aria-label="Mountain Planet Nepal — home" className="inline-block">
              <img src="/logo-full-dark.webp" alt="Mountain Planet — Heaven is a myth, Himalayas are real" width="900" height="593" loading="lazy" className="w-48" />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
              A Kathmandu-based travel company for treks, tours, holidays, stays and transport across Nepal. Climb higher, live deeper.
            </p>
            <div className="mt-5 flex gap-2">
              <a href={SOCIAL.facebook} target="_blank" rel="noreferrer" aria-label="Mountain Planet Nepal on Facebook" className="grid h-10 w-10 place-items-center rounded-full bg-white text-[#1877F2] shadow-card ring-1 ring-line transition hover:-translate-y-0.5"><FacebookIcon /></a>
              <a href={SOCIAL.instagram} target="_blank" rel="noreferrer" aria-label="Mountain Planet Nepal on Instagram" className="grid h-10 w-10 place-items-center rounded-full bg-white text-[#C13584] shadow-card ring-1 ring-line transition hover:-translate-y-0.5"><InstagramIcon /></a>
              <a href={waLink(WA_HELLO)} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp" className="grid h-10 w-10 place-items-center rounded-full bg-white text-[#1DA851] shadow-card ring-1 ring-line transition hover:-translate-y-0.5"><WhatsAppIcon className="h-5 w-5" /></a>
              <a href={`mailto:${CONTACT.email}`} aria-label="Email Mountain Planet Nepal" className="grid h-10 w-10 place-items-center rounded-full bg-white text-accent shadow-card ring-1 ring-line transition hover:-translate-y-0.5"><Mail className="h-5 w-5" /></a>
            </div>
          </div>

          <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <a href={waLink(WA_HELLO)} target="_blank" rel="noreferrer" className="flex min-w-0 items-center gap-3 rounded-2xl bg-white p-4 shadow-card ring-1 ring-line transition hover:ring-whatsapp">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sage text-[#1DA851]"><WhatsAppIcon className="h-5 w-5" /></span>
              <span className="min-w-0"><span className="block text-xs text-muted">WhatsApp</span><b className="block text-sm text-ink">{WHATSAPP_DISPLAY}</b></span>
            </a>
            <a href={`mailto:${CONTACT.email}`} className="flex min-w-0 items-center gap-3 rounded-2xl bg-white p-4 shadow-card ring-1 ring-line transition hover:ring-accent">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky text-accent"><Mail className="h-5 w-5" /></span>
              <span className="min-w-0"><span className="block text-xs text-muted">Email</span><b className="block text-sm text-ink [overflow-wrap:anywhere]">{CONTACT.email}</b></span>
            </a>
            <div className="flex min-w-0 items-center gap-3 rounded-2xl bg-white p-4 shadow-card ring-1 ring-line sm:col-span-2">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-peach text-forest-deep"><MapPin className="h-5 w-5" /></span>
              <span className="min-w-0"><span className="block text-xs text-muted">Office</span><b className="block text-sm font-semibold text-ink">{CONTACT.address}</b></span>
            </div>
          </div>
        </div>

        {/* five link columns */}
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 sm:grid-cols-3 lg:grid-cols-5">
          {columns.map((c) => (
            <div key={c.h} className="min-w-0">
              <h2 className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-ink">{c.h}</h2>
              <ul className="space-y-2.5">
                {c.links.map((l) => (
                  <li key={l.label} className="min-w-0">
                    {l.external ? (
                      <a href={l.to} target={l.to.startsWith('mailto:') ? undefined : '_blank'} rel="noreferrer" className={linkCls}><LinkIcon icon={l.icon} /> {l.label}</a>
                    ) : (
                      <Link to={l.to} className={linkCls}>{l.label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="flex flex-col items-start justify-between gap-4 rounded-[28px] bg-sage p-6 sm:flex-row sm:items-center sm:p-7">
          <p className="font-display text-2xl text-ink">Ready to plan your <em className="text-forest-deep">Nepal journey?</em></p>
          <div className="flex flex-wrap gap-2">
            <a href={waLink(WA_HELLO)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-whatsapp px-5 py-3 text-sm font-semibold text-[#073B1C] transition hover:brightness-95"><WhatsAppIcon className="h-4 w-4" /> WhatsApp us</a>
            <Link to="/plan" className="inline-flex items-center gap-2 rounded-full bg-forest-deep px-5 py-3 text-sm font-semibold text-white transition hover:bg-forest">Free itinerary <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </div>

      <div className="mt-12 border-t border-line bg-white">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-5 px-5 py-7 pb-24 text-center text-xs text-muted sm:px-6 md:grid-cols-[1fr_auto_1fr] lg:pb-7 md:text-left">
          <span>© {new Date().getFullYear()} Mountain Planet Nepal. All rights reserved.</span>
          <PoweredByBoticx />
          <span className="text-sm font-semibold text-forest-deep md:text-right">Heaven is a myth, Himalayas are real</span>
        </div>
      </div>
    </footer>
  );
}

/** "Powered by Boticx Labs" badge in the footer (real white logo). */
function PoweredByBoticx() {
  return (
    <div className="boticx-badge group relative mx-auto inline-flex rounded-2xl p-[2px] shadow-[0_0_30px_rgba(160,32,240,.35)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_0_46px_rgba(160,32,240,.55)]">
      <div className="flex flex-col items-center rounded-[14px] bg-white px-5 pb-2 pt-1.5">
        <span className="text-[9px] font-bold uppercase tracking-[0.32em] text-[#4b2a8a]/70">Powered by</span>
        <img src="/boticx-logo.jpg" alt="Boticx Labs — Future proofing ideas" className="h-10 w-auto" loading="lazy" />
      </div>
    </div>
  );
}
