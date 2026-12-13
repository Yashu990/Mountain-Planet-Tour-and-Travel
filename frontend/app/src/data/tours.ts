import { realTours } from './realTours.ts';

export type Category =
  | 'Trekking'
  | 'Peak Climbing'
  | 'Culture'
  | 'Wildlife'
  | 'Adventure'
  | 'Heli Tours'
  | 'Pilgrimage';

export type Difficulty = 'Easy' | 'Moderate' | 'Challenging' | 'Strenuous';

export interface Tour {
  slug: string;
  title: string;
  region: string;
  category: Category;
  days: number;
  price: number;
  difficulty: Difficulty;
  maxAlt: number;
  season: string;
  img: string;
  ratio: number; // height / width for masonry
  rating: number;
  reviews: number;
  groupSize: string;
  tags: string[];
  summary: string;
  highlights: string[];
  /** `detail` is the full description of that day, when the programme gives one. */
  itinerary: { day: string; title: string; detail?: string }[];
  includes: string[];
  /** What the price does not include, as written in the programme. */
  excludes?: string[];
  /** Hotel options by category, e.g. head ['Hotel', 'Kathmandu'], rows [['3*', 'Hotel Arts']]. */
  hotels?: { head: string[]; rows: string[][] };
}

/** The company's real packages, the same list as the website (see realTours.ts; price 0 = price on request). */
export const tours: Tour[] = realTours;

export interface Guide {
  slug: string;
  title: string;
  kicker: string;
  img: string;
  ratio: number;
  minutes: number;
  intro: string;
  sections: { h: string; p: string }[];
}

export const guides: Guide[] = [
  {
    slug: 'best-time-to-trek-nepal',
    title: 'When is the best time to trek in Nepal?',
    kicker: 'Season Guide',
    img: '/img/hero.jpg',
    ratio: 0.67,
    minutes: 5,
    intro: 'Nepal has four distinct trekking seasons. Here is how to pick the right one for the views, crowds and temperatures you prefer.',
    sections: [
      { h: 'Autumn (Sep–Nov) — the classic', p: 'Post-monsoon skies are crystal clear, temperatures are mild and festivals like Dashain and Tihar fill villages with colour. It is the busiest season — book flights and lodges early.' },
      { h: 'Spring (Mar–May) — rhododendrons', p: 'Forests burst into red and pink rhododendron bloom. Warmer days, slightly hazier afternoons, and Everest expedition season brings energy to Base Camp.' },
      { h: 'Winter (Dec–Feb) — quiet & crisp', p: 'Cold at altitude but often very clear. Lower treks like Poon Hill, Langtang and cultural tours are wonderful and trails are peaceful.' },
      { h: 'Monsoon (Jun–Aug) — go to the rain shadow', p: 'Lush and green but cloudy in most regions. This is the perfect time for Upper Mustang and other rain-shadow areas north of the Himalaya.' },
    ],
  },
  {
    slug: 'altitude-sickness-guide',
    title: 'Altitude sickness: how to stay safe above 3,000m',
    kicker: 'Safety',
    img: '/img/people.jpg',
    ratio: 1.45,
    minutes: 4,
    intro: 'Acute Mountain Sickness (AMS) can affect anyone regardless of fitness. Our itineraries are designed around proven acclimatisation principles.',
    sections: [
      { h: 'Climb high, sleep low', p: 'Above 3,000m we aim to raise sleeping altitude by no more than 300–500m per day, with a rest day every 1,000m.' },
      { h: 'Know the symptoms', p: 'Headache, nausea, dizziness, fatigue and poor sleep are early signs. Tell your guide immediately — never ascend with symptoms.' },
      { h: 'Hydrate & go slow', p: 'Drink 3–4 litres of water daily, avoid alcohol, and walk at a pace where you can still chat. “Bistarai, bistarai” — slowly, slowly.' },
      { h: 'Our safety net', p: 'Guides carry pulse oximeters and first-aid kits, and we coordinate helicopter evacuation through your travel insurance if ever needed.' },
    ],
  },
  {
    slug: 'nepal-trekking-permits',
    title: 'Nepal visa & trekking permits explained',
    kicker: 'Travel Essentials',
    img: '/img/langtang.jpg',
    ratio: 0.9,
    minutes: 3,
    intro: 'Most nationalities can get a Nepal tourist visa on arrival. Trekking areas then require one or more permits — we arrange all of them for you.',
    sections: [
      { h: 'Tourist visa', p: 'Available on arrival at Kathmandu airport and land borders for 15, 30 or 90 days, or online in advance. Bring a passport valid for 6+ months.' },
      { h: 'National park & conservation permits', p: 'Everest requires the Sagarmatha National Park permit and Khumbu Pasang Lhamu municipality fee; Annapurna requires the ACAP permit.' },
      { h: 'Restricted area permits', p: 'Manaslu, Upper Mustang and some other regions require special permits and must be trekked with a licensed guide and at least two trekkers.' },
      { h: 'We handle it', p: 'Send us a passport copy and photo — Mountain Planet Nepal prepares all permits before you arrive.' },
    ],
  },
];

export const categories: { name: Category | 'All' | 'Guides'; emoji: string }[] = [
  { name: 'All', emoji: '✦' },
  { name: 'Trekking', emoji: '🥾' },
  { name: 'Peak Climbing', emoji: '🏔️' },
  { name: 'Culture', emoji: '🛕' },
  { name: 'Wildlife', emoji: '🦏' },
  { name: 'Adventure', emoji: '🪂' },
  { name: 'Heli Tours', emoji: '🚁' },
  { name: 'Guides', emoji: '📖' },
];

export const boards = [
  { id: 'everest', title: 'Everest Region', match: (t: Tour) => t.region.startsWith('Everest') },
  { id: 'annapurna', title: 'Annapurna Dreams', match: (t: Tour) => t.region === 'Annapurna' },
  { id: 'culture', title: 'Temples & Heritage', match: (t: Tour) => t.category === 'Culture' },
  { id: 'wild', title: 'Wild & Adventurous', match: (t: Tour) => t.category === 'Wildlife' || t.category === 'Adventure' },
  { id: 'short', title: 'Under a Week', match: (t: Tour) => t.days <= 6 },
];

export const getTour = (slug: string) => tours.find((t) => t.slug === slug);
export const getGuide = (slug: string) => guides.find((g) => g.slug === slug);

export const CONTACT = {
  email: 'info@mountainplanetnepal.com',
  address: 'Shibhungal Galli, Kathmandu, Bagmati Province 44600',
  website: 'mountainplanetnepal.com',
  // Fill these in to show Call / WhatsApp buttons in the app (international format, e.g. '+97798XXXXXXXX').
  phone: '',
  whatsapp: '',
  // Optional exact pin, e.g. '27.7050,85.3070' (right-click the office in Google Maps and copy the numbers).
  coords: '',
};
