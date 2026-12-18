/**
 * Log in / Sign up with a sliding photo panel (inspired by sliding-overlay login designs):
 * both forms sit side by side, and a blue panel with a real Himalaya photo and a wavy edge covers one of them.
 * Switching sweeps the panel across the card, stretching over it on the way, to reveal the other form.
 * /login and /register share one component so the panel animates between them.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, EyeOff, Loader2, CheckCircle2, ShieldCheck, Mail, Lock, User as UserIcon, Phone, Plane, ArrowRight } from 'lucide-react';
import { accountArea, useAuth, type User } from '../lib/auth';
import { AuthError } from '../lib/auth';

/* ------------------------------------------------------------------ shared pieces */

const input = (bad?: boolean) =>
  `h-12 w-full rounded-xl border bg-[#F3F7FB] pl-11 pr-4 text-[15px] text-ink outline-none transition placeholder:text-muted/70 focus:bg-white focus:ring-4 ${bad ? 'border-red-400 focus:ring-red-100' : 'border-transparent focus:border-[#2A86D6] focus:ring-[#2A86D6]/15'}`;
const labelCls = 'mb-1.5 block text-[13px] font-semibold text-ink-soft';

/** Only allow redirects inside this website. */
const safeNext = (n: string | null) => (n && n.startsWith('/') && !n.startsWith('//') ? n : '/account');
const firstErrors = (e: unknown): Record<string, string> => (e instanceof AuthError && /already exists/.test(e.message) ? { email: e.message } : {});
const message = (e: unknown) => (e instanceof AuthError ? e.message : 'We could not reach the server. Please check your connection and try again.');
const strong = (p: string) => p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);

function Field({ id, label, type = 'text', value, onChange, error, autoComplete, optional, icon: Icon = UserIcon }: { id: string; label: string; type?: string; value: string; onChange: (v: string) => void; error?: string; autoComplete: string; optional?: boolean; icon?: typeof Mail }) {
  return (
    <div>
      <label htmlFor={id} className={labelCls}>{label} {optional && <span className="font-normal text-muted">(optional)</span>}</label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#2A86D6]" />
        <input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} required={!optional}
          aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} className={input(!!error)} />
      </div>
      {error && <p id={`${id}-err`} className="mt-1 text-xs font-semibold text-red-700">{error}</p>}
    </div>
  );
}

function PasswordField({ id, label, value, onChange, error, autoComplete, hint }: { id: string; label: string; value: string; onChange: (v: string) => void; error?: string; autoComplete: string; hint?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className={labelCls}>{label}</label>
      <div className="relative">
        <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#2A86D6]" />
        <input id={id} type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} required
          aria-invalid={!!error} aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined} className={`${input(!!error)} !pr-12`} />
        <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'}
          className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-white hover:text-ink">
          {show ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
        </button>
      </div>
      {error ? <p id={`${id}-err`} className="mt-1 text-xs font-semibold text-red-700">{error}</p> : hint && <p id={`${id}-hint`} className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

function Submit({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <motion.button type="submit" disabled={busy} whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }}
      className="mx-auto flex h-12 w-full max-w-[240px] items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#F7941D] to-[#EE6A12] text-[15px] font-bold uppercase tracking-wider text-white shadow-[0_12px_24px_-12px_rgba(238,106,18,.8)] disabled:opacity-70">
      {busy && <Loader2 className="h-5 w-5 animate-spin" />} {children}
    </motion.button>
  );
}

const Alert = ({ children }: { children: ReactNode }) => <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">{children}</p>;

function Logo() {
  return <Link to="/" aria-label="Mountain Planet Nepal home" className="absolute left-7 top-6"><img src="/logo-full-dark.webp" alt="Mountain Planet" className="h-11 w-auto" /></Link>;
}

/* ------------------------------------------------------------------ the photo panel */

const PHOTOS = { login: '/img/hero/tengboche-valley.jpg', register: '/img/hero/poonhill-panorama.jpg', other: '/img/hero/phewa-lake.jpg' };

/** Blue-tinted Himalaya photo with drifting clouds, a little plane and swaying prayer flags. */
function PanelArt({ img }: { img: string }) {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <AnimatePresence initial={false}>
        <motion.img key={img} src={img} alt="" initial={{ opacity: 0, scale: 1.12 }} animate={{ opacity: 1, scale: 1.04 }} exit={{ opacity: 0 }}
          transition={{ duration: 1.1, ease: 'easeOut' }} className="absolute inset-0 h-full w-full object-cover" />
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-br from-[#0F4C8A]/90 via-[#1A5FA8]/75 to-[#2A86D6]/55" />
      {/* prayer flags */}
      <svg viewBox="0 0 400 60" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-14 w-full" aria-hidden="true">
        <path d="M0 6 Q200 46 400 6" stroke="#fff" strokeOpacity=".5" strokeWidth="1.2" fill="none" />
        {Array.from({ length: 14 }, (_, i) => {
          const t = (i + 0.5) / 14;
          const x = t * 400;
          const y = 6 + 160 * t * (1 - t);
          const colors = ['#2B6CB0', '#F5F5F0', '#C0392B', '#2F855A', '#E3A13A'];
          return (
            <motion.rect key={i} x={x - 8} y={y} width="16" height="18" rx="1.5" fill={colors[i % 5]} opacity=".9"
              style={{ originX: `${x}px`, originY: `${y}px` }} animate={{ rotate: [-6, 6, -6] }} transition={{ duration: 2.4 + (i % 3) * 0.4, repeat: Infinity, ease: 'easeInOut', delay: i * 0.12 }} />
          );
        })}
      </svg>
      {/* clouds */}
      {[{ top: '22%', w: 120, d: 26, delay: 0 }, { top: '58%', w: 170, d: 34, delay: -12 }, { top: '76%', w: 90, d: 22, delay: -6 }].map((c, i) => (
        <motion.div key={i} className="absolute h-8 rounded-full bg-white/25 blur-md" style={{ top: c.top, width: c.w }}
          initial={{ x: '-30%' }} animate={{ x: ['-40%', '520%'] }} transition={{ duration: c.d, repeat: Infinity, ease: 'linear', delay: c.delay }} />
      ))}
      {/* plane */}
      <motion.div className="absolute text-white/90" style={{ top: '30%' }} initial={{ x: -60, y: 0 }}
        animate={{ x: [-60, 560], y: [30, -40] }} transition={{ duration: 14, repeat: Infinity, ease: 'linear', repeatDelay: 2 }}>
        <Plane className="h-6 w-6 rotate-45" />
      </motion.div>
    </div>
  );
}

/** Wavy edge on the side of the panel that faces the form. */
function Wave({ side }: { side: 'left' | 'right' }) {
  return (
    <svg viewBox="0 0 60 600" preserveAspectRatio="none" aria-hidden="true"
      className={`absolute top-0 h-full w-14 ${side === 'left' ? '-left-[54px]' : '-right-[54px] -scale-x-100'}`}>
      <path fill="#1A5FA8" fillOpacity=".95">
        <animate attributeName="d" dur="7s" repeatCount="indefinite"
          values="M60 0 C10 80 50 160 20 240 C-5 320 45 400 18 480 C0 540 40 580 60 600 Z;
                  M60 0 C30 90 10 170 35 250 C55 330 5 410 30 490 C45 550 20 585 60 600 Z;
                  M60 0 C10 80 50 160 20 240 C-5 320 45 400 18 480 C0 540 40 580 60 600 Z" />
      </path>
    </svg>
  );
}

function PanelText({ title, text, cta, onCta }: { title: string; text: string; cta: string; onCta: () => void }) {
  return (
    <motion.div key={title} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.45, delay: 0.25 }}
      className="relative flex h-full flex-col items-center justify-center px-10 text-center text-white">
      <h2 className="text-[34px] font-bold tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,.25)]">{title}</h2>
      <p className="mt-3 max-w-[300px] text-[15px] leading-relaxed text-white/90">{text}</p>
      <button type="button" onClick={onCta} className="mt-7 inline-flex items-center gap-2 rounded-full border-2 border-white px-9 py-3 text-[14px] font-bold uppercase tracking-wider transition hover:bg-white hover:text-[#1A5FA8]">
        {cta} <ArrowRight className="h-4 w-4" />
      </button>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ the forms */

type Stop = { text: string; to?: string; link?: string };
/**
 * Where a signed-in account goes after logging in. One account = one area: admins → admin dashboard,
 * partners → partner portal, travellers → the page they came from. Asking explicitly for an area the
 * account can't use (e.g. a traveller at /admin) is refused with a message instead.
 */
function whereTo(u: User, next: string): { to: string; stop?: undefined } | { to?: undefined; stop: Stop } {
  const want = next.startsWith('/admin') ? 'admin' : next.startsWith('/partner') ? 'partner' : 'customer';
  const is = accountArea(u);
  if (want === 'admin' && is !== 'admin') return { stop: { text: 'This is not an admin account. The admin dashboard is only for the Mountain Planet team.' } };
  if (want === 'partner' && is === 'admin') return { stop: { text: 'This is an admin account. Admin accounts can’t use the Partner portal —', to: '/login?next=/admin', link: 'open the admin dashboard' } };
  if (want === 'partner' && is === 'customer' && (u.bookings ?? 0) > 0) return { stop: { text: 'This is a traveller account. To list a hotel or homestay, please create a separate partner account with your business email —', to: '/register?next=/partner', link: 'create a partner account' } };
  if (is === 'admin') return { to: want === 'admin' ? next : '/admin' };
  if (is === 'partner') return { to: want === 'partner' ? next : '/partner' };
  return { to: next };
}

function LoginForm({ next }: { next: string }) {
  const { login, logout } = useAuth();
  const [blocked, setBlocked] = useState<Stop | null>(null);
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      setBlocked(null);
      const u = await login(email, password);
      // One account = one area: each account goes to its own area; a wrong explicit area is refused.
      const go = whereTo(u, next);
      if (!go.to) {
        await logout();
        setBlocked(go.stop ?? null);
        return;
      }
      navigate(go.to, { replace: true });
    } catch (x) {
      setError(message(x));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} noValidate className="mx-auto w-full max-w-[360px] space-y-4">
      <h1 className="text-center text-[32px] font-bold tracking-tight text-[#1A5FA8]">Log in</h1>
      <p className="!mt-1 text-center text-[14px] text-muted">Welcome back to Mountain Planet Nepal</p>
      <Field id="login-email" label="Email" type="email" icon={Mail} value={email} onChange={setEmail} autoComplete="email" />
      <PasswordField id="login-password" label="Password" value={password} onChange={setPassword} autoComplete="current-password" />
      <div className="text-right"><Link to="/forgot-password" className="text-sm font-semibold text-[#1A5FA8] hover:underline">Forgot your password?</Link></div>
      {error && <Alert>{error}</Alert>}
      {blocked && <Alert>{blocked.text}{blocked.to && <> <Link to={blocked.to} className="font-bold underline" onClick={() => setBlocked(null)}>{blocked.link}</Link>.</>}</Alert>}
      <Submit busy={busy}>Log in</Submit>
    </form>
  );
}

function RegisterForm({ next }: { next: string }) {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmSent, setConfirmSent] = useState('');
  const partner = next.startsWith('/partner');
  const upd = (k: keyof typeof f) => (v: string) => { setF((x) => ({ ...x, [k]: v })); setErrors((e) => ({ ...e, [k]: '' })); };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const local: Record<string, string> = {};
    if (!f.name.trim()) local.name = 'Please enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) local.email = 'Please enter a valid email address.';
    if (!strong(f.password)) local.password = 'Use at least 8 characters, with a letter and a number.';
    if (Object.keys(local).length) { setErrors(local); return; }
    setBusy(true);
    try {
      const result = await register({ name: f.name.trim(), email: f.email.trim(), password: f.password, phone: f.phone.trim(), next });
      if (result === 'confirm') setConfirmSent(f.email.trim());
      else navigate(next, { replace: true });
    } catch (x) {
      setErrors(firstErrors(x));
      setError(message(x));
    } finally {
      setBusy(false);
    }
  };
  if (confirmSent) {
    return (
      <div role="status" className="mx-auto w-full max-w-[360px] text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-sky text-[#1A5FA8]"><Mail className="h-8 w-8" /></span>
        <h1 className="mt-5 text-[28px] font-bold tracking-tight text-[#1A5FA8]">Check your email</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">We sent a link to <b className="text-ink">{confirmSent}</b>. {partner
          ? <>Open it to confirm your email. It brings you straight back to <b className="text-ink">your partner application</b>.</>
          : <>Open it to confirm your account, then you can log in on the website and in the Mountain Planet app.</>}</p>
        <p className="mt-3 text-[13px] text-muted">Open the link only once, in this browser.</p>
        <p className="mt-4 text-xs text-muted">No email after a few minutes? Check your spam folder.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="mx-auto w-full max-w-[360px] space-y-3.5">
      <h1 className="text-center text-[32px] font-bold tracking-tight text-[#1A5FA8]">{partner ? 'Partner sign-up' : 'Create account'}</h1>
      <p className="!mt-1 text-center text-[14px] text-muted">{partner ? 'Step 1 of 6: create your login, then fill in your application' : 'Save trips and track your enquiries'}</p>
      <Field id="reg-name" label="Full name" value={f.name} onChange={upd('name')} error={errors.name} autoComplete="name" />
      <Field id="reg-email" label="Email" type="email" icon={Mail} value={f.email} onChange={upd('email')} error={errors.email} autoComplete="email" />
      <Field id="reg-phone" label="Mobile / WhatsApp" type="tel" icon={Phone} value={f.phone} onChange={upd('phone')} error={errors.phone} autoComplete="tel" optional />
      <PasswordField id="reg-password" label="Password" value={f.password} onChange={upd('password')} error={errors.password} autoComplete="new-password" hint="At least 8 characters, with a letter and a number." />
      {error && !Object.values(errors).some(Boolean) && <Alert>{error}</Alert>}
      <Submit busy={busy}>Sign up</Submit>
      <p className="flex items-start justify-center gap-2 text-center text-xs text-muted"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest" /> We only use your details to plan your trips.</p>
    </form>
  );
}

/* ------------------------------------------------------------------ log in + sign up (sliding) */

/** True on tablet/desktop widths. Only one layout is rendered, so every field id stays unique. */
function useWide() {
  const q = '(min-width: 768px)';
  const [wide, setWide] = useState(() => typeof window === 'undefined' || window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return wide;
}

function Backdrop({ children }: { children: ReactNode }) {
  return (
    <div className="relative -mb-24 overflow-hidden bg-gradient-to-br from-[#EAF4FD] via-[#F5F8FB] to-[#FFF4EA] pb-24">
      {/* soft background shapes in brand colours */}
      <div className="pointer-events-none absolute -left-32 top-10 h-[420px] w-[420px] rounded-full bg-[#2A86D6]/10 blur-2xl" aria-hidden />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-[380px] w-[380px] rounded-full bg-[#F7941D]/10 blur-2xl" aria-hidden />
      <div className="relative mx-auto w-full max-w-[1040px] px-4 pt-8 sm:px-6 md:pt-12">{children}</div>
    </div>
  );
}

export function AuthSlider() {
  const { enabled, user, loading } = useAuth();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const wide = useWide();
  const mode: 'login' | 'register' = pathname.startsWith('/register') ? 'register' : 'login';
  const next = safeNext(params.get('next'));
  const keepNext = params.get('next') ? `?next=${encodeURIComponent(next)}` : '';
  useEffect(() => { document.title = `${mode === 'login' ? 'Log in' : 'Create an account'} · Mountain Planet Nepal`; }, [mode]);

  if (!enabled) return <Disabled />;
  // signed in: go to this account's own area (a refused login stays here while LoginForm signs it out)
  const dest = !loading && user ? whereTo(user, next).to : undefined;
  if (dest) return <Navigate to={dest} replace />;

  const go = (m: 'login' | 'register') => navigate(`/${m}${keepNext}`, { replace: true });
  const onRight = mode === 'login'; // panel covers the sign-up form on the right while logging in

  return (
    <Backdrop>
      {/* desktop and tablet: both forms + sliding panel */}
      {wide ? (
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.2, 0.7, 0.2, 1] }}
        className="relative h-[660px] overflow-hidden rounded-[28px] bg-white shadow-[0_40px_80px_-35px_rgba(15,76,138,.45)] ring-1 ring-line md:block">
        <div className={`absolute inset-y-0 left-0 flex w-1/2 items-center px-10 transition-opacity duration-300 ${mode === 'login' ? 'opacity-100' : 'pointer-events-none opacity-0'}`} aria-hidden={mode !== 'login'} inert={mode !== 'login' ? true : undefined}>
          <Logo />
          <LoginForm next={next} />
        </div>
        <div className={`absolute inset-y-0 right-0 flex w-1/2 items-center px-10 transition-opacity duration-300 ${mode === 'register' ? 'opacity-100' : 'pointer-events-none opacity-0'}`} aria-hidden={mode !== 'register'} inert={mode !== 'register' ? true : undefined}>
          <RegisterForm next={next} />
        </div>

        <motion.div
          className="absolute inset-y-0 z-10"
          initial={false}
          // both edges move: the panel stretches over the whole card mid-way, then settles on the other side
          animate={onRight ? { left: ['0%', '0%', '50%'], right: ['50%', '0%', '0%'] } : { left: ['50%', '0%', '0%'], right: ['0%', '0%', '50%'] }}
          transition={{ duration: 0.9, times: [0, 0.45, 1], ease: [0.65, 0, 0.35, 1] }}
        >
          <Wave side={onRight ? 'left' : 'right'} />
          <PanelArt img={onRight ? PHOTOS.login : PHOTOS.register} />
          <AnimatePresence mode="wait">
            {onRight
              ? <PanelText key="hello" title="Hello, friend!" text="New to Mountain Planet? Create an account to save trips and follow your enquiries." cta="Sign up" onCta={() => go('register')} />
              : <PanelText key="welcome" title="Welcome back!" text="Already travelling with us? Log in to see your saved trips and enquiries." cta="Log in" onCta={() => go('login')} />}
          </AnimatePresence>
        </motion.div>
      </motion.div>
      ) : (

      /* phones: one form with a photo header */
      <div className="overflow-hidden rounded-[24px] bg-white shadow-card ring-1 ring-line">
        <div className="relative h-40">
          <PanelArt img={mode === 'login' ? PHOTOS.login : PHOTOS.register} />
          <div className="relative flex h-full flex-col items-center justify-end pb-5 text-white">
            <p className="text-[22px] font-bold">{mode === 'login' ? 'Welcome back!' : 'Hello, friend!'}</p>
          </div>
        </div>
        <div className="px-5 py-7">
          <AnimatePresence mode="wait">
            <motion.div key={mode} initial={{ opacity: 0, x: mode === 'login' ? -20 : 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
              {mode === 'login' ? <LoginForm next={next} /> : <RegisterForm next={next} />}
            </motion.div>
          </AnimatePresence>
          <p className="mt-6 text-center text-sm text-ink-soft">
            {mode === 'login' ? <>New here? <button type="button" onClick={() => go('register')} className="font-semibold text-[#1A5FA8]">Create an account</button></> : <>Already a member? <button type="button" onClick={() => go('login')} className="font-semibold text-[#1A5FA8]">Log in</button></>}
          </p>
        </div>
      </div>
      )}
    </Backdrop>
  );
}


/* ------------------------------------------------------------------ single-form pages (forgot / reset) */

function Shell({ title, sub, children, panelTitle, panelText }: { title: string; sub: string; children: ReactNode; panelTitle: string; panelText: string }) {
  const navigate = useNavigate();
  return (
    <Backdrop>
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
        className="relative grid overflow-hidden rounded-[28px] bg-white shadow-[0_40px_80px_-35px_rgba(15,76,138,.45)] ring-1 ring-line md:min-h-[560px] md:grid-cols-2">
        <section className="relative flex items-center px-6 py-10 sm:px-10 md:pt-20">
          <div className="hidden md:block"><Logo /></div>
          <div className="mx-auto w-full max-w-[360px]">
            <h1 className="text-center text-[30px] font-bold tracking-tight text-[#1A5FA8]">{title}</h1>
            <p className="mt-1 text-center text-[14px] text-muted">{sub}</p>
            <div className="mt-7">{children}</div>
          </div>
        </section>
        <div className="relative hidden md:block">
          <Wave side="left" />
          <PanelArt img={PHOTOS.other} />
          <PanelText title={panelTitle} text={panelText} cta="Log in" onCta={() => navigate('/login')} />
        </div>
      </motion.div>
    </Backdrop>
  );
}

function Disabled() {
  return (
    <Shell title="Accounts are off" sub="This version of the website runs without the booking backend." panelTitle="Plan with us" panelText="You can still plan a trip with us on WhatsApp or by email.">
      <Link to="/plan" className="mx-auto block w-fit rounded-full bg-[#1A5FA8] px-6 py-3 font-semibold text-white">Plan your trip</Link>
    </Shell>
  );
}

export function ForgotPasswordPage() {
  const { enabled, forgot } = useAuth();
  const [email, setEmail] = useState('');
  const [done, setDone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { document.title = 'Forgot password · Mountain Planet Nepal'; }, []);
  if (!enabled) return <Disabled />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError('Please enter a valid email address.'); return; }
    setBusy(true);
    try {
      await forgot(email.trim());
      setDone('If an account exists for this email, we have sent a link to reset the password.');
    } catch (x) {
      setError(message(x));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell title="Forgot password?" sub="We’ll email you a link to choose a new one." panelTitle="Remembered it?" panelText="No problem. Go back and log in to your account.">
      {done ? (
        <div role="status" className="flex items-start gap-3 rounded-xl bg-sage p-4 text-[15px] text-ink">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-forest" />
          <span>{done} The link works for one hour. Check your spam folder if you don’t see it.</span>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-5">
          <Field id="forgot-email" label="Email" type="email" icon={Mail} value={email} onChange={setEmail} error={error} autoComplete="email" />
          <Submit busy={busy}>Send link</Submit>
        </form>
      )}
      <p className="mt-6 text-center text-sm md:hidden"><Link to="/login" className="font-semibold text-[#1A5FA8] hover:underline">Back to log in</Link></p>
    </Shell>
  );
}

export function ResetPasswordPage() {
  const { enabled, user, loading, recovering, setNewPassword } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  // Supabase signs the visitor in from the emailed link; without that session the link is invalid or used
  const hasLink = recovering || !!user || /type=recovery|access_token|code=/.test(window.location.hash + window.location.search);
  void params;
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { document.title = 'Choose a new password · Mountain Planet Nepal'; }, []);
  if (!enabled) return <Disabled />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const local: Record<string, string> = {};
    if (!strong(password)) local.password = 'Use at least 8 characters, with a letter and a number.';
    if (password !== confirm) local.confirm = 'The passwords don’t match.';
    if (Object.keys(local).length) { setErrors(local); return; }
    setBusy(true);
    try {
      await setNewPassword(password);
      navigate('/account', { replace: true });
    } catch (x) {
      setErrors(firstErrors(x));
      setError(message(x));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell title="New password" sub="You’ll be logged in, and logged out on other devices." panelTitle="Almost there" panelText="Choose a strong password you don’t use anywhere else.">
      {loading && !user ? (
        <p className="text-center text-sm text-muted">Checking your link…</p>
      ) : !hasLink || (!loading && !user) ? (
        <Alert>This link is incomplete. Please use the link from your email, or <Link to="/forgot-password" className="underline">ask for a new one</Link>.</Alert>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <PasswordField id="reset-password" label="New password" value={password} onChange={(v) => { setPassword(v); setErrors({}); }} error={errors.password} autoComplete="new-password" hint="At least 8 characters, with a letter and a number." />
          <PasswordField id="reset-confirm" label="Confirm new password" value={confirm} onChange={(v) => { setConfirm(v); setErrors({}); }} error={errors.confirm} autoComplete="new-password" />
          {error && <Alert>{error} {/expired|invalid/i.test(error) && <Link to="/forgot-password" className="underline">Get a new link</Link>}</Alert>}
          <Submit busy={busy}>Save password</Submit>
        </form>
      )}
    </Shell>
  );
}
