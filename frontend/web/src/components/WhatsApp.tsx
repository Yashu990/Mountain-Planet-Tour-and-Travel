import { useLocation } from 'react-router-dom';
import { WhatsAppIcon } from './BookingWidget';
import { waLink, WHATSAPP_DISPLAY } from '../data/services';
import { getTour, getGuide } from '../data/tours';
import { destinations, slug } from '../data/destinations';

/** A WhatsApp message that fits the page the visitor is looking at. */
export function usePageEnquiry() {
  const { pathname } = useLocation();
  const parts = pathname.split('/').filter(Boolean);
  if (parts[0] === 'tour' && parts[1]) {
    const t = getTour(parts[1]);
    if (t) return `Hello Mountain Planet Nepal, I would like to know more about the ${t.title} (${t.days} days).`;
  }
  if (parts[0] === 'destinations' && parts[1]) {
    const d = destinations.find((x) => slug(x.name) === parts[1]);
    if (d) return `Hello Mountain Planet Nepal, I would like to plan a trip to ${d.name}.`;
  }
  if (parts[0] === 'guide' && parts[1]) {
    const g = getGuide(parts[1]);
    if (g) return `Hello Mountain Planet Nepal, I have a question after reading “${g.title}”.`;
  }
  const byPage: Record<string, string> = {
    stays: 'Hello Mountain Planet Nepal, I would like help finding a hotel or homestay.',
    'car-rentals': 'Hello Mountain Planet Nepal, I would like to enquire about a vehicle with driver.',
    explore: 'Hello Mountain Planet Nepal, I would like help choosing a tour or holiday package.',
    flights: 'Hello Mountain Planet Nepal, I would like to enquire about flights.',
    homestays: 'Hello Mountain Planet Nepal, I would like to stay in a homestay.',
    activities: 'Hello Mountain Planet Nepal, I would like help choosing a tour or activity.',
    stories: 'Hello Mountain Planet Nepal, I would like to plan a trip like the ones in your traveller stories.',
  };
  return byPage[parts[0] ?? ''] ?? 'Hello Mountain Planet Nepal, I would like to plan a trip to Nepal.';
}

/** Floating WhatsApp button, shown on every page (bottom-left, so it never covers the Planet AI button). */
export function WhatsAppFloat() {
  const msg = usePageEnquiry();
  return (
    <a
      href={waLink(msg)}
      target="_blank"
      rel="noreferrer"
      aria-label={`Chat with Mountain Planet Nepal on WhatsApp (${WHATSAPP_DISPLAY})`}
      title="Chat with us on WhatsApp"
      className="wa-ring fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-4 z-[60] grid h-14 w-14 place-items-center rounded-full bg-whatsapp text-white shadow-[0_14px_34px_-10px_rgba(37,211,102,.7)] transition hover:-translate-y-0.5 lg:bottom-6 md:left-6"
    >
      <WhatsAppIcon className="h-8 w-8" />
    </a>
  );
}

/** Inline "Enquire on WhatsApp" button for cards and pages. */
export function WhatsAppButton({ message, label = 'Enquire on WhatsApp', className = '', size = 'md' }: { message: string; label?: string; className?: string; size?: 'sm' | 'md' }) {
  const pad = size === 'sm' ? 'px-4 py-2.5 text-sm' : 'px-6 py-3.5';
  return (
    <a href={waLink(message)} target="_blank" rel="noreferrer" className={`inline-flex items-center justify-center gap-2 rounded-full bg-whatsapp font-semibold text-[#073B1C] transition hover:-translate-y-0.5 hover:brightness-95 ${pad} ${className}`}>
      <WhatsAppIcon className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} /> {label}
    </a>
  );
}
