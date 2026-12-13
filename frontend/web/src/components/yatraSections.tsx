/**
 * Pilgrimage-site style sections: Trending Destinations (pastel cards), Kailash Mansarovar Yatra
 * packages, Special Yatra, Nepal Tour Packages (package cards with route + Enquire / Explore),
 * and the "Talk to Our Expert" call-back band.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, MapPin, PhoneCall, ArrowRight, CheckCircle2 } from 'lucide-react';
import { YATRA_PACKAGES, KAILASH_INTRO, SPECIAL_YATRA_INTRO, type YatraPackage } from '../data/yatra';
import { tours, type Tour } from '../data/tours';
import { destinations, slug } from '../data/destinations';
import { WHATSAPP_NUMBER, WHATSAPP_DISPLAY, waLink } from '../data/services';
import { PHOTO_CREDITS } from '../data/photoCredits';
import { Rail } from './portal';
import Photo from './Photo';
import { SaveButton } from './PinCard';
import { WhatsAppIcon } from './BookingWidget';
import { wrap } from '../lib/portal';

const nd = (n: number, d: number) => `${n} Night${n === 1 ? '' : 's'} / ${d} Day${d === 1 ? '' : 's'}`;
const DOTS = ['bg-forest', 'bg-accent', 'bg-[#7FC4A0]'];
const cardW = 'w-[84%] shrink-0 sm:w-[calc(50%-8px)] lg:w-[calc(25%-12px)]';

/** Small decorative divider under section titles. */
function Ornament() {
  return (
    <svg viewBox="0 0 340 24" className="mx-auto mt-3 h-5 w-64 text-forest" aria-hidden="true">
      <path d="M10 12h120M210 12h120" stroke="currentColor" strokeWidth="1.6" />
      <path d="M2 12l8-5 8 5-8 5zM322 12l8-5 8 5-8 5z" fill="currentColor" />
      <path d="M150 12c0-6 8-8 12-3 2-7 14-7 16 0 4-5 12-3 12 3s-8 8-12 3c-2 7-14 7-16 0-4 5-12 3-12-3z" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M170 2l4 6-4 4-4-4z" fill="currentColor" />
    </svg>
  );
}

function Heading({ id, children, intro }: { id: string; children: React.ReactNode; intro?: string }) {
  return (
    <div className="text-center">
      <h2 id={id} className="title-line text-[26px] font-bold tracking-tight text-ink sm:text-[38px]">{children}</h2>
      {intro ? <p className="mx-auto mt-4 max-w-5xl text-[15px] leading-relaxed text-ink sm:text-[17px]">{intro}</p> : <Ornament />}
    </div>
  );
}

/* ------------------------------------------------------------------ trending destinations (pastel cards) */

const PASTELS = ['bg-[#EAF5EF]', 'bg-[#DCEFFA]', 'bg-[#F2EEFA]', 'bg-[#EFF7FC]'];

export function TrendingDestinationsPastel() {
  const fromDest = (name: string) => destinations.find((d) => d.name === name);
  const items: { name: string; photo?: string; img?: string; to: string }[] = [
    { name: 'Kailash Mansarovar', photo: 'lake-manasarovar', to: '/yatra#kailash' },
    { name: 'Muktinath', photo: 'muktinath-temple-close', to: '/yatra/muktinath-yatra' },
    { name: 'Kathmandu', photo: 'pashupatinath', to: `/destinations/${slug('Kathmandu')}` },
    { name: 'Pokhara', img: fromDest('Pokhara')?.img, to: `/destinations/${slug('Pokhara')}` },
    { name: 'Everest', img: fromDest('Everest')?.img, to: `/destinations/${slug('Everest')}` },
    { name: 'Lumbini', photo: 'maya-devi-temple', to: `/destinations/${slug('Lumbini')}` },
    { name: 'Janakpur', photo: 'janaki-mandir', to: `/destinations/${slug('Janakpur')}` },
    { name: 'Chitwan', img: fromDest('Chitwan')?.img, to: `/destinations/${slug('Chitwan')}` },
    { name: 'Upper Mustang', photo: 'lo-manthang', to: `/destinations/${slug('Upper Mustang')}` },
  ];
  return (
    <section aria-labelledby="tdp-title" className={`${wrap} mt-12 md:mt-16`}>
      <Heading id="tdp-title">Trending Destinations</Heading>
      <div className="mt-7">
        <Rail label="destinations">
          {items.map((it, i) => (
            <Link key={it.name} to={it.to} className={`group block w-[46%] shrink-0 rounded-xl p-2 pb-4 text-center shadow-[0_6px_18px_-12px_rgba(0,0,0,.35)] transition hover:-translate-y-0.5 sm:w-[calc(25%-12px)] lg:w-[calc(16.666%-14px)] ${PASTELS[i % PASTELS.length]}`}>
              {it.photo && PHOTO_CREDITS[it.photo]
                ? <Photo slug={it.photo} alt={it.name} className="aspect-square rounded-lg" />
                : <img src={it.img} alt={it.name} loading="lazy" className="aspect-square w-full rounded-lg object-cover" />}
              <b className="mt-3 block truncate px-1 text-[16px] font-bold text-ink">{it.name}</b>
              <span className="mt-1 block text-[15px] font-bold text-forest group-hover:underline">Know More</span>
            </Link>
          ))}
        </Rail>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ package card */

interface CardData { key: string; title: string; duration: string; image: React.ReactNode; highlights: string[]; routeLabel: string; route: string; exploreTo: string; enquiry: string; save?: string; price?: string }

function PackageCard({ c }: { c: CardData }) {
  return (
    <article className={`group flex flex-col overflow-hidden rounded-xl bg-white shadow-[0_8px_26px_-14px_rgba(0,0,0,.35)] ring-1 ring-black/5 ${cardW}`}>
      <div className="relative">
        {c.image}
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-md bg-black/75 px-2 py-1 text-[12.5px] font-medium text-white"><Clock className="h-3.5 w-3.5 text-white" /> {c.duration}</span>
        {c.save && <span className="absolute right-3 top-3"><SaveButton slug={c.save} variant="icon" /></span>}
      </div>
      <div className="flex flex-1 flex-col px-4 pb-4 pt-3.5">
        <h3 className="line-clamp-2 min-h-[52px] text-[18px] font-semibold leading-snug text-ink">{c.title}</h3>
        <ul className="mt-2 space-y-1.5">
          {c.highlights.slice(0, 3).map((h, i) => (
            <li key={h} className="flex items-start gap-2 text-[13.5px] text-ink-soft"><span className={`mt-[7px] h-2 w-2 shrink-0 rounded-full ${DOTS[i % 3]}`} />{h}</li>
          ))}
        </ul>
        <p className="mt-3 flex items-start gap-1.5 border-y border-dashed border-line py-2.5 text-[13px] text-ink">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1A5FA8]" />
          <span><b className="font-bold text-[#1A5FA8]">{c.routeLabel}:</b> {c.route}</span>
        </p>
        <p className="mt-2 text-[13px] text-muted">{c.price ?? 'Price on request'}</p>
        <div className="mt-auto grid grid-cols-2 gap-2 pt-3">
          <a href={waLink(c.enquiry)} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-forest px-2 py-2.5 text-[14px] font-semibold text-white transition hover:bg-forest-deep">
            <PhoneCall className="h-4 w-4" /> Enquire Now
          </a>
          <Link to={c.exploreTo} className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1A5FA8] px-2 py-2.5 text-[14px] font-semibold text-white transition hover:bg-[#164F8C]">
            Explore <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}

const yatraCard = (p: YatraPackage): CardData => ({
  key: p.slug,
  title: p.title,
  duration: nd(p.nights, p.days),
  image: <Photo slug={p.photo} alt={p.title} className="aspect-[16/11]" />,
  highlights: p.highlights,
  routeLabel: 'Route',
  route: p.route,
  exploreTo: `/yatra/${p.slug}`,
  enquiry: `Hello Mountain Planet Nepal, I would like details and price for "${p.title}" (${nd(p.nights, p.days)}).`,
  price: p.price ? `From US$${p.price.toLocaleString()} per person` : undefined,
});

const tourCard = (t: Tour): CardData => ({
  key: t.slug,
  title: t.title,
  duration: nd(Math.max(0, t.days - 1), t.days),
  image: <img src={t.img} alt={t.title} loading="lazy" className="aspect-[16/11] w-full object-cover transition duration-500 group-hover:scale-105" />,
  highlights: t.highlights,
  routeLabel: 'Region',
  route: t.region,
  exploreTo: `/tour/${t.slug}`,
  enquiry: `Hello Mountain Planet Nepal, I would like to book the ${t.title} (${t.days} days).`,
  save: t.slug,
  price: t.price > 0 ? `From US$${t.price.toLocaleString()} per person` : undefined,
});

function PackageRail({ id, title, intro, cards, label }: { id: string; title: string; intro: string; cards: CardData[]; label: string }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`${wrap} mt-14 scroll-mt-24 md:mt-20`}>
      <Heading id={`${id}-title`} intro={intro}>{title}</Heading>
      <div className="mt-8">
        <Rail label={label}>{cards.map((c) => <PackageCard key={c.key} c={c} />)}</Rail>
      </div>
    </section>
  );
}

export function KailashPackages() {
  return <PackageRail id="kailash" title="Kailash Mansarovar Yatra 2027 Packages" intro={KAILASH_INTRO} label="Kailash packages" cards={YATRA_PACKAGES.filter((p) => p.group === 'kailash').map(yatraCard)} />;
}

export function SpecialYatra() {
  return <PackageRail id="special" title="Special Yatra With Mountain Planet" intro={SPECIAL_YATRA_INTRO} label="special yatras" cards={YATRA_PACKAGES.filter((p) => p.group === 'special').map(yatraCard)} />;
}

export function NepalTourPackages() {
  return (
    <PackageRail id="packages" title="Nepal Tour Packages" label="Nepal tour packages" cards={[...YATRA_PACKAGES.filter((p) => p.group === 'nepal').map(yatraCard), ...tours.map(tourCard)]}
      intro="Treks, culture, wildlife and adventure across Nepal, from short Kathmandu Valley tours to the Everest and Annapurna base camps. Every package can be tailored to your dates, pace and budget." />
  );
}

/* ------------------------------------------------------------------ talk to our expert */

const CODES = [
  { code: '+977', flag: '🇳🇵', name: 'Nepal' },
  { code: '+91', flag: '🇮🇳', name: 'India' },
  { code: '+1', flag: '🇺🇸', name: 'USA / Canada' },
  { code: '+44', flag: '🇬🇧', name: 'United Kingdom' },
  { code: '+61', flag: '🇦🇺', name: 'Australia' },
  { code: '+971', flag: '🇦🇪', name: 'UAE' },
  { code: '+65', flag: '🇸🇬', name: 'Singapore' },
  { code: '+49', flag: '🇩🇪', name: 'Germany' },
  { code: '+33', flag: '🇫🇷', name: 'France' },
  { code: '+86', flag: '🇨🇳', name: 'China' },
];

/**
 * Call-back request. The visitor leaves a mobile number; it is saved in the backend (when connected)
 * and also opens WhatsApp so the request reaches the team either way.
 * Put a photo of a real team member at /public/img/expert.png to show it on the right.
 */
export function TalkToExpert({ expertImg = '/img/expert.png' }: { expertImg?: string }) {
  const [code, setCode] = useState('+977');
  const [num, setNum] = useState('');
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  const [hasExpertImg, setHasExpertImg] = useState(true);
  const flag = CODES.find((c) => c.code === code)?.flag ?? '🌐';

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = num.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 14) { setErr('Please enter a valid mobile number.'); return; }
    const phone = `${code} ${digits}`;
    window.open(waLink(`Hello Mountain Planet Nepal, please call me back on ${phone}.`), '_blank', 'noopener');
    setDone(true);
  };

  return (
    <section aria-labelledby="expert-title" className="mt-14 overflow-hidden bg-[#EAF4FA] md:mt-20 md:pt-10">
      <div className={`${wrap} grid grid-cols-1 items-center gap-6 md:grid-cols-2`}>
        <div className="min-w-0 py-10 text-center md:pb-12 md:pt-2">
          <h2 id="expert-title" className="text-[30px] font-bold tracking-tight text-ink sm:text-[36px]">Talk to Our Expert</h2>
          <p className="mt-1 text-[16px] text-ink-soft">Our travel experts are just one call away.</p>
          {done ? (
            <p role="status" className="mx-auto mt-7 flex max-w-md items-start gap-2 rounded-xl bg-white px-4 py-3 text-left text-[15px] text-ink shadow-sm">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-forest" /> Thank you! Our expert will call you shortly. You can also send the WhatsApp message that just opened.
            </p>
          ) : (
            <form onSubmit={submit} noValidate className="mx-auto mt-6 max-w-md">
              <label htmlFor="expert-phone" className="block text-[15px] font-bold text-ink">Enter Your Mobile Number</label>
              <div className={`mt-2.5 flex items-center overflow-hidden rounded-md border bg-white shadow-sm ${err ? 'border-red-500' : 'border-[#9A9AA5]'}`}>
                <label className="relative flex shrink-0 items-center gap-1 pl-3 pr-1 text-[20px]">
                  <span aria-hidden>{flag}</span>
                  <select aria-label="Country code" value={code} onChange={(e) => setCode(e.target.value)} className="w-[84px] cursor-pointer appearance-none truncate border-0 bg-transparent !pr-5 text-[15px] text-ink outline-none [background-position:right_0_center] sm:w-[120px]">
                    {CODES.map((c) => <option key={c.code} value={c.code}>{c.code} {c.name}</option>)}
                  </select>
                </label>
                <input id="expert-phone" type="tel" inputMode="tel" autoComplete="tel-national" value={num} onChange={(e) => { setNum(e.target.value); setErr(''); }}
                  placeholder="98XXXXXXXX" aria-invalid={!!err} aria-describedby={err ? 'expert-err' : undefined}
                  className="h-12 min-w-0 flex-1 bg-transparent px-2 text-[16px] text-ink outline-none" />
              </div>
              {err && <p id="expert-err" className="mt-1.5 text-left text-sm font-semibold text-red-700">{err}</p>}
              <button type="submit" className="mt-4 rounded-md bg-forest px-8 py-3 text-[16px] font-semibold text-white shadow-sm transition hover:bg-forest-deep">Submit</button>
            </form>
          )}
          <p className="mt-6 text-[16px] text-ink">Or click to call directly:</p>
          <a href={`tel:+${WHATSAPP_NUMBER}`} className="mt-1 block text-[28px] font-bold tracking-tight text-ink hover:text-forest-deep sm:text-[34px]">{WHATSAPP_DISPLAY}</a>
          <a href={waLink('Hello Mountain Planet Nepal, I would like to talk to an expert.')} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#1DA851] hover:underline"><WhatsAppIcon className="h-4 w-4" /> or chat on WhatsApp</a>
        </div>

        <div className="relative hidden self-stretch md:block">
          {hasExpertImg ? (
            <img src={expertImg} alt="Mountain Planet travel expert" onError={() => setHasExpertImg(false)}
              className="absolute bottom-0 left-1/2 h-[112%] max-h-[470px] w-auto max-w-none -translate-x-1/2 object-contain object-bottom" />
          ) : (
            <img src="/img/bridge.jpg" alt="" className="absolute inset-y-8 right-0 h-[calc(100%-4rem)] w-[92%] rounded-2xl object-cover" />
          )}
        </div>
      </div>
    </section>
  );
}
