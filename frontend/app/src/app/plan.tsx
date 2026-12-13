// Plan a trip — the same guided chat as the website (/plan-trip): one question at a time, tap an
// answer or type your own, then the team gets the enquiry (submit-enquiry → saved + emailed) and the
// traveller sees trips that fit. Opened with ?tour=slug1,slug2, ?msg=… or ?src=stall like the website.
import { track } from '@/lib/monitoring';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radius } from '@/theme';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { useContent } from '@/lib/content';
import { useCurrency } from '@/lib/currency';
import { brand, img } from '@/lib/images';
import { tours, CONTACT } from '@/data/tours';
import { ArrowLeftIcon, ArrowRightIcon, CheckCircleIcon, EnvelopeSimpleIcon, PaperPlaneRightIcon, WhatsappLogoIcon, XIcon } from '@/components/icons';

/** The team's WhatsApp, as on the website. */
const WHATSAPP_NUMBER = '9779717538293';

type Kind = 'trek' | 'tour' | 'muktinath' | 'kailash' | 'pilgrim';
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

/** Trips that fit the answers, best match first (the app's tours; Yatra trips are the pilgrimage tours). */
const DAY_RANGE: Record<string, [number, number]> = { 'Up to 5 days': [1, 5], '6 to 10 days': [6, 10], '11 to 15 days': [11, 15], '16 days or more': [16, 99] };
function matches(a: Answers) {
  const typedDays = Number((a.days ?? '').match(/\d+/)?.[0]);
  const [lo, hi] = DAY_RANGE[a.days ?? ''] ?? (typedDays ? [Math.max(1, typedDays - 2), typedDays + 2] : [1, 99]);
  const kind = kindOf(a.kind);
  const gap = (d: number) => (d < lo ? lo - d : d > hi ? d - hi : 0);
  const pilgrimage = tours.filter((t) => t.category === 'Pilgrimage');
  let list =
    kind === 'trek' ? tours.filter((t) => ['Trekking', 'Peak Climbing'].includes(t.category))
    : kind === 'tour' ? tours.filter((t) => ['Culture', 'Pilgrimage', 'Wildlife', 'Adventure', 'Heli Tours'].includes(t.category))
    : kind === 'kailash' ? tours.filter((t) => t.slug.includes('kailash'))
    : kind === 'muktinath' ? tours.filter((t) => t.slug.includes('muktinath'))
    : pilgrimage.filter((t) => !t.slug.includes('kailash'));
  if (!list.length) list = pilgrimage.length ? pilgrimage : tours;
  return list.map((t, i) => ({ t, s: gap(t.days) * 10 + i })).sort((x, y) => x.s - y.s).slice(0, 3).map((x) => x.t);
}

/** ?tour=slug1,slug2, ?msg=… and ?src=stall, as sent by "Enquire now" style buttons. */
function fromLink(p: { tour?: string; msg?: string; src?: string }): Answers {
  const slugs = (p.tour ?? '').split(',').filter(Boolean);
  const titles = slugs.map((s) => tours.find((t) => t.slug === s)?.title).filter((t): t is string => !!t);
  const msg = (p.msg ?? '').replace(/\s+/g, ' ').trim().slice(0, 300);
  const about = titles.length ? titles.join(', ') : msg;
  const src = (p.src ?? '').toLowerCase();
  const source = src === 'stall' ? 'Event stall (QR code)' : src ? src.replace(/[^a-z0-9 -]/g, '').slice(0, 40) : undefined;
  return {
    ...(source ? { source } : {}),
    ...(about ? { about, aboutSlugs: slugs.filter((s) => tours.some((t) => t.slug === s)) } : {}),
  };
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

function Logo() {
  return (
    <View style={styles.logo}>
      <Image source={brand.mark} style={{ width: 26, height: 26 }} contentFit="contain" />
    </View>
  );
}

function Bot({ children, time }: { children: React.ReactNode; time?: string }) {
  return (
    <View style={styles.botRow}>
      <View style={styles.botSide}>
        <Logo />
        {time ? <Text style={styles.time}>{time}</Text> : null}
      </View>
      <View style={styles.botBubble}>{typeof children === 'string' ? <Text style={styles.botText}>{children}</Text> : children}</View>
    </View>
  );
}

function Me({ text, time }: { text: string; time?: string }) {
  return (
    <View style={styles.meRow}>
      <View style={styles.meBubble}><Text style={styles.meText}>{text}</Text></View>
      <Text style={[styles.time, { width: 44 }]}>{time}</Text>
    </View>
  );
}

function Typing() {
  const [dots] = useState(() => [0, 1, 2].map(() => new Animated.Value(0.3)));
  useEffect(() => {
    const loops = dots.map((d, i) =>
      Animated.loop(Animated.sequence([Animated.delay(i * 150), Animated.timing(d, { toValue: 1, duration: 300, useNativeDriver: true }), Animated.timing(d, { toValue: 0.3, duration: 450, useNativeDriver: true })])),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [dots]);
  return (
    <View style={styles.botRow}>
      <View style={styles.botSide}><Logo /></View>
      <View style={[styles.botBubble, { flexDirection: 'row', gap: 6, paddingVertical: 16 }]} accessibilityLabel="Typing">
        {dots.map((d, i) => <Animated.View key={i} style={[styles.dot, { opacity: d }]} />)}
      </View>
    </View>
  );
}

export default function Plan() {
  useContent();
  const params = useLocalSearchParams<{ tour?: string; msg?: string; src?: string }>();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { price } = useCurrency();
  const [a, setA] = useState<Answers>(() => fromLink(params));
  const [times, setTimes] = useState<{ bot: string; me?: string }[]>(() => [{ bot: clock() }]);
  const [step, setStep] = useState(0);
  const [typing, setTyping] = useState(true);
  const [text, setText] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [sent, setSent] = useState<'sending' | 'ok' | 'failed' | null>(null);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const done = step >= STEPS.length;
  const cur = STEPS[step];
  const picks = useMemo(() => (done ? matches(a) : []), [done, a]);

  // Short "typing…" pause before each question, like a real chat.
  useEffect(() => {
    const t = setTimeout(() => setTyping(false), 650);
    return () => clearTimeout(t);
  }, [step]);

  // Signed in: offer the account's name / email as the typed answer.
  useEffect(() => {
    if (typing || !cur || !user) return;
    const suggest = cur.key === 'name' ? String(user.user_metadata?.full_name ?? '') : cur.key === 'email' ? user.email ?? '' : '';
    // eslint-disable-next-line react-hooks/set-state-in-effect -- prefill the answer box once per question
    if (suggest) setText((t) => t || suggest);
  }, [typing, cur, user]);

  const send = async (x: Answers) => {
    setSent('sending');
    if (!supabase) return setSent('failed');
    const { error } = await supabase.functions.invoke('submit-enquiry', {
      body: {
        name: x.name ?? '',
        email: x.email ?? '',
        phone: x.phone || undefined,
        startDate: x.when,
        travellers: x.group,
        tours: [...new Set([...(x.aboutSlugs ?? []), ...matches(x).map((t) => t.slug)])],
        message: ['Sent from the "Plan my trip" chat in the app.', ...summary(x), ...(x.notes ? ['', x.notes] : [])].join('\n'),
      },
    });
    if (!error) track('trip_request', { tours: (x.aboutSlugs ?? []).length, chat: true });
    setSent(error ? 'failed' : 'ok');
  };

  const answer = (value: string) => {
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
    if (step + 1 >= STEPS.length) void send(next);
  };

  const back = () => {
    if (step === 0) return;
    const prev = STEPS[step - 1];
    setA((x) => {
      const c = { ...x };
      delete c[prev.key];
      return c;
    });
    setTimes((t) => t.slice(0, step).map((r, i) => (i === step - 1 ? { bot: r.bot } : r)));
    setText(prev.type === 'text' || !prev.options.some((o) => o.value === a[prev.key]) ? a[prev.key] ?? '' : '');
    setErr(null);
    setTyping(false);
    setStep(step - 1);
  };

  const submitText = () => {
    if (!cur) return;
    const problem = check(cur, text);
    if (problem) return setErr(problem);
    answer(text.trim());
  };

  const exit = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const waText = `Namaste Mountain Planet, I am ${a.name ?? ''}. I used the Plan my trip chat:\n${summary(a).join('\n')}${a.notes ? `\nMy notes: ${a.notes}` : ''}\nEmail: ${a.email ?? ''}`;
  const openWhatsApp = () => Linking.openURL(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waText)}`).catch(() => {});
  const openEmail = () => Linking.openURL(`mailto:${CONTACT.email}?subject=${encodeURIComponent('Plan my trip: ' + (a.name ?? ''))}&body=${encodeURIComponent(waText)}`).catch(() => {});

  return (
    <View style={{ flex: 1, backgroundColor: '#0f2236' }}>
      <StatusBar style="light" />
      <Image source={img('/img/poonhill.jpg')} style={StyleSheet.absoluteFill} contentFit="cover" />
      <LinearGradient colors={['rgba(0,0,0,0.55)', 'rgba(0,0,0,0.12)', 'rgba(0,0,0,0.5)']} style={StyleSheet.absoluteFill} />

      {/* top bar */}
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <View style={styles.logoBig}><Image source={brand.mark} style={{ width: 34, height: 34 }} contentFit="contain" /></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Plan my Nepal trip</Text>
          <Text style={styles.subtitle}>Free plan from our Kathmandu team</Text>
        </View>
        <Pressable onPress={exit} style={styles.exit} accessibilityRole="button" accessibilityLabel="Exit">
          <XIcon size={16} color="#fff" weight="bold" />
          <Text style={styles.exitText}>Exit</Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scroll} contentContainerStyle={styles.chat} keyboardShouldPersistTaps="handled" onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
          {STEPS.slice(0, step).map((s, i) => (
            <View key={s.key} style={{ gap: 16 }}>
              <Bot time={times[i]?.bot}>{s.ask(a)}</Bot>
              <Me text={label(s, a)} time={times[i]?.me} />
            </View>
          ))}

          {typing ? (
            <Typing />
          ) : cur ? (
            cur.type === 'choice' ? (
              <View style={{ gap: 12 }}>
                <Bot time={times[step]?.bot}>{cur.ask(a)}</Bot>
                <View style={styles.indent}>
                  <Text style={styles.choose}>CHOOSE AN OPTION</Text>
                  <View style={styles.options}>
                    {cur.options.map((o) => (
                      <Pressable key={o.value} onPress={() => answer(o.value)} style={({ pressed }) => [styles.option, pressed && { opacity: 0.85 }]} accessibilityRole="button">
                        <Text style={styles.optionText}>{o.label}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <View style={[styles.inputBox, { marginTop: 12, borderColor: err ? '#f87171' : '#fff' }]}>
                    <TextInput value={text} onChangeText={(v) => { setText(v); setErr(null); }} onSubmitEditing={submitText} placeholder="Or type your own answer…" placeholderTextColor={colors.onSurfaceVariant} style={styles.input} returnKeyType="send" accessibilityLabel={`Type your own answer: ${cur.ask(a)}`} />
                    <Pressable onPress={submitText} hitSlop={8} style={styles.sendBtn} accessibilityRole="button" accessibilityLabel="Send">
                      <PaperPlaneRightIcon size={20} color={colors.primary} weight="fill" />
                    </Pressable>
                  </View>
                  {err ? <Text style={styles.errOnPhoto}>{err}</Text> : null}
                </View>
              </View>
            ) : (
              <View style={styles.botRow}>
                <View style={styles.botSide}>
                  <Logo />
                  <Text style={styles.time}>{times[step]?.bot}</Text>
                </View>
                <View style={[styles.botBubble, { flex: 1, maxWidth: undefined }]}>
                  <Text style={styles.botText}>{cur.ask(a)}</Text>
                  <View style={[styles.inputBox, { marginTop: 12, borderColor: err ? '#f87171' : colors.primary, alignItems: cur.input === 'long' ? 'flex-end' : 'center' }]}>
                    <TextInput
                      value={text}
                      onChangeText={(v) => { setText(v); setErr(null); }}
                      onSubmitEditing={cur.input === 'long' ? undefined : submitText}
                      placeholder={cur.placeholder}
                      placeholderTextColor={colors.onSurfaceVariant}
                      style={[styles.input, cur.input === 'long' && { minHeight: 96, textAlignVertical: 'top' }]}
                      multiline={cur.input === 'long'}
                      maxLength={cur.input === 'long' ? 1500 : 200}
                      keyboardType={cur.input === 'email' ? 'email-address' : cur.input === 'tel' ? 'phone-pad' : 'default'}
                      autoCapitalize={cur.input === 'email' ? 'none' : cur.key === 'name' ? 'words' : 'sentences'}
                      autoComplete={cur.key === 'name' ? 'name' : cur.key === 'email' ? 'email' : cur.key === 'phone' ? 'tel' : 'off'}
                      autoFocus
                      returnKeyType={cur.input === 'long' ? 'default' : 'send'}
                      accessibilityLabel={cur.ask(a)}
                    />
                    <Pressable onPress={submitText} hitSlop={8} style={styles.sendBtn} accessibilityRole="button" accessibilityLabel="Send">
                      <PaperPlaneRightIcon size={20} color={colors.primary} weight="fill" />
                    </Pressable>
                  </View>
                  {err ? <Text style={styles.err}>{err}</Text> : null}
                  {cur.optional ? (
                    <Pressable onPress={() => answer('')} hitSlop={8} style={{ marginTop: 10, alignSelf: 'flex-start' }} accessibilityRole="button">
                      <Text style={styles.skip}>Skip this</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            )
          ) : (
            <View style={{ gap: 14 }}>
              <Bot time={times[step]?.bot}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <CheckCircleIcon size={20} color="#1A8A4A" weight="fill" />
                  <Text style={[styles.botText, { fontFamily: fonts.sansBold, color: '#1A8A4A' }]}>Thank you, {firstName(a.name)}!</Text>
                </View>
                {sent === 'failed' ? (
                  <Text style={styles.botText}>
                    We could not send your request automatically. Please tap <Text style={{ fontFamily: fonts.sansBold }}>WhatsApp</Text> or <Text style={{ fontFamily: fonts.sansBold }}>Email</Text> below — everything you told us is already filled in. Here are trips that fit:
                  </Text>
                ) : (
                  <Text style={styles.botText}>
                    Our Kathmandu team will email your free trip plan and price to <Text style={{ fontFamily: fonts.sansBold }}>{a.email}</Text>, usually within a few hours. Here are trips that fit what you told us:
                  </Text>
                )}
              </Bot>
              <View style={[styles.indent, { gap: 10 }]}>
                {picks.map((t) => (
                  <Pressable key={t.slug} onPress={() => router.push(`/tour/${t.slug}`)} style={styles.pick} accessibilityRole="button" accessibilityLabel={t.title}>
                    <Image source={img(t.img)} style={styles.pickImg} contentFit="cover" />
                    <View style={{ flex: 1, padding: 12, gap: 3 }}>
                      <Text style={styles.pickTitle} numberOfLines={2}>{t.title}</Text>
                      <Text style={styles.pickSub}>{t.days} {t.days === 1 ? 'day' : 'days'}{t.price > 0 ? ` · from ${price(t.price)}` : ''}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                        <Text style={styles.pickLink}>View trip</Text>
                        <ArrowRightIcon size={13} color={colors.primary} weight="bold" />
                      </View>
                    </View>
                  </Pressable>
                ))}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
                  <Pressable onPress={openWhatsApp} style={[styles.cta, { backgroundColor: '#1DA851' }]} accessibilityRole="button">
                    <WhatsappLogoIcon size={20} color="#fff" weight="fill" />
                    <Text style={styles.ctaText}>Chat on WhatsApp</Text>
                  </Pressable>
                  {sent === 'failed' ? (
                    <Pressable onPress={openEmail} style={[styles.cta, { backgroundColor: '#fff' }]} accessibilityRole="button">
                      <EnvelopeSimpleIcon size={20} color={colors.primary} weight="bold" />
                      <Text style={[styles.ctaText, { color: colors.primary }]}>Email us</Text>
                    </Pressable>
                  ) : null}
                  <Pressable onPress={() => router.navigate('/explore')} style={[styles.cta, { backgroundColor: '#fff' }]} accessibilityRole="button">
                    <Text style={[styles.ctaText, { color: colors.primary }]}>See all trips</Text>
                    <ArrowRightIcon size={16} color={colors.primary} weight="bold" />
                  </Pressable>
                </View>
              </View>
            </View>
          )}

          {step > 0 && !typing && !done ? (
            <Pressable onPress={back} hitSlop={8} style={[styles.indent, { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }]} accessibilityRole="button" accessibilityLabel="Back">
              <ArrowLeftIcon size={14} color="#fff" weight="bold" />
              <Text style={styles.backText}>BACK</Text>
            </Pressable>
          ) : null}
        </ScrollView>

        {/* bottom links */}
        <View style={[styles.links, { marginBottom: insets.bottom + 10 }]}>
          <Pressable onPress={() => router.navigate({ pathname: '/explore', params: { cat: 'Trekking' } })} hitSlop={6}><Text style={styles.link}>Treks</Text></Pressable>
          <Pressable onPress={() => router.navigate('/explore')} hitSlop={6}><Text style={styles.link}>Tours</Text></Pressable>
          <Pressable onPress={() => router.push('/tour/muktinath-temple-trek')} hitSlop={6}><Text style={styles.link}>Muktinath</Text></Pressable>
          <Pressable onPress={() => router.push('/tour/kailash-mansarovar-via-lhasa')} hitSlop={6}><Text style={styles.link}>Kailash</Text></Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const shadowText = { textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 };
const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 10 },
  logoBig: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.sansBold, fontSize: 18, color: '#fff', ...shadowText },
  subtitle: { fontFamily: fonts.sans, fontSize: 13, color: 'rgba(255,255,255,0.9)', ...shadowText },
  exit: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: radius.full, paddingHorizontal: 14, paddingVertical: 8 },
  exitText: { fontFamily: fonts.sansBold, fontSize: 13.5, color: '#fff' },
  chat: { paddingHorizontal: 12, paddingTop: 12, paddingBottom: 24, gap: 18 },
  botRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  botSide: { width: 44, alignItems: 'center', gap: 4, paddingTop: 2 },
  logo: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.7)' },
  time: { fontFamily: fonts.sans, fontSize: 11, color: 'rgba(255,255,255,0.88)', ...shadowText },
  botBubble: { maxWidth: '82%', backgroundColor: '#fff', borderRadius: radius.xl, borderTopLeftRadius: 4, paddingHorizontal: 14, paddingVertical: 12, boxShadow: '0 6px 18px rgba(0,0,0,0.18)' },
  botText: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 22, color: colors.onSurface },
  meRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 },
  meBubble: { maxWidth: '75%', backgroundColor: colors.primary, borderRadius: radius.xl, borderBottomRightRadius: 4, paddingHorizontal: 14, paddingVertical: 10, boxShadow: '0 6px 18px rgba(0,0,0,0.18)' },
  meText: { fontFamily: fonts.sansMedium, fontSize: 15, lineHeight: 21, color: '#fff' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  indent: { marginLeft: 54 },
  choose: { fontFamily: fonts.sansBold, fontSize: 11, letterSpacing: 1.5, color: 'rgba(255,255,255,0.92)', marginBottom: 8, ...shadowText },
  options: { gap: 10 },
  option: { backgroundColor: colors.primary, borderRadius: radius.lg, paddingHorizontal: 16, paddingVertical: 14, boxShadow: '0 6px 16px rgba(0,0,0,0.2)' },
  optionText: { fontFamily: fonts.sansBold, fontSize: 15, color: '#fff' },
  inputBox: { flexDirection: 'row', backgroundColor: '#fff', borderWidth: 2, borderRadius: radius.lg, paddingRight: 6 },
  input: { flex: 1, minWidth: 0, fontFamily: fonts.sans, fontSize: 15, color: colors.onSurface, paddingHorizontal: 14, paddingVertical: 12 },
  sendBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  err: { fontFamily: fonts.sansMedium, fontSize: 13.5, color: '#dc2626', marginTop: 8 },
  errOnPhoto: { fontFamily: fonts.sansMedium, fontSize: 13.5, color: '#dc2626', marginTop: 8, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: radius.md, paddingHorizontal: 10, paddingVertical: 6, alignSelf: 'flex-start' },
  skip: { fontFamily: fonts.sansBold, fontSize: 14, color: colors.primary },
  pick: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: radius.xl, overflow: 'hidden', boxShadow: '0 6px 18px rgba(0,0,0,0.18)' },
  pickImg: { width: 104, height: 104 },
  pickTitle: { fontFamily: fonts.sansBold, fontSize: 14.5, lineHeight: 19, color: colors.onSurface },
  pickSub: { fontFamily: fonts.sans, fontSize: 12.5, color: colors.onSurfaceVariant },
  pickLink: { fontFamily: fonts.sansBold, fontSize: 12.5, color: colors.primary },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: radius.full, paddingHorizontal: 18, paddingVertical: 12, boxShadow: '0 6px 16px rgba(0,0,0,0.2)' },
  ctaText: { fontFamily: fonts.sansBold, fontSize: 14.5, color: '#fff' },
  backText: { fontFamily: fonts.sansBold, fontSize: 12, letterSpacing: 1.4, color: '#fff', ...shadowText },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 22, marginHorizontal: 12, backgroundColor: 'rgba(0,0,0,0.38)', borderRadius: radius.xl, paddingVertical: 11 },
  link: { fontFamily: fonts.sansMedium, fontSize: 14, color: 'rgba(255,255,255,0.92)' },
});
