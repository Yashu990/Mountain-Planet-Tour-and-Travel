import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronRight, CloudSun, Luggage, PlaneTakeoff, Globe2 } from 'lucide-react';
import BookingWidget from '../components/BookingWidget';
import { WhyBookWithUs } from '../components/portalSections';
import { FlightTrips, DomesticRoutesByCity, InternationalRoutes, ExploreFlights, AirlinesAndAirports, FlightArticle, FaqAccordion, FlightLinkLists } from '../components/flightSections';
import { FLIGHT_FAQ } from '../data/flights';
import { wrap } from '../lib/portal';

const tips = [
  { Icon: CloudSun, h: 'Mountain weather', p: 'Flights to Lukla and Jomsom fly in the morning and can be delayed by cloud or wind, so it is wise to keep a spare day after a trek.' },
  { Icon: Luggage, h: 'Baggage limits', p: 'Small mountain aircraft have tight baggage allowances. Ask us for the current limit for your route before you pack.' },
  { Icon: PlaneTakeoff, h: 'Ramechhap for Lukla', p: 'In busy seasons many Lukla flights depart from Ramechhap (Manthali), a drive from Kathmandu. Ask us about the road transfer.' },
  { Icon: Globe2, h: 'International connections', p: 'Tell us where you are flying from and we can help you plan arrival and departure dates around your trip.' },
];

/**
 * Flights page in the travel-portal layout: flight-only search band (one way / round trip) →
 * breadcrumb → trips with flights → domestic routes by city → international routes → explore cards →
 * why book with us → tips → airlines & airports → article → FAQs → link lists.
 */
export default function Flights() {
  const [params] = useSearchParams();
  const prefill: Record<string, string> = {};
  if (params.get('from')) prefill.From = params.get('from')!.slice(0, 60);
  if (params.get('to')) prefill.To = params.get('to')!.slice(0, 60);
  useEffect(() => { document.title = 'Flight Ticket Booking in Nepal · Mountain Planet Nepal'; }, []);
  return (
    <div className="-mb-24 bg-white pb-24">
      <h1 className="sr-only">Flight ticket booking in Nepal</h1>
      <BookingWidget key={`${prefill.From ?? ''}-${prefill.To ?? ''}`} initial="flights" overlap={false} portal fixed bg="/img/hero/tengboche-valley.jpg" heading="Flight Ticket Booking" prefill={prefill} title="Flight search" />

      <nav aria-label="Breadcrumb" className={`${wrap} mt-3 flex items-center gap-1.5 text-[15px]`}>
        <Link to="/" className="text-[#1A5FA8] hover:underline">Home</Link>
        <ChevronRight className="h-4 w-4 text-ink-soft" />
        <span aria-current="page" className="text-ink">Flights Booking</span>
      </nav>

      <FlightTrips />
      <DomesticRoutesByCity />
      <InternationalRoutes />
      <ExploreFlights />
      <WhyBookWithUs />

      <section id="tips" aria-labelledby="tips-title" className="mx-auto mt-12 w-full max-w-[1220px] scroll-mt-24 px-4 sm:px-6 md:mt-16">
        <h2 id="tips-title" className="text-[22px] font-extrabold text-ink">Good to know before you fly</h2>
        <div className="mt-4 grid gap-4 rounded-2xl bg-[#EEF5FB] p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
          {tips.map(({ Icon, h, p }) => (
            <div key={h} className="rounded-xl bg-white p-5 ring-1 ring-line">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-sky text-sky-deep"><Icon className="h-5 w-5" /></span>
              <h3 className="mt-4 font-semibold text-ink">{h}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{p}</p>
            </div>
          ))}
        </div>
      </section>

      <AirlinesAndAirports />
      <FlightArticle />
      <FaqAccordion items={FLIGHT_FAQ} />
      <FlightLinkLists />
    </div>
  );
}
