/**
 * Company profile used by the About page and the home page trust sections.
 *
 * ONLY put verified facts here. Optional fields are hidden on the website while they are empty,
 * so nothing is shown that the company has not confirmed.
 */
export const COMPANY = {
  name: 'Mountain Planet Nepal',
  tagline: 'Heaven is a myth, Himalayas are real',
  base: 'Kathmandu, Nepal',
  /** e.g. '2012'. Shown as "Since 2012" when filled in. */
  founded: '2014',
  /** e.g. 'Nepal Tourism Board licence no. 1234'. Shown in the About page when filled in. */
  registration: '',
  /** Memberships you can prove, e.g. ['TAAN', 'NATTA']. Shown as badges when filled in. */
  memberships: [] as string[],
  /** Figures from the company's own website (mountainplanetnepal.com, About Us). */
  stats: [
    { n: '12', l: 'Years of experience' },
    { n: '20+', l: 'Professional guides' },
    { n: '350+', l: 'Tours organised' },
    { n: '300k', l: 'Happy travellers' },
  ],
};

/** What the company does, in its own words (from the existing website copy). */
export const STORY = {
  intro:
    'Mountain Planet Nepal has been a trusted travel agency in Kathmandu since 2014. We plan treks, cultural tours, wildlife safaris and pilgrimages across Nepal, Tibet and Bhutan, from a first walk up Poon Hill to the Kailash Mansarovar Yatra, with personal service, expert guides and every detail arranged for you.',
  belief: 'We believe travel is about connecting deeply with nature, culture and local communities, and we are committed to responsible and sustainable tourism.',
  mission: 'To design journeys that are safe, personal and connected to the people and cultures of Nepal.',
  vision: 'To be the one travel partner visitors trust for everything in Nepal and the Himalaya, from the first idea to the flight home.',
};
