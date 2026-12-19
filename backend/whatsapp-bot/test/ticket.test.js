import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { endDate, longDate, readDate } from '../src/dates.js';
import { editTrip, parseTicket, ticketData } from '../src/ticket.js';
import { writeVoucher } from '../src/voucher.js';

const dir = process.env.OUT ?? mkdtempSync(join(tmpdir(), 'mp-ticket-'));
const s = { name: 'Rahul Sharma', phone: '+91 9876500000' };

test('command is read and checked', () => {
  assert.deepEqual(parseTicket('#ticket MP-2026-001 60,000 20000'), { sample: false, leadId: 'MP-2026-001', total: 60000, paid: 20000, name: undefined });
  assert.equal(parseTicket('#Ticket mp-2026-001 60000 60000 Asha Rai').name, 'Asha Rai');
  assert.equal(parseTicket('#sample MP-2026-001 60000 0').sample, true);
  for (const bad of ['#ticket', '#ticket MP-2026-001', '#ticket MP-2026-001 60000', '#ticket MP-2026-001 0 0', '#ticket MP-2026-001 60000 0', '#ticket MP-2026-001 20000 60000', '#ticket MP-2026-001 TOTAL PAID']) assert.ok(parseTicket(bad).error, bad);
});

test('end date only from a clear date', () => {
  assert.equal(endDate('15 January 2027', 6), '21 January 2027');
  assert.equal(endDate('30th Dec 2026', 4), '3 January 2027');
  for (const v of ['tomorrow', 'next week', '31 February 2027', '01/02/2027']) assert.equal(endDate(v, 6), null);
});

const trips = {
  tour: { service: 'nepal', answers: { style: 'Culture', travellers: 4, dates: '15 January 2027', days: 6, notes: 'veg food' }, selected: { id: 'nepal-economy-tour', title: 'Nepal Economy Tour: Kathmandu & Pokhara' } },
  hotel: { service: 'hotel', answers: { place: 'Pokhara', travellers: '2 adults, 1 child', dates: '15 January 2027', days: 1 }, selected: { id: 'x', title: 'Annapurna View Lodge' } },
  cab: { service: 'cab', answers: { pickup: 'Kathmandu Airport', drop: 'Thamel', travellers: 2, dates: '20 December 2026', days: 1 } },
  custom: { service: 'custom', answers: { place: 'Rara Lake', travellers: '10+', dates: '5 March 2027', days: 8 }, selected: { title: 'None of the options, please plan one' } },
};
for (const [name, trip] of Object.entries(trips)) {
  test(`${name} ticket becomes a PDF`, async () => {
    const d = await ticketData(s, { leadId: 'MP-2026-001', ...trip }, parseTicket(`#${name === 'hotel' ? 'sample' : 'ticket'} MP-2026-001 60000 20000`));
    assert.ok(!/undefined|null/.test(JSON.stringify([d.title, d.duration, d.party])));
    const file = join(dir, `${name}.pdf`);
    await writeVoucher(d, file);
    assert.equal(readFileSync(file).subarray(0, 5).toString(), '%PDF-');
  });
}

test('dates without a year mean the next one', () => {
  const now = new Date(2026, 11, 19);
  assert.equal(longDate(readDate('15th Jan', now)), '15 January 2027');
  assert.equal(longDate(readDate('December 25', now)), '25 December 2026');
  assert.equal(longDate(readDate('19 december', now)), '19 December 2026');
  for (const v of ['kal', '15 foo', '30 Feb', '']) assert.equal(readDate(v, now), null);
});

test('no ticket with an unclear date or an open change request', async () => {
  const trip = { leadId: 'MP-1', ...structuredClone(trips.cab) };
  trip.answers.dates = 'tomorrow';
  const pay = { total: 10, paid: 10 };
  await assert.rejects(ticketData(s, trip, pay), /#date MP-1/);
  assert.match(editTrip(trip, 'date', 'soon'), /full date/);
  editTrip(trip, 'date', '21 December 2026');
  trip.changes = ['6 people'];
  await assert.rejects(ticketData(s, trip, pay), /6 people/);
  editTrip(trip, 'travellers', '6');
  assert.equal((await ticketData(s, trip, pay)).party[1][1], '6');
});

test('a name in Hindi letters is not printed as blanks', async () => {
  await assert.rejects(ticketData({ ...s, name: 'राहुल' }, { leadId: 'MP-1', ...trips.cab }, { total: 1, paid: 1 }), /English letters/);
  assert.equal((await ticketData({ ...s, name: 'राहुल' }, { leadId: 'MP-1', ...trips.cab }, { total: 1, paid: 1, name: 'Rahul' })).customer.name, 'Rahul');
});
