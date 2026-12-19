// Customer support after a trip request is confirmed: status, changes, what is included, cancellation, team.
// The bot never changes or cancels anything itself: it tells the team.

export const WAITING = 'Waiting for the final price from our team';

/** Remember a confirmed request, so support still works after the customer plans another trip. */
export function addTrip(s) {
  const { leadId, service, answers, selected } = s;
  (s.trips ??= []).push({ leadId, service, answers, selected, status: WAITING });
}

const menu = (s) =>
  `How can I help you, *${s.name}*? 😊\n\n1️⃣ Booking status 📌\n2️⃣ Change date or travellers ✏️\n3️⃣ What is included in my trip 🎒\n4️⃣ Cancel my request ❌\n5️⃣ Talk to our team 🙋\n6️⃣ Plan another trip ✨\n\n_Reply with a number_`;
const BACK = '\n\n_Reply *0* for the help menu_';

function choice(low) {
  if (/^[0-6]$/.test(low)) return Number(low);
  if (/cancel/.test(low)) return 4;
  if (/\b(status|update|confirmed)\b/.test(low)) return 1;
  if (/\b(change|modify|reschedule|postpone)\b/.test(low)) return 2;
  if (/\b(included?s?|inclusions?|itinerary)\b/.test(low)) return 3;
  if (/\b(another|new) trip\b/.test(low)) return 6;
  return null;
}

/** tell(title, intro, status, trip, request) adds an alert for the team; restart() begins a new trip; toTeam() hands over. */
export async function support(s, text, deps, { replies, tell, restart, toTeam }) {
  const low = text.toLowerCase();
  if (!s.trips?.length && s.confirmedAt) addTrip(s); // confirmed before support existed
  const trip = s.trips?.at(-1);
  if (!trip) return restart();
  const say = (m) => { replies.push(m); };

  if (s.stage === 'change') {
    s.stage = 'done';
    if (low === '0') return say(menu(s));
    (trip.changes ??= []).push(text);
    tell('✏️ CHANGE REQUEST', 'A customer wants to change their trip.', 'Change Requested', trip, text);
    return say(`✅ Got it! I have sent your change to our team:\n\n_${text}_\n\n🆔 Request ID: *${trip.leadId}*\nOur team will check it and reply to you here. The change is final only after they confirm it.${BACK}`);
  }
  if (s.stage === 'cancel') {
    s.stage = 'done';
    if (/^(0|2|no)$/.test(low)) return say(`No problem, your request is still active. 😊${BACK}`);
    if (!/^(1|yes)$/.test(low)) { s.stage = 'cancel'; return say('Please reply *1* to ask for cancellation or *2* to keep your request.'); }
    trip.status = 'Cancellation requested';
    tell('❌ CANCELLATION REQUEST', 'A customer wants to cancel. Please contact them.', 'Cancellation Requested', trip);
    return say(`Your cancellation request for *${trip.leadId}* has been sent to our team. They will confirm it here.${BACK}`);
  }

  switch (choice(low)) {
    case 0: return say(menu(s));
    case 1:
      return say('📌 *Booking status*\n\n' + s.trips.slice(-3).reverse().map((t) => `🆔 ${t.leadId}\n🎒 ${t.selected?.id ? t.selected.title : deps.serviceName(t.service)}\n📅 ${t.answers.dates}\n📌 ${t.status}`).join('\n\n') + BACK);
    case 2:
      s.stage = 'change';
      return say('✏️ What would you like to change?\n_Example: New date 20 January, 6 people_\n\n_Reply *0* to go back_');
    case 3: {
      let info = null;
      try { info = trip.selected?.id ? await deps.tripInfo(trip.service, trip.selected.id) : null; } catch (e) { console.error('Could not load trip details:', e.message); }
      return say((info ? `🎒 *${trip.selected.title}*\n\n${info}` : 'Our team is preparing your trip plan. They will share what is included, along with the price.') + BACK);
    }
    case 4:
      if (trip.status === 'Cancellation requested') return say(`Your cancellation request for *${trip.leadId}* is already with our team.${BACK}`);
      s.stage = 'cancel';
      return say(`Do you want to cancel your request *${trip.leadId}*?\n\n1️⃣ Yes, cancel\n2️⃣ No, keep it`);
    case 5: return toTeam();
    case 6: return restart();
  }

  if (/^(ok(ay)?|thanks?( you)?( so much)?|thx|great|dhanya[bw]a+d|shukriya|[👍🙏😊❤️\s]+)[.! ]*$/iu.test(text)) return say(`You're welcome! 😊 Reply *0* any time you need help.`);
  if (text.length >= 15 || text.includes('?')) {
    tell('💬 CUSTOMER QUESTION', 'A customer asked something the bot cannot answer. Please reply to them.', 'Question Waiting', trip, text);
    return say(`Thank you, I have passed your message to our team. They will reply to you here. 🙏${BACK}`);
  }
  return say(menu(s));
}
