// The booking conversation. No WhatsApp code here: handle() takes the customer's session and text,
// changes the session, and returns the replies to send and the alerts for the team.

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

const serviceMenu =
  'Which service do you need? Reply with a number:\n\n' +
  SERVICE_KEYS.map((k, i) => `*${i + 1}.* ${SERVICES[k]}`).join('\n');

function question(step, service) {
  switch (step) {
    case 'style': return 'What kind of trip would you like?\n\n*1.* Trekking\n*2.* Pilgrimage / Yatra\n*3.* Sightseeing & culture\n*4.* Show me everything';
    case 'place':
      if (service === 'hotel') return 'Which city do you need the hotel in? (for example Kathmandu or Pokhara)';
      if (service === 'uttarakhand') return 'Which places in Uttarakhand would you like to visit? (for example Kedarnath, Badrinath, Nainital)';
      return 'Which places would you like to visit?';
    case 'pickup': return 'Where should the cab pick you up?';
    case 'drop': return 'Where do you want to go?';
    case 'travellers': return 'How many travellers? (for example 2)';
    case 'dates': return service === 'hotel' ? 'What is your check-in date? (for example 15 January)' : 'What is your travel date? (for example 15 January)';
    case 'days': return service === 'hotel' ? 'How many nights?' : 'How many days?';
    case 'budget': return 'What is your approximate total budget? Include the currency, or type *skip*.';
    case 'notes': return 'Any special requirements? (food, room type, senior citizens…) Or type *skip*.';
    default: return '';
  }
}

const LABELS = { style: 'Type', place: 'Destination', pickup: 'Pickup', drop: 'Drop', travellers: 'Travellers', dates: 'Date', days: 'Days', budget: 'Budget', notes: 'Requirements' };

export function summary(s) {
  const rows = [`Service: ${SERVICES[s.service] ?? '-'}`];
  for (const step of STEPS[s.service] ?? []) {
    if (s.answers[step]) rows.push(`${step === 'days' && s.service === 'hotel' ? 'Nights' : LABELS[step]}: ${s.answers[step]}`);
  }
  if (s.selected) rows.push(`Selected: ${s.selected.title}${s.selected.price ? ` (${s.selected.price})` : ' (price on request)'}`);
  return rows.join('\n');
}

const alertText = (title, s, extra = '') =>
  `*${title}*\nLead ID: ${s.leadId ?? '-'}\nName: ${s.name ?? '-'}\nPhone: ${s.phone ?? '-'}` +
  (s.service ? `\n${summary(s)}` : '') + (s.firstMessage ? `\nFirst message: ${s.firstMessage}` : '') + (extra ? `\n${extra}` : '');

function newLeadId() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `MP-W-${ymd}-${Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, 'X')}`;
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
  const lines = part.map((o, i) => `*${s.page * PAGE + i + 1}.* ${o.title}\n   ${[o.info, o.price ?? 'Price on request'].filter(Boolean).join(' · ')}`);
  const more = s.options.length > (s.page + 1) * PAGE ? '\nType *more* to see more options.' : '';
  return `Here are the options for you:\n\n${lines.join('\n\n')}\n\nReply with a number to choose.${more}\nType *0* if none of these suit you and we will plan one for you.`;
}

const confirmText = (s) => `Please check your trip:\n\n${summary(s)}\n\n*1.* Yes, confirm\n*2.* Start again`;

/**
 * deps.findOptions(service, answers) → [{ id, title, info, price }]
 * deps.whatsappNumber: the customer's own number if known, so they need not type it.
 */
export async function handle(s, raw, deps) {
  const text = String(raw ?? '').trim().slice(0, 500);
  const low = text.toLowerCase();
  const replies = [];
  const alerts = [];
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
    if (text && !isKeyword(text)) s.firstMessage = text;
    s.stage = 'name';
    replies.push('Namaste! 🙏 Welcome to *Mountain Planet*.\nI am the booking assistant and I can help you plan your trip.\n\nType *human* at any time to talk to our team, or *menu* to start again.\n\nWhat is your name?');
    return done();
  }
  if (/^(human|agent|talk to (a )?human|help me|call me)$/.test(low)) {
    s.stage = 'human';
    s.leadId ??= newLeadId();
    replies.push('Sure. Our team has been told and will reply to you here soon.\nType *menu* if you want to use the booking assistant again.');
    alerts.push(alertText('🙋 Customer wants a human', s));
    return done();
  }
  if (/^(menu|restart|start again)$/.test(low)) return restart();
  if (s.stage === 'human' || s.stage === 'done') return done(); // the team is handling it

  if (s.stage === 'name') {
    if (text.length < 2 || !/\p{L}/u.test(text)) { replies.push('Please type your name.'); return done(); }
    s.name = text.slice(0, 80);
    s.stage = 'phone';
    replies.push(`Nice to meet you, ${s.name}. What is your mobile number, with country code?` + (deps.whatsappNumber ? '\n\nReply *1* to use this WhatsApp number.' : ''));
    return done();
  }

  if (s.stage === 'phone') {
    const digits = text.replace(/\D/g, '');
    if (low === '1' && deps.whatsappNumber) s.phone = `+${deps.whatsappNumber}`;
    else if (digits.length >= 7 && digits.length <= 15 && /^[+\d\s()-]+$/.test(text)) s.phone = text;
    else { replies.push('That does not look like a phone number. Please type it again, for example +977 98XXXXXXXX.'); return done(); }
    s.leadId ??= newLeadId();
    s.stage = 'service';
    replies.push(`Thank you. ${serviceMenu}`);
    alerts.push(alertText('🆕 New lead', s));
    return done();
  }

  if (s.stage === 'service') {
    const key = SERVICE_KEYS[Number(low) - 1] ?? SERVICE_KEYS.find((k) => low.includes(k));
    if (!key) { replies.push(`Please reply with a number from 1 to ${SERVICE_KEYS.length}.\n\n${serviceMenu}`); return done(); }
    s.service = key;
    s.answers = {};
    s.stage = STEPS[key][0];
    replies.push(question(s.stage, key));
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
      s.answers[s.stage] = n;
    } else if (s.stage === 'budget' || s.stage === 'notes') {
      s.answers[s.stage] = /^(skip|no|none|nothing)$/.test(low) ? undefined : text || undefined;
    } else {
      if (text.length < 2) return ask(question(s.stage, s.service));
      s.answers[s.stage] = text;
    }

    if (at + 1 < steps.length) {
      s.stage = steps[at + 1];
      return ask(question(s.stage, s.service));
    }

    alerts.push(alertText('📋 Trip details received', s));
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
    replies.push(`Thank you, ${s.name}! We have your request. ✅\nYour reference is *${s.leadId}*.\n\nOur team will check availability and send you the final price and payment details here. Your booking is confirmed only after that.\n\nType *menu* to plan another trip.`);
    alerts.push(alertText('✅ Customer confirmed the trip', s, 'Next: check availability and send the price.'));
  }
  return done();
}
