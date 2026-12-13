import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { IdCard, Banknote, TrainFront, Plane, Car, Smartphone, MapPin, ArrowRight } from 'lucide-react';
import { PageBand, Title } from '../components/portal';
import { FaqAccordion } from '../components/flightSections';
import { TalkToExpert } from '../components/yatraSections';
import { wrap } from '../lib/portal';

/**
 * Practical information for Indian travellers. Rules (ID, currency, flights) change from time to time,
 * so each point tells readers to check before they travel. Review this page every season.
 */
const BORDERS = [
  { india: 'Sonauli', nepal: 'Belahiya (Bhairahawa)', rail: 'Gorakhpur', good: 'Lumbini, Pokhara, Muktinath, Kathmandu' },
  { india: 'Raxaul', nepal: 'Birgunj', rail: 'Raxaul', good: 'Kathmandu, Chitwan, Janakpur' },
  { india: 'Jaynagar', nepal: 'Janakpur (by train)', rail: 'Jaynagar', good: 'Janakpur Dham' },
  { india: 'Rupaidiha', nepal: 'Nepalgunj', rail: 'Nanpara / Lucknow', good: 'Kailash via Simikot, Bardiya National Park' },
  { india: 'Jogbani', nepal: 'Biratnagar', rail: 'Jogbani', good: 'Eastern Nepal, Koshi Tappu' },
  { india: 'Panitanki', nepal: 'Kakarbhitta', rail: 'New Jalpaiguri (Siliguri)', good: 'Ilam, Pathibhara, eastern hills' },
  { india: 'Banbasa', nepal: 'Mahendranagar', rail: 'Tanakpur', good: 'Far-west Nepal, Shuklaphanta' },
];

const POINTS = [
  { Icon: IdCard, h: 'No visa needed', p: 'Indian citizens do not need a visa for Nepal. Carry a valid passport or Voter ID (Election Commission card). An Aadhaar card is generally not accepted as entry ID. Children need a passport or another accepted ID such as a birth certificate or school ID; check with your airline before you fly.' },
  { Icon: Banknote, h: 'Indian rupees', p: 'Indian rupees are widely accepted in Nepal at a fixed rate of ₹1 = NPR 1.60. ₹100 and smaller notes are accepted everywhere. Rules for ₹200 and ₹500 notes have changed over the years, so check the current limit before you travel. ATMs in cities give Nepali rupees.' },
  { Icon: Plane, h: 'By air', p: 'Direct flights connect Delhi and several other Indian cities with Kathmandu. Routes and frequencies change by season, so ask us when you plan. Domestic flights inside Nepal then reach Pokhara, Bhairahawa, Nepalgunj and Janakpur.' },
  { Icon: TrainFront, h: 'By train and road', p: 'Take a train to a station near the border (Gorakhpur, Raxaul, Jaynagar and others below), cross on foot or by car, and continue by road. We can meet you at the station or the border.' },
  { Icon: Car, h: 'Driving your own car', p: 'Indian private vehicles need a temporary permit (bhansar) at the border, paid per day, plus the vehicle papers and the driver’s licence. Mountain roads are slow, so plan short driving days.' },
  { Icon: Smartphone, h: 'Phone and internet', p: 'Indian SIM roaming can be expensive. A local Ncell or Nepal Telecom SIM is cheap and available with your ID. Most hotels have Wi-Fi.' },
];

const FAQ = [
  { q: 'Do Indians need a visa or passport to visit Nepal?', a: 'No visa is required. A valid Indian passport or Voter ID card is accepted as identity. Carry the original, and a few photocopies for hotels and permits.' },
  { q: 'Is Aadhaar card valid for travel to Nepal?', a: 'Aadhaar is generally not accepted as an entry document. Bring a passport or Voter ID instead.' },
  { q: 'Can I use Indian rupees in Nepal?', a: 'Yes. Indian rupees are accepted widely at a fixed rate of ₹1 = NPR 1.60. Notes of ₹100 and below are accepted everywhere; check the current rules for higher notes before you travel.' },
  { q: 'What is the best way to reach Nepal from India by train?', a: 'Gorakhpur (for the Sonauli border) and Raxaul (for Birgunj) are the most used railheads. From Jaynagar a cross-border train runs to Janakpur. We can arrange a pick-up from the station.' },
  { q: 'Which border should I use for Muktinath or Pokhara?', a: 'Sonauli–Belahiya is the most convenient, with a drive to Pokhara and then on to Jomsom and Muktinath, or a short flight from Bhairahawa.' },
  { q: 'Which border is best for Kailash Mansarovar Yatra from India?', a: 'Many pilgrims enter at Rupaidiha–Nepalgunj for the helicopter route via Simikot, or fly to Kathmandu for the overland route via Kerung.' },
  { q: 'Is vegetarian food easy to find?', a: 'Yes. Kathmandu and Pokhara have many pure-vegetarian and Indian restaurants, and most hotels serve vegetarian dal bhat and Indian dishes. Tell us about any dietary needs.' },
  { q: 'What is the best time to visit Nepal from India?', a: 'October to November and March to May bring clear skies and comfortable temperatures. Winter (December to February) is good for Kathmandu, Pokhara and Chitwan. The monsoon (June to September) is green but can affect mountain roads and flights.' },
];

export default function IndiaTravel() {
  useEffect(() => { document.title = 'Nepal Travel Guide for Indians: ID, Borders, Trains & Currency · Mountain Planet Nepal'; }, []);
  return (
    <div className="-mb-24 bg-white pb-24">
      <PageBand title="Nepal travel guide for Indian travellers" sub="Documents, border crossings, nearest railway stations, currency and the easiest ways to reach Nepal from India." crumbs={[{ label: 'Travel from India' }]} />

      <section aria-label="Key information" className={`${wrap} mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3`}>
        {POINTS.map(({ Icon, h, p }) => (
          <div key={h} className="rounded-xl bg-white p-5 shadow-card ring-1 ring-line">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-sky text-[#1A5FA8]"><Icon className="h-5 w-5" /></span>
            <h2 className="mt-3 text-[17px] font-bold text-ink">{h}</h2>
            <p className="mt-1.5 text-[14px] leading-relaxed text-ink-soft">{p}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="borders-title" className={`${wrap} mt-12`}>
        <Title id="borders-title" sub="Main India–Nepal crossings, the nearest railway station on the Indian side, and where each leads">Border crossings and railway stations</Title>
        <div className="overflow-x-auto rounded-xl ring-1 ring-line">
          <table className="w-full min-w-[640px] text-left text-[14px]">
            <thead className="bg-[#F5F8FB] text-[12px] uppercase tracking-wider text-muted">
              <tr><th className="px-4 py-3">India side</th><th className="px-4 py-3">Nepal side</th><th className="px-4 py-3">Nearest railway station</th><th className="px-4 py-3">Best for</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {BORDERS.map((b) => (
                <tr key={b.india}>
                  <td className="px-4 py-3 font-semibold text-ink">{b.india}</td>
                  <td className="px-4 py-3 text-ink">{b.nepal}</td>
                  <td className="px-4 py-3 text-ink-soft"><span className="inline-flex items-center gap-1"><TrainFront className="h-3.5 w-3.5 text-[#1A5FA8]" /> {b.rail}</span></td>
                  <td className="px-4 py-3 text-ink-soft"><span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-[#1A5FA8]" /> {b.good}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link to="/yatra/muktinath-by-road-from-gorakhpur" className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A5FA8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#164F8C]">Muktinath by road from Gorakhpur <ArrowRight className="h-4 w-4" /></Link>
          <Link to="/yatra/kailash-mansarovar-ex-nepalgunj" className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-ink ring-1 ring-line hover:bg-canvas">Kailash from Nepalgunj <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>

      <FaqAccordion items={FAQ} title="Questions from Indian travellers" id="india-faq" />
      <p className={`${wrap} mt-4 text-xs text-muted`}>Rules for ID, currency and vehicles are set by the governments of Nepal and India and can change. Please check them again before you travel, or ask our team.</p>
      <TalkToExpert />
    </div>
  );
}
