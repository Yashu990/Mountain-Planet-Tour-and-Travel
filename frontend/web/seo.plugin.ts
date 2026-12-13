/**
 * Build-time SEO files: sitemap.xml (every public page, including each tour, yatra, guide and destination)
 * and robots.txt (keeps account, admin and API pages out of search results).
 *
 * The site address comes from SITE_URL, or on Vercel from VERCEL_PROJECT_PRODUCTION_URL automatically.
 */
import type { Plugin } from 'vite';
import { tours, guides } from './src/data/tours';
import { destinations, slug } from './src/data/destinations';
import { YATRA_PACKAGES } from './src/data/yatra';
import { STAY_CATEGORIES } from './src/data/services';

const STATIC = [
  '/', '/flights', '/stays', '/homestays', '/explore', '/car-rentals', '/activities', '/destinations', '/heritage', '/festivals',
  '/yatra', '/nepal-travel-for-indians', '/stories', '/about', '/contact', '/faq', '/plan', '/photo-credits',
];

export function seoFiles(): Plugin {
  return {
    name: 'mountain-planet-seo',
    apply: 'build',
    generateBundle() {
      const raw = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '');
      const site = raw.replace(/\/$/, '');
      const paths = [
        ...STATIC,
        ...tours.map((t) => `/tour/${t.slug}`),
        ...guides.map((g) => `/guide/${g.slug}`),
        ...destinations.map((d) => `/destinations/${slug(d.name)}`),
        ...YATRA_PACKAGES.map((p) => `/yatra/${p.slug}`),
        ...STAY_CATEGORIES.filter((c) => c.id !== 'homestays').map((c) => `/stays/${c.id}`),
      ];
      const today = new Date().toISOString().slice(0, 10);
      const robots = ['User-agent: *', 'Disallow: /account', 'Disallow: /login', 'Disallow: /register', 'Disallow: /forgot-password', 'Disallow: /reset-password', 'Disallow: /admin', 'Disallow: /api/', 'Disallow: /saved'];
      if (site) {
        const urls = [...new Set(paths)].map((p) => `  <url><loc>${site}${p}</loc><lastmod>${today}</lastmod></url>`).join('\n');
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n` });
        robots.push('', `Sitemap: ${site}/sitemap.xml`);
      } else {
        this.warn('SITE_URL is not set, so sitemap.xml was skipped (on Vercel it is detected automatically).');
      }
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots.join('\n') + '\n' });
    },
  };
}
