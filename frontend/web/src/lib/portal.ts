/** Layout constants for the travel-portal style. */
export const wrap = 'mx-auto w-full max-w-[1220px] px-4 sm:px-6';
export const days = (n: number) => (n === 1 ? '1 day' : `${n} days`);
/** Width classes for a card inside a Rail: ~1 per phone screen, 2 on tablets, 4 on desktop. */
export const railItem = 'w-[78%] shrink-0 sm:w-[calc(50%-8px)] lg:w-[calc(25%-12px)]';

/** Photos we have for airport cities (others show a plane icon). */
export const CITY_IMG: Record<string, string> = {
  Lukla: '/img/ebc.jpg', Pokhara: '/img/pokhara.jpg', Jomsom: '/img/mustang.jpg', Bharatpur: '/img/chitwan.jpg',
  Bhairahawa: '/img/lumbini.jpg', Kathmandu: '/img/kathmandu.jpg',
};
