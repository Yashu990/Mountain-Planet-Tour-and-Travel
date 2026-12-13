/**
 * Travel services, accommodation, vehicles and promotions.
 *
 * Everything on this page is editable content. The website does NOT have a live booking system:
 * hotel, flight, homestay and vehicle searches are sent to the Mountain Planet team as enquiries
 * (WhatsApp or the email form), and the team confirms options, availability and prices.
 */

/* ------------------------------------------------------------------ WhatsApp */

/** Official WhatsApp number in international format (Nepal +977), digits only. */
export const WHATSAPP_NUMBER = '9779717538293';
export const WHATSAPP_DISPLAY = '+977 971-7538293';

/** Link that opens WhatsApp with a ready-written message. */
export function waLink(message: string) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

/** Turns a set of form fields into a tidy enquiry message. Empty fields are skipped. */
export function enquiryText(title: string, fields: Record<string, string | undefined>) {
  const lines = Object.entries(fields)
    .filter(([, v]) => v && v.trim())
    .map(([k, v]) => `${k}: ${v}`);
  return [`Hello Mountain Planet Nepal, I would like to enquire about: ${title}.`, ...lines].join('\n');
}

/* ------------------------------------------------------------------ services */

export type ServiceId = 'flights' | 'hotels' | 'homestays' | 'packages' | 'cars' | 'tours';

export interface Service {
  id: ServiceId;
  title: string;
  text: string;
  img: string;
  to: string;
  cta: string;
  tone: 'sky' | 'cream' | 'sage' | 'peach' | 'lavender' | 'white';
}

export const SERVICES: Service[] = [
  { id: 'flights', title: 'Flight Booking', text: 'Enquire about domestic flights to Lukla, Pokhara and Jomsom, and international connections.', img: '/img/heli.jpg', to: '/flights', cta: 'Enquire about flights', tone: 'sky' },
  { id: 'hotels', title: 'Hotel Booking', text: 'Hand-picked hotels and resorts in Kathmandu, Pokhara, Chitwan and beyond, chosen to suit your trip.', img: '/img/pokhara.jpg', to: '/stays', cta: 'Explore stays', tone: 'cream' },
  { id: 'homestays', title: 'Homestay Experiences', text: 'Stay with local families and share home-cooked meals and authentic Nepali hospitality.', img: '/img/people.jpg', to: '/homestays', cta: 'Explore homestays', tone: 'peach' },
  { id: 'cars', title: 'Car Rentals', text: 'Private vehicles with drivers for airport transfers, sightseeing, trekking trailheads and road trips.', img: '/img/mustang.jpg', to: '/car-rentals', cta: 'Explore car rentals', tone: 'sage' },
  { id: 'packages', title: 'Holiday Packages', text: 'Complete holidays across Nepal: treks, culture, wildlife and lakeside escapes.', img: '/img/annapurna.jpg', to: '/explore', cta: 'Explore packages', tone: 'lavender' },
  { id: 'tours', title: 'Tours & Activities', text: 'Trekking, cultural tours, sightseeing, paragliding, rafting and jungle safaris.', img: '/img/paragliding.jpg', to: '/activities', cta: 'Explore activities', tone: 'white' },
];

/* ------------------------------------------------------------------ stays */

export interface StayCategory {
  id: string;
  title: string;
  text: string;
  img?: string;
  tone: Service['tone'];
  bestFor: string;
}

export const STAY_CATEGORIES: StayCategory[] = [
  { id: 'luxury', title: 'Luxury Hotels', text: 'Five-star comfort and service in Kathmandu and Pokhara, ideal before and after a trek.', bestFor: 'Special occasions, comfort-first travellers', tone: 'cream', img: '/img/kathmandu.jpg' },
  { id: 'boutique', title: 'Boutique Hotels', text: 'Characterful heritage houses and courtyard hotels in old Newar towns.', bestFor: 'Couples, culture lovers', tone: 'lavender', img: '/img/bhaktapur.jpg' },
  { id: 'resorts', title: 'Resorts', text: 'Lakeside, hillside and jungle resorts for slow days in Pokhara, Nagarkot and Chitwan.', bestFor: 'Families, honeymoons, relaxing breaks', tone: 'sky', img: '/img/pokhara.jpg' },
  { id: 'budget', title: 'Budget Hotels', text: 'Clean, well-located and friendly places to stay that keep your trip affordable.', bestFor: 'Backpackers, longer trips', tone: 'sage', img: '/img/lumbini.jpg' },
  { id: 'homestays', title: 'Homestays', text: 'Live with a local family, eat home-cooked dal bhat and see daily life up close.', bestFor: 'Cultural immersion, community tourism', tone: 'peach', img: '/img/people.jpg' },
  { id: 'lodges', title: 'Mountain Lodges', text: 'Teahouses and lodges along the trekking trails, with warm dining rooms and big views.', bestFor: 'Trekkers on Everest, Annapurna and Langtang', tone: 'white', img: '/img/ebc.jpg' },
];

export interface Property {
  name: string;
  category: StayCategory['id'];
  location: string;
  description: string;
  images: string[];
  /** Only list facilities you have confirmed with the property. */
  facilities: string[];
}

/**
 * Real partner properties. Add an entry here (and its photos to public/img/stays/) to show it
 * on the Stays page. Leave empty until the details are confirmed with the property.
 */
export const PROPERTIES: Property[] = [];

/* ------------------------------------------------------------------ vehicles */

export interface Vehicle {
  id: string;
  title: string;
  text: string;
  bestFor: string;
  /** Add the seat count you can guarantee, e.g. 'Up to 4 passengers'. Hidden while empty. */
  capacity: string;
  icon: 'car' | 'suv' | 'jeep' | 'van' | 'bus' | 'plane';
  tone: Service['tone'];
  /** Optional photo, e.g. '/img/vehicles/jeep.jpg'. */
  img?: string;
}

export const VEHICLES: Vehicle[] = [
  { id: 'car', title: 'Private Cars', text: 'Comfortable sedans with a professional driver for city sightseeing and short transfers.', bestFor: 'Couples and small families', capacity: '', icon: 'car', tone: 'sky' },
  { id: 'suv', title: 'SUVs', text: 'Extra space and ground clearance for highway journeys and hill roads.', bestFor: 'Families and small groups with luggage', capacity: '', icon: 'suv', tone: 'sage' },
  { id: 'jeep', title: 'Jeeps', text: '4×4 jeeps for rough mountain roads to trailheads and remote valleys such as Mustang.', bestFor: 'Trekking transfers and off-road routes', capacity: '', icon: 'jeep', tone: 'peach' },
  { id: 'van', title: 'Tourist Vans', text: 'Air-conditioned vans for group sightseeing and longer road trips.', bestFor: 'Groups and trekking teams', capacity: '', icon: 'van', tone: 'lavender' },
  { id: 'bus', title: 'Tourist Buses', text: 'Larger coaches for tour groups, schools and events.', bestFor: 'Large groups and events', capacity: '', icon: 'bus', tone: 'cream' },
  { id: 'airport', title: 'Airport Transfers', text: 'Meet-and-greet pickup at Tribhuvan International Airport and drop-off for your flight home.', bestFor: 'Every arriving traveller', capacity: '', icon: 'plane', tone: 'white' },
];

/* ------------------------------------------------------------------ flights */

/**
 * Domestic sectors and international connections the team can enquire about. These are routes, not live schedules:
 * no times, fares or seat availability are shown anywhere on the website.
 */
export interface FlightRoute { from: string; fromCode: string; to: string; toCode: string; note: string; /** Defaults to domestic. */ kind?: 'domestic' | 'international' }
export const FLIGHT_ROUTES: FlightRoute[] = [
  // domestic: mountain gateways
  { from: 'Kathmandu', fromCode: 'KTM', to: 'Lukla', toCode: 'LUA', note: 'Gateway to the Everest region. Weather-dependent morning flights; in peak seasons many depart from Ramechhap (Manthali).' },
  { from: 'Ramechhap', fromCode: 'RHP', to: 'Lukla', toCode: 'LUA', note: 'Used for most Lukla flights in the spring and autumn seasons, about a 4–5 hour drive from Kathmandu.' },
  { from: 'Kathmandu', fromCode: 'KTM', to: 'Pokhara', toCode: 'PKR', note: 'The quick way to the lakes and the Annapurna trailheads.' },
  { from: 'Pokhara', fromCode: 'PKR', to: 'Jomsom', toCode: 'JMO', note: 'Short mountain flight up the Kali Gandaki valley towards Mustang.' },
  { from: 'Kathmandu', fromCode: 'KTM', to: 'Tumlingtar', toCode: 'TMI', note: 'For the Makalu and Arun valley treks in eastern Nepal.' },
  { from: 'Nepalgunj', fromCode: 'KEP', to: 'Simikot', toCode: 'IMK', note: 'Remote Humla, and the overland route towards Mount Kailash.' },
  { from: 'Nepalgunj', fromCode: 'KEP', to: 'Jumla', toCode: 'JUM', note: 'For Rara Lake and the far-west Karnali region.' },
  // domestic: cities and the Terai
  { from: 'Kathmandu', fromCode: 'KTM', to: 'Bharatpur', toCode: 'BHR', note: 'Nearest airport for Chitwan National Park.' },
  { from: 'Kathmandu', fromCode: 'KTM', to: 'Bhairahawa', toCode: 'BWA', note: 'For Lumbini, the birthplace of the Buddha.' },
  { from: 'Kathmandu', fromCode: 'KTM', to: 'Janakpur', toCode: 'JKR', note: 'For Janaki Mandir and the Mithila region.' },
  { from: 'Kathmandu', fromCode: 'KTM', to: 'Biratnagar', toCode: 'BIR', note: 'Eastern Nepal’s main city, for Koshi Tappu and the eastern hills.' },
  { from: 'Kathmandu', fromCode: 'KTM', to: 'Bhadrapur', toCode: 'BDP', note: 'For Ilam’s tea gardens and Kanchenjunga treks.' },
  { from: 'Kathmandu', fromCode: 'KTM', to: 'Nepalgunj', toCode: 'KEP', note: 'For Bardia National Park and connections to the far west.' },
  { from: 'Kathmandu', fromCode: 'KTM', to: 'Dhangadhi', toCode: 'DHI', note: 'Far-west Nepal and Shuklaphanta National Park.' },
  { from: 'Kathmandu', fromCode: 'KTM', to: 'Simara', toCode: 'SIF', note: 'Short hop to the central Terai.' },
  { from: 'Pokhara', fromCode: 'PKR', to: 'Kathmandu', toCode: 'KTM', note: 'Back to the capital after an Annapurna trek or a lakeside holiday.' },
  // international connections we help with
  { from: 'Kathmandu', fromCode: 'KTM', to: 'Delhi', toCode: 'DEL', note: 'The busiest connection to India, with several daily flights.', kind: 'international' },
  { from: 'Kathmandu', fromCode: 'KTM', to: 'Dubai', toCode: 'DXB', note: 'A common one-stop route to Europe and beyond.', kind: 'international' },
  { from: 'Kathmandu', fromCode: 'KTM', to: 'Doha', toCode: 'DOH', note: 'Connections to Europe, the Americas and Africa.', kind: 'international' },
  { from: 'Kathmandu', fromCode: 'KTM', to: 'Bangkok', toCode: 'BKK', note: 'Gateway to Southeast Asia and Australia.', kind: 'international' },
  { from: 'Kathmandu', fromCode: 'KTM', to: 'Kuala Lumpur', toCode: 'KUL', note: 'Connections across Asia and Oceania.', kind: 'international' },
  { from: 'Kathmandu', fromCode: 'KTM', to: 'Istanbul', toCode: 'IST', note: 'One-stop connections to Europe and North America.', kind: 'international' },
];

/* ------------------------------------------------------------------ road routes */

export interface RoadRoute { from: string; to: string; good: string }
export const ROAD_ROUTES: RoadRoute[] = [
  { from: 'Kathmandu airport', to: 'Your hotel', good: 'Arrival & departure transfers' },
  { from: 'Kathmandu', to: 'Pokhara', good: 'Lakeside holidays, Annapurna treks' },
  { from: 'Kathmandu', to: 'Chitwan', good: 'Jungle safaris' },
  { from: 'Kathmandu', to: 'Nagarkot & Bhaktapur', good: 'Sunrise and heritage day trips' },
  { from: 'Kathmandu', to: 'Syabrubesi', good: 'Langtang trek start' },
  { from: 'Pokhara', to: 'Nayapul', good: 'Poon Hill & ABC trailhead' },
  { from: 'Kathmandu', to: 'Janakpur', good: 'Culture in the Terai' },
  { from: 'Chitwan', to: 'Lumbini', good: 'Pilgrimage circuits' },
];

/* ------------------------------------------------------------------ homestays */

/** Regions known for community and family homestays. General travel information, not partner listings. */
export const HOMESTAY_REGIONS: { name: string; people: string; text: string; img?: string }[] = [
  { name: 'Ghandruk', people: 'Gurung village', text: 'Stone houses and terraced fields facing Annapurna South and Machapuchare.', img: '/img/annapurna.jpg' },
  { name: 'Chitwan', people: 'Tharu communities', text: 'Mud-walled homes, stick dance and village walks on the edge of the national park.', img: '/img/chitwan.jpg' },
  { name: 'Bandipur', people: 'Newar hill town', text: 'A car-free bazaar of old merchant houses on a ridge between Kathmandu and Pokhara.' },
  { name: 'Langtang', people: 'Tamang villages', text: 'Family-run lodges, yak cheese and monasteries in the valley nearest Kathmandu.', img: '/img/langtang.jpg' },
];

/** What a homestay day can include. */
export const HOMESTAY_DAY = [
  { time: 'Morning', h: 'Tea with the family', p: 'Wake to mountain light and a cup of sweet milk tea in the courtyard.' },
  { time: 'Midday', h: 'Village walk', p: 'Fields, temples and workshops, with your hosts as guides.' },
  { time: 'Afternoon', h: 'Cook together', p: 'Learn dal bhat, momos or a local speciality in the family kitchen.' },
  { time: 'Evening', h: 'Stories by the fire', p: 'Songs, dances or simply conversation after dinner.' },
];

/* ------------------------------------------------------------------ promotions */

export interface Promotion {
  id: string;
  eyebrow: string;
  title: string;
  text: string;
  cta: string;
  to: string;
  img?: string;
  tone: Service['tone'];
  /** Set to false to hide without deleting. */
  active: boolean;
  /** Optional last day (YYYY-MM-DD). The banner hides itself automatically after this date. */
  endsOn?: string;
}

/**
 * Homepage campaigns. Edit, add or switch these off at any time.
 * Only publish real offers: never show a discount the company is not actually giving.
 */
export const PROMOTIONS: Promotion[] = [
  { id: 'autumn', eyebrow: 'Trekking season', title: 'Autumn in the Himalaya', text: 'September to November brings clear skies and the classic views. Start planning your Everest or Annapurna trek.', cta: 'See treks', to: '/explore?cat=Trekking', img: '/img/ebc.jpg', tone: 'sky', active: true },
  { id: 'culture', eyebrow: 'Culture & festivals', title: 'Janakpur & Mithila art', text: 'Add a few days in Janakpur for Janaki Mandir, Mithila painting and Terai traditions.', cta: 'Discover Janakpur', to: '/destinations/janakpur', tone: 'peach', active: true },
  { id: 'safari', eyebrow: 'Wildlife', title: 'Chitwan jungle safari', text: 'Look for one-horned rhinos by jeep and canoe, and spend an evening with Tharu villagers by the river.', cta: 'See trips with Chitwan', to: '/explore?q=chitwan', img: '/img/chitwan.jpg', tone: 'lavender', active: true },
];

export function livePromotions(today = new Date()) {
  const d = today.toISOString().slice(0, 10);
  return PROMOTIONS.filter((p) => p.active && (!p.endsOn || p.endsOn >= d));
}

/** Background + accent classes for each soft colour. */
export const TONES: Record<Service['tone'], { bg: string; accent: string; chip: string }> = {
  sky: { bg: 'bg-sky', accent: 'text-sky-deep', chip: 'bg-white text-sky-deep' },
  cream: { bg: 'bg-cream', accent: 'text-gold-deep', chip: 'bg-white text-gold-deep' },
  sage: { bg: 'bg-sage', accent: 'text-forest-deep', chip: 'bg-white text-forest-deep' },
  peach: { bg: 'bg-peach', accent: 'text-peach-deep', chip: 'bg-white text-peach-deep' },
  lavender: { bg: 'bg-lavender', accent: 'text-lavender-deep', chip: 'bg-white text-lavender-deep' },
  white: { bg: 'bg-white ring-1 ring-line', accent: 'text-forest-deep', chip: 'bg-sage text-forest-deep' },
};
