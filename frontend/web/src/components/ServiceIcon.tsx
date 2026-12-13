import type { ComponentType } from 'react';
import { ICON_TONES, type IconTone } from '../lib/iconTones';

type LucideLike = ComponentType<{ className?: string; strokeWidth?: number; fill?: string; fillOpacity?: number; style?: React.CSSProperties }>;

/**
 * A duotone icon in a softly tinted rounded tile, in the service's own colour.
 * Active: the tile fills with the colour gradient and the icon turns white.
 * Put `group` on the parent link to get the hover lift.
 */
export default function ServiceIcon({ icon: I, tone, size = 30, active = false, className = '' }: { icon: LucideLike; tone: IconTone; size?: number; active?: boolean; className?: string }) {
  const [light, deep] = ICON_TONES[tone];
  const icon = Math.round(size * 0.56);
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-[30%] transition duration-300 group-hover:-translate-y-0.5 group-hover:scale-105 ${className}`}
      style={{
        width: size,
        height: size,
        background: active ? `linear-gradient(135deg, ${light}, ${deep})` : `linear-gradient(135deg, ${light}33, ${light}14)`,
        boxShadow: active ? `0 6px 14px -6px ${deep}` : `inset 0 0 0 1px ${light}40`,
        color: active ? '#fff' : deep,
      }}
    >
      <I strokeWidth={2} fill="currentColor" fillOpacity={active ? 0.25 : 0.18} style={{ width: icon, height: icon }} />
    </span>
  );
}
