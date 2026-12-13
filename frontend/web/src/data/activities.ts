import type { Category } from './tours';

/** Activity types shown on the home page and the Activities page, with a representative photo. */
export const ACTIVITY_TYPES: { cat: Category; title: string; text: string; img: string }[] = [
  { cat: 'Trekking', title: 'Trekking', text: 'Everest Base Camp, the Annapurna Circuit, Poon Hill, Mardi Himal and Langtang–Gosainkunda.', img: '/img/ebc.jpg' },
  { cat: 'Culture', title: 'Tours & sightseeing', text: 'Kathmandu, Nagarkot, Pokhara, Chitwan, Lumbini, Mustang and Bhutan.', img: '/img/bhaktapur.jpg' },
  { cat: 'Pilgrimage', title: 'Pilgrimage', text: 'Kailash Mansarovar Yatra and the sacred temple of Muktinath.', img: '/img/mp/lhasa.jpg' },
];
