/**
 * Temples, heritage sites, natural places, festivals and homestay villages across Nepal.
 * Photos are real, freely licensed images from Wikimedia Commons; their credits live in
 * `photoCredits.ts` (generated) and are shown with each photo. Entries without a photo yet
 * fall back to a neutral illustration until one is added.
 */

export type PlaceKind = 'UNESCO Heritage' | 'Temple' | 'Stupa & Monastery' | 'Palace & Old Town' | 'Museum' | 'Lake' | 'National Park' | 'Viewpoint & Village';
export type Province = 'Kathmandu Valley' | 'Pokhara & Gandaki' | 'Mustang & Manang' | 'Everest & East' | 'Terai & Lumbini' | 'Far West & Karnali';

export interface Place { slug: string; name: string; kind: PlaceKind; area: Province; where: string; text: string; best?: string; /** Site photo used when there is no credited photo. */ fallback?: string }

export const PLACES: Place[] = [
  // ---------------------------------------------------------------- UNESCO World Heritage (Kathmandu Valley & beyond)
  { slug: 'kathmandu-durbar-square', name: 'Kathmandu Durbar Square', kind: 'UNESCO Heritage', area: 'Kathmandu Valley', where: 'Kathmandu', text: 'The old royal palace square of Kathmandu, with pagoda temples, courtyards and the Hanuman Dhoka palace.' },
  { slug: 'patan-durbar-square', name: 'Patan Durbar Square', kind: 'UNESCO Heritage', area: 'Kathmandu Valley', where: 'Lalitpur', text: 'A square of finely carved Newar temples and the royal palace, now home to the Patan Museum.' },
  { slug: 'bhaktapur-durbar-square', name: 'Bhaktapur Durbar Square', kind: 'UNESCO Heritage', area: 'Kathmandu Valley', where: 'Bhaktapur', text: 'Palace square of the medieval city of Bhaktapur, famous for the 55-Window Palace and the Golden Gate.' },
  { slug: 'swayambhunath', name: 'Swayambhunath Stupa', kind: 'UNESCO Heritage', area: 'Kathmandu Valley', where: 'Kathmandu', text: 'The hilltop “Monkey Temple”, an ancient stupa with the Buddha’s eyes looking over the valley.' },
  { slug: 'boudhanath', name: 'Boudhanath Stupa', kind: 'UNESCO Heritage', area: 'Kathmandu Valley', where: 'Kathmandu', text: 'One of the largest stupas in the world and the heart of Tibetan Buddhist life in Kathmandu.' },
  { slug: 'pashupatinath', name: 'Pashupatinath Temple', kind: 'UNESCO Heritage', area: 'Kathmandu Valley', where: 'Kathmandu', text: 'Nepal’s holiest Hindu temple, dedicated to Lord Shiva, on the banks of the Bagmati river.' },
  { slug: 'changu-narayan', name: 'Changu Narayan Temple', kind: 'UNESCO Heritage', area: 'Kathmandu Valley', where: 'Bhaktapur district', text: 'A hilltop temple to Vishnu, considered one of the oldest temples in the Kathmandu Valley.' },
  { slug: 'lumbini', name: 'Lumbini', kind: 'UNESCO Heritage', area: 'Terai & Lumbini', where: 'Rupandehi', text: 'The birthplace of the Buddha, with the sacred garden and monasteries built by many countries.', fallback: '/img/lumbini.jpg' },
  { slug: 'maya-devi-temple', name: 'Maya Devi Temple', kind: 'UNESCO Heritage', area: 'Terai & Lumbini', where: 'Lumbini', text: 'The temple marking the exact spot of the Buddha’s birth, beside the sacred pond.' },
  { slug: 'sagarmatha-national-park', name: 'Sagarmatha National Park', kind: 'UNESCO Heritage', area: 'Everest & East', where: 'Solukhumbu', text: 'The Everest region: Sherpa villages, monasteries and the world’s highest mountain.' },
  { slug: 'chitwan-national-park', name: 'Chitwan National Park', kind: 'UNESCO Heritage', area: 'Terai & Lumbini', where: 'Chitwan', text: 'Jungle and grassland home to one-horned rhinos, Bengal tigers and gharial crocodiles.', fallback: '/img/chitwan.jpg' },

  // ---------------------------------------------------------------- temples
  { slug: 'janaki-mandir', name: 'Janaki Mandir', kind: 'Temple', area: 'Terai & Lumbini', where: 'Janakpur', text: 'A white marble temple dedicated to Sita, the centre of Janakpur and of Mithila culture.' },
  { slug: 'muktinath', name: 'Muktinath Temple', kind: 'Temple', area: 'Mustang & Manang', where: 'Mustang', text: 'A high-altitude shrine sacred to both Hindus and Buddhists, with 108 water spouts.' },
  { slug: 'manakamana', name: 'Manakamana Temple', kind: 'Temple', area: 'Pokhara & Gandaki', where: 'Gorkha', text: 'A hilltop temple to the wish-granting goddess, reached by cable car above the Trishuli river.' },
  { slug: 'dakshinkali', name: 'Dakshinkali Temple', kind: 'Temple', area: 'Kathmandu Valley', where: 'Pharping', text: 'A forest temple to the goddess Kali in the south of the valley, busiest on Tuesdays and Saturdays.' },
  { slug: 'budhanilkantha', name: 'Budhanilkantha Temple', kind: 'Temple', area: 'Kathmandu Valley', where: 'Kathmandu', text: 'A large stone statue of Vishnu reclining on serpents, lying in a sacred pond.' },
  { slug: 'nyatapola', name: 'Nyatapola Temple', kind: 'Temple', area: 'Kathmandu Valley', where: 'Bhaktapur', text: 'Nepal’s tallest pagoda temple, five storeys high, guarded by stone figures on its stairway.' },
  { slug: 'krishna-mandir-patan', name: 'Krishna Mandir', kind: 'Temple', area: 'Kathmandu Valley', where: 'Patan', text: 'A stone shikhara temple in Patan Durbar Square with carvings from the Mahabharata and Ramayana.' },
  { slug: 'golden-temple-patan', name: 'Golden Temple (Hiranya Varna Mahavihar)', kind: 'Temple', area: 'Kathmandu Valley', where: 'Patan', text: 'A gilded Buddhist monastery courtyard hidden in the lanes of Patan.' },
  { slug: 'kasthamandap', name: 'Kasthamandap', kind: 'Temple', area: 'Kathmandu Valley', where: 'Kathmandu', text: 'The wooden pavilion said to have given Kathmandu its name, rebuilt after the 2015 earthquake.' },
  { slug: 'tal-barahi', name: 'Tal Barahi Temple', kind: 'Temple', area: 'Pokhara & Gandaki', where: 'Pokhara', text: 'A small pagoda temple on an island in Phewa Lake, reached by boat.' },
  { slug: 'bindhyabasini', name: 'Bindhyabasini Temple', kind: 'Temple', area: 'Pokhara & Gandaki', where: 'Pokhara', text: 'Pokhara’s best-known Hindu temple, on a hillock in the old town.' },
  { slug: 'halesi', name: 'Halesi Mahadev', kind: 'Temple', area: 'Everest & East', where: 'Khotang', text: 'A sacred cave temple revered by Hindus and Buddhists in the eastern hills.' },
  { slug: 'pathibhara', name: 'Pathibhara Devi Temple', kind: 'Temple', area: 'Everest & East', where: 'Taplejung', text: 'A high ridge-top temple near Kanchenjunga, a major pilgrimage in eastern Nepal.' },
  { slug: 'barahachhetra', name: 'Barahachhetra', kind: 'Temple', area: 'Everest & East', where: 'Sunsari', text: 'A Hindu pilgrimage site at the meeting of the Koshi and Koka rivers.' },
  { slug: 'devghat', name: 'Devghat', kind: 'Temple', area: 'Terai & Lumbini', where: 'Tanahun / Chitwan', text: 'A sacred river confluence with temples and ashrams, busy during Maghe Sankranti.' },
  { slug: 'guhyeshwari', name: 'Guhyeshwari Temple', kind: 'Temple', area: 'Kathmandu Valley', where: 'Kathmandu', text: 'One of the holiest Shakti Peeths, on the Bagmati river a short walk from Pashupatinath; pilgrims traditionally visit both together.' },
  { slug: 'shesh-narayan', name: 'Shesh Narayan Temple', kind: 'Temple', area: 'Kathmandu Valley', where: 'Pharping', text: 'An old Vishnu temple beneath a cliff in Pharping, with sacred ponds fed by mountain springs, near Dakshinkali.' },
  { slug: 'doleshwor-mahadev', name: 'Doleshwor Mahadev', kind: 'Temple', area: 'Kathmandu Valley', where: 'Bhaktapur district', text: 'A Shiva temple revered as the head of Kedarnath; many pilgrims visit it to complete the Kedarnath yatra.' },
  { slug: 'kalinchowk', name: 'Kalinchowk Bhagwati', kind: 'Temple', area: 'Kathmandu Valley', where: 'Dolakha', text: 'A high hilltop temple to the goddess Kalinchowk, reached by cable car, with snow in winter and wide Himalayan views.' },
  { slug: 'asura-cave', name: 'Asura Cave', kind: 'Stupa & Monastery', area: 'Kathmandu Valley', where: 'Pharping', text: 'A small meditation cave above Pharping linked to Guru Rinpoche, with monasteries and prayer flags around it.' },
  { slug: 'maulakalika', name: 'Maulakalika Temple', kind: 'Temple', area: 'Terai & Lumbini', where: 'Gaindakot, Nawalparasi', text: 'A hilltop temple to the goddess Kali above the Narayani river, now reached by cable car, close to Chitwan.' },
  { slug: 'gupteshwor-cave', name: 'Gupteshwor Mahadev Cave', kind: 'Temple', area: 'Pokhara & Gandaki', where: 'Pokhara', text: 'A cave shrine to Shiva opposite Devi’s Fall, leading down behind the waterfall.' },

  // ---------------------------------------------------------------- stupas & monasteries
  { slug: 'kopan-monastery', name: 'Kopan Monastery', kind: 'Stupa & Monastery', area: 'Kathmandu Valley', where: 'Kathmandu', text: 'A Tibetan Buddhist monastery on a hill above Boudha, known for its meditation courses.' },
  { slug: 'tengboche-monastery', name: 'Tengboche Monastery', kind: 'Stupa & Monastery', area: 'Everest & East', where: 'Khumbu', text: 'The largest monastery in the Khumbu, with Ama Dablam and Everest rising behind it.' },
  { slug: 'namobuddha', name: 'Namo Buddha', kind: 'Stupa & Monastery', area: 'Kathmandu Valley', where: 'Kavre', text: 'A hilltop stupa and monastery tied to a legend of the Buddha’s compassion.' },
  { slug: 'world-peace-pagoda-pokhara', name: 'World Peace Pagoda', kind: 'Stupa & Monastery', area: 'Pokhara & Gandaki', where: 'Pokhara', text: 'A white stupa on the ridge above Phewa Lake with wide views of the Annapurnas.' },
  { slug: 'seto-gumba', name: 'Seto Gumba (Druk Amitabh Mountain)', kind: 'Stupa & Monastery', area: 'Kathmandu Valley', where: 'Kathmandu', text: 'A white hilltop monastery on the valley’s western rim.' },
  { slug: 'kathesimbhu', name: 'Kathesimbhu Stupa', kind: 'Stupa & Monastery', area: 'Kathmandu Valley', where: 'Kathmandu', text: 'A small copy of Swayambhunath tucked into a courtyard near Thamel.' },
  { slug: 'tilaurakot', name: 'Tilaurakot (Ancient Kapilvastu)', kind: 'Stupa & Monastery', area: 'Terai & Lumbini', where: 'Kapilvastu', text: 'Ruins of the palace city where Prince Siddhartha grew up before leaving to seek enlightenment, near Lumbini.' },
  { slug: 'ramgram', name: 'Ramgram Stupa', kind: 'Stupa & Monastery', area: 'Terai & Lumbini', where: 'Nawalparasi', text: 'An ancient brick stupa believed to hold relics of the Buddha, in the quiet countryside east of Lumbini.' },
  { slug: 'milarepa-cave', name: 'Milarepa Cave', kind: 'Stupa & Monastery', area: 'Mustang & Manang', where: 'Manang', text: 'A meditation cave of the Tibetan poet-saint Milarepa above Manang, a side trip on the Annapurna Circuit.' },
  { slug: 'chungsi-cave', name: 'Chungsi Cave (Rangchung Chorten)', kind: 'Stupa & Monastery', area: 'Mustang & Manang', where: 'Upper Mustang', text: 'A sacred cave in Upper Mustang where Guru Rinpoche is said to have meditated, with a naturally formed chorten inside.' },
  { slug: 'shey-gompa', name: 'Shey Gompa', kind: 'Stupa & Monastery', area: 'Far West & Karnali', where: 'Dolpo', text: 'A remote monastery in the high Dolpo region, made famous by “The Snow Leopard”.' },

  // ---------------------------------------------------------------- palaces & old towns
  { slug: 'hanuman-dhoka', name: 'Hanuman Dhoka Palace', kind: 'Palace & Old Town', area: 'Kathmandu Valley', where: 'Kathmandu', text: 'The old royal palace complex in Kathmandu Durbar Square, named after the Hanuman statue at its gate.' },
  { slug: 'kumari-ghar', name: 'Kumari Ghar', kind: 'Palace & Old Town', area: 'Kathmandu Valley', where: 'Kathmandu', text: 'The carved residence of the Kumari, the living goddess, on Durbar Square.' },
  { slug: 'gorkha-durbar', name: 'Gorkha Durbar', kind: 'Palace & Old Town', area: 'Pokhara & Gandaki', where: 'Gorkha', text: 'The hilltop palace where Prithvi Narayan Shah began the unification of Nepal.' },
  { slug: 'lo-manthang', name: 'Lo Manthang', kind: 'Palace & Old Town', area: 'Mustang & Manang', where: 'Upper Mustang', text: 'The walled capital of the old kingdom of Lo, with ancient monasteries and a royal palace.' },
  { slug: 'bandipur', name: 'Bandipur', kind: 'Palace & Old Town', area: 'Pokhara & Gandaki', where: 'Tanahun', text: 'A car-free Newar hill bazaar of old merchant houses, between Kathmandu and Pokhara.' },
  { slug: 'panauti', name: 'Panauti', kind: 'Palace & Old Town', area: 'Kathmandu Valley', where: 'Kavre', text: 'A quiet medieval Newar town of temples at the meeting of two rivers.' },
  { slug: 'kirtipur', name: 'Kirtipur', kind: 'Palace & Old Town', area: 'Kathmandu Valley', where: 'Kathmandu', text: 'A hilltop Newar town of brick lanes and temples on the edge of Kathmandu.' },
  { slug: 'tansen', name: 'Tansen', kind: 'Palace & Old Town', area: 'Terai & Lumbini', where: 'Palpa', text: 'A hill town of cobbled streets, known for dhaka weaving and views over the clouds.' },
  { slug: 'garden-of-dreams', name: 'Garden of Dreams', kind: 'Palace & Old Town', area: 'Kathmandu Valley', where: 'Kathmandu', text: 'A restored neo-classical garden of pavilions and fountains beside Thamel.' },

  // ---------------------------------------------------------------- museums
  { slug: 'narayanhiti', name: 'Narayanhiti Palace Museum', kind: 'Museum', area: 'Kathmandu Valley', where: 'Kathmandu', text: 'The former royal palace, opened as a museum after Nepal became a republic: state rooms, thrones and palace gardens.' },
  { slug: 'patan-museum', name: 'Patan Museum', kind: 'Museum', area: 'Kathmandu Valley', where: 'Patan', text: 'Bronze and stone sacred art displayed inside a restored palace wing on Patan Durbar Square.' },
  { slug: 'national-museum', name: 'National Museum of Nepal', kind: 'Museum', area: 'Kathmandu Valley', where: 'Chhauni, Kathmandu', text: 'Nepal’s oldest museum, with galleries of history, art, weapons and Buddhist heritage near Swayambhunath.' },
  { slug: 'mountain-museum', name: 'International Mountain Museum', kind: 'Museum', area: 'Pokhara & Gandaki', where: 'Pokhara', text: 'The story of the Himalaya and the people who climb it: mountaineering history, mountain cultures and geology.' },
  { slug: 'natural-history-museum', name: 'Natural History Museum', kind: 'Museum', area: 'Kathmandu Valley', where: 'Swayambhu, Kathmandu', text: 'Nepal’s wildlife in one place: butterflies, birds, reptiles and mammals from the Terai to the high Himalaya.' },
  { slug: 'aviation-museum', name: 'Nepal Aviation Museum', kind: 'Museum', area: 'Kathmandu Valley', where: 'Sinamangal, Kathmandu', text: 'A museum built inside a real passenger aeroplane near the airport, telling the story of flying in Nepal.' },
  { slug: 'army-museum', name: 'Nepal Army Museum', kind: 'Museum', area: 'Kathmandu Valley', where: 'Chhauni, Kathmandu', text: 'Uniforms, weapons and stories from Nepal’s military history, next to the National Museum.' },
  { slug: 'butterfly-museum', name: 'Annapurna Butterfly Museum', kind: 'Museum', area: 'Pokhara & Gandaki', where: 'Pokhara', text: 'Butterflies, moths and insects of the Annapurna region, a small museum loved by children.' },
  { slug: 'pokhara-regional-museum', name: 'Pokhara Regional Museum', kind: 'Museum', area: 'Pokhara & Gandaki', where: 'Pokhara', text: 'Daily life, costumes and traditions of the Gurung, Magar, Thakali and other peoples of western Nepal.' },
  { slug: 'gurkha-museum', name: 'Gurkha Memorial Museum', kind: 'Museum', area: 'Pokhara & Gandaki', where: 'Pokhara', text: 'The history of the Gurkha soldiers, with medals, uniforms and personal stories.' },

  // ---------------------------------------------------------------- lakes
  { slug: 'phewa-lake', name: 'Phewa Lake', kind: 'Lake', area: 'Pokhara & Gandaki', where: 'Pokhara', text: 'Pokhara’s lake, with boats, Lakeside cafés and Machapuchare reflected on calm mornings.' },
  { slug: 'begnas-lake', name: 'Begnas Lake', kind: 'Lake', area: 'Pokhara & Gandaki', where: 'Pokhara', text: 'A quieter lake east of Pokhara, surrounded by terraces and forest.' },
  { slug: 'rara-lake', name: 'Rara Lake', kind: 'Lake', area: 'Far West & Karnali', where: 'Mugu', text: 'Nepal’s largest lake, deep blue and ringed by pine forest in the remote far west.' },
  { slug: 'phoksundo-lake', name: 'Phoksundo Lake', kind: 'Lake', area: 'Far West & Karnali', where: 'Dolpo', text: 'A turquoise high-altitude lake in Shey Phoksundo National Park.' },
  { slug: 'tilicho-lake', name: 'Tilicho Lake', kind: 'Lake', area: 'Mustang & Manang', where: 'Manang', text: 'One of the highest lakes in the world, a side trip from the Annapurna Circuit.' },
  { slug: 'gosaikunda', name: 'Gosaikunda', kind: 'Lake', area: 'Kathmandu Valley', where: 'Rasuwa', text: 'A sacred alpine lake on the Langtang trek, a pilgrimage site during Janai Purnima.' },

  // ---------------------------------------------------------------- national parks
  { slug: 'bardiya-national-park', name: 'Bardiya National Park', kind: 'National Park', area: 'Far West & Karnali', where: 'Bardiya', text: 'A wild, less-visited park in the far west, one of the best places in Nepal to look for tigers.' },
  { slug: 'koshi-tappu', name: 'Koshi Tappu Wildlife Reserve', kind: 'National Park', area: 'Everest & East', where: 'Sunsari', text: 'Wetlands on the Koshi river, famous for birdwatching and wild water buffalo.' },

  // ---------------------------------------------------------------- viewpoints & villages
  { slug: 'sarangkot', name: 'Sarangkot', kind: 'Viewpoint & Village', area: 'Pokhara & Gandaki', where: 'Pokhara', text: 'Sunrise over the Annapurnas above Phewa Lake, and the launch point for paragliding.' },
  { slug: 'nagarkot', name: 'Nagarkot', kind: 'Viewpoint & Village', area: 'Kathmandu Valley', where: 'Bhaktapur district', text: 'A ridge-top village on the valley rim with sunrise views along the Himalaya.' },
  { slug: 'dhulikhel', name: 'Dhulikhel', kind: 'Viewpoint & Village', area: 'Kathmandu Valley', where: 'Kavre', text: 'An old Newar town with a wide mountain panorama, an hour from Kathmandu.' },
  { slug: 'poon-hill', name: 'Poon Hill', kind: 'Viewpoint & Village', area: 'Pokhara & Gandaki', where: 'Myagdi', text: 'A famous dawn viewpoint over Dhaulagiri and Annapurna on a short trek from Pokhara.' },
  { slug: 'ghandruk', name: 'Ghandruk', kind: 'Viewpoint & Village', area: 'Pokhara & Gandaki', where: 'Kaski', text: 'A Gurung village of stone houses facing Annapurna South and Machapuchare.' },
  { slug: 'everest-base-camp', name: 'Everest Base Camp', kind: 'Viewpoint & Village', area: 'Everest & East', where: 'Khumbu', text: 'The foot of the world’s highest mountain, at the end of the classic Everest trek.' },
  { slug: 'ilam', name: 'Ilam', kind: 'Viewpoint & Village', area: 'Everest & East', where: 'Ilam', text: 'Rolling tea gardens and green hills in the far east of Nepal.' },
  { slug: 'chandragiri', name: 'Chandragiri Hills', kind: 'Viewpoint & Village', area: 'Kathmandu Valley', where: 'Kathmandu', text: 'A cable car ride from the valley floor to a hilltop temple of Bhaleshwor Mahadev, with views across the Himalaya.' },
  { slug: 'devis-fall', name: 'Devi’s Fall', kind: 'Viewpoint & Village', area: 'Pokhara & Gandaki', where: 'Pokhara', text: 'A waterfall that plunges into an underground gorge on the edge of Pokhara.' },
];

export interface Festival { slug: string; name: string; when: string; where: string; text: string }

/** Dates follow the lunar calendar and change every year; months are approximate. */
export const FESTIVALS: Festival[] = [
  { slug: 'dashain', name: 'Dashain', when: 'September – October', where: 'All of Nepal', text: 'Nepal’s biggest festival: fifteen days of family visits, blessings with tika and jamara, kites and bamboo swings.' },
  { slug: 'tihar', name: 'Tihar', when: 'October – November', where: 'All of Nepal', text: 'The festival of lights, honouring crows, dogs, cows and brothers, with oil lamps and marigold garlands.' },
  { slug: 'holi', name: 'Holi (Fagu Purnima)', when: 'February – March', where: 'Kathmandu, Terai and beyond', text: 'The festival of colours, with coloured powder and water in the streets.' },
  { slug: 'teej', name: 'Teej', when: 'August – September', where: 'All of Nepal', text: 'Women in red saris sing, dance and fast for Shiva and Parvati, with crowds at Pashupatinath.' },
  { slug: 'indra-jatra', name: 'Indra Jatra', when: 'September', where: 'Kathmandu', text: 'Masked dances and the chariot procession of the Kumari, the living goddess, through old Kathmandu.' },
  { slug: 'bisket-jatra', name: 'Bisket Jatra', when: 'April (Nepali New Year)', where: 'Bhaktapur', text: 'Huge wooden chariots pulled through Bhaktapur in a tug-of-war to mark the Nepali New Year.' },
  { slug: 'gai-jatra', name: 'Gai Jatra', when: 'August', where: 'Kathmandu Valley', text: 'A procession remembering family members who died that year, mixed with humour and satire.' },
  { slug: 'losar', name: 'Losar', when: 'January – March', where: 'Boudha, Sherpa, Tamang & Gurung areas', text: 'New Year for Tibetan Buddhist and many mountain communities, with prayers, dances and feasts.' },
  { slug: 'buddha-jayanti', name: 'Buddha Jayanti', when: 'April – May', where: 'Lumbini, Swayambhu, Boudha', text: 'The Buddha’s birthday, celebrated with butter lamps and processions at the great stupas and in Lumbini.' },
  { slug: 'chhath', name: 'Chhath', when: 'October – November', where: 'Janakpur and the Terai', text: 'Offerings to the setting and rising sun from riverbanks and ponds, especially in Mithila.' },
  { slug: 'maha-shivaratri', name: 'Maha Shivaratri', when: 'February – March', where: 'Pashupatinath', text: 'The night of Shiva, when pilgrims and sadhus from Nepal and India gather at Pashupatinath.' },
  { slug: 'rato-machhindranath', name: 'Rato Machhindranath Jatra', when: 'April – May', where: 'Patan', text: 'Patan’s long chariot festival for the god of rain, with a towering chariot pulled through the city.' },
  { slug: 'mani-rimdu', name: 'Mani Rimdu', when: 'October – November', where: 'Tengboche & Khumbu monasteries', text: 'Sherpa monastery festival of masked dances, held at Tengboche and other Khumbu monasteries.' },
  { slug: 'janai-purnima', name: 'Janai Purnima', when: 'August', where: 'Gosaikunda, Kumbheshwar (Patan)', text: 'Sacred-thread festival, with pilgrims bathing at Gosaikunda lake and Patan’s Kumbheshwar temple.' },
  { slug: 'ghode-jatra', name: 'Ghode Jatra', when: 'March – April', where: 'Kathmandu (Tundikhel)', text: 'The festival of horses, with horse races and parades in the centre of Kathmandu.' },
  { slug: 'tiji', name: 'Tiji Festival', when: 'May', where: 'Lo Manthang, Upper Mustang', text: 'Three days of masked dances in Lo Manthang celebrating the victory of good over evil.' },
  { slug: 'yomari-punhi', name: 'Yomari Punhi', when: 'December', where: 'Kathmandu Valley', text: 'A Newar harvest festival named after yomari, sweet steamed dumplings.' },
  { slug: 'maghe-sankranti', name: 'Maghe Sankranti', when: 'January', where: 'Devghat, Terai and hills', text: 'Marks the end of winter with ritual bathing, sesame sweets and Tharu and Magar new-year celebrations.' },
];

export interface HomestayVillage { slug: string; name: string; people: string; where: string; text: string }

/** Community homestay villages. Our team matches guests with a host family in each. */
export const HOMESTAY_VILLAGES: HomestayVillage[] = [
  { slug: 'sirubari', name: 'Sirubari', people: 'Gurung village', where: 'Syangja', text: 'Often described as Nepal’s first village homestay programme, on a ridge with Annapurna views.' },
  { slug: 'ghalegaun', name: 'Ghalegaun', people: 'Gurung village', where: 'Lamjung', text: 'A model community homestay with cultural dances and mountain views.' },
  { slug: 'bhujung', name: 'Bhujung', people: 'Gurung village', where: 'Lamjung', text: 'One of the largest Gurung villages, set in a steep valley of terraced fields.' },
  { slug: 'briddim', name: 'Briddim', people: 'Tamang village', where: 'Rasuwa (Langtang)', text: 'A Tamang homestay village on the Tamang Heritage Trail near Langtang.' },
  { slug: 'ghandruk-village', name: 'Ghandruk', people: 'Gurung village', where: 'Kaski', text: 'Stone houses and family lodges facing Annapurna South and Machapuchare.' },
  { slug: 'dhampus', name: 'Dhampus', people: 'Gurung village', where: 'Kaski', text: 'A short drive and walk from Pokhara, with sunrise views over the Annapurnas.' },
  { slug: 'barpak', name: 'Barpak', people: 'Gurung village', where: 'Gorkha', text: 'A large hill village rebuilt after the 2015 earthquake, with homestays and a museum.' },
  { slug: 'panauti-village', name: 'Panauti', people: 'Newar town', where: 'Kavre', text: 'Community homestays with Newar families in a medieval river town near Kathmandu.' },
  { slug: 'bandipur-village', name: 'Bandipur', people: 'Newar hill town', where: 'Tanahun', text: 'Family stays in old merchant houses on a car-free ridge-top bazaar.' },
  { slug: 'tharu-village', name: 'Tharu villages of Chitwan', people: 'Tharu communities', where: 'Chitwan', text: 'Mud-walled homes, stick dances and village walks on the edge of the national park.' },
  { slug: 'marpha', name: 'Marpha', people: 'Thakali village', where: 'Mustang', text: 'A whitewashed village of apple orchards on the Kali Gandaki, known for apple brandy.' },
  { slug: 'chitlang', name: 'Chitlang', people: 'Newar & Tamang valley', where: 'Makwanpur', text: 'A quiet valley near Kathmandu with goat-cheese farms and community homestays.' },
  { slug: 'lwang-ghalel', name: 'Lwang Ghalel', people: 'Gurung village', where: 'Kaski', text: 'A community homestay village near Pokhara on the way to Mardi Himal.' },
];

export interface CableCar { name: string; where: string; text: string; place?: string }

/** Cable cars in Nepal: an easy way for families and older pilgrims to reach hilltop temples and views. */
export const CABLE_CARS: CableCar[] = [
  { name: 'Manakamana Cable Car', where: 'Kurintar, Gorkha', text: 'Over the Trishuli river to the Manakamana temple; the classic way to reach the goddess.', place: 'manakamana' },
  { name: 'Chandragiri Cable Car', where: 'Thankot, Kathmandu', text: 'Just outside Kathmandu, up to Bhaleshwor Mahadev temple and a Himalayan viewpoint.', place: 'chandragiri' },
  { name: 'Kalinchowk Cable Car', where: 'Dolakha', text: 'Makes the high Kalinchowk Bhagwati temple reachable without the long climb.', place: 'kalinchowk' },
  { name: 'Annapurna Cable Car', where: 'Pokhara', text: 'From Phewa Lake up to Sarangkot for views of the Annapurna range.', place: 'sarangkot' },
  { name: 'Maulakalika Cable Car', where: 'Gaindakot, Nawalparasi', text: 'Up to the Maulakalika temple above the Narayani river, near Chitwan.', place: 'maulakalika' },
];
