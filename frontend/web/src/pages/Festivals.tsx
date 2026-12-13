import { useEffect } from 'react';
import { CalendarDays, MapPin, ArrowRight } from 'lucide-react';
import { FESTIVALS } from '../data/nepal';
import { PageBand } from '../components/portal';
import Photo from '../components/Photo';
import { wrap } from '../lib/portal';
import { waLink } from '../data/services';

/** Festivals of Nepal: when and where they happen, so travellers can plan around them. */
export default function Festivals() {
  useEffect(() => { document.title = 'Festivals of Nepal · Mountain Planet Nepal'; }, []);
  return (
    <div className="-mb-24 bg-white pb-24">
      <PageBand title="Festivals of Nepal" sub="Nepal follows lunar calendars, so festival dates move every year. Months below are approximate; ask us for this year’s dates." crumbs={[{ label: 'Temples & Heritage', to: '/heritage' }, { label: 'Festivals' }]} />
      <ul className={`${wrap} mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3`}>
        {FESTIVALS.map((f) => (
          <li key={f.slug} id={f.slug} className="group flex scroll-mt-24 flex-col overflow-hidden rounded-xl bg-white shadow-card ring-1 ring-line">
            <Photo slug={f.slug} alt={`${f.name} festival in Nepal`} className="aspect-[16/10]" />
            <div className="flex flex-1 flex-col p-4">
              <h2 className="text-[18px] font-bold text-ink">{f.name}</h2>
              <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-muted">
                <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> {f.when}</span>
                <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {f.where}</span>
              </p>
              <p className="mt-2 text-[14px] leading-snug text-ink-soft">{f.text}</p>
              <a href={waLink(`Hello Mountain Planet Nepal, I would like to plan a trip during ${f.name}. What are the dates this year?`)} target="_blank" rel="noreferrer" className="mt-auto inline-flex items-center gap-1 pt-3 text-[14px] font-bold text-[#E2630F] hover:underline">
                Plan a trip for {f.name} <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
