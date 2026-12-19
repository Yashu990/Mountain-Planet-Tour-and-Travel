// Booking voucher as an A4 PDF. This is not a tax invoice: it shows no tax numbers and no tax split.
import { createWriteStream } from 'node:fs';
import { finished } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';

const LOGO = fileURLToPath(new URL('../assets/logo-mark.png', import.meta.url));
const RED = '#dc354b';
const INK = '#222222';
const GREY = '#6b6b6b';
const BAND = '#f1f1f3';
const LINE = '#dddddd';
const L = 40;
const W = 515; // A4 width 595 minus the margins
const BOTTOM = 787;

// The built-in PDF fonts only have Western characters.
const western = (v) => String(v ?? '').replace(/→/g, 'to').replace(/₹\s*/g, 'INR ').replace(/[^\x20-\x7E\u00A0-\u00FF–—•’‘“”…\n]/g, '').trim();
const clean = (v) => western(v) || '-';
/** Can this name be printed with the built-in fonts, with all its letters? */
export const printable = (v) => /\p{L}/u.test(western(v)) && (String(v).match(/\p{L}/gu) ?? []).length === (western(v).match(/\p{L}/gu) ?? []).length;

/**
 * d: { bookingId, bookedOn, status, sample, title, duration, start, end, pickup, drop, customer: {name, phone, email},
 *      travellers: [{name, gender, age, type}] or party: [[label, value]], currency, lines: [[label, amount]], total, paid,
 *      includes: [], itinerary: [{day, title}], policy: [[when, refund]], policyNote, terms: [[heading, text]] }
 */
export async function writeVoucher(d, file) {
  const doc = new PDFDocument({ size: 'A4', margins: { top: 40, left: L, right: L, bottom: 0 }, bufferPages: true, info: { Title: `Booking voucher ${d.bookingId}`, Author: 'Mountain Planet Nepal' } });
  const out = doc.pipe(createWriteStream(file));
  const money = (n) => `${d.currency} ${Number(n).toLocaleString('en-IN')}`;
  const put = (t, x, y, { size = 9.5, bold = false, color = INK, width = W, align = 'left', gap = 2 } = {}) => {
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(size).fillColor(color).text(clean(t), x, y, { width, align, lineGap: gap });
    return doc.y;
  };
  const rule = (y) => doc.moveTo(L, y).lineTo(L + W, y).lineWidth(0.7).strokeColor(LINE).stroke();
  let y = 0;
  const room = (h) => { if (y + h > BOTTOM) { doc.addPage(); y = 46; } };
  const band = (t, x = L, w = W) => {
    doc.rect(x, y, w, 21).fill(BAND);
    doc.rect(x, y, 3, 21).fill(RED);
    put(t, x + 11, y + 6, { size: 10, bold: true, width: w - 20 });
  };

  // Header
  doc.rect(0, 0, 595, 6).fill(RED);
  doc.image(LOGO, L, 24, { fit: [76, 50], valign: 'center' });
  put('MOUNTAIN PLANET NEPAL', L + 88, 32, { size: 16, bold: true, width: 260 });
  put('Heaven is a myth, Himalayas are real', L + 88, 53, { size: 9, color: GREY, width: 260 });
  put('BOOKING VOUCHER', 365, 32, { size: 13, bold: true, color: RED, width: 190, align: 'right' });
  put('This is not a tax invoice', 365, 53, { size: 8, color: GREY, width: 190, align: 'right' });

  // Booking strip
  y = 88;
  doc.rect(L, y, W, 46).fill(BAND);
  put('Booking ID', L + 12, y + 9, { size: 8, color: GREY });
  put(d.bookingId, L + 12, y + 22, { size: 12, bold: true });
  put('Booked on', L + 190, y + 9, { size: 8, color: GREY });
  put(d.bookedOn, L + 190, y + 22, { size: 11, bold: true });
  put('Status', L + 350, y + 9, { size: 8, color: GREY, width: 153, align: 'right' });
  put(d.status, L + 350, y + 22, { size: 11, bold: true, color: RED, width: 153, align: 'right' });

  // Trip
  y = 146;
  y = put(d.title, L, y, { size: 15, bold: true }) + 2;
  y = put(d.duration, L, y, { color: GREY }) + 10;
  rule(y);
  const top = y + 10;
  const cell = (x, w, label, main, sub, align) => {
    put(label, x, top, { size: 8, color: GREY, width: w, align });
    const e = put(main, x, top + 13, { size: 11.5, bold: true, width: w, align });
    return sub ? put(sub, x, e + 1, { size: 9, width: w, align }) : e;
  };
  const ends = [cell(L, 220, d.startLabel ?? 'TRIP STARTS', d.start, d.pickup)];
  if (d.end || d.drop) ends.push(cell(L + 295, 220, d.endLabel ?? 'TRIP ENDS', d.end ?? d.drop, d.end ? d.drop : '', 'right'));
  const ay = top + 22;
  if (ends.length > 1) {
    doc.moveTo(L + 228, ay).lineTo(L + 284, ay).lineWidth(1.4).strokeColor(RED).stroke();
    doc.polygon([L + 284, ay - 4], [L + 291, ay], [L + 284, ay + 4]).fill(RED);
  }
  y = Math.max(...ends) + 10;
  rule(y);

  // Travellers and payment, side by side
  y += 11;
  const left = 285;
  const px = L + left + 16;
  const pw = W - left - 16;
  band('Traveller Details', L, left);
  band('Payment Details', px, pw);
  let ty = y + 30;
  const cols = [[L + 4, 130], [L + 138, 60], [L + 200, 34], [L + 238, 46]];
  for (const [label, value] of d.party ?? []) {
    put(label, L + 4, ty, { color: GREY, width: 90 });
    ty = put(value, L + 98, ty, { bold: true, width: left - 102 }) + 5;
  }
  if (d.travellers) ['Name', 'Gender', 'Age', 'Type'].forEach((h, i) => put(h, cols[i][0], ty, { size: 8.5, bold: true, width: cols[i][1] }));
  if (d.travellers) ty += 17;
  for (const t of d.travellers ?? []) {
    const e = [t.name, t.gender, t.age, t.type].map((v, i) => put(v, cols[i][0], ty, { width: cols[i][1] }));
    ty = Math.max(...e) + 5;
  }
  let my = y + 30;
  const pay = (label, amount, opt = {}) => {
    const e = put(label, px + 4, my, { width: 112, ...opt });
    put(amount, px + 112, my, { width: pw - 116, align: 'right', ...opt });
    my = e + 6;
  };
  for (const [label, amount] of d.lines) pay(label, money(amount));
  doc.moveTo(px, my).lineTo(px + pw, my).lineWidth(0.7).strokeColor(LINE).stroke();
  my += 7;
  pay('Total', money(d.total), { bold: true, size: 10.5 });
  pay('Amount paid', money(d.paid));
  pay('Balance due', money(d.total - d.paid), { bold: true, color: RED, size: 10.5 });
  y = Math.max(ty, my) + 8;

  room(60);
  band('Booked By');
  y = put(`${clean(d.customer.name)}   •   ${clean(d.customer.phone)}${d.customer.email ? `   •   ${clean(d.customer.email)}` : ''}`, L + 4, y + 29) + 12;

  const section = (title, items) => {
    if (!items?.length) return;
    room(60);
    band(title);
    y += 29;
    for (const t of items) {
      room(16);
      doc.circle(L + 8, y + 4.5, 1.6).fill(RED);
      y = put(t, L + 18, y, { width: W - 24 }) + 3;
    }
    y += 6;
  };
  section('What Is Included', d.includes);

  if (d.itinerary?.length) {
    room(80);
    band('Day by Day');
    y += 29;
    for (const i of d.itinerary) {
      room(16);
      put(i.day, L + 4, y, { bold: true, width: 48 });
      y = put(i.title, L + 58, y, { width: W - 62 }) + 3;
    }
    y += 6;
  }

  section('Important Information', d.info);

  if (d.policy?.length) {
    room(60 + d.policy.length * 16);
    band('Cancellation Policy');
    y += 29;
    put('When you cancel', L + 4, y, { size: 8.5, bold: true });
    put('Refund', L + 330, y, { size: 8.5, bold: true, width: 181, align: 'right' });
    y += 16;
    for (const [when, refund] of d.policy) {
      put(when, L + 4, y, { width: 320 });
      put(refund, L + 330, y, { width: 181, align: 'right' });
      y += 16;
    }
    if (d.policyNote) y = put(d.policyNote, L + 4, y + 1, { size: 8.5, color: GREY });
    y += 12;
  }

  if (d.terms?.length) {
    room(90);
    band('Terms & Conditions');
    y += 29;
    d.terms.forEach(([h, t], i) => {
      room(44);
      y = put(`${i + 1}. ${h}`, L + 4, y, { bold: true });
      y = put(t, L + 4, y + 1, { size: 9, width: W - 8 }) + 7;
    });
  }

  // Footer and watermark on every page
  const { count } = doc.bufferedPageRange();
  for (let i = 0; i < count; i++) {
    doc.switchToPage(i);
    if (d.sample) {
      doc.save().rotate(-35, { origin: [297, 421] }).opacity(0.09);
      doc.font('Helvetica-Bold').fontSize(120).fillColor(RED).text('SAMPLE', 0, 365, { width: 595, align: 'center', lineBreak: false });
      doc.restore();
    }
    rule(792);
    put('Mountain Planet Nepal, Kathmandu, Nepal   •   WhatsApp +977 971-7538293', L, 801, { size: 8.5, color: GREY, width: 420 });
    put(`Page ${i + 1} of ${count}`, 455, 801, { size: 8.5, color: GREY, width: 100, align: 'right' });
  }
  doc.end();
  await finished(out);
}
