// Reads published tours and hotels from the website's database, using the public key (read only).
import { readFileSync } from 'node:fs';

function config() {
  let url = process.env.SUPABASE_URL;
  let key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    const env = readFileSync(new URL('../../../frontend/web/.env.production', import.meta.url), 'utf8');
    const get = (n) => env.match(new RegExp(`^${n}=(.*)$`, 'm'))?.[1].trim().replace(/^["']|["']$/g, '');
    url ||= get('VITE_SUPABASE_URL');
    key ||= get('VITE_SUPABASE_ANON_KEY');
  }
  return { url, key };
}

export async function rows(path) {
  const { url, key } = config();
  const res = await fetch(`${url}/rest/v1/${path}`, { headers: { apikey: key }, signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`database answered ${res.status}`);
  return res.json();
}

const list = (title, items) => (items?.length ? `*${title}*\n${items.map((x) => `• ${x}`).join('\n')}` : null);

/** What a tour or hotel includes, as listed on the website. Null when nothing is listed. */
export async function tripInfo(service, id) {
  const slug = encodeURIComponent(id);
  if (service === 'nepal') {
    const [t] = await rows(`tours?select=highlights,includes,itinerary&slug=eq.${slug}&published=eq.true`);
    if (!t) return null;
    return [
      list('Highlights', t.highlights),
      list('Included', t.includes) ?? '_Our team will share the full list of what is included with your price._',
      t.itinerary?.length ? `*Day by day*\n${t.itinerary.map((d) => `🗓️ ${d.day}: ${d.title}`).join('\n')}` : null,
    ].filter(Boolean).join('\n\n');
  }
  if (service === 'hotel') {
    const [h] = await rows(`stays?select=amenities,breakfast_included,check_in_time,check_out_time&slug=eq.${slug}&published=eq.true`);
    if (!h) return null;
    return [
      list('Facilities', h.amenities),
      h.breakfast_included ? '🍳 Breakfast included' : null,
      h.check_in_time ? `🕐 Check-in from ${h.check_in_time}` : null,
      h.check_out_time ? `🕚 Check-out by ${h.check_out_time}` : null,
    ].filter(Boolean).join('\n\n') || null;
  }
  return null;
}

export async function findOptions(service, a) {
  if (service === 'nepal') {
    const tours = await rows('tours?select=slug,title,region,category,days,price_usd,season&published=eq.true&order=sort_order');
    return tours
      .filter((t) => a.style === 'Any' || t.category === a.style)
      .sort((x, y) => Math.abs(x.days - a.days) - Math.abs(y.days - a.days))
      .map((t) => ({ id: t.slug, title: t.title, info: `${t.days} days · ${t.region}`, price: t.price_usd > 0 ? `from USD ${t.price_usd} per person` : null }));
  }
  if (service === 'hotel') {
    const stays = await rows('stays?select=slug,name,city,price_usd_night,price_from_npr&published=eq.true&is_sample=eq.false&order=sort_order');
    const want = a.place.toLowerCase();
    return stays
      .filter((h) => h.city && (want.includes(h.city.toLowerCase()) || h.city.toLowerCase().includes(want)))
      .map((h) => ({
        id: h.slug, title: h.name, icon: '📍', info: h.city,
        price: h.price_from_npr > 0 ? `from NPR ${h.price_from_npr} per night` : h.price_usd_night > 0 ? `from USD ${h.price_usd_night} per night` : null,
      }));
  }
  return []; // cab, Uttarakhand and custom trips are quoted by the team
}
