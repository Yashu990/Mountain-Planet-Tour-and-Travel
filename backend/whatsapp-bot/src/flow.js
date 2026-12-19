// The booking conversation. No WhatsApp code here: handle() takes the customer's session and text,
// changes the session, and returns the replies to send and the alerts for the team.

import { longDate, readDate } from './dates.js';
import { addTrip, support } from './support.js';

export const SERVICES = {
  nepal: 'Nepal Package',
  uttarakhand: 'Uttarakhand Package',
  hotel: 'Hotel Booking',
  cab: 'Cab Booking',
  custom: 'Custom Trip',
};
const SERVICE_KEYS = Object.keys(SERVICES);
const STYLES = { 1: 'Trekking', 2: 'Pilgrimage', 3: 'Culture', 4: null };

const STEPS = {
  nepal: ['style', 'travellers', 'dates', 'days', 'budget', 'notes'],
  uttarakhand: ['place', 'travellers', 'dates', 'days', 'budget', 'notes'],
  hotel: ['place', 'travellers', 'dates', 'days', 'budget', 'notes'],
  cab: ['pickup', 'drop', 'travellers', 'dates', 'days', 'budget', 'notes'],
  custom: ['place', 'travellers', 'dates', 'days', 'budget', 'notes'],
};

const ICONS = { nepal: '🇳🇵', uttarakhand: '🏔️', hotel: '🏨', cab: '🚕', custom: '✨' };
const NUM = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'];
const serviceMenu =
  'What travel service are you looking for?\n\n' +
  SERVICE_KEYS.map((k, i) => `${NUM[i]} ${SERVICES[k]} ${ICONS[k]}`).join('\n') +
  '\n\n_Reply with a number_';

function question(step, service) {
  switch (step) {
    case 'style': return 'What kind of trip would you like?\n\n1️⃣ Trekking 🥾\n2️⃣ Pilgrimage / Yatra 🛕\n3️⃣ Sightseeing & culture 📸\n4️⃣ Show me everything\n\n_Reply with a number_';
    case 'place':
      if (service === 'hotel') return '📍 Which city do you need the hotel in?\n_Example: Kathmandu or Pokhara_';
      if (service === 'uttarakhand') return '📍 Which places would you like to visit?\n_Example: Kedarnath, Badrinath, Nainital_';
      return '📍 Which places would you like to visit?';
    case 'pickup': return '📍 Where should the cab pick you up?';
    case 'drop': return '🏁 Where do you want to go?';
    case 'travellers': return '👥 How many people are travelling?\n\n• 2 Adults\n• 3-5 People\n• 6-10 People\n• 10+ People\n\n_Type the number of people, for example 4_';
    case 'dates': return service === 'hotel' ? '📅 What is your check-in date?\n_Example: 15 January 2027_' : '📅 When would you like to start your trip?\nPlease share your preferred departure date.\n_Example: 15 January 2027_';
    case 'days': return service === 'hotel' ? '🌙 How many nights?' : '🌙 How many days is your trip?';
    case 'budget': return '💰 What is your approximate total budget?\n_Example: ₹60,000. Type *skip* if you are not sure_';
    case 'notes': return '📝 Any special requirements?\n_Food, room type, senior citizens… or type *skip*_';
    default: return '';
  }
}

const people = (v) => (typeof v === 'number' ? String(v) : v);

/** Trip details as icon lines, used in the customer's summary and the team alerts. */
export function summary(s) {
  const a = s.answers;
  const stay = s.service === 'hotel';
  const destination = s.service === 'nepal' ? 'Nepal' : s.service === 'uttarakhand' ? `Uttarakhand${a.place ? ` (${a.place})` : ''}` : a.place;
  const rows = [
    ['🧳 Service', SERVICES[s.service]],
    ['🌍 Destination', destination],
    ['🥾 Trip type', a.style],
    ['📍 Pickup', a.pickup],
    ['🏁 Drop', a.drop],
    ['👥 Travellers', people(a.travellers)],
    [stay ? '📅 Check-in' : '📅 Travel Date', a.dates],
    ['🌙 Duration', a.days && `${a.days} ${stay ? 'Night' : 'Day'}${a.days === 1 ? '' : 's'}`],
    ['💰 Budget', a.budget],
    ['📝 Requirements', a.notes],
    ['🎒 Selected', s.selected && `${s.selected.title} (${s.selected.price ?? 'price on request'})`],
  ];
  return rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n');
}

function alertText(title, intro, status, s, request) {
  return [
    `*${title}*`,
    `Hello Admin! ${intro}`,
    `*Customer Information*\n👤 Name: ${s.name ?? '-'}\n📱 Phone: ${s.phone ?? '-'}`,
    request && `*Customer says*\n💬 ${request}`,
    s.service && `*Travel Requirements*\n${summary(s)}`,
    s.firstMessage && `*First message*\n${s.firstMessage}`,
    `*Lead Status:* ${status}\n*Lead ID:* ${s.leadId ?? '-'}`,
  ].filter(Boolean).join('\n\n');
}

export const newSession = () => ({ stage: 'new', answers: {}, options: [], page: 0 });

const isKeyword = (text) => /^(book|booking|book (a )?(trip|tour|hotel|cab)|start booking)[.! ]*$/i.test(text.trim());
// The message filled in by the WhatsApp buttons on the website and in the app ("Hello Mountain Planet Nepal, I would like…").
const isSiteMessage = (text) => /^(hello|hi|namaste),? mountain planet\b/i.test(text.trim());
// Messages from the site's buttons meant for a person (booking changes, call-backs, partners), not for the booking questions.
export const isForTeam = (text) => /ask about my booking|call me back|talk to an expert|have a question|^namaste, i am from /i.test(text.trim());

/** Does this text start the bot in "keyword" mode? */
export const isTrigger = (text) => isKeyword(text) || (isSiteMessage(text) && !isForTeam(text));

const PAGE = 5;
function optionsText(s) {
  const part = s.options.slice(s.page * PAGE, (s.page + 1) * PAGE);
  const lines = part.map((o, i) => `*${s.page * PAGE + i + 1}. ${o.title}*\n${o.icon ?? '🗓️'} ${o.info}\n💵 ${o.price ?? 'Price on request'}`);
  const more = s.options.length > (s.page + 1) * PAGE ? '\nType *more* to see more options.' : '';
  return `✨ *Here are the best options for you*\n\n${lines.join('\n\n')}\n\nReply with a number to choose.${more}\nType *0* if none of these suit you and we will plan one for you.`;
}

const confirmText = (s) => `📋 *Your trip summary*\n\n${summary(s)}\n\nIs everything correct?\n\n1️⃣ Yes, confirm ✅\n2️⃣ Start again 🔄`;

/**
 * deps.findOptions(service, answers) → [{ id, title, info, price }]
 * deps.tripInfo(service, id) → text about what the trip includes, or null
 * deps.newLeadId() → the next lead number
 * deps.whatsappNumber: the customer's own number if known, so they need not type it.
 */
export async function handle(s, raw, deps) {
  const text = String(raw ?? '').trim().slice(0, 500);
  const low = text.toLowerCase();
  const replies = [];
  const alerts = [];
  const { newLeadId } = deps;
  const done = () => ({ replies, alerts });
  const restart = () => {
    const { name, phone } = s;
    Object.assign(s, newSession(), { leadId: undefined, service: undefined, selected: undefined, firstMessage: undefined });
    if (name && phone) {
      Object.assign(s, { name, phone, leadId: newLeadId(), stage: 'service' });
      replies.push(`Let's start again, ${name}. ${serviceMenu}`);
    } else {
      Object.assign(s, { name: undefined, phone: undefined, stage: 'name' });
      replies.push('Let\'s start again. What is your name?');
    }
    return done();
  };

  if (s.stage === 'new') {
    if (text.length > 15 && !isKeyword(text)) s.firstMessage = text; // a plain "hi" is not worth repeating
    s.stage = 'name';
    replies.push('Namaste! 🙏 Welcome to *Mountain Planet* 🏔️\n\nI am your travel assistant, and I will help you plan your trip in a few quick steps.\n\n😊 May I know your name?\n\n_Type *human* to talk to our team or *menu* to start again_');
    return done();
  }
  const toTeam = () => {
    s.stage = 'human';
    s.leadId ??= newLeadId();
    replies.push('Sure. Our team has been told and will reply to you here soon.\nType *menu* if you want to use the booking assistant again.');
    alerts.push(alertText('🙋 CUSTOMER NEEDS HELP', 'A customer wants to talk to a person. Please reply to them.', 'Human Assistance', s));
    return done();
  };
  if (/^(human|agent|talk to (a )?human|help me|call me)$/.test(low)) return toTeam();
  if (/^(menu|restart|start again)$/.test(low)) return restart();
  if (s.stage === 'human') return done(); // the team is handling it
  if (['done', 'change', 'cancel'].includes(s.stage)) {
    const tell = (title, intro, status, trip, request) => alerts.push(alertText(title, intro, status, { name: s.name, phone: s.phone, ...trip }, request));
    await support(s, text, { ...deps, serviceName: (k) => SERVICES[k] }, { replies, tell, restart, toTeam });
    return done();
  }

  if (s.stage === 'name') {
    if (text.length < 2 || !/\p{L}/u.test(text)) { replies.push('Please type your name.'); return done(); }
    s.name = text.slice(0, 80);
    s.stage = 'phone';
    replies.push(`Nice to meet you, *${s.name}*! 😊\n\n📱 Please share your mobile number with country code.` + (deps.whatsappNumber ? '\n\n_Reply *1* to use this WhatsApp number_' : ''));
    return done();
  }

  if (s.stage === 'phone') {
    const digits = text.replace(/\D/g, '');
    if (low === '1' && deps.whatsappNumber) s.phone = `+${deps.whatsappNumber}`;
    else if (digits.length >= 7 && digits.length <= 15 && /^[+\d\s()-]+$/.test(text)) s.phone = text;
    else { replies.push('That does not look like a phone number. Please type it again, for example +977 98XXXXXXXX.'); return done(); }
    s.leadId ??= newLeadId();
    s.stage = 'service';
    replies.push(`Great, *${s.name}*! 😊 ${serviceMenu}`);
    alerts.push(alertText('👋 NEW CONTACT', 'Someone has started a chat with the booking assistant.', 'Chat Started', s));
    return done();
  }

  if (s.stage === 'service') {
    const key = SERVICE_KEYS[Number(low) - 1] ?? SERVICE_KEYS.find((k) => low.includes(k));
    if (!key) { replies.push(`Please reply with a number from 1 to ${SERVICE_KEYS.length}.\n\n${serviceMenu}`); return done(); }
    s.service = key;
    s.answers = {};
    s.stage = STEPS[key][0];
    replies.push(`Wonderful choice! ${ICONS[key]}\n\n${question(s.stage, key)}`);
    return done();
  }

  const steps = STEPS[s.service] ?? [];
  const at = steps.indexOf(s.stage);
  if (at >= 0) {
    const ask = (msg) => { replies.push(msg); return done(); };
    if (s.stage === 'style') {
      if (!(low in STYLES)) return ask('Please reply 1, 2, 3 or 4.');
      s.answers.style = STYLES[low] ?? 'Any';
    } else if (s.stage === 'travellers' || s.stage === 'days') {
      const n = Number(low.match(/\d+/)?.[0]);
      const max = s.stage === 'travellers' ? 60 : 90;
      if (!(n >= 1 && n <= max)) return ask(`Please type a number from 1 to ${max}.`);
      // Keep wording such as "3-5 people" or "2 adults, 1 child"; the days are needed as a number.
      s.answers[s.stage] = s.stage === 'days' || /^\d+( *(people|persons?|pax|adults?))?$/.test(low) ? n : text;
    } else if (s.stage === 'budget' || s.stage === 'notes') {
      s.answers[s.stage] = /^(skip|no|none|nothing)$/.test(low) ? undefined : text || undefined;
    } else {
      if (text.length < 2) return ask(question(s.stage, s.service));
      const date = s.stage === 'dates' && readDate(text);
      s.answers[s.stage] = date ? longDate(date) : text;
    }

    if (at + 1 < steps.length) {
      s.stage = steps[at + 1];
      return ask(question(s.stage, s.service));
    }

    alerts.push(alertText('🔔 NEW TRAVEL LEAD!', 'A new customer enquiry has arrived.', 'New Enquiry', s));
    s.options = [];
    s.page = 0;
    try { s.options = await deps.findOptions(s.service, s.answers); } catch (e) { console.error('Could not load options:', e.message); }
    if (s.options.length) {
      s.stage = 'options';
      return ask(optionsText(s));
    }
    s.stage = 'confirm';
    return ask(`Our team will prepare this for you.\n\n${confirmText(s)}`);
  }

  if (s.stage === 'options') {
    if (low === 'more') {
      if (s.options.length > (s.page + 1) * PAGE) s.page += 1;
      else s.page = 0;
      replies.push(optionsText(s));
      return done();
    }
    if (low !== '0' && !s.options[Number(low) - 1]) { replies.push('Please reply with the number of an option, *more*, or *0* for none of these.'); return done(); }
    s.selected = low === '0' ? { title: 'None of the options, please plan one' } : s.options[Number(low) - 1];
    s.stage = 'confirm';
    replies.push(confirmText(s));
    return done();
  }

  if (s.stage === 'confirm') {
    if (/^(2|no)$/.test(low)) return restart();
    if (!/^(1|yes|y|ok|confirm|yes,? confirm)$/.test(low)) { replies.push('Please reply *1* to confirm or *2* to start again.'); return done(); }
    s.stage = 'done';
    s.confirmedAt = new Date().toISOString();
    addTrip(s);
    replies.push(`🎉 Thank you, *${s.name}*! Your trip request is received.\n\n🆔 Request ID: *${s.leadId}*\n\nOur team will check availability and send you the final price and payment details here. Your booking is confirmed after payment.\n\n💁 Need anything else? Reply *0* for the help menu: status, changes, what is included, cancellation and more.`);
    alerts.push(alertText('✅ TRIP CONFIRMED BY CUSTOMER', `Please check availability and send the final price.\n\nAfter payment, send the ticket from here:\n#ticket ${s.leadId} TOTAL PAID`, 'Awaiting Price', s));
  }
  return done();
}
