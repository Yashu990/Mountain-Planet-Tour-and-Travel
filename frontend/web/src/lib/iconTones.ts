/**
 * One colour per service, used for icon tiles across the site so each service is recognisable at a glance.
 * [light, deep]: light tints the tile, deep colours the icon (and both form the gradient when active).
 */
export const ICON_TONES = {
  flights: ['#38BDF8', '#0369A1'],
  hotels: ['#A78BFA', '#6D28D9'],
  homestays: ['#34D399', '#047857'],
  holidays: ['#FB923C', '#C2410C'],
  cars: ['#FB7185', '#BE123C'],
  activities: ['#2DD4BF', '#0F766E'],
  destinations: ['#F472B6', '#BE185D'],
  heritage: ['#FBBF24', '#B45309'],
  kailash: ['#67E8F9', '#0E7490'],
  plan: ['#818CF8', '#4338CA'],
  guides: ['#60A5FA', '#1D4ED8'],
  stories: ['#E879F9', '#A21CAF'],
  india: ['#FDBA74', '#C2410C'],
  deals: ['#F87171', '#B91C1C'],
  permits: ['#94A3B8', '#334155'],
  calendar: ['#FACC15', '#A16207'],
  altitude: ['#7DD3FC', '#0369A1'],
  saved: ['#FDA4AF', '#E11D48'],
  faq: ['#A5B4FC', '#4338CA'],
  home: ['#60A5FA', '#1A5FA8'],
  contact: ['#4ADE80', '#15803D'],
} as const;

export type IconTone = keyof typeof ICON_TONES;
