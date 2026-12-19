// Connects to WhatsApp with a QR code and runs the booking chat.
// The QR appears in this terminal and on http://127.0.0.1:8090 (this computer only).
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import makeWASocket, { Browsers, DisconnectReason, fetchLatestBaileysVersion, generateMessageIDV2, jidNormalizedUser, useMultiFileAuthState } from 'baileys';
import pino from 'pino';
import QRCode from 'qrcode';
import { findOptions, tripInfo } from './catalog.js';
import { editTrip, parseTicket, ticketData } from './ticket.js';
import { writeVoucher } from './voucher.js';
import { handle, isForTeam, isTrigger, newSession } from './flow.js';

const path = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
if (existsSync(path('.env'))) process.loadEnvFile(path('.env'));
const ADMIN = (process.env.ADMIN_NUMBER ?? '').replace(/\D/g, '');
const ANSWER_ALL = process.env.BOT_MODE === 'all';
const PORT = 8090;
const OWNER_PAUSE_MS = 12 * 3600e3; // when you answer a customer yourself, the bot stays quiet this long
const NEW_CHAT_MS = 24 * 3600e3; // in "all" mode, a customer who returns after this long is greeted again
const startedAt = Date.now() / 1000;

mkdirSync(path('data'), { recursive: true });
const SESSIONS = path('data/sessions.json');
const sessions = existsSync(SESSIONS) ? JSON.parse(readFileSync(SESSIONS, 'utf8')) : {};
const save = () => {
  writeFileSync(`${SESSIONS}.tmp`, JSON.stringify(sessions, null, 1));
  renameSync(`${SESSIONS}.tmp`, SESSIONS);
};

// Lead numbers count up through the year: MP-2026-001, MP-2026-002…
const COUNTER = path('data/counter.json');
function newLeadId() {
  const year = new Date().getFullYear();
  const last = existsSync(COUNTER) ? JSON.parse(readFileSync(COUNTER, 'utf8')) : {};
  const n = last.year === year ? last.n + 1 : 1;
  writeFileSync(COUNTER, JSON.stringify({ year, n }));
  return `MP-${year}-${String(n).padStart(3, '0')}`;
}

// ---- QR page -------------------------------------------------------------------------------
const view = { state: 'starting', qr: null, number: null };
const PAGE = `<!doctype html><meta charset="utf-8"><title>Mountain Planet WhatsApp bot</title>
<style>body{font:17px system-ui;text-align:center;padding:40px;color:#222}img{width:340px;height:340px}h1{color:#dc354b;font-size:26px}</style>
<h1>Mountain Planet WhatsApp bot</h1><div id="b">Starting…</div><script>
async function t(){const b=document.getElementById('b');try{const s=await(await fetch('/state')).json();
if(s.state==='open'){b.textContent='✅ Connected: +'+s.number+'. You can close this page.'}
else if(s.qr){b.innerHTML='<p>On your phone: WhatsApp Business → Settings → Linked devices → Link a device</p><img alt="QR code"><p>The code changes by itself. Scan the one on screen now.</p>';b.querySelector('img').src=s.qr}
else b.textContent='Connecting…'}catch{b.textContent='The bot is not running.'}}t();setInterval(t,2000)</script>`;
const web = createServer((req, res) => {
  // The QR gives access to the WhatsApp account, so only answer this computer's own browser.
  if (![`127.0.0.1:${PORT}`, `localhost:${PORT}`].includes(req.headers.host)) return res.writeHead(403).end();
  if (req.url === '/state') return res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(view));
  res.writeHead(200, { 'Content-Type': 'text/html' }).end(PAGE);
});
web.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? 'The bot is already running.' : e.message);
  process.exit(1); // two copies on one login would fight each other
});

// ---- WhatsApp ------------------------------------------------------------------------------
let sock;
let retry = 0;
const sentByBot = new Set();

async function send(jid, content) {
  const messageId = generateMessageIDV2(sock.user?.id);
  sentByBot.add(messageId);
  if (sentByBot.size > 2000) sentByBot.delete(sentByBot.values().next().value);
  await sock.sendMessage(jid, typeof content === 'string' ? { text: content } : content, { messageId });
}

const textOf = (m) => {
  const c = m.message?.ephemeralMessage?.message ?? m.message;
  return c?.conversation || c?.extendedTextMessage?.text || '';
};
const phoneOf = (key) => [key.remoteJid, key.remoteJidAlt].find((j) => j?.endsWith('@s.whatsapp.net'))?.split(/[@:]/)[0];

async function onMessage(m) {
  const jid = m.key.remoteJid;
  if (!jid || !/@(s\.whatsapp\.net|lid)$/.test(jid)) return; // private chats only: no groups, status or channels
  if (Number(m.messageTimestamp) < startedAt - 60) return; // old messages from before the bot started
  const text = textOf(m).trim();
  const number = phoneOf(m.key);
  const id = number ?? jid;
  const isSelf = m.key.fromMe && [sock.user.id, sock.user.lid].some((u) => u && [m.key.remoteJid, m.key.remoteJidAlt].includes(jidNormalizedUser(u)));

  if (m.key.fromMe) {
    if (sentByBot.has(m.key.id)) return;
    if (isSelf) return onAdminCommand(jid, text);
    if (!sessions[id]) {
      if (!ANSWER_ALL) return;
      sessions[id] = newSession(); // you are already talking to this person, so the bot stays out
    }
    // You answered this customer yourself: the bot steps back. Send "#bot" in the chat to bring it back.
    if (/^#bot$/i.test(text)) { delete sessions[id].pausedUntil; if (sessions[id].stage === 'human') sessions[id].stage = 'done'; }
    else sessions[id].pausedUntil = Date.now() + OWNER_PAUSE_MS;
    save();
    return;
  }
  if (ADMIN && number === ADMIN) return onAdminCommand(jid, text);
  if (!text) return;

  let s = sessions[id];
  if (s?.pausedUntil > Date.now()) return;
  const old = s && Date.now() - Date.parse(s.updatedAt) > NEW_CHAT_MS;
  if (old && s.trips?.length) s.stage = 'done'; // a returning customer gets the help menu
  const stale = ANSWER_ALL && old && !s.trips?.length;
  // Two automatic replies can answer each other forever; step back when a chat is that fast.
  if (s?.history?.filter((h) => Date.now() - Date.parse(h.at) < 5 * 60e3).length >= 40) return;
  if (!s || stale || isTrigger(text)) { // a booking word or a website button always starts a fresh conversation
    if (!isTrigger(text) && (!ANSWER_ALL || isForTeam(text))) return;
    s = sessions[id] = { ...newSession(), history: s?.history, trips: s?.trips };
  }

  const { replies, alerts } = await handle(s, text, { findOptions, tripInfo, newLeadId, whatsappNumber: number });
  s.updatedAt = new Date().toISOString();
  s.jid = jid;
  (s.history ??= []).push({ at: s.updatedAt, in: text, out: replies });
  s.history = s.history.slice(-100);
  save();
  for (const r of replies) await send(jid, r);
  const admin = ADMIN ? `${ADMIN}@s.whatsapp.net` : jidNormalizedUser(sock.user.id);
  for (const a of alerts) await send(admin, a).catch((e) => console.error('Alert not sent:', e.message));
}

function findTrip(leadId) {
  for (const s of Object.values(sessions)) {
    const trip = s.jid && s.trips?.find((t) => t.leadId.toLowerCase() === leadId.toLowerCase());
    if (trip) return { s, trip };
  }
  return null;
}

async function onTicket(jid, text) {
  const t = parseTicket(text);
  if (t.error) return send(jid, t.error);
  const found = findTrip(t.leadId);
  if (!found) return send(jid, `No confirmed request found with ID ${t.leadId}.`);
  const { s, trip } = found;
  if (!t.sample && trip.status === 'Cancellation requested') return send(jid, `${trip.leadId} has a cancellation request, so no ticket was sent. If the customer still wants to travel, first send:\n#status ${trip.leadId} Active`);
  try {
    mkdirSync(path('data/vouchers'), { recursive: true });
    const file = path(`data/vouchers/${t.sample ? 'SAMPLE-' : ''}${trip.leadId}.pdf`);
    await writeVoucher(await ticketData(s, trip, t), file);
    const pdf = { document: readFileSync(file), mimetype: 'application/pdf', fileName: `${t.sample ? 'SAMPLE ' : ''}Mountain Planet ${trip.leadId}.pdf` };
    await send(s.jid, { ...pdf, caption: t.sample
      ? `📄 This is a *sample* voucher for ${trip.leadId}. It is not a confirmed booking.`
      : `🎉 *Your booking is confirmed!*\n\n🆔 Booking ID: *${trip.leadId}*\n📄 Your travel voucher is attached.\n\nPlease check the details. _Reply *0* for the help menu_` });
    if (!t.sample) { trip.status = 'Booking confirmed'; Object.assign(trip, { total: t.total, paid: t.paid }); save(); }
    await send(jid, { ...pdf, caption: `✅ ${t.sample ? 'Sample' : 'Ticket'} sent to ${s.name} (${s.phone}).` });
  } catch (e) {
    console.error('Ticket failed:', e.message);
    await send(jid, `❌ Ticket problem for ${trip.leadId}: ${e.message}`);
  }
}

// In your "Message yourself" chat (or from ADMIN_NUMBER): "#status MP-2026-001 Booking confirmed"
// saves the new status and tells the customer.
async function onAdminCommand(jid, text) {
  if (/^#(ticket|sample)\b/i.test(text)) return onTicket(jid, text);
  const [, command, id, value = ''] = text.match(/^#(date|travellers|nochange)\b\s*(MP-\S+)?\s*(.*)$/is) ?? [];
  if (command) {
    const found = id && findTrip(id);
    if (!found) return send(jid, `No confirmed request found${id ? ` with ID ${id}` : ''}. Example:\n#${command.toLowerCase()} MP-2026-001`);
    const answer = editTrip(found.trip, command.toLowerCase(), value);
    save();
    return send(jid, answer);
  }
  if (!/^#status\b/i.test(text)) return;
  const [, leadId, status] = text.match(/^#status\s+(MP-\S+)\s+(.{2,200})$/is) ?? [];
  if (!leadId) return send(jid, 'Please write it like this:\n#status MP-2026-001 Booking confirmed');
  const found = findTrip(leadId);
  if (!found) return send(jid, `No confirmed request found with ID ${leadId}.`);
  const { s, trip } = found;
  trip.status = status.trim();
  save();
  await send(s.jid, `🔔 *Booking update*\n\n🆔 Request ID: *${trip.leadId}*\n📌 Status: *${trip.status}*\n\n_Reply *0* for the help menu_`);
  return send(jid, `✅ ${trip.leadId} updated and ${s.name} has been told.`);
}

// One message at a time, so quick replies from a customer are handled in order.
let queue = Promise.resolve();

async function connect() {
  const { state, saveCreds } = await useMultiFileAuthState(path('auth'));
  const { version } = await fetchLatestBaileysVersion();
  sock = makeWASocket({ version, auth: state, logger: pino({ level: 'silent' }), browser: Browsers.windows('Chrome'), emitOwnEvents: false, markOnlineOnConnect: false, syncFullHistory: false });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('messages.upsert', ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const m of messages) queue = queue.then(() => onMessage(m)).catch((e) => console.error('Message failed:', e.message));
  });
  sock.ev.on('connection.update', async ({ connection, qr, lastDisconnect }) => {
    if (qr) {
      Object.assign(view, { state: 'qr', qr: await QRCode.toDataURL(qr, { width: 340, margin: 2 }) });
      console.log(await QRCode.toString(qr, { type: 'terminal', small: true }));
      console.log(`QR ready. Scan it here or on http://127.0.0.1:${PORT}`);
    }
    if (connection === 'open') {
      retry = 0;
      Object.assign(view, { state: 'open', qr: null, number: sock.user.id.split(/[@:]/)[0] });
      console.log(`Connected to WhatsApp. Mode: ${ANSWER_ALL ? 'answers every new private chat' : 'starts on "book" or a message from the website WhatsApp buttons'}`);
    }
    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode;
      Object.assign(view, { state: 'connecting', qr: null });
      console.log(`Disconnected (${code ?? 'unknown'}).`);
      if (code === DisconnectReason.connectionReplaced) { console.error('Another copy of the bot took over this login. Stopping.'); process.exit(1); }
      if (code === DisconnectReason.loggedOut && existsSync(path('auth'))) {
        renameSync(path('auth'), path(`auth-old-${Date.now()}`));
        console.log('WhatsApp logged the bot out. A new QR is coming.');
      }
      const wait = code === DisconnectReason.restartRequired ? 500 : Math.min(60e3, 2000 * 2 ** retry++);
      setTimeout(reconnect, wait);
    }
  });
}
const reconnect = () => connect().catch((e) => {
  console.error('Could not connect:', e.message);
  setTimeout(reconnect, Math.min(60e3, 2000 * 2 ** retry++));
});

web.listen(PORT, '127.0.0.1', reconnect);
