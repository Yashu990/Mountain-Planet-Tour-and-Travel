import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronRight, Clock, MapPin, Check, PhoneCall } from 'lucide-react';
import { YATRA_PACKAGES } from '../data/yatra';
import Photo from '../components/Photo';
import { TalkToExpert } from '../components/yatraSections';
import { WhatsAppButton } from '../components/WhatsApp';
import { wrap } from '../lib/portal';
import { WHATSAPP_NUMBER, WHATSAPP_DISPLAY } from '../data/services';
import NotFound from './NotFound';

export default function YatraDetail() {
  const { slug = '' } = useParams();
  const p = YATRA_PACKAGES.find((x) => x.slug === slug);
  useEffect(() => { if (p) document.title = `${p.title} · Mountain Planet Nepal`; }, [p]);
  if (!p) return <NotFound />;
  const duration = `${p.nights} Night${p.nights === 1 ? '' : 's'} / ${p.days} Day${p.days === 1 ? '' : 's'}`;

  return (
    <div className="-mb-24 bg-[#F5F8FB] pb-24">
      <div className="border-b border-line bg-white">
        <div className={`${wrap} py-5`}>
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-[13px] text-muted">
            <Link to="/" className="hover:text-ink">Home</Link><ChevronRight className="h-3.5 w-3.5" />
            <Link to="/yatra" className="hover:text-ink">Yatra</Link><ChevronRight className="h-3.5 w-3.5" />
            <span aria-current="page" className="font-semibold text-ink-soft">{p.title}</span>
          </nav>
          <h1 className="mt-3 text-[26px] font-bold leading-tight tracking-tight text-ink sm:text-[32px]">{p.title}</h1>
          <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            <span className="inline-flex items-center gap-1"><Clock className="h-4 w-4" /> {duration}</span>
            <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" /> {p.route}</span>
          </p>
        </div>
      </div>

      <div className={`${wrap} mt-6 grid gap-6 lg:grid-cols-[1fr_340px]`}>
        <div className="min-w-0 space-y-5">
          <Photo slug={p.photo} alt={p.title} className="aspect-[16/9] rounded-2xl shadow-card" />
          <section className="rounded-2xl bg-white p-5 shadow-card ring-1 ring-line sm:p-6">
            <h2 className="text-lg font-bold text-ink">About this yatra</h2>
            <p className="mt-2 leading-relaxed text-ink-soft">{p.about}</p>
            <ul className="mt-4 grid gap-2.5 sm:grid-cols-3">
              {p.highlights.map((h) => <li key={h} className="flex gap-2 text-[15px] text-ink-soft"><Check className="mt-0.5 h-4 w-4 shrink-0 text-forest" /> {h}</li>)}
            </ul>
          </section>
          <section className="rounded-2xl bg-white p-5 shadow-card ring-1 ring-line sm:p-6">
            <h2 className="text-lg font-bold text-ink">Day-by-day outline</h2>
            <ol className="mt-4 space-y-0">
              {p.outline.map((d, i) => (
                <li key={i} className="relative flex gap-4 pb-4 last:pb-0">
                  {i < p.outline.length - 1 && <span className="absolute left-[27px] top-8 h-[calc(100%-24px)] w-px bg-line" aria-hidden />}
                  <span className="grid h-8 w-14 shrink-0 place-items-center rounded-lg bg-sky text-[11px] font-bold uppercase text-accent-deep">Day {i + 1}</span>
                  <span className="pt-1 text-[15px] text-ink">{d}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 rounded-xl bg-canvas p-3 text-[13px] text-ink-soft">This is a sample itinerary. Our team confirms dates, permits, flights and the final plan with you{p.group === 'kailash' ? '; Kailash yatras depend on Tibet permits issued each season' : ''}.</p>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl bg-white p-5 shadow-card ring-1 ring-line sm:p-6">
            <p className="text-xs text-muted">{duration}</p>
            <p className="mt-1 text-[26px] font-bold text-ink">{p.price ? `US$${p.price.toLocaleString()}` : 'Price on request'}</p>
            <p className="text-xs text-muted">{p.price ? 'per person' : 'Tell us your dates and group size for a quote'}</p>
            <div className="mt-5 space-y-2.5">
              <WhatsAppButton message={`Hello Mountain Planet Nepal, I would like details and price for "${p.title}" (${duration}).`} label="Enquire on WhatsApp" className="w-full !rounded-xl" />
              <a href={`tel:+${WHATSAPP_NUMBER}`} className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest py-3 font-semibold text-white hover:bg-forest-deep"><PhoneCall className="h-4 w-4" /> Call {WHATSAPP_DISPLAY}</a>
              <Link to={`/plan?msg=${encodeURIComponent(`I'm interested in: ${p.title}`)}`} className="flex w-full items-center justify-center rounded-xl py-2.5 text-sm font-semibold text-ink-soft ring-1 ring-line hover:bg-canvas">Send a detailed request</Link>
            </div>
          </div>
        </aside>
      </div>

      <TalkToExpert />
    </div>
  );
}
