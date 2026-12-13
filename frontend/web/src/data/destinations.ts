export type Area = 'Mountains' | 'Culture' | 'Wildlife';
export interface Destination {
  name: string;
  area: Area;
  img: string;
  alt: string;
  fact: string;
  best: string;
  q: string;
  /** Short one-line teaser used on destination cards. */
  tagline?: string;
  /** Illustrated artwork shown until a photo exists at `img` (add the file to public/img to replace it). */
  art?: 'mithila';
  /** Optional small label shown on the card instead of the area. */
  note?: string;
}

export const destinations: Destination[] = [
  { name: 'Everest', area: 'Mountains', img: '/img/ebc.jpg', alt: '5,364 m', fact: 'Base camp of the world’s highest peak, reached through Sherpa villages and Tengboche Monastery.', best: 'Mar–May, Sep–Nov', tagline: 'Sherpa villages and the foot of the highest peak', q: 'everest' },
  { name: 'Annapurna', area: 'Mountains', img: '/img/annapurna.jpg', alt: '4,130 m', fact: 'Annapurna Base Camp sits inside a ring of giant peaks, with teahouses and hot springs on the way.', best: 'Mar–May, Oct–Nov', tagline: 'A sanctuary ringed by giant peaks', q: 'annapurna' },
  { name: 'Poon Hill', area: 'Mountains', img: '/img/poonhill.jpg', alt: '3,210 m', fact: 'A short trek known for sunrise over Dhaulagiri and Annapurna.', best: 'Mar–May, Oct–Nov', tagline: 'Sunrise over Dhaulagiri and Annapurna', q: 'poon hill' },
  { name: 'Langtang', area: 'Mountains', img: '/img/langtang.jpg', alt: '3,870 m', fact: 'Kyanjin Gompa valley, the closest big trek to Kathmandu.', best: 'Mar–May, Oct–Nov', tagline: 'The big valley closest to Kathmandu', q: 'langtang' },
  { name: 'Gokyo Lakes', area: 'Mountains', img: '/img/gokyo.jpg', alt: '5,357 m', fact: 'Turquoise glacial lakes and the view from Gokyo Ri.', best: 'Mar–May, Sep–Nov', tagline: 'Turquoise lakes beneath Gokyo Ri', q: 'gokyo' },
  { name: 'Manaslu', area: 'Mountains', img: '/img/manaslu.jpg', alt: '5,106 m', fact: 'Larkya La pass on a permit-only circuit around the eighth-highest peak on Earth.', best: 'Mar–May, Sep–Nov', tagline: 'A remote circuit over the Larkya La', q: 'manaslu' },
  { name: 'Upper Mustang', area: 'Mountains', img: '/img/mustang.jpg', alt: '3,840 m', fact: 'Lo Manthang, a walled Tibetan-style town. A special permit is required.', best: 'Apr–Oct', tagline: 'The walled kingdom of Lo', q: 'mustang' },
  { name: 'Kathmandu', area: 'Culture', img: '/img/kathmandu.jpg', alt: '1,400 m', fact: 'Boudhanath, Swayambhunath, Pashupatinath and Durbar Square, all UNESCO World Heritage sites.', best: 'Oct–Nov, Mar–Apr', tagline: 'Temples, stupas and royal squares', q: 'kathmandu' },
  { name: 'Bhaktapur', area: 'Culture', img: '/img/bhaktapur.jpg', alt: '1,400 m', fact: 'A medieval Newar city of brick temples, pottery squares and Nyatapola Temple.', best: 'Oct–Apr', tagline: 'A living medieval Newar city', q: 'bhaktapur' },
  { name: 'Pokhara', area: 'Culture', img: '/img/pokhara.jpg', alt: '822 m', fact: 'Phewa Lake with the Annapurna range behind it. Base for paragliding and rafting.', best: 'Oct–Apr', tagline: 'Lakeside town beneath the Annapurnas', q: 'pokhara' },
  { name: 'Lumbini', area: 'Culture', img: '/img/lumbini.jpg', alt: '150 m', fact: 'The birthplace of the Buddha, a UNESCO site with monasteries built by many countries.', best: 'Oct–Mar', tagline: 'Birthplace of the Buddha', q: 'lumbini' },
  { name: 'Janakpur', area: 'Culture', img: '/img/janakpur.jpg', art: 'mithila', alt: '~75 m', fact: 'A Terai city of temples and ponds, home of the Janaki Mandir honouring Sita and of the hand-painted Mithila art tradition.', tagline: 'Janaki Mandir and the colours of Mithila art', best: 'Oct–Mar', q: 'janakpur' },
  { name: 'Chitwan', area: 'Wildlife', img: '/img/chitwan.jpg', alt: '150 m', fact: 'Jungle safaris for one-horned rhinos and Bengal tigers in a UNESCO-listed national park.', best: 'Oct–Mar', tagline: 'Rhinos and jungle safaris', q: 'chitwan' },
];

export const slug = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-');
