// Hijri (Islamic) calendar layer. Display + input only: the work/leave logic stays on Gregorian day numbers.
// Uses the browser's built-in Intl (no library, works offline). Umm al-Qura is closest to official calendars,
// but Egypt starts months by moon sighting, so results can be off by one day: see the "offset" setting.
import { D, todayN } from './logic.js';

export const MONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];

let f = null;
for (const c of ['islamic-umalqura', 'islamic-civil', 'islamic']) {
  try {
    const x = new Intl.DateTimeFormat(`ar-EG-u-ca-${c}-nu-latn`, { timeZone: 'UTC', day: 'numeric', month: 'numeric', year: 'numeric' });
    if (x.resolvedOptions().calendar === c) { f = x; break; }
  } catch { /* try the next calendar */ }
}
export const hijriOk = !!f;

const cache = new Map();
function raw(n) {
  let r = cache.get(n);
  if (!r) {
    const p = f.formatToParts(new Date(n * D)), g = (t) => +p.find((x) => x.type === t).value;
    r = { d: g('day'), m: g('month'), y: g('year') };
    cache.set(n, r);
  }
  return r;
}

// off: -1/0/+1 day correction (hijri shown for day n is the calculated one for day n + off)
export const toHijri = (n, off = 0) => raw(n + off);
export const hLabel = (n, off = 0) => { const h = raw(n + off); return `${h.d} ${MONTHS[h.m - 1]} ${h.y}`; };

export function hRange(first, dim, off = 0) {
  const a = raw(first + off), b = raw(first + dim - 1 + off);
  return a.m === b.m ? `${MONTHS[a.m - 1]} ${a.y}` : `${MONTHS[a.m - 1]}${a.y !== b.y ? ' ' + a.y : ''} - ${MONTHS[b.m - 1]} ${b.y}`;
}

// Hijri -> day number. Intl has no reverse conversion, so estimate from today and scan nearby days.
export function fromHijri(y, m, d, off = 0) {
  const t = todayN(), h = raw(t + off);
  const est = Math.round(t + (y - h.y) * 354.367 + (m - h.m) * 29.53 + (d - h.d));
  for (let k = 0; k <= 45; k++) {
    for (const s of k ? [-k, k] : [0]) {
      const n = est + s, r = raw(n + off);
      if (r.y === y && r.m === m && r.d === d) return n;
    }
  }
  return null;
}
