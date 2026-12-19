// Reads dates the way customers type them: "15 January 2027", "15th Jan", "January 15".
export const longDate = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

/** → Date, or null when the text is not a clear day and month. Without a year, the next such date is used. */
export function readDate(typed, now = new Date()) {
  const t = String(typed).trim().toLowerCase().replace(/(\d)(st|nd|rd|th)\b/g, '$1').replace(/[,\-\s]+/g, ' ');
  let [, day, month, year] = t.match(/^(\d{1,2}) ([a-z]{3,9})(?: (\d{4}))?$/) ?? [];
  if (!day) [, month, day, year] = t.match(/^([a-z]{3,9}) (\d{1,2})(?: (\d{4}))?$/) ?? [];
  if (!day) return null;
  const m = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(month.slice(0, 3));
  if (m < 0) return null;
  const at = (y) => new Date(y, m, Number(day), 12);
  let d = at(Number(year) || now.getFullYear());
  if (!year && d < new Date(now.getFullYear(), now.getMonth(), now.getDate())) d = at(now.getFullYear() + 1);
  return d.getMonth() === m ? d : null;
}

export function endDate(typed, days) {
  const d = readDate(typed);
  if (!d) return null;
  d.setDate(d.getDate() + days);
  return longDate(d);
}
