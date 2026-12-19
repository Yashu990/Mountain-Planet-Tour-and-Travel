import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findOptions } from '../src/catalog.js';
import { handle, isForTeam, isTrigger, newSession } from '../src/flow.js';

async function chat(inputs, deps = {}) {
  const s = newSession();
  const replies = [];
  const alerts = [];
  for (const t of inputs) {
    const r = await handle(s, t, { findOptions: async () => [], newLeadId: () => 'MP-2026-001', whatsappNumber: '9779800000000', ...deps });
    replies.push(r.replies.join('\n'));
    alerts.push(...r.alerts);
  }
  return { s, replies, alerts };
}

test('Nepal package, start to finish, with real tours from the database', async () => {
  const { s, replies, alerts } = await chat(['book', 'Asha', '1', '1', '1', '2', '15 January', '10', 'USD 1500', 'skip', '1', '1'], { findOptions });
  assert.equal(s.stage, 'done');
  assert.equal(s.phone, '+9779800000000');
  assert.match(replies[9], /Trek/);
  assert.match(replies[11], /MP-2026-001/);
  if (process.env.SHOW) console.log([...replies, '===== ALERTS', ...alerts].join('\n-----\n'));
  assert.equal(alerts.length, 3);
  for (const a of alerts) assert.ok(a.includes(s.leadId) && a.includes('Asha'));
});

test('hotel search reads the database', async () => {
  assert.ok(Array.isArray(await findOptions('hotel', { place: 'Kathmandu' })));
});

for (const [name, n, extra] of [['uttarakhand', '2', ['Kedarnath']], ['hotel', '3', ['Pokhara']], ['cab', '4', ['Airport', 'Thamel']], ['custom', '5', ['Rara Lake']]]) {
  test(`${name} reaches confirmation`, async () => {
    const { s } = await chat(['hi', 'Asha', '+977 9812345678', n, ...extra, '2', 'tomorrow', '3', 'skip', 'veg food', 'yes']);
    assert.equal(s.service, name);
    assert.equal(s.stage, 'done');
  });
}

test('travellers can be typed in words', async () => {
  for (const [typed, saved] of [['4 people', 4], ['3-5 People', '3-5 People'], ['10+', '10+'], ['2 adults, 1 child', '2 adults, 1 child']]) {
    const { s } = await chat(['hi', 'Asha', '1', 'Nepal Travel Package', '4', typed]);
    assert.equal(s.answers.travellers, saved);
  }
});

test('wrong answers are asked again', async () => {
  const { s } = await chat(['hi', '5', 'Asha', 'abc', '9812345678', '9', '1', 'x', '1', 'many', '2']);
  assert.equal(s.stage, 'dates');
});

test('the website message reaches the team alert', async () => {
  const { s, alerts } = await chat(['Hello Mountain Planet Nepal, I would like to know more about the Mardi Himal Trek (5 days).', 'Asha', '1']);
  assert.equal(s.stage, 'service');
  assert.match(alerts[0], /Mardi Himal/);
});

test('human handover alerts the team and the bot goes quiet', async () => {
  const { alerts, replies } = await chat(['hi', 'Asha', '1', 'human', 'are you there']);
  assert.match(alerts.at(-1), /CUSTOMER NEEDS HELP/);
  assert.equal(replies.at(-1), '');
});

test('menu keeps the name and number', async () => {
  const { s } = await chat(['hi', 'Asha', '1', '3', 'menu']);
  assert.equal(s.stage, 'service');
  assert.equal(s.name, 'Asha');
});

test('only clear booking words start the bot', () => {
  assert.ok(isTrigger('Book') && isTrigger('book a trip'));
  assert.ok(isTrigger('Hello Mountain Planet Nepal, I would like to plan a trip to Nepal.'));
  assert.ok(isTrigger('Namaste Mountain Planet, I am Asha. I used the Plan my trip chat:\nDays: 5'));
  assert.ok(!isTrigger('Hello Mountain Planet Nepal, I would like to change or ask about my booking.'));
  assert.ok(!isTrigger('Namaste, I am from Hotel Everest (P-12).'));
  assert.ok(isForTeam('Namaste, I am from Hotel Everest (P-12).') && !isForTeam('Hi, is the Everest trek open?'));
  assert.ok(!isTrigger('I read your book yesterday') && !isTrigger('hi'));
});
