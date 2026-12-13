import { realTours } from './realTours';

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
  /** What the price does not include, as written in the programme. Falls back to notIncluded(). */
  excludes?: string[];
  /** Hotel options by category, e.g. head ['Hotel', 'Kathmandu'], rows [['3*', 'Hotel Arts']]. */
  hotels?: { head: string[]; rows: string[][] };
}

/** The company's real packages, taken from mountainplanetnepal.com (see realTours.ts). */
export const tours: Tour[] = realTours;

/** "From US$1,450" when a price is published, otherwise "Price on request". */
export const priceLabel = (t: Pick<Tour, 'price'>, prefix = 'From ') =>
  t.price > 0 ? `${prefix}US$${t.price.toLocaleString()}` : 'Price on request';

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
  {
    slug: 'how-to-reach-muktinath',
    title: 'How to reach Muktinath Temple',
    kicker: 'Pilgrimage',
    img: '/img/mustang.jpg',
    ratio: 0.67,
    minutes: 4,
    intro: 'Muktinath sits at about 3,700 m in Mustang. There are three ways to get there, depending on your time, budget and comfort.',
    sections: [
      { h: 'By helicopter (fastest)', p: 'A helicopter from Kathmandu or Pokhara lands near the temple and returns the same morning. Ideal for elderly pilgrims and short trips; flights need clear weather.' },
      { h: 'By flight and jeep (most popular)', p: 'Fly Kathmandu to Pokhara and Pokhara to Jomsom, then about an hour by jeep to Muktinath. Jomsom flights run early in the morning because afternoon winds are strong.' },
      { h: 'By road (budget)', p: 'Drive from Kathmandu or Pokhara through the Kali Gandaki valley by bus or jeep. It takes longer and roads are rough in places, especially in the monsoon, but it is the cheapest way.' },
      { h: 'From India', p: 'Most pilgrims from India cross at Sonauli–Belahiya (from Gorakhpur) or Raxaul–Birgunj (from Patna), then continue via Pokhara.' },
      { h: 'Good to know', p: 'Carry warm clothes in every season, walk slowly near the temple because of the altitude, and keep a spare day in case flights are delayed.' },
    ],
  },
  {
    slug: 'best-time-to-visit-muktinath',
    title: 'Best time to visit Muktinath',
    kicker: 'Season Guide',
    img: '/img/places/muktinath.jpg',
    ratio: 0.67,
    minutes: 3,
    intro: 'Muktinath is open all year, but the weather and flights decide how easy your yatra will be.',
    sections: [
      { h: 'March to May', p: 'Pleasant days, clear mornings and reliable flights. One of the best times for a yatra.' },
      { h: 'September to November', p: 'Clear skies after the monsoon and comfortable temperatures. The busiest and most popular season.' },
      { h: 'June to August', p: 'Mustang lies in a rain shadow, so it stays fairly dry, but roads and flights on the way can be affected by monsoon rain lower down.' },
      { h: 'December to February', p: 'Very cold, with snow possible at the temple. Flights still operate in good weather; dress warmly.' },
    ],
  },
  {
    slug: 'how-to-reach-pashupatinath',
    title: 'How to reach Pashupatinath Temple',
    kicker: 'Pilgrimage',
    img: '/img/kathmandu.jpg',
    ratio: 0.67,
    minutes: 3,
    intro: 'Pashupatinath is in eastern Kathmandu on the Bagmati river, about 10 minutes from the international airport.',
    sections: [
      { h: 'From the airport', p: 'A short taxi ride of about 10 to 15 minutes. Many pilgrims visit on their arrival day.' },
      { h: 'From Thamel', p: 'About 20 to 30 minutes by taxi, depending on traffic.' },
      { h: 'Temple entry', p: 'Only Hindus may enter the main temple courtyard. Visitors of other faiths can see the temple and the ghats from the east bank of the river.' },
      { h: 'Evening aarti', p: 'The aarti on the Bagmati ghats every evening is a highlight; arrive early for a good place.' },
      { h: 'Combine with', p: 'Guhyeshwari Temple is a short walk away, and Boudhanath Stupa is about 15 minutes by car.' },
    ],
  },
  {
    slug: 'lake-mansarovar',
    title: 'Lake Mansarovar: the sacred lake of Kailash',
    kicker: 'Kailash',
    img: '/img/places/lake-manasarovar.jpg',
    ratio: 0.67,
    minutes: 4,
    intro: 'Lake Mansarovar lies at about 4,590 m in western Tibet, beneath Mount Kailash. It is sacred to Hindus, Buddhists, Jains and followers of Bön.',
    sections: [
      { h: 'Why it is holy', p: 'Hindu tradition says the lake was created in the mind of Lord Brahma, and that bathing in it and drinking its water washes away sins.' },
      { h: 'Puja and holy dip', p: 'Yatra groups usually stop for a puja and a holy dip on the shore before the Kailash parikrama. The water is very cold, so most pilgrims take a quick dip or sprinkle water.' },
      { h: 'Around the lake', p: 'A drive around the lake takes a few hours and passes old monasteries. On clear nights the reflection of the stars is unforgettable.' },
      { h: 'Rakshas Tal', p: 'Next to Mansarovar lies Rakshas Tal, a salt-water lake linked in legend to Ravana. Pilgrims usually view it from the road.' },
    ],
  },
  {
    slug: 'why-mount-kailash-is-unclimbed',
    title: 'Why is Mount Kailash never climbed?',
    kicker: 'Kailash',
    img: '/img/places/mount-kailash.jpg',
    ratio: 0.67,
    minutes: 3,
    intro: 'Mount Kailash (about 6,638 m) is not among the highest Himalayan peaks, yet there is no recorded ascent of its summit.',
    sections: [
      { h: 'A sacred mountain', p: 'Kailash is holy to four religions. For Hindus it is the abode of Lord Shiva; Buddhists, Jains and Bön followers revere it too. Setting foot on the summit is seen as deeply disrespectful.' },
      { h: 'Climbing is not allowed', p: 'Out of respect for these beliefs, climbing Kailash is not permitted. Pilgrims instead walk around it on the parikrama.' },
      { h: 'The parikrama', p: 'The outer kora is about 52 km and is usually walked in three days, crossing the Drolma La pass at about 5,600 m.' },
    ],
  },
  {
    slug: 'everest-mountain-flight',
    title: 'Everest mountain flight from Kathmandu',
    kicker: 'Experience',
    img: '/img/heli.jpg',
    ratio: 0.67,
    minutes: 3,
    intro: 'An early-morning flight from Kathmandu along the Himalaya, with views of Everest and its neighbours, back in about an hour.',
    sections: [
      { h: 'What you see', p: 'On a clear day: Langtang, Gauri Shankar, Cho Oyu, Everest, Lhotse and Makalu. Every passenger usually gets a window seat, and the crew points out the peaks.' },
      { h: 'Who it suits', p: 'Anyone who wants to see Everest without trekking, including families and elderly travellers.' },
      { h: 'Timing', p: 'Flights leave at dawn for the clearest views. They can be delayed or cancelled in bad weather, so plan it early in your stay.' },
    ],
  },
  {
    slug: 'vegetarian-food-in-nepal',
    title: 'Vegetarian and Indian food in Kathmandu and Pokhara',
    kicker: 'Food',
    img: '/img/people.jpg',
    ratio: 0.67,
    minutes: 3,
    intro: 'Vegetarian travellers eat very well in Nepal, and Indian food is easy to find.',
    sections: [
      { h: 'Nepali vegetarian food', p: 'Dal bhat (rice, lentils, vegetables and pickles) is the everyday meal and is often vegetarian. Try veg momos, aloo tama and sel roti.' },
      { h: 'Pure-veg and Indian restaurants', p: 'Kathmandu (especially Thamel) and Pokhara Lakeside have many pure-vegetarian, Indian and South Indian restaurants serving dosa, idli, thali and Jain food on request.' },
      { h: 'On a yatra or trek', p: 'Tell us your dietary needs. We choose hotels and lodges that serve vegetarian meals and can arrange Jain or satvik food in many places.' },
    ],
  },
  {
    slug: 'best-time-to-visit-kathmandu-and-pokhara',
    title: 'Best time to visit Kathmandu and Pokhara',
    kicker: 'Season Guide',
    img: '/img/pokhara.jpg',
    ratio: 0.67,
    minutes: 3,
    intro: 'Kathmandu and Pokhara can be visited all year. The season decides how clear the mountain views are.',
    sections: [
      { h: 'October to November', p: 'Clear skies, festival season (Dashain and Tihar) and the best mountain views. The busiest time.' },
      { h: 'December to February', p: 'Cool mornings, sunny days and often very clear views. Great for sightseeing.' },
      { h: 'March to May', p: 'Warm and pleasant, with rhododendrons in bloom. Afternoons can be hazy.' },
      { h: 'June to September', p: 'Monsoon: green and fresh, with rain mostly in the afternoons and evenings. Mountain views are often hidden by cloud.' },
    ],
  },
  {
    slug: 'railway-stations-near-nepal',
    title: 'Railway stations near Nepal for Indian travellers',
    kicker: 'Getting There',
    img: '/img/bridge.jpg',
    ratio: 0.67,
    minutes: 3,
    intro: 'There is no railway line to Kathmandu. Travellers from India take a train to a station near the border and continue by road.',
    sections: [
      { h: 'Gorakhpur', p: 'For the Sonauli–Belahiya border, then Lumbini, Pokhara or Kathmandu by road.' },
      { h: 'Raxaul', p: 'At the Birgunj border, the most direct road route to Kathmandu and Chitwan.' },
      { h: 'Jaynagar', p: 'A cross-border train runs from Jaynagar to Janakpur.' },
      { h: 'Jogbani and New Jalpaiguri', p: 'For eastern Nepal: Biratnagar from Jogbani, and Kakarbhitta from New Jalpaiguri (Siliguri).' },
      { h: 'We can pick you up', p: 'Tell us your train and we arrange a pick-up at the station or the border.' },
    ],
  },
  {
    slug: 'national-symbols-of-nepal',
    title: 'National symbols of Nepal',
    kicker: 'Culture',
    img: '/img/annapurna.jpg',
    ratio: 0.67,
    minutes: 2,
    intro: 'A quick guide to the symbols you will see around Nepal.',
    sections: [
      { h: 'Flag', p: 'The only national flag in the world that is not rectangular: two stacked triangles in crimson with a blue border, showing the moon and the sun.' },
      { h: 'Flower and bird', p: 'The national flower is the rhododendron (lali gurans), and the national bird is the danphe, the Himalayan monal.' },
      { h: 'Animal and colour', p: 'The cow is the national animal, and crimson is the national colour.' },
      { h: 'Mountain', p: 'Mount Everest, called Sagarmatha in Nepali, stands on the Nepal–China border.' },
    ],
  },
];

const ALL_CATEGORIES: { name: Category | 'All' | 'Guides'; emoji: string }[] = [
  { name: 'All', emoji: '✦' },
  { name: 'Trekking', emoji: '🥾' },
  { name: 'Culture', emoji: '🛕' },
  { name: 'Pilgrimage', emoji: '🙏' },
  { name: 'Peak Climbing', emoji: '🏔️' },
  { name: 'Wildlife', emoji: '🦏' },
  { name: 'Adventure', emoji: '🪂' },
  { name: 'Heli Tours', emoji: '🚁' },
  { name: 'Guides', emoji: '📖' },
];

/** Only categories that have at least one package are shown. */
export const categories = ALL_CATEGORIES.filter((c) => c.name === 'All' || c.name === 'Guides' || tours.some((t) => t.category === c.name));

export const boards = [
  { id: 'everest', title: 'Everest & Annapurna', match: (t: Tour) => t.region.startsWith('Everest') || t.region === 'Annapurna' },
  { id: 'treks', title: 'Treks in the Himalaya', match: (t: Tour) => t.category === 'Trekking' },
  { id: 'culture', title: 'Temples & Heritage', match: (t: Tour) => t.category === 'Culture' },
  { id: 'pilgrimage', title: 'Kailash & Muktinath', match: (t: Tour) => t.category === 'Pilgrimage' },
  { id: 'short', title: 'Under 10 days', match: (t: Tour) => t.days < 10 },
].filter((b) => tours.some(b.match));

export const getTour = (slug: string) => tours.find((t) => t.slug === slug);
export const getGuide = (slug: string) => guides.find((g) => g.slug === slug);

export const CONTACT = {
  email: 'mountainplanetnepal1@gmail.com',
  address: 'Shibhungal Galli, Kathmandu, Bagmati Province 44600',
  // Optional exact pin, e.g. '27.7050,85.3070' (right-click the office in Google Maps and copy the numbers).
  coords: '',
};

/**
 * Social media profiles shown in the footer. Paste the full link for each one you use
 * (e.g. 'https://www.instagram.com/yourpage'). Empty ones are hidden.
 */
export const SOCIAL: { facebook: string; instagram: string; youtube: string; tiktok: string } = {
  facebook: 'https://www.facebook.com/MountainPlanetNepal',
  instagram: 'https://www.instagram.com/mountainplanetnepal/',
  youtube: '',
  tiktok: '',
};

/**
 * What a package does not include, worked out from its type and its "includes" list so the two never contradict.
 * A tour can override it with its own list later if needed.
 */
export function notIncluded(t: Tour): string[] {
  if (t.excludes?.length) return t.excludes;
  const inc = t.includes.join(' ').toLowerCase();
  const allMeals = /all meals|3 meals|lodging & meals|camping & meals/.test(inc);
  const list = ['International flights to and from Nepal', 'Nepal visa fee (about US$30 for 15 days, paid on arrival)', 'Personal travel insurance'];
  if (allMeals) list.push('Meals in Kathmandu and Pokhara before and after the trip');
  else if (/breakfast|dinner/.test(inc)) list.push('Lunch and any meals not listed as included');
  else list.push('Meals');
  if (!/flight/.test(inc) && t.category !== 'Heli Tours') list.push('Domestic flights (we can add them)');
  if (t.category === 'Trekking' || t.category === 'Peak Climbing') {
    list.push('Emergency rescue and helicopter evacuation');
    list.push('Hot showers, Wi-Fi and phone charging in teahouses');
  }
  if (t.category === 'Peak Climbing') list.push('Personal climbing gear (available to hire in Kathmandu)');
  if (t.category === 'Heli Tours') list.push('Extra hotel nights if flights are delayed by weather');
  list.push('Drinks, laundry and other personal expenses', 'Tips for guides, porters and drivers');
  return list;
}
