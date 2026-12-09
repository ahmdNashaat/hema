import { status, toN } from '../src/logic.js';

let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
const a = toN('2026-01-03'); // a day a shift starts (Saturday)
const mk = (off = []) => ({ mode: 'shift', sh: { anchor: a, off }, events: [], seq: 1 });
const k = (s, d) => status(s, d).kind;

let s = mk();
ok(k(s, a) === 'shift' && k(s, a + 1) === 'out' && k(s, a + 2) === 'rest' && k(s, a + 3) === 'shift', '24/48 cycle: shift, out, rest, shift');
ok(k(s, a - 3) === 'shift' && k(s, a - 2) === 'out' && k(s, a - 1) === 'rest', 'cycle before the anchor day');

s = mk([{ a, b: a, t: 'e' }]);
ok(k(s, a) === 'rest' && k(s, a + 1) === 'rest' && k(s, a + 3) === 'shift', 'miss Saturday: back on Tuesday, no exit day');

s = mk([{ a, b: a, t: 'e' }, { a: a + 3, b: a + 3, t: 'e' }]);
ok(k(s, a + 3) === 'rest' && k(s, a + 4) === 'rest' && k(s, a + 6) === 'shift', 'miss Saturday and Tuesday: back on Friday');

s = mk([{ a, b: a + 4, t: 'v' }]);
ok(k(s, a) === 'rest' && k(s, a + 3) === 'rest' && k(s, a + 6) === 'shift' && status(s, a).why === 'v', 'annual leave of 5 days');

const stay = { n: 5, cycles: [{ start: a, n: 5 }], events: [], seq: 1 };
ok(k(stay, a) === 'work' && k(stay, a + 5) === 'leave' && status(stay, a + 2).day === 3, 'residence system still works');

console.log(bad ? bad + ' failures' : 'all shift tests passed');
process.exit(bad ? 1 : 0);
