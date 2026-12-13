import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { h2 } from '../lib/uiTokens';


/** Fades + lifts children into view once, when scrolled to. Respects reduced-motion via MotionConfig. */
export function Reveal({ children, delay = 0, className = '', y = 22, as = 'div' }: { children: ReactNode; delay?: number; className?: string; y?: number; as?: 'div' | 'li' | 'article' | 'section' }) {
  const M = motion[as];
  return (
    <M
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, delay, ease: [0.2, 0.7, 0.2, 1] }}
    >
      {children}
    </M>
  );
}

/** Section heading: eyebrow, title with an italic accent, optional text and link. */
export function SectionHead({ eyebrow, title, accent, text, link, center = false, tone = '', id }: { eyebrow: string; title: string; accent?: string; text?: string; link?: { to: string; label: string }; center?: boolean; tone?: string; id?: string }) {
  return (
    <Reveal className={`flex flex-col gap-5 ${center ? 'items-center text-center' : 'justify-between md:flex-row md:items-end'}`}>
      <div className={`max-w-2xl ${center ? 'mx-auto' : ''}`}>
        <p className={`text-[12px] font-bold uppercase tracking-[0.14em] text-forest-deep ${tone} ${center ? 'text-center' : ''}`}>{eyebrow}</p>
        <h2 id={id} className={`mt-1.5 ${h2}`}>
          {title} {accent && <em className="text-accent-deep">{accent}</em>}
        </h2>
        {text && <p className="mt-2 text-[15px] leading-relaxed text-muted">{text}</p>}
      </div>
      {link && (
        <Link to={link.to} className="group inline-flex shrink-0 items-center gap-1 self-start text-sm font-semibold text-accent-deep transition hover:text-accent md:self-auto">
          {link.label} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </Link>
      )}
    </Reveal>
  );
}

/** Small round icon badge. */
export function IconBadge({ children, className = 'bg-sage text-forest-deep' }: { children: ReactNode; className?: string }) {
  return <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${className}`}>{children}</span>;
}

/** Full-page loading state used while a page's code downloads. */
export function PageLoader() {
  return (
    <div className="grid min-h-[60vh] place-items-center" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-4">
        <svg viewBox="0 0 64 40" className="h-10 w-16 text-forest" aria-hidden="true">
          <path d="M2 38 L22 10 L32 22 L42 6 L62 38Z" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeDasharray="160" strokeDashoffset="160">
            <animate attributeName="stroke-dashoffset" values="160;0;0;160" dur="2.2s" repeatCount="indefinite" />
          </path>
        </svg>
        <span className="text-sm font-medium text-muted">Loading your journey…</span>
      </div>
    </div>
  );
}
