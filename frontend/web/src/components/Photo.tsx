import { Landmark } from 'lucide-react';
import { PHOTO_CREDITS } from '../data/photoCredits';

/**
 * A real, freely licensed photo with its required credit (photographer + licence). The full linked
 * credits, with each Wikimedia Commons source, are on /photo-credits. When no photo exists yet for
 * `slug`, a calm placeholder is shown.
 */
export default function Photo({ slug, alt, className = '', fallback }: { slug: string; alt: string; className?: string; fallback?: string }) {
  const c = PHOTO_CREDITS[slug];
  if (!c && !fallback) {
    return (
      <div className={`grid place-items-center bg-gradient-to-br from-[#E6F2FD] to-[#CFE6FA] text-[#1A5FA8] ${className}`} role="img" aria-label={alt}>
        <Landmark className="h-10 w-10 opacity-60" />
      </div>
    );
  }
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <img src={c?.img ?? fallback} alt={alt} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
      {c && (
        <span
          title={`Photo: ${c.artist || 'Wikimedia Commons'} · ${c.license} · full credits on the Photo credits page`}
          className="pointer-events-auto absolute bottom-1 right-1 max-w-[92%] truncate rounded bg-black/55 px-1.5 py-0.5 text-[9.5px] leading-tight text-white/90"
        >
          📷 {c.artist || 'Wikimedia Commons'} · {c.license}
        </span>
      )}
    </div>
  );
}
