import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import PageHeader from './PageHeader';
import { WhatsAppButton } from '../components/WhatsApp';

const faqs: { q: string; a: React.ReactNode }[] = [
  { q: 'How do I book a trip?', a: <>Choose a tour or send us an enquiry with your dates and interests. Our team replies with a tailor-made itinerary and price, and confirms your booking directly with you. Searches and forms on this website are enquiries, not instant bookings.</> },
  { q: 'Can you arrange hotels, flights, homestays and vehicles?', a: <>Yes. As well as treks and tours we arrange hotels, homestays, domestic flights, vehicles with drivers and airport transfers on request. Use the search panel or <Link to="/contact" className="font-semibold text-forest-deep underline">contact us</Link> and we will send options and prices.</> },
  { q: 'When is the best time to visit Nepal?', a: <>For most treks, spring (March to May) and autumn (September to November) are best. Cultural tours and Chitwan are good from October to March. Read our <Link to="/guide/best-time-to-trek-nepal" className="font-semibold text-forest-deep underline">best time to trek guide</Link>.</> },
  { q: 'Do I need permits for trekking?', a: <>Most treks need a national park or conservation area permit, and some regions such as Upper Mustang and Manaslu need restricted-area permits. We arrange the permits for your itinerary. See <Link to="/guide/nepal-trekking-permits" className="font-semibold text-forest-deep underline">Nepal visa & trekking permits explained</Link>.</> },
  { q: 'How do you handle altitude?', a: <>Acclimatisation days are built into our high-altitude itineraries. Read our <Link to="/guide/altitude-sickness-guide" className="font-semibold text-forest-deep underline">altitude sickness guide</Link> before you travel.</> },
  { q: 'Can my itinerary be customised?', a: <>Yes. Every itinerary can be shaped around your dates, pace, comfort and budget.</> },
  { q: 'How can I contact you?', a: <>WhatsApp is the quickest way to reach us. You can also email us or use the enquiry form. See all details on our <Link to="/contact" className="font-semibold text-forest-deep underline">contact page</Link>.</> },
];

export default function Faq() {
  useEffect(() => { document.title = 'FAQs · Mountain Planet Nepal'; }, []);
  return (
    <div className="pb-8">
      <PageHeader eyebrow="Help" title="Frequently asked" accent="questions." tone="bg-lavender" text="Quick answers about planning, booking and travelling with Mountain Planet Nepal." />
      <section className="mx-auto mt-14 max-w-3xl px-5 sm:px-6">
        <div className="divide-y divide-line overflow-hidden rounded-[28px] bg-white ring-1 ring-line">
          {faqs.map((f) => (
            <details key={f.q} className="group p-6 open:bg-canvas">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold text-ink [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown className="h-5 w-5 shrink-0 text-forest transition group-open:rotate-180" />
              </summary>
              <p className="mt-3 leading-relaxed text-ink-soft">{f.a}</p>
            </details>
          ))}
        </div>
        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-[28px] bg-sage p-7 sm:flex-row sm:items-center">
          <p className="font-display text-xl font-semibold text-ink">Still have a question?</p>
          <WhatsAppButton message="Hello Mountain Planet Nepal, I have a question about travelling with you." label="Ask us on WhatsApp" />
        </div>
      </section>
    </div>
  );
}
