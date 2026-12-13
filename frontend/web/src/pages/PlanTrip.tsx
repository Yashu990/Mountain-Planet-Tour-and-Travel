import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, SendHorizontal, X } from 'lucide-react';
import { tours } from '../data/tours';
import { YATRA_PACKAGES } from '../data/yatra';
import { PHOTO_CREDITS } from '../data/photoCredits';
import { waLink } from '../data/services';
import { sendEnquiryQuietly } from '../lib/backend';
import { WhatsAppIcon } from '../components/BookingWidget';

/**
 * Full-screen guided trip planner: one question at a time, tap an answer, and at the end the
 * traveller gets matching packages while the team gets the enquiry (Supabase + WhatsApp).
 */

type Kind = 'trek' | 'tour' | 'muktinath' | 'kailash' | 'pilgrim';
/** `about` / `aboutSlugs` come from the button that opened the chat (e.g. a tour's "Enquire now"). */
type Answers = { about?: string; aboutSlugs?: string[]; source?: string; visited?: string; kind?: string; group?: string; when?: string; days?: string; notes?: string; name?: string; email?: string; phone?: string };
type Step =
  | { key: 'visited' | 'kind' | 'group' | 'when' | 'days'; type: 'choice'; ask: (a: Answers) => string; options: { value: string; label: string }[] }
  | { key: 'notes' | 'name' | 'email' | 'phone'; type: 'text'; ask: (a: Answers) => string; placeholder: string; input: 'text' | 'email' | 'tel' | 'long'; optional?: boolean };

const KINDS: { value: Kind; label: string }[] = [
  { value: 'trek', label: 'Trekking in Nepal' },
  { value: 'tour', label: 'Tours in Nepal' },
  { value: 'muktinath', label: 'Muktinath Yatra' },
  { value: 'kailash', label: 'Kailash Mansarovar' },
  { value: 'pilgrim', label: 'Pilgrimage tours' },
];

const STEPS: Step[] = [
  { key: 'visited', type: 'choice', ask: (a) => (a.about ? `Namaste! Happy to help with: ${a.about}. First, have you been to Nepal before?` : 'Namaste! Great to see you are thinking about Nepal. Have you been to Nepal before?'), options: [
    { value: 'Yes, been before', label: 'Yes, I have been to Nepal' },
    { value: 'First time', label: 'No, it will be my first time' },
  ] },
  { key: 'kind', type: 'choice', ask: (a) => (a.visited === 'First time' ? 'Wonderful, you are going to love it! What kind of trip are you looking for?' : 'Welcome back! What kind of trip are you looking for this time?'), options: KINDS },
  { key: 'group', type: 'choice', ask: () => 'How many people are travelling?', options: [
    { value: 'Just me', label: 'Just me' },
    { value: 'Couple', label: 'Couple' },
    { value: 'Small group (3 to 4)', label: 'Small group (3 to 4)' },
    { value: 'Big group (5 or more)', label: 'Big group (5 or more)' },
  ] },
  { key: 'when', type: 'choice', ask: () => 'When are you planning to travel?', options: [
    { value: 'Within a month', label: 'Within a month' },
    { value: 'In 1 to 3 months', label: 'In 1 to 3 months' },
    { value: 'In 3 to 6 months', label: 'In 3 to 6 months' },
    { value: 'Later / not sure yet', label: 'Later / not sure yet' },
  ] },
  { key: 'days', type: 'choice', ask: () => 'How many days do you have in Nepal?', options: [
    { value: 'Up to 5 days', label: 'Up to 5 days' },
    { value: '6 to 10 days', label: '6 to 10 days' },
    { value: '11 to 15 days', label: '11 to 15 days' },
    { value: '16 days or more', label: '16 days or more' },
  ] },
  { key: 'notes', type: 'text', input: 'long', optional: true, placeholder: 'e.g. We want to see Pokhara and Chitwan, 3-star hotels, one of us is vegetarian…', ask: () => 'Anything else you would like to tell us about your trip? Places you want to see, hotels, budget, special needs… Write it in your own words, or tap Skip.' },
  { key: 'name', type: 'text', input: 'text', placeholder: 'Type your name here…', ask: () => 'Lovely. What is your name? (So we know what to call you!)' },
  { key: 'email', type: 'text', input: 'email', placeholder: 'you@example.com', ask: (a) => `Thanks ${firstName(a.name)}! What is your email? We will send your free trip plan there.` },
  { key: 'phone', type: 'text', input: 'tel', placeholder: '+91 98xxxxxxxx', optional: true, ask: () => 'Last one: your WhatsApp number? It is the quickest way for our team to reach you.' },
];

/** Typed answers to "what kind of trip" are matched to the nearest trip type by keyword. */
function kindOf(v?: string): Kind {
  const t = (v ?? '').toLowerCase();
  if (KINDS.some((k) => k.value === t)) return t as Kind;
  if (/kailash|mansarovar/.test(t)) return 'kailash';
  if (/muktinath/.test(t)) return 'muktinath';
  if (/yatra|pilgrim|temple|darshan|pashupati|janak|lumbini|religio|spiritual/.test(t)) return 'pilgrim';
  if (/trek|hike|hiking|base camp|ebc|abc|circuit|climb|peak/.test(t)) return 'trek';
  return 'tour';
}

const firstName = (n?: string) => (n ?? '').trim().split(/\s+/)[0] || 'there';
const label = (s: Step, a: Answers) => {
  const v = a[s.key];
  if (s.type === 'choice') return s.options.find((o) => o.value === v)?.label ?? String(v ?? '');
  return v || 'Skipped';
};
const clock = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function check(s: Step, v: string): string | null {
  if (s.type === 'choice') return v.trim() ? null : 'Type your answer, or tap one of the options above.';
  if (s.optional && !v.trim()) return null;
  if (s.key === 'name' && v.trim().length < 2) return 'Please type your name.';
  if (s.key === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())) return 'That email does not look right. Please check it.';
  if (s.key === 'phone' && v.trim() && v.replace(/\D/g, '').length < 7) return 'Please type a full phone number, or tap Skip.';
  return null;
}

/** Packages that fit the answers, best match first. */
type Pick = { slug: string; title: string; to: string; days: number; price?: number; img: string };
const DAY_RANGE: Record<string, [number, number]> = { 'Up to 5 days': [1, 5], '6 to 10 days': [6, 10], '11 to 15 days': [11, 15], '16 days or more': [16, 99] };
function matches(a: Answers): Pick[] {
  const typedDays = Number((a.days ?? '').match(/\d+/)?.[0]);
  const [lo, hi] = DAY_RANGE[a.days ?? ''] ?? (typedDays ? [Math.max(1, typedDays - 2), typedDays + 2] : [1, 99]);
  const kind = kindOf(a.kind);
  const gap = (d: number) => (d < lo ? lo - d : d > hi ? d - hi : 0);
  let list: Pick[];
  if (kind === 'trek' || kind === 'tour') {
    const cats = kind === 'trek' ? ['Trekking', 'Peak Climbing'] : ['Culture', 'Pilgrimage', 'Wildlife', 'Adventure', 'Heli Tours'];
    list = tours.filter((t) => cats.includes(t.category)).map((t) => ({ slug: t.slug, title: t.title, to: `/tour/${t.slug}`, days: t.days, price: t.price, img: t.img }));
  } else {
    const ok = (p: (typeof YATRA_PACKAGES)[number]) =>
      kind === 'kailash' ? p.group === 'kailash' : kind === 'muktinath' ? p.slug.includes('muktinath') : p.group === 'special' && !p.slug.includes('muktinath');
    list = YATRA_PACKAGES.filter(ok).map((p) => ({ slug: p.slug, title: p.title, to: `/yatra/${p.slug}`, days: p.days, price: p.price, img: PHOTO_CREDITS[p.photo]?.img ?? '/img/kathmandu.jpg' }));
  }
  return list.map((p, i) => ({ p, s: gap(p.days) * 10 + i })).sort((x, y) => x.s - y.s).slice(0, 3).map((x) => x.p);
}

/** Read ?tour=slug1,slug2 and ?msg=… sent by "Enquire now" style buttons elsewhere on the site. */
function fromLink(params: URLSearchParams): Answers {
  const slugs = (params.get('tour') ?? '').split(',').filter(Boolean);
  const titles = slugs.map((s) => tours.find((t) => t.slug === s)?.title ?? YATRA_PACKAGES.find((p) => p.slug === s)?.title).filter((t): t is string => !!t);
  const msg = (params.get('msg') ?? '').replace(/\s+/g, ' ').trim().slice(0, 300);
  const about = titles.length ? titles.join(', ') : msg;
  // ?src=stall marks enquiries that came from the QR code at an event stall.
  const src = (params.get('src') ?? '').toLowerCase();
  const source = src === 'stall' ? 'Event stall (QR code)' : src ? src.replace(/[^a-z0-9 -]/g, '').slice(0, 40) : undefined;
  return {
    ...(source ? { source } : {}),
    ...(about ? { about, aboutSlugs: slugs.filter((s) => tours.some((t) => t.slug === s) || YATRA_PACKAGES.some((p) => p.slug === s)) } : {}),
  };
}

function Logo() {
  return <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-white shadow ring-2 ring-white/70"><img src="/logo-mark.webp" alt="" className="h-7 w-7 object-contain" /></span>;
}

function Bot({ children, time }: { children: React.ReactNode; time: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex items-start gap-3">
      <div className="flex w-12 shrink-0 flex-col items-center gap-1 pt-1"><Logo /><span className="text-[11px] text-white/85 [text-shadow:0_1px_2px_rgba(0,0,0,.6)]">{time}</span></div>
      <div className="max-w-[min(560px,85%)] rounded-2xl rounded-tl-md bg-white px-4 py-3 text-[15px] leading-relaxed text-ink shadow-lg">{children}</div>
    </motion.div>
  );
}

function Me({ text, time }: { text: string; time: string }) {
  return (
    <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} className="flex items-center justify-end gap-3">
      <div className="max-w-[75%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-[#2A86D6] px-4 py-2.5 text-[15px] font-medium text-white shadow-lg [overflow-wrap:anywhere]">{text}</div>
      <span className="w-10 text-[11px] text-white/85 [text-shadow:0_1px_2px_rgba(0,0,0,.6)]">{time}</span>
    </motion.div>
  );
}

function Typing() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex w-12 justify-center"><Logo /></div>
      <div className="flex gap-1.5 rounded-2xl rounded-tl-md bg-white px-4 py-4 shadow-lg">
        {[0, 1, 2].map((i) => <motion.span key={i} className="h-2 w-2 rounded-full bg-[#2A86D6]" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />)}
      </div>
    </div>
  );
}

export default function PlanTrip() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [a, setA] = useState<Answers>(() => fromLink(params));
  const [times, setTimes] = useState<{ bot: string; me?: string }[]>(() => [{ bot: clock() }]);
  const [step, setStep] = useState(0);
  const [typing, setTyping] = useState(true);
  const [text, setText] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const done = step >= STEPS.length;
  const cur = STEPS[step];
  const picks = useMemo(() => (done ? matches(a) : []), [done, a]);

  useEffect(() => {
    document.title = 'Plan my Nepal trip · Mountain Planet Nepal';
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  // Short "typing…" pause before each question, like a real chat.
  useEffect(() => {
    const t = window.setTimeout(() => setTyping(false), 650);
    return () => window.clearTimeout(t);
  }, [step]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    if (!typing && cur?.type === 'text') (cur.input === 'long' ? areaRef : inputRef).current?.focus();
  }, [step, typing, cur]);

  function answer(value: string) {
    if (!cur) return;
    const next = { ...a, [cur.key]: value } as Answers;
    setA(next);
    setTimes((t) => {
      const copy = t.slice(0, step + 1);
      copy[step] = { ...copy[step], me: clock() };
      copy.push({ bot: clock() });
      return copy;
    });
    setText('');
    setErr(null);
    setTyping(true);
    setStep(step + 1);
    if (step + 1 >= STEPS.length) send(next);
  }

  function back() {
    if (step === 0) return;
    const prev = STEPS[step - 1];
    setA((x) => { const c = { ...x }; delete c[prev.key]; return c; });
    setTimes((t) => t.slice(0, step).map((r, i) => (i === step - 1 ? { bot: r.bot } : r)));
    setText(prev.type === 'text' || !prev.options.some((o) => o.value === a[prev.key]) ? a[prev.key] ?? '' : '');
    setErr(null);
    setTyping(false);
    setStep(step - 1);
  }

  function submitText(e: FormEvent) {
    e.preventDefault();
    if (!cur) return;
    const problem = check(cur, text);
    if (problem) { setErr(problem); return; }
    answer(text.trim());
  }

  function summary(x: Answers) {
    return [
      ...(x.about ? [`Asked about: ${x.about}`] : []),
      ...(x.source ? [`Came from: ${x.source}`] : []),
      `Trip: ${KINDS.find((k) => k.value === x.kind)?.label ?? x.kind ?? '-'}`,
      `Been to Nepal before: ${x.visited ?? '-'}`,
      `Group: ${x.group ?? '-'}`,
      `When: ${x.when ?? '-'}`,
      `Days: ${x.days ?? '-'}`,
      `WhatsApp: ${x.phone || 'not given'}`,
    ];
  }

  function send(x: Answers) {
    sendEnquiryQuietly({
      name: x.name ?? '',
      email: x.email ?? '',
      phone: x.phone || undefined,
      startDate: x.when,
      travellers: x.group,
      tours: [...new Set([...(x.aboutSlugs ?? []), ...matches(x).map((p) => p.slug)])],
      message: ['Sent from the "Plan my trip" chat.', ...summary(x), ...(x.notes ? ['', x.notes] : [])].join('\n'),
    });
  }

  const waText = `Namaste Mountain Planet, I am ${a.name ?? ''}. I used the Plan my trip chat:\n${summary(a).join('\n')}${a.notes ? `\nMy notes: ${a.notes}` : ''}\nEmail: ${a.email ?? ''}`;

  return (
    <div className="fixed inset-0 z-[90] flex flex-col overflow-hidden bg-[#0f2236] text-white">
      <img src="/img/hero/poonhill-panorama.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/10 to-black/45" />

      {/* top bar */}
      <header className="relative z-10 flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-3">
          <img src="/logo-mark.webp" alt="Mountain Planet" className="h-11 w-11 rounded-full bg-white object-contain p-1 shadow" />
          <span className="leading-tight [text-shadow:0_1px_3px_rgba(0,0,0,.6)]">
            <b className="block text-lg sm:text-xl">Plan my Nepal trip</b>
            <span className="text-sm text-white/90">Free plan from our Kathmandu team</span>
          </span>
        </Link>
        <button onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'))} className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold backdrop-blur transition hover:bg-white/25">
          <X className="h-4 w-4" /> Exit
        </button>
      </header>

      {/* chat */}
      <div className="relative z-10 flex-1 overflow-y-auto px-3 pb-6 sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-col gap-5 pt-4">
          {STEPS.slice(0, step).map((s, i) => (
            <div key={s.key} className="flex flex-col gap-5">
              <Bot time={times[i]?.bot ?? ''}>{s.ask(a)}</Bot>
              <Me text={label(s, a)} time={times[i]?.me ?? ''} />
            </div>
          ))}

          {typing ? <Typing /> : cur ? (
            <div className="flex flex-col gap-3">
              {cur.type === 'choice' ? (
                <>
                  <Bot time={times[step]?.bot ?? ''}>{cur.ask(a)}</Bot>
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="sm:pl-[60px]">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-[.14em] text-white/90 [text-shadow:0_1px_2px_rgba(0,0,0,.6)]">Choose an option</p>
                    <div className="flex flex-wrap gap-2.5">
                      {cur.options.map((o) => (
                        <button key={o.value} onClick={() => answer(o.value)} className="min-w-[140px] flex-1 rounded-xl bg-[#2A86D6] px-4 py-3.5 text-[15px] font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-[#1A5FA8] sm:flex-none">
                          {o.label}
                        </button>
                      ))}
                    </div>
                    <form onSubmit={submitText} noValidate className="mt-3 max-w-[520px]">
                      <div className={`flex items-center rounded-xl border-2 bg-white pr-2 text-ink shadow-lg ${err ? 'border-red-400' : 'border-white'}`}>
                        <input
                          value={text}
                          onChange={(e) => { setText(e.target.value); setErr(null); }}
                          placeholder="Or type your own answer…"
                          aria-label={`Type your own answer: ${cur.ask(a)}`}
                          className="min-w-0 flex-1 bg-transparent px-4 py-3 text-[15px] outline-none placeholder:text-muted"
                        />
                        <button type="submit" aria-label="Send" className="grid h-10 w-10 place-items-center rounded-lg text-[#2A86D6] transition hover:bg-[#EAF3FC]"><SendHorizontal className="h-5 w-5" /></button>
                      </div>
                      {err && <p className="mt-2 rounded-lg bg-white/90 px-3 py-1.5 text-sm font-medium text-red-600">{err}</p>}
                    </form>
                  </motion.div>
                </>
              ) : (
                <motion.form initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} onSubmit={submitText} noValidate className="flex items-start gap-3">
                  <div className="flex w-12 shrink-0 flex-col items-center gap-1 pt-1"><Logo /><span className="text-[11px] text-white/85">{times[step]?.bot}</span></div>
                  <div className="w-full max-w-[600px] rounded-2xl rounded-tl-md bg-white p-4 text-ink shadow-lg">
                    <p className="text-[15px] leading-relaxed">{cur.ask(a)}</p>
                    <div className={`mt-3 flex rounded-xl border-2 bg-white pr-2 transition ${cur.input === 'long' ? 'items-end pb-1.5' : 'items-center'} ${err ? 'border-red-400' : 'border-[#2A86D6]'}`}>
                      {cur.input === 'long' ? (
                        <textarea
                          ref={areaRef}
                          value={text}
                          onChange={(e) => { setText(e.target.value); setErr(null); }}
                          rows={4}
                          maxLength={1500}
                          placeholder={cur.placeholder}
                          aria-label={cur.ask(a)}
                          className="min-w-0 flex-1 resize-none bg-transparent px-4 py-3 text-[15px] leading-relaxed outline-none"
                        />
                      ) : (
                      <input
                        ref={inputRef}
                        value={text}
                        onChange={(e) => { setText(e.target.value); setErr(null); }}
                        type={cur.input}
                        inputMode={cur.input === 'tel' ? 'tel' : cur.input === 'email' ? 'email' : 'text'}
                        autoComplete={cur.key === 'name' ? 'name' : cur.key === 'email' ? 'email' : 'tel'}
                        placeholder={cur.placeholder}
                        aria-label={cur.ask(a)}
                        className="min-w-0 flex-1 bg-transparent px-4 py-3 text-[15px] outline-none"
                      />
                      )}
                      <button type="submit" aria-label="Send" className="grid h-10 w-10 place-items-center rounded-lg text-[#2A86D6] transition hover:bg-[#EAF3FC]"><SendHorizontal className="h-5 w-5" /></button>
                    </div>
                    {err && <p className="mt-2 text-sm font-medium text-red-600">{err}</p>}
                    {cur.optional && <button type="button" onClick={() => answer('')} className="mt-2 text-sm font-semibold text-[#1A5FA8] hover:underline">Skip this</button>}
                  </div>
                </motion.form>
              )}
            </div>
          ) : (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4">
              <Bot time={times[step]?.bot ?? ''}>
                <span className="mb-1 flex items-center gap-2 font-bold text-[#1A8A4A]"><Check className="h-5 w-5" /> Thank you, {firstName(a.name)}!</span>
                Our Kathmandu team will email your free trip plan and price to <b>{a.email}</b>, usually within a few hours. Here are trips that fit what you told us:
              </Bot>
              <div className="grid gap-3 sm:grid-cols-3 sm:pl-[60px]">
                {picks.map((p) => (
                  <Link key={p.slug} to={p.to} className="group overflow-hidden rounded-2xl bg-white text-ink shadow-lg transition hover:-translate-y-1">
                    <img src={p.img} alt="" className="h-28 w-full object-cover" loading="lazy" />
                    <div className="p-3">
                      <b className="line-clamp-2 text-sm leading-snug">{p.title}</b>
                      <p className="mt-1 text-xs text-muted">{p.days} {p.days === 1 ? 'day' : 'days'}{p.price ? ` · from US$${p.price.toLocaleString()}` : ''}</p>
                      <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#1A5FA8]">View trip <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" /></span>
                    </div>
                  </Link>
                ))}
              </div>
              <div className="flex flex-wrap gap-3 sm:pl-[60px]">
                <a href={waLink(waText)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#1DA851] px-5 py-3 font-semibold text-white shadow-lg hover:brightness-110"><WhatsAppIcon className="h-5 w-5" /> Chat with us on WhatsApp</a>
                <Link to="/explore" className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 font-semibold text-[#1A5FA8] shadow-lg hover:bg-[#EAF3FC]">See all trips <ArrowRight className="h-4 w-4" /></Link>
              </div>
            </motion.div>
          )}

          {step > 0 && !typing && !done && (
            <button onClick={back} className="flex w-fit items-center gap-1 text-xs font-bold uppercase tracking-[.12em] text-white/90 hover:text-white sm:ml-[60px] [text-shadow:0_1px_2px_rgba(0,0,0,.6)]">
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
          )}
          <div ref={endRef} />
        </div>
      </div>

      {/* bottom links */}
      <nav className="relative z-10 mx-3 mb-3 flex items-center justify-center gap-5 rounded-2xl bg-black/35 px-4 py-2.5 text-sm text-white/90 backdrop-blur sm:mx-6">
        <Link to="/explore?cat=Trekking" className="hover:text-white">Treks</Link>
        <Link to="/explore" className="hover:text-white">Tours</Link>
        <Link to="/yatra/muktinath-yatra" className="hover:text-white">Muktinath</Link>
        <Link to="/yatra" className="hover:text-white">Kailash</Link>
      </nav>
    </div>
  );
}
