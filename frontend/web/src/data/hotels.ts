/**
 * Hotels the team books across Nepal, grouped by star rating and city.
 *
 * IMPORTANT, PLEASE CHECK BEFORE GOING LIVE:
 * This starting list was compiled from widely known hotels and the star category each is
 * commonly marketed under. Star classifications change (renovations, rebranding), so confirm each
 * entry against your own contracts or the Nepal Tourism Board listing, then add, remove or edit
 * freely. No prices or availability are shown on the website: guests send an enquiry and the team
 * replies with current rates.
 */

export type Stars = 3 | 4 | 5;

export interface Hotel {
  name: string;
  stars: Stars;
  city: HotelCity['name'];
  /** Neighbourhood or setting, e.g. 'Durbar Marg' or 'Lakeside'. */
  area: string;
  /** One short line on what it is known for. */
  note: string;
  /** Optional real photo of the property, e.g. '/img/hotels/yak-yeti.jpg'. Until then the city photo is shown. */
  img?: string;
  /** Key of a freely licensed photo in photoCredits.ts (shown with its credit). */
  photo?: string;
}

export interface HotelCity {
  name: 'Kathmandu' | 'Pokhara' | 'Chitwan' | 'Nagarkot' | 'Dhulikhel' | 'Lumbini' | 'Bhaktapur';
  img: string;
  /** Short line used on the "popular destinations" cards. */
  line: string;
}

export const HOTEL_CITIES: HotelCity[] = [
  { name: 'Kathmandu', img: '/img/kathmandu.jpg', line: 'Thamel, Durbar Marg, Boudha & heritage stays' },
  { name: 'Pokhara', img: '/img/pokhara.jpg', line: 'Lakeside resorts with Annapurna views' },
  { name: 'Chitwan', img: '/img/chitwan.jpg', line: 'Jungle lodges by the national park' },
  { name: 'Nagarkot', img: '/img/places/nagarkot.jpg', line: 'Hilltop hotels for Himalayan sunrise' },
  { name: 'Dhulikhel', img: '/img/places/dhulikhel.jpg', line: 'Quiet mountain-view resorts near Kathmandu' },
  { name: 'Lumbini', img: '/img/lumbini.jpg', line: 'Calm stays for the Buddha’s birthplace' },
  { name: 'Bhaktapur', img: '/img/bhaktapur.jpg', line: 'Guest houses in the medieval old town' },
];

export const HOTELS: Hotel[] = [
  // ---------------------------------------------------------------- 5 star
  { name: 'Hyatt Regency Kathmandu', stars: 5, city: 'Kathmandu', area: 'Boudha', note: 'Large garden resort a short walk from Boudhanath Stupa', photo: 'hyatt-regency-kathmandu' },
  { name: 'Hotel Yak & Yeti', stars: 5, city: 'Kathmandu', area: 'Durbar Marg', note: 'Historic palace wing in the heart of the city' },
  { name: 'Soaltee Kathmandu', stars: 5, city: 'Kathmandu', area: 'Tahachal', note: 'Landmark hotel with a casino and large gardens' },
  { name: 'The Dwarika’s Hotel', stars: 5, city: 'Kathmandu', area: 'Battisputali', note: 'Heritage hotel built from restored Newar carvings', photo: 'dwarikas-hotel' },
  { name: 'Radisson Hotel Kathmandu', stars: 5, city: 'Kathmandu', area: 'Lazimpat', note: 'Central business hotel near the embassies', photo: 'radisson-kathmandu' },
  { name: 'Kathmandu Marriott Hotel', stars: 5, city: 'Kathmandu', area: 'Naxal', note: 'Modern international hotel close to Thamel' },
  { name: 'Hotel Annapurna', stars: 5, city: 'Kathmandu', area: 'Durbar Marg', note: 'Long-established hotel on the city’s main boulevard' },
  { name: 'The Everest Hotel', stars: 5, city: 'Kathmandu', area: 'New Baneshwor', note: 'Tall city hotel with mountain views on clear days' },
  { name: 'Gokarna Forest Resort', stars: 5, city: 'Kathmandu', area: 'Gokarna', note: 'Forest retreat with a golf course on the valley edge', photo: 'gokarna-forest-resort' },
  { name: 'Hotel Pokhara Grande', stars: 5, city: 'Pokhara', area: 'Pardi', note: 'Full-service hotel with a big pool and gardens' },
  { name: 'Fulbari Resort & Spa', stars: 5, city: 'Pokhara', area: 'Fulbari', note: 'Gorge-top resort with golf and Annapurna views' },
  { name: 'The Pavilions Himalayas', stars: 5, city: 'Pokhara', area: 'Chisapani', note: 'Eco villas on an organic farm outside the city' },
  { name: 'Meghauli Serai, A Taj Safari', stars: 5, city: 'Chitwan', area: 'Meghauli', note: 'Luxury safari lodge on the Rapti river' },

  // ---------------------------------------------------------------- 4 star
  { name: 'Hotel Shanker', stars: 4, city: 'Kathmandu', area: 'Lazimpat', note: 'Former Rana palace with neo-classical halls', photo: 'hotel-shanker' },
  { name: 'Aloft Kathmandu Thamel', stars: 4, city: 'Kathmandu', area: 'Thamel', note: 'Modern design hotel in the tourist quarter' },
  { name: 'Hotel Himalaya', stars: 4, city: 'Kathmandu', area: 'Kupondole, Lalitpur', note: 'Garden hotel near Patan Durbar Square' },
  { name: 'Hotel Shambala', stars: 4, city: 'Kathmandu', area: 'Maharajgunj', note: 'Tibetan-styled boutique hotel with a rooftop' },
  { name: 'Temple Tree Resort & Spa', stars: 4, city: 'Pokhara', area: 'Lakeside', note: 'Stone-built resort and spa near Phewa Lake' },
  { name: 'Atithi Resort & Spa', stars: 4, city: 'Pokhara', area: 'Lakeside', note: 'Pool resort a few minutes from the lake' },
  { name: 'Hotel Barahi', stars: 4, city: 'Pokhara', area: 'Lakeside', note: 'Popular lakeside hotel with a pool' },
  { name: 'Fish Tail Lodge', stars: 4, city: 'Pokhara', area: 'Phewa Lake', note: 'Reached by raft across the lake, with Machapuchare views', photo: 'fish-tail-lodge' },
  { name: 'Green Park Chitwan', stars: 4, city: 'Chitwan', area: 'Sauraha', note: 'Resort-style stay close to the park entrance' },
  { name: 'Club Himalaya', stars: 4, city: 'Nagarkot', area: 'Nagarkot ridge', note: 'Panoramic views from Annapurna to Everest on clear days' },
  { name: 'Dhulikhel Mountain Resort', stars: 4, city: 'Dhulikhel', area: 'Dhulikhel', note: 'Cottages facing the Langtang and Gauri Shankar ranges' },

  // ---------------------------------------------------------------- 3 star
  { name: 'Kathmandu Guest House', stars: 3, city: 'Kathmandu', area: 'Thamel', note: 'The classic Thamel courtyard hotel, open since 1968' },
  { name: 'Hotel Moonlight', stars: 3, city: 'Kathmandu', area: 'Thamel', note: 'Comfortable base in the middle of Thamel' },
  { name: 'Hotel Holy Himalaya', stars: 3, city: 'Kathmandu', area: 'Thamel', note: 'Friendly, good-value hotel popular with trekkers' },
  { name: 'Hotel Middle Path & Spa', stars: 3, city: 'Pokhara', area: 'Lakeside', note: 'Mid-range hotel steps from Lakeside’s main street' },
  { name: 'Hotel Country Villa', stars: 3, city: 'Nagarkot', area: 'Nagarkot', note: 'Simple rooms with sunrise views over the Himalaya' },
  { name: 'Peacock Guest House', stars: 3, city: 'Bhaktapur', area: 'Tachupal Square', note: 'Historic house in Bhaktapur’s old town' },
];

export const STAR_LEVELS: Stars[] = [5, 4, 3];

/** Moods for "Book hotels for every mood". Each opens the hotel directory already filtered. */
export const HOTEL_MOODS: { title: string; sub: string; img: string; to: string }[] = [
  { title: 'Lakeside Escapes', sub: 'Pokhara resorts', img: '/img/pokhara.jpg', to: '/stays?city=Pokhara#hotels' },
  { title: 'Jungle & Wildlife', sub: 'Chitwan lodges', img: '/img/chitwan.jpg', to: '/stays?city=Chitwan#hotels' },
  { title: 'Himalayan Views', sub: 'Nagarkot & Dhulikhel', img: '/img/hero.jpg', to: '/stays?city=Nagarkot#hotels' },
  { title: 'Luxury Stays', sub: '5 star hotels', img: '/img/kathmandu.jpg', to: '/stays?stars=5#hotels' },
  { title: 'Heritage & Culture', sub: 'Old Newar towns', img: '/img/bhaktapur.jpg', to: '/stays?city=Bhaktapur#hotels' },
  { title: 'Spiritual Retreats', sub: 'Lumbini', img: '/img/lumbini.jpg', to: '/stays?city=Lumbini#hotels' },
  { title: 'Trekking Lodges', sub: 'Teahouses on the trail', img: '/img/ebc.jpg', to: '/stays/lodges' },
];
