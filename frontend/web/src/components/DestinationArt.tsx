import { useState } from 'react';
import type { Destination } from '../data/destinations';

/**
 * Picture for a destination. Uses the photo at `d.img`; for destinations that don't have a
 * photo yet (Janakpur) it shows an illustration instead. Add a photo with the same
 * file name to public/img and it is used automatically.
 */
export function DestImage({ d, className = '', alt = '', eager = false }: { d: Destination; className?: string; alt?: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  const showArt = d.art && failed;
  return (
    <>
      {d.art && <ArtFor kind={d.art} className={`${className} ${showArt ? '' : 'invisible'}`} />}
      {!showArt && (
        <img
          src={d.img}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailed(true)}
          className={className}
        />
      )}
    </>
  );
}

export function ArtFor({ className = '' }: { kind: 'mithila'; className?: string }) {
  return <MithilaArt className={className} />;
}

/** Mithila-style artwork: double-line borders, a sun, a pair of fish and a lotus, in brand colours. */
export function MithilaArt({ className = '' }: { className?: string }) {
  const rays = Array.from({ length: 16 }, (_, i) => i * 22.5);
  const hatch = Array.from({ length: 28 }, (_, i) => i * 16 - 40);
  return (
    <svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" className={className} role="img" aria-label="Mithila-style illustration with a sun, two fish and a lotus">
      <rect width="400" height="500" fill="#F6FAFC" />
      <g stroke="#9CC3DD" strokeWidth="1" opacity=".35">
        {hatch.map((x) => <line key={x} x1={x} y1="0" x2={x + 120} y2="500" />)}
      </g>
      {/* double border */}
      <rect x="18" y="18" width="364" height="464" fill="none" stroke="#39845B" strokeWidth="3" />
      <rect x="28" y="28" width="344" height="444" fill="none" stroke="#B8553A" strokeWidth="1.5" />
      <g fill="#39845B">
        {Array.from({ length: 22 }, (_, i) => <path key={i} d={`M${36 + i * 15.5} 28 l7 10 l7 -10z`} />)}
        {Array.from({ length: 22 }, (_, i) => <path key={i} d={`M${36 + i * 15.5} 472 l7 -10 l7 10z`} />)}
      </g>
      {/* sun */}
      <g transform="translate(200 150)">
        {rays.map((a) => <path key={a} d="M-9 -58 L0 -86 L9 -58Z" fill={a % 45 === 0 ? '#E8A93A' : '#B8553A'} transform={`rotate(${a})`} />)}
        <circle r="56" fill="#FFFFFF" stroke="#E8A93A" strokeWidth="4" />
        <circle r="44" fill="none" stroke="#39845B" strokeWidth="2" strokeDasharray="4 5" />
        <circle r="30" fill="#B8553A" />
        <circle r="22" fill="none" stroke="#E6D5B1" strokeWidth="2" />
        {Array.from({ length: 8 }, (_, i) => <ellipse key={i} rx="4" ry="11" cy="-13" fill="#FFFFFF" transform={`rotate(${i * 45})`} />)}
        <circle r="6" fill="#E8A93A" />
      </g>
      {/* fish pair */}
      {[-1, 1].map((dir) => (
        <g key={dir} transform={`translate(${200 + dir * 78} 318) scale(${dir} 1)`}>
          <path d="M-62 0 Q-20 -40 34 0 Q-20 40 -62 0Z" fill="#B8553A" stroke="#243746" strokeWidth="2.5" />
          <path d="M30 0 L62 -26 L56 0 L62 26Z" fill="#39845B" stroke="#243746" strokeWidth="2.5" />
          <g stroke="#FFFFFF" strokeWidth="2" fill="none">
            <path d="M-30 -14 Q-24 0 -30 14" />
            <path d="M-16 -18 Q-10 0 -16 18" />
            <path d="M-2 -18 Q4 0 -2 18" />
          </g>
          <circle cx="-44" cy="-4" r="5" fill="#FFFFFF" />
          <circle cx="-44" cy="-4" r="2" fill="#243746" />
        </g>
      ))}
      {/* lotus */}
      <g transform="translate(200 410)" fill="#BFDDCB" stroke="#39845B" strokeWidth="2">
        <path d="M0 -40 Q16 -12 0 6 Q-16 -12 0 -40Z" />
        <path d="M-6 4 Q-40 -14 -46 -30 Q-18 -26 -6 4Z" />
        <path d="M6 4 Q40 -14 46 -30 Q18 -26 6 4Z" />
        <path d="M-60 8 H60" stroke="#B8553A" strokeWidth="3" />
      </g>
    </svg>
  );
}
