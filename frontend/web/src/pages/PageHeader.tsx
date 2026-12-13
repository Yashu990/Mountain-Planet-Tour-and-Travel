import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { wrap } from '../lib/portal';

/**
 * Page header for the service pages, travel-portal style: breadcrumb, bold title and a short line of text
 * on a blue band. With `bg` a photo sits behind the band (blue-tinted), and `search` places the search bar
 * inside the same band so the photo runs behind both.
 * `tone`, `img`, `imgAlt` and `media` are accepted for compatibility with older pages but not shown.
 */
export default function PageHeader({ eyebrow, title, accent, text, children, crumbs, bg, search }: { eyebrow: string; title: string; accent: string; text: string; tone?: string; img?: string; imgAlt?: string; children?: ReactNode; crumbs?: { label: string; to?: string }[]; media?: ReactNode; bg?: string; search?: ReactNode }) {
  return (
    <section className={`relative overflow-hidden text-white ${bg ? 'bg-[#0E3350]' : 'bg-gradient-to-r from-[#1A5FA8] via-[#2A7FCC] to-[#45AFE6]'}`}>
      {bg && (
        <>
          <img src={bg} alt="" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F4C8A]/90 via-[#1A5FA8]/60 to-[#2A86D6]/30" aria-hidden />
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0E3350]/60 to-transparent" aria-hidden />
        </>
      )}
      <div className={`relative ${wrap} ${search ? 'pb-4' : 'pb-5'} ${bg ? 'pt-10 sm:pt-14' : 'pt-6 sm:pt-7'}`}>
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-[13px] text-white/80">
          <Link to="/" className="hover:text-white">Home</Link>
          {(crumbs ?? [{ label: eyebrow }]).map((c) => (
            <span key={c.label} className="inline-flex items-center gap-1">
              <ChevronRight className="h-3.5 w-3.5" />
              {c.to ? <Link to={c.to} className="hover:text-white">{c.label}</Link> : <span aria-current="page" className="font-semibold text-white">{c.label}</span>}
            </span>
          ))}
        </nav>
        <h1 className={`mt-2 max-w-3xl font-bold leading-tight tracking-tight ${bg ? 'text-[28px] drop-shadow-[0_2px_10px_rgba(0,0,0,.35)] sm:text-[38px]' : 'text-[26px] sm:text-[32px]'}`}>
          {title} <span className="text-white/80">{accent}</span>
        </h1>
        <p className="mt-1.5 max-w-3xl text-[14.5px] leading-relaxed text-white/90">{text}</p>
        {children}
      </div>
      {search && <div className="relative">{search}</div>}
    </section>
  );
}
