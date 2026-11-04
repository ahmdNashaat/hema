import { toHijri, fromHijri, hijriOk } from '../src/hijri.js';
import { toN, todayN } from '../src/logic.js';

let bad = 0;
const ok = (c, msg) => { if (!c) { bad++; if (bad <= 5) console.log('FAIL', msg); } };

ok(hijriOk, 'Intl islamic calendar available');
const h = toHijri(toN('2025-06-26'));
console.log('2025-06-26 ->', h);
ok(h.y === 1447 && h.m === 1 && h.d === 1, '1 Muharram 1447 should be 2025-06-26 (Umm al-Qura)');

const t = todayN();
for (let n = t - 800; n < t + 1200; n++) {
  const x = toHijri(n), y = toHijri(n + 1);
  ok((y.y === x.y && y.m === x.m && y.d === x.d + 1) || (y.d === 1 && x.d >= 29), 'continuity at ' + n);
  ok(fromHijri(x.y, x.m, x.d) === n, 'roundtrip at ' + n);
  ok(fromHijri(x.y, x.m, x.d, 1) === n - 1, 'offset +1 at ' + n);
}
console.log(bad ? bad + ' failures' : 'all hijri tests passed');
process.exit(bad ? 1 : 0);
