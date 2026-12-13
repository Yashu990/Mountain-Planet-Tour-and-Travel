import { NavLink } from 'react-router-dom';
import { House, Luggage, Plane, Heart, Phone } from 'lucide-react';
import type { ComponentType } from 'react';
import { useStore } from '../lib/store';
import ServiceIcon from './ServiceIcon';
import type { IconTone } from '../lib/iconTones';

const items: { label: string; to: string; icon: ComponentType<{ className?: string }>; tone: IconTone; end?: boolean }[] = [
  { label: 'Home', to: '/', icon: House, tone: 'home', end: true },
  { label: 'Holidays', to: '/explore', icon: Luggage, tone: 'holidays' },
  { label: 'Flights', to: '/flights', icon: Plane, tone: 'flights' },
  { label: 'Saved', to: '/saved', icon: Heart, tone: 'saved' },
  { label: 'Contact', to: '/contact', icon: Phone, tone: 'contact' },
];

/** App-style bottom tab bar for phones and tablets (hidden on desktop, where the header has the tabs). */
export default function MobileTabBar() {
  const { saved } = useStore();
  return (
    <nav aria-label="Quick navigation" className="fixed inset-x-0 bottom-0 z-[55] border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-16px_rgba(38,55,70,.35)] backdrop-blur lg:hidden">
      <ul className="mx-auto grid h-[66px] max-w-xl grid-cols-5">
        {items.map(({ label, to, icon: I, tone, end }) => (
          <li key={to}>
            <NavLink to={to} end={end} className={({ isActive }) => `group relative flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${isActive ? 'text-accent-deep' : 'text-muted hover:text-ink'}`}>
              {({ isActive }) => (
                <>
                  <span className="relative">
                    <ServiceIcon icon={I} tone={tone} size={32} active={isActive} />
                    {to === '/saved' && saved.length > 0 && <span className="absolute -right-2 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-forest px-1 text-[9.5px] font-bold text-white">{saved.length}</span>}
                  </span>
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
