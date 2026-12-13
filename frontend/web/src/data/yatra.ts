/**
 * Pilgrimage ("yatra") packages: Kailash Mansarovar and special yatras within Nepal.
 *
 * PLEASE REVIEW BEFORE GOING LIVE: these are sample itineraries written from the usual routes
 * operators run from the Nepal side. Confirm nights, routes and inclusions with your team, and add
 * a `price` (USD per person) when you want to show one; until then cards say "Price on request".
 * Kailash Mansarovar trips depend on Tibet permits issued each season.
 */

export interface YatraPackage {
  slug: string;
  /** kailash = Kailash Mansarovar, special = pilgrimage within Nepal, nepal = holiday tour packages */
  group: 'kailash' | 'special' | 'nepal';
  title: string;
  nights: number;
  days: number;
  /** Key of a credited photo in photoCredits.ts */
  photo: string;
  /** Three short highlights shown on the card */
  highlights: [string, string, string];
  /** e.g. "Kathmandu (2N) → Kerung (1N) → Mansarovar (2N)" */
  route: string;
  /** Longer description for the detail page */
  about: string;
  /** Day-by-day outline for the detail page */
  outline: string[];
  price?: number;
}

export const YATRA_PACKAGES: YatraPackage[] = [
  // ---------------------------------------------------------------- Kailash Mansarovar
  {
    slug: 'kailash-mansarovar-by-road-kerung',
    group: 'kailash',
    title: 'Kailash Mansarovar Yatra 2027 by Road via Kerung',
    nights: 13, days: 14,
    photo: 'lake-manasarovar',
    highlights: ['Holy dip at Mansarovar Lake', '3-day Kailash parikrama over Drolma La', 'Pashupatinath darshan in Kathmandu'],
    route: 'Kathmandu (2N) → Kerung (1N) → Saga (1N) → Mansarovar (2N) → Darchen',
    about: 'The classic overland yatra from Kathmandu across the Kerung border into Tibet, with time to acclimatise on the way, a puja at Lake Mansarovar and the three-day parikrama around Mount Kailash.',
    outline: ['Arrive in Kathmandu, Pashupatinath darshan', 'Kathmandu: permits and briefing', 'Drive to Kerung (Tibet border)', 'Drive to Saga', 'Drive to Lake Mansarovar, holy dip and puja', 'Rest and acclimatisation at Mansarovar', 'Drive to Darchen, start of parikrama', 'Parikrama day 1 to Dirapuk', 'Parikrama day 2 over Drolma La to Zuthulpuk', 'Parikrama day 3 to Darchen, drive to Saga', 'Drive back towards Kerung', 'Cross to Nepal, drive to Kathmandu', 'Kathmandu: rest and farewell', 'Departure'],
  },
  {
    slug: 'kailash-mansarovar-by-helicopter-simikot',
    group: 'kailash',
    title: 'Kailash Mansarovar Yatra 2027 by Helicopter via Simikot',
    nights: 10, days: 11,
    photo: 'mount-kailash',
    highlights: ['Helicopter Simikot → Hilsa', 'Less road travel, more time at Kailash', 'Puja at Mansarovar Lake'],
    route: 'Kathmandu (1N) → Nepalgunj (1N) → Simikot (1N) → Purang (2N) → Mansarovar (1N) → Darchen',
    about: 'A shorter route through far-west Nepal: flights to Nepalgunj and Simikot, a helicopter hop to the Hilsa border, then on to Purang, Lake Mansarovar and the Kailash parikrama.',
    outline: ['Arrive in Kathmandu', 'Fly to Nepalgunj', 'Fly to Simikot', 'Helicopter to Hilsa, drive to Purang (Taklakot)', 'Acclimatisation day in Purang', 'Drive to Lake Mansarovar, holy dip and puja', 'Drive to Darchen, parikrama day 1', 'Parikrama day 2 over Drolma La', 'Parikrama day 3, drive to Purang', 'Return via Hilsa and Simikot to Nepalgunj', 'Fly to Kathmandu, departure'],
  },
  {
    slug: 'kailash-mansarovar-ex-nepalgunj',
    group: 'kailash',
    title: 'Kailash Mansarovar Yatra 2027 by Helicopter ex Nepalgunj',
    nights: 8, days: 9,
    photo: 'simikot',
    highlights: ['Starts at the Nepalgunj border (easy from Lucknow)', 'Helicopter over the Humla hills', 'Kailash parikrama with local guides'],
    route: 'Nepalgunj (1N) → Simikot (1N) → Purang (2N) → Mansarovar (1N) → Darchen',
    about: 'Designed for pilgrims arriving overland from India: the yatra begins in Nepalgunj, then flies to Simikot and continues by helicopter and road to Mansarovar and Kailash.',
    outline: ['Arrive in Nepalgunj', 'Fly to Simikot', 'Helicopter to Hilsa, drive to Purang', 'Acclimatisation in Purang', 'Lake Mansarovar, holy dip and puja', 'Darchen, parikrama day 1', 'Parikrama day 2 over Drolma La', 'Parikrama day 3, return to Purang', 'Return to Nepalgunj'],
  },
  {
    slug: 'kailash-aerial-darshan',
    group: 'kailash',
    title: 'Kailash Mansarovar Aerial Darshan',
    nights: 2, days: 3,
    photo: 'kailash-aerial',
    highlights: ['Mountain flight with views of Mount Kailash', 'No trekking and no Tibet permit', 'Hotel stay in Nepalgunj'],
    route: 'Nepalgunj (2N) → Kailash darshan flight → Nepalgunj',
    about: 'For pilgrims who cannot make the full yatra: a seasonal mountain flight from Nepalgunj with views towards Mount Kailash and Mansarovar, returning the same day. Flights run in season and depend on the weather.',
    outline: ['Arrive in Nepalgunj', 'Early-morning Kailash darshan flight, return to Nepalgunj', 'Departure'],
  },
  {
    slug: 'kailash-mansarovar-with-muktinath',
    group: 'kailash',
    title: 'Kailash Mansarovar with Muktinath Dham',
    nights: 15, days: 16,
    photo: 'kailash-kora',
    highlights: ['Two of the holiest yatras in one trip', 'Muktinath’s 108 water spouts', 'Full Kailash parikrama'],
    route: 'Kathmandu (2N) → Pokhara (1N) → Jomsom (1N) → Muktinath → Kathmandu → Kerung → Mansarovar → Darchen',
    about: 'Combines Muktinath Dham in Mustang with the overland Kailash Mansarovar Yatra, with acclimatisation built in by visiting Muktinath first.',
    outline: ['Arrive in Kathmandu', 'Kathmandu temples', 'Fly to Pokhara', 'Fly to Jomsom', 'Muktinath darshan, return to Jomsom', 'Fly to Pokhara and Kathmandu', 'Drive to Kerung', 'Drive to Saga', 'Lake Mansarovar', 'Rest at Mansarovar', 'Parikrama day 1', 'Parikrama day 2 over Drolma La', 'Parikrama day 3, drive towards Kerung', 'Drive to the border', 'Return to Kathmandu', 'Departure'],
  },

  {
    slug: 'kailash-inner-kora',
    group: 'kailash',
    title: 'Kailash Inner Kora & Charan Sparsh',
    nights: 15, days: 16,
    photo: 'mount-kailash',
    highlights: ['Charan Sparsh at the foot of Mount Kailash', 'Inner kora to Nandi Parvat and Saptarishi caves', 'Outer parikrama and Mansarovar puja'],
    route: 'Kathmandu (2N) → Kerung → Saga → Mansarovar (2N) → Darchen → Inner kora → Kathmandu',
    about: 'For experienced, fit pilgrims: after the outer parikrama, the inner kora climbs closer to the south face of Mount Kailash, to the Nandi Parvat and the Saptarishi caves, for Charan Sparsh, touching the feet of the holy mountain. It is high and demanding, needs extra acclimatisation and runs only when permits allow.',
    outline: ['Arrive in Kathmandu', 'Kathmandu: permits and briefing', 'Drive to Kerung', 'Drive to Saga', 'Lake Mansarovar, holy dip and puja', 'Rest at Mansarovar', 'Drive to Darchen', 'Outer parikrama day 1', 'Outer parikrama day 2 over Drolma La', 'Outer parikrama day 3, back to Darchen', 'Inner kora to Nandi Parvat', 'Charan Sparsh and the Saptarishi caves', 'Return to Darchen, drive towards Saga', 'Drive towards Kerung', 'Cross to Nepal, drive to Kathmandu', 'Departure'],
  },

  {
    slug: 'kailash-mansarovar-via-lhasa',
    group: 'kailash',
    title: 'Kailash Mansarovar Yatra via Lhasa',
    nights: 15, days: 16,
    photo: 'lake-manasarovar',
    highlights: ['Fly into Lhasa and see the Potala Palace', 'Gradual drive across the Tibetan plateau', 'Mansarovar puja and Kailash parikrama'],
    route: 'Kathmandu (1N) → Lhasa (3N) → Shigatse (1N) → Saga (1N) → Mansarovar (2N) → Darchen',
    about: 'A longer, gentler yatra that flies from Kathmandu to Lhasa, with time to acclimatise and visit Lhasa’s monasteries, before driving west across Tibet to Mansarovar and Kailash.',
    outline: ['Arrive in Kathmandu', 'Fly to Lhasa, rest', 'Potala Palace and Jokhang', 'Lhasa monasteries', 'Drive to Shigatse', 'Drive to Saga', 'Drive to Lake Mansarovar', 'Puja and rest at Mansarovar', 'Drive to Darchen', 'Parikrama day 1', 'Parikrama day 2 over Drolma La', 'Parikrama day 3, drive towards Saga', 'Drive to Kerung', 'Cross to Nepal, drive to Kathmandu', 'Kathmandu rest day', 'Departure'],
  },
  {
    slug: 'kailash-private-yatra',
    group: 'kailash',
    title: 'Kailash Mansarovar Private Yatra',
    nights: 12, days: 13,
    photo: 'kailash-kora',
    highlights: ['Your own vehicle, guide and dates', 'Choose road or helicopter route', 'Private puja with your own priest'],
    route: 'Kathmandu → Kerung or Simikot → Mansarovar → Darchen (route of your choice)',
    about: 'For families and small groups who want to travel on their own: a private vehicle and guide, flexible pace, and pujas arranged for your family. The route and hotel standard are planned around you.',
    outline: ['Plan your route with our team: road via Kerung or helicopter via Simikot', 'Private transfers, guide and support staff throughout', 'Mansarovar puja and Kailash parikrama at your pace'],
  },

  // ---------------------------------------------------------------- special yatra within Nepal
  {
    slug: 'muktinath-from-patna',
    group: 'special',
    title: 'Muktinath Yatra from Patna via Raxaul',
    nights: 7, days: 8,
    photo: 'bindhyabasini',
    highlights: ['Cross at the Raxaul–Birgunj border', 'Manakamana on the way to Pokhara', 'Flight or jeep to Muktinath'],
    route: 'Patna → Raxaul → Birgunj → Kathmandu (2N) → Pokhara (2N) → Jomsom (1N) → Muktinath',
    about: 'For pilgrims from Bihar: drive from Patna to the Raxaul–Birgunj border, continue to Kathmandu and Pokhara, and reach Muktinath by flight or jeep.',
    outline: ['Patna to Birgunj via Raxaul', 'Drive to Kathmandu', 'Pashupatinath and Kathmandu temples', 'Drive to Pokhara via Manakamana', 'Fly or drive to Jomsom', 'Muktinath darshan, back to Jomsom', 'Return to Pokhara', 'Drive back towards Birgunj and Raxaul'],
  },
  {
    slug: 'muktinath-by-drive',
    group: 'special',
    title: 'Muktinath Yatra by Drive from Kathmandu',
    nights: 5, days: 6,
    photo: 'phewa-lake',
    highlights: ['No flights: a road journey through the hills', 'Kali Gandaki gorge, one of the world’s deepest', 'Galeshwor and Pokhara on the way'],
    route: 'Kathmandu → Pokhara (1N) → Jomsom (1N) → Muktinath → Pokhara (1N) → Kathmandu',
    about: 'The budget-friendly way to Muktinath, entirely by road: a scenic drive through Pokhara and up the Kali Gandaki valley by jeep. Mountain roads are rough in places and slower in the monsoon.',
    outline: ['Drive to Pokhara', 'Jeep to Jomsom via the Kali Gandaki valley', 'Muktinath darshan, back towards Tatopani', 'Return to Pokhara', 'Pokhara sightseeing', 'Drive to Kathmandu'],
  },
  {
    slug: 'muktinath-by-road-from-gorakhpur',
    group: 'special',
    title: 'Muktinath Yatra by Road from Gorakhpur',
    nights: 7, days: 8,
    photo: 'lumbini',
    highlights: ['Enter Nepal at the Sunauli border', 'Pokhara on the way, with a lake evening', 'Jeep up the Kali Gandaki valley to Muktinath'],
    route: 'Gorakhpur → Sunauli → Pokhara (2N) → Jomsom (1N) → Muktinath → Pokhara → Lumbini (1N) → Sunauli',
    about: 'Designed for pilgrims travelling from India by train: start at Gorakhpur railway station, cross at Sunauli and travel by road through Pokhara and Jomsom to Muktinath, with a stop at Lumbini on the way back.',
    outline: ['Pick-up at Gorakhpur, cross at Sunauli, drive towards Pokhara', 'Arrive in Pokhara', 'Pokhara sightseeing, Bindhyabasini temple', 'Drive to Jomsom', 'Jeep to Muktinath, darshan, return to Jomsom', 'Drive back to Pokhara', 'Drive to Lumbini, Maya Devi Temple', 'Cross at Sunauli, drop at Gorakhpur'],
  },
  {
    slug: 'muktinath-by-helicopter',
    group: 'special',
    title: 'Muktinath Dham by Helicopter ex Kathmandu',
    nights: 0, days: 1,
    photo: 'muktinath-temple-close',
    highlights: ['Darshan and the 108 water spouts', 'Same-day return to Kathmandu', 'Views of Dhaulagiri and Annapurna'],
    route: 'Kathmandu → Muktinath → Kathmandu',
    about: 'A one-day helicopter yatra to Muktinath, sacred to both Hindus and Buddhists, ideal for pilgrims short on time. Helicopter flights depend on the weather.',
    outline: ['Early helicopter from Kathmandu, darshan at Muktinath, return to Kathmandu'],
  },
  {
    slug: 'muktinath-yatra',
    group: 'special',
    title: 'Muktinath Dham Yatra by Flight & Jeep',
    nights: 4, days: 5,
    photo: 'muktinath',
    highlights: ['Scenic flights to Pokhara and Jomsom', 'Darshan at Muktinath temple', 'Lakeside evening in Pokhara'],
    route: 'Kathmandu (1N) → Pokhara (1N) → Jomsom (1N) → Muktinath → Pokhara (1N)',
    about: 'The comfortable way to Muktinath: flights to Pokhara and Jomsom, a jeep ride up the Kali Gandaki valley and time at the temple.',
    outline: ['Arrive in Kathmandu', 'Fly to Pokhara', 'Fly to Jomsom, jeep to Muktinath, darshan', 'Return to Pokhara', 'Fly to Kathmandu, departure'],
  },
  {
    slug: 'pashupatinath-kathmandu-darshan',
    group: 'special',
    title: 'Pashupatinath & Kathmandu Temple Darshan',
    nights: 2, days: 3,
    photo: 'pashupatinath',
    highlights: ['Evening aarti at Pashupatinath', 'Budhanilkantha and Dakshinkali', 'Swayambhunath and Boudhanath'],
    route: 'Kathmandu (2N)',
    about: 'The holiest temples of the Kathmandu Valley in three easy days, with time for the evening aarti on the Bagmati at Pashupatinath.',
    outline: ['Arrive, evening aarti at Pashupatinath', 'Budhanilkantha, Dakshinkali, Swayambhunath and Boudhanath', 'Departure'],
  },
  {
    slug: 'janakpur-dham-yatra',
    group: 'special',
    title: 'Janakpur Dham Yatra',
    nights: 2, days: 3,
    photo: 'janaki-mandir',
    highlights: ['Darshan at Janaki Mandir', 'Ram Mandir and sacred ponds', 'Mithila art villages'],
    route: 'Kathmandu → Janakpur (2N)',
    about: 'The birthplace of Sita: Janaki Mandir, Ram Mandir, the town’s sacred ponds and a visit to the Mithila painting tradition.',
    outline: ['Fly or drive to Janakpur, evening aarti at Janaki Mandir', 'Ram Mandir, ponds and Mithila art village', 'Return'],
  },
  {
    slug: 'lumbini-yatra',
    group: 'special',
    title: 'Lumbini: Birthplace of the Buddha',
    nights: 2, days: 3,
    photo: 'maya-devi-temple',
    highlights: ['Maya Devi Temple and the sacred garden', 'Ashoka Pillar', 'Monasteries of many countries'],
    route: 'Kathmandu → Bhairahawa → Lumbini (2N)',
    about: 'A calm pilgrimage to the Buddha’s birthplace, with time in the sacred garden and the international monastic zone.',
    outline: ['Fly to Bhairahawa, drive to Lumbini', 'Maya Devi Temple, Ashoka Pillar and monasteries', 'Return'],
  },
  {
    slug: 'manakamana-darshan',
    group: 'special',
    title: 'Manakamana Darshan by Cable Car',
    nights: 0, days: 1,
    photo: 'manakamana',
    highlights: ['Cable car above the Trishuli river', 'Darshan of the wish-granting goddess', 'Easy day trip from Kathmandu'],
    route: 'Kathmandu → Kurintar → Manakamana → Kathmandu',
    about: 'A popular day yatra to the hilltop Manakamana temple, reached by cable car from the Trishuli valley.',
    outline: ['Drive to Kurintar, cable car to Manakamana, darshan, return'],
  },
  {
    slug: 'gosaikunda-janai-purnima',
    group: 'special',
    title: 'Gosaikunda Yatra for Janai Purnima',
    nights: 6, days: 7,
    photo: 'gosaikunda',
    highlights: ['Holy bath at Gosaikunda lake', 'Janai Purnima festival on the trail', 'Mountain views of Langtang'],
    route: 'Kathmandu (1N) → Dhunche (1N) → Sing Gompa (1N) → Gosaikunda (1N) → Dhunche',
    about: 'A trekking pilgrimage to the sacred alpine lake of Gosaikunda, timed for the Janai Purnima full moon when thousands of pilgrims gather.',
    outline: ['Arrive in Kathmandu', 'Drive to Dhunche', 'Trek to Sing Gompa', 'Trek to Gosaikunda', 'Janai Purnima at the lake', 'Trek down to Dhunche', 'Drive to Kathmandu'],
  },
  {
    slug: 'maha-shivaratri-pashupatinath',
    group: 'special',
    title: 'Maha Shivaratri at Pashupatinath',
    nights: 3, days: 4,
    photo: 'maha-shivaratri',
    highlights: ['The night of Shiva at Pashupatinath', 'Sadhus and pilgrims from across South Asia', 'Kathmandu temple darshan'],
    route: 'Kathmandu (3N)',
    about: 'Be at Pashupatinath for Maha Shivaratri, the biggest night of the year at Nepal’s holiest Shiva temple.',
    outline: ['Arrive in Kathmandu', 'Kathmandu temples', 'Maha Shivaratri at Pashupatinath', 'Departure'],
  },

  // ---------------------------------------------------------------- Nepal holiday tours
  {
    slug: 'nepal-golden-triangle',
    group: 'nepal',
    title: 'Nepal Golden Triangle: Kathmandu, Pokhara & Chitwan',
    nights: 6, days: 7,
    photo: 'phewa-lake',
    highlights: ['Kathmandu’s heritage squares and Pashupatinath', 'Boating on Phewa Lake and Sarangkot sunrise', 'Jeep safari in Chitwan National Park'],
    route: 'Kathmandu (2N) → Pokhara (2N) → Chitwan (2N)',
    about: 'The most popular first trip to Nepal: temples and old towns in Kathmandu, lakes and mountain views in Pokhara, and wildlife in Chitwan.',
    outline: ['Arrive in Kathmandu', 'Kathmandu sightseeing', 'Drive to Pokhara', 'Sarangkot sunrise and Pokhara sightseeing', 'Drive to Chitwan', 'Jungle safari and Tharu village', 'Drive or fly to Kathmandu, departure'],
  },
  {
    slug: 'nepal-family-tour',
    group: 'nepal',
    title: 'Nepal Family Tour Package',
    nights: 7, days: 8,
    photo: 'chandragiri',
    highlights: ['Chandragiri and Manakamana cable cars', 'Boating, museums and paragliding in Pokhara', 'Easy pace with comfortable hotels'],
    route: 'Kathmandu (3N) → Pokhara (3N) → Kathmandu (1N)',
    about: 'A relaxed family holiday with things for every age: cable cars, lakes, museums and gentle sightseeing, with short travel days.',
    outline: ['Arrive in Kathmandu', 'Kathmandu temples and Durbar Square', 'Chandragiri cable car', 'Drive to Pokhara via Manakamana cable car', 'Pokhara lake and museums', 'Sarangkot sunrise and free time', 'Drive to Kathmandu', 'Departure'],
  },
  {
    slug: 'nepal-senior-citizen-tour',
    group: 'nepal',
    title: 'Nepal Tour for Senior Citizens',
    nights: 8, days: 9,
    photo: 'pashupatinath',
    highlights: ['Gentle pace with rest time each day', 'Temples reached by car and cable car', 'Optional Muktinath by helicopter'],
    route: 'Kathmandu (3N) → Pokhara (3N) → Kathmandu (2N)',
    about: 'Planned for parents and older travellers: short drives, early dinners, hotels with lifts, and temple visits without long walks. Muktinath can be added by helicopter in a single morning.',
    outline: ['Arrive in Kathmandu, rest', 'Pashupatinath and Guhyeshwari', 'Budhanilkantha and Swayambhunath', 'Drive to Pokhara via Manakamana', 'Bindhyabasini and Phewa Lake', 'Free day or Muktinath by helicopter', 'Drive to Kathmandu', 'Doleshwor Mahadev and Bhaktapur', 'Departure'],
  },
  {
    slug: 'nepal-couple-tour',
    group: 'nepal',
    title: 'Nepal Tour Package for Couples',
    nights: 5, days: 6,
    photo: 'nagarkot',
    highlights: ['Sunrise over the Himalaya at Nagarkot', 'Lakeside stay and boating in Pokhara', 'Candle-lit dinner in Thamel'],
    route: 'Kathmandu (1N) → Nagarkot (1N) → Pokhara (3N)',
    about: 'A romantic short break: a hilltop night in Nagarkot for sunrise, then lakeside days in Pokhara with time to slow down.',
    outline: ['Arrive in Kathmandu', 'Bhaktapur, then up to Nagarkot', 'Sunrise, drive or fly to Pokhara', 'Phewa Lake and World Peace Pagoda', 'Sarangkot sunrise and free time', 'Return and departure'],
  },
  {
    slug: 'kathmandu-pokhara-by-flight',
    group: 'nepal',
    title: 'Kathmandu & Pokhara Tour by Flight',
    nights: 4, days: 5,
    photo: 'world-peace-pagoda-pokhara',
    highlights: ['Short flights instead of long drives', 'UNESCO sites of Kathmandu', 'Lakes and mountain views in Pokhara'],
    route: 'Kathmandu (2N) → Pokhara (2N)',
    about: 'The best of Kathmandu and Pokhara in five days, with a 25-minute flight between them instead of a full day on the road.',
    outline: ['Arrive in Kathmandu', 'Kathmandu sightseeing', 'Fly to Pokhara, lakeside evening', 'Sarangkot sunrise and Pokhara sightseeing', 'Fly to Kathmandu, departure'],
  },
  {
    slug: 'nepal-manang-tour',
    group: 'nepal',
    title: 'Nepal Manang Tour by Jeep',
    nights: 9, days: 10,
    photo: 'tilicho-lake',
    highlights: ['Drive into the high Manang valley', 'Gangapurna glacier lake and old monasteries', 'Optional hike towards Tilicho Lake'],
    route: 'Kathmandu (1N) → Besisahar (1N) → Chame (1N) → Manang (3N) → Besisahar (1N) → Pokhara (2N)',
    about: 'A mountain road trip into the rain-shadow valley of Manang behind the Annapurnas, with acclimatisation days, short walks and the Milarepa cave for keen walkers.',
    outline: ['Arrive in Kathmandu', 'Drive to Besisahar', 'Jeep to Chame', 'Jeep to Manang', 'Gangapurna lake and Braga monastery', 'Hike towards Milarepa cave or Ice Lake', 'Drive back to Besisahar', 'Drive to Pokhara', 'Pokhara sightseeing', 'Departure'],
  },
  {
    slug: 'nepal-tour-with-ghandruk',
    group: 'nepal',
    title: 'Nepal Tour with Ghandruk Village',
    nights: 5, days: 6,
    photo: 'ghandruk',
    highlights: ['Night in a Gurung village facing Annapurna', 'Short walks, no hard trekking', 'Kathmandu and Pokhara sightseeing'],
    route: 'Kathmandu (1N) → Pokhara (2N) → Ghandruk (1N) → Pokhara (1N)',
    about: 'Kathmandu and Pokhara plus a night in the stone village of Ghandruk, reached by road and a short walk, for close-up mountain views without a trek.',
    outline: ['Arrive in Kathmandu', 'Drive to Pokhara', 'Drive and walk to Ghandruk', 'Sunrise, village walk, back to Pokhara', 'Pokhara sightseeing', 'Departure'],
  },
  {
    slug: 'nepal-luxury-tour',
    group: 'nepal',
    title: 'Nepal Luxury Tour Package',
    nights: 7, days: 8,
    photo: 'patan-durbar-square',
    highlights: ['Five-star and heritage hotels', 'Private guide and vehicle throughout', 'Optional Everest mountain flight or helicopter'],
    route: 'Kathmandu (3N) → Pokhara (2N) → Chitwan (2N)',
    about: 'The classic Nepal holiday in five-star and heritage hotels, with private touring, fine dining and an optional mountain flight.',
    outline: ['Arrive, heritage hotel check-in', 'Kathmandu and Patan with a private guide', 'Bhaktapur and optional Everest flight', 'Fly to Pokhara', 'Pokhara lake and Sarangkot', 'Fly or drive to Chitwan', 'Jungle safari', 'Fly to Kathmandu, departure'],
  },
  {
    slug: 'short-nepal-tour-from-dubai',
    group: 'nepal',
    title: 'Short Nepal Tour from Dubai',
    nights: 4, days: 5,
    photo: 'swayambhunath',
    highlights: ['Short direct flights from Dubai to Kathmandu', 'Kathmandu, Nagarkot and Pokhara', 'Perfect for a long weekend'],
    route: 'Kathmandu (2N) → Pokhara (2N)',
    about: 'A long-weekend break for residents of the UAE: direct flights to Kathmandu, then the heritage sites of the valley and the lakes of Pokhara.',
    outline: ['Arrive from Dubai, Kathmandu evening', 'Kathmandu UNESCO sites', 'Fly to Pokhara', 'Sarangkot sunrise and Phewa Lake', 'Fly to Kathmandu, flight to Dubai'],
  },
];

export const KAILASH_INTRO =
  'Journey to Mount Kailash and Lake Mansarovar, the sacred abode of Lord Shiva, from the Nepal side. Choose the overland route through Kerung, a shorter helicopter route through Simikot, a yatra starting at the Nepalgunj border, or an aerial darshan flight. Our Kathmandu team arranges permits, hotels, transport, guides and pujas, and plans every yatra around your dates and pace.';

export const SPECIAL_YATRA_INTRO =
  'Nepal is a land of pilgrimage: Pashupatinath, Muktinath, Janaki Mandir, Lumbini, Manakamana and the sacred lake of Gosaikunda draw devotees from across the world. These special yatras take you to Nepal’s holiest places in comfort, with darshan, aarti and festival dates planned around you.';
