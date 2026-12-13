import { Mail, MapPin, ArrowUpRight } from 'lucide-react';
import { CONTACT, SOCIAL } from '../data/tours';
import { waLink, WHATSAPP_DISPLAY } from '../data/services';
import { WhatsAppIcon } from './BookingWidget';
import { FacebookIcon, InstagramIcon } from './Footer';

const card = 'group flex min-w-0 flex-col rounded-[24px] bg-white p-6 shadow-card ring-1 ring-line transition duration-300 hover:-translate-y-1 hover:shadow-lift';
const label = 'mt-4 text-xs font-bold uppercase tracking-[0.16em] text-muted';

/** WhatsApp Support · Email Us · Our Location · Follow Us */
export default function ContactCards({ message = 'Hello Mountain Planet Nepal, I would like to plan a trip.' }: { message?: string }) {
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(CONTACT.coords || CONTACT.address)}`;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <a href={waLink(message)} target="_blank" rel="noreferrer" className={card}>
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sage text-[#1DA851]"><WhatsAppIcon className="h-6 w-6" /></span>
        <p className={label}>WhatsApp Support</p>
        <p className="mt-1 text-lg font-semibold text-ink">{WHATSAPP_DISPLAY}</p>
        <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-forest-deep">Start a chat <ArrowUpRight className="h-4 w-4" /></span>
      </a>
      <a href={`mailto:${CONTACT.email}`} className={card}>
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sky text-accent"><Mail className="h-6 w-6" /></span>
        <p className={label}>Email Us</p>
        <p className="mt-1 text-[15px] font-semibold text-ink [overflow-wrap:anywhere]">{CONTACT.email}</p>
        <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-accent-deep">Write to us <ArrowUpRight className="h-4 w-4" /></span>
      </a>
      <a href={mapUrl} target="_blank" rel="noreferrer" className={card}>
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-peach text-forest-deep"><MapPin className="h-6 w-6" /></span>
        <p className={label}>Our Location</p>
        <p className="mt-1 text-base font-semibold leading-snug text-ink">{CONTACT.address}</p>
        <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-forest-deep">Open in Maps <ArrowUpRight className="h-4 w-4" /></span>
      </a>
      <div className={card}>
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-lavender text-accent-deep"><InstagramIcon className="h-6 w-6" /></span>
        <p className={label}>Follow Us</p>
        <div className="mt-3 flex flex-col gap-2">
          <a href={SOCIAL.facebook} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 font-semibold text-ink transition hover:text-[#1877F2]"><FacebookIcon className="h-5 w-5 text-[#1877F2]" /> Facebook</a>
          <a href={SOCIAL.instagram} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 font-semibold text-ink transition hover:text-[#C13584]"><InstagramIcon className="h-5 w-5 text-[#C13584]" /> Instagram</a>
        </div>
      </div>
    </div>
  );
}
