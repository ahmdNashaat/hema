import { useRegisterSW } from 'virtual:pwa-register/react';
import Intro, { seenIntro, markIntro } from './Intro.jsx';
import { useEffect, useRef, useState } from 'react';
import { D, toN, toS, todayN, fmt, short, dm, days, after, cycleAt, info, extend, startState, status, shiftKind, isShift } from './logic.js';
import { hijriOk, MONTHS, hLabel, hRange, toHijri, fromHijri } from './hijri.js';

const KEY = 'jadwali_v1';
const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && (s.mode === 'shift' ? s.sh : s.cycles && s.cycles.length) ? s : null; } catch { return null; } };
const byDate = (a, b) => (a.date < b.date ? -1 : 1);
const KIND = { shift: ['w', 'يوم الشيفت (شغل فعلي)'], out: ['o', 'يوم النزول (لسه مخلص شغل ومروح)'], rest: ['l', 'يوم إجازة (راحة)'] };
const WHY = { v: 'إجازة سنوية', e: 'عارضة/طارئة' };
function pill(i) {
  if (i.mode === 'shift') {
    const [c, l] = KIND[i.kind];
    return { c, t: (i.kind === 'shift' ? '⚠ ' : '✓ ') + l + (i.why ? '، ' + WHY[i.why] : '') };
  }
  return i.work ? { c: 'w', t: '⚠ بتقع في الشغل، يوم ' + i.day } : { c: 'l', t: '✓ بتقع في إجازتك، يوم ' + i.day };
}

function EvRow({ s, e, del, off, onOk, onDel, onEdit }) {
  const d = toN(e.date), i = status(s, d), p = pill(i);
  return (
    <div className="card">
      <b>{e.title}</b>
      <div className="mut">{short(d)}{hijriOk ? '، ' + hLabel(d, off) : ''}</div>
      {e.h && <div className="chg"><span>⚠ تاريخ هجري تقريبي، راجعه بعد إعلان الرؤية</span></div>}
      <span className={'pill ' + p.c}>{p.t}</span>
      {e.chg && <div className="chg"><span>⚠ اتغيّرت بعد التعديل، كانت {e.chg}</span><button className="btn ghost" onClick={() => onOk(e.id)}>تمام</button></div>}
      {del && <div style={{ marginTop: 8 }}><label className="mut">تعديل التاريخ</label><input type="date" value={e.date} onChange={(ev) => ev.target.value && onEdit(e.id, ev.target.value)} /></div>}
      {del && <button className="lnk" onClick={() => onDel(e.id)}>حذف المناسبة</button>}
    </div>
  );
}

function SetupForm({ ob, setOb, sheet, onGo, onCancel }) {
  const upd = (p) => setOb((o) => { const n = { ...o, ...p }; n.day = Math.min(n.day, n.n); return n; });
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const shift = ob.mode === 'shift';
  return (
    <>
      <div className="card"><b>نظام شغلك إيه؟</b>
        <div className="seg" style={{ flexDirection: 'column' }}>
          <button className={shift ? '' : 'on a'} onClick={() => upd({ mode: 'stay' })}>نظام إقامة<span>أيام شغل وأيام إجازة، زي 5 و5</span></button>
          <button className={shift ? 'on a' : ''} onClick={() => upd({ mode: 'shift' })}>نظام شيفت<span>24 ساعة شغل (9 ص لـ 9 ص) وبعدها راحة 48 ساعة</span></button>
        </div></div>
      {shift ? (
        <div className="card"><b>اختار أي يوم بيبدأ فيه شيفت</b>
          <p className="mut">قريب أو بعيد، مش فارق. التطبيق يكمّل الدورة (يوم الشيفت، يوم النزول، يوم إجازة) من اليوم ده.</p>
          <input type="date" value={toS(ob.anchor)} onChange={(e) => e.target.value && upd({ anchor: toN(e.target.value) })} /></div>
      ) : (<>
        <div className="card"><b>كام يوم شغل، وبعدها نفس العدد إجازة؟</b>
          <div className="step"><button onClick={() => upd({ n: clamp(ob.n - 1, 1, 30) })} aria-label="أقل">−</button><b>{ob.n}</b><button onClick={() => upd({ n: clamp(ob.n + 1, 1, 30) })} aria-label="أكتر">+</button></div></div>
        <div className="card"><b>النهارده أنت في:</b>
          <div className="seg"><button className={ob.work ? 'on w' : ''} onClick={() => upd({ work: true })}>شغل</button><button className={ob.work ? '' : 'on l'} onClick={() => upd({ work: false })}>إجازة</button></div></div>
        <div className="card"><b>يوم كام من {ob.work ? 'الشغل' : 'الإجازة'}؟</b>
          <div className="step"><button onClick={() => upd({ day: clamp(ob.day - 1, 1, ob.n) })} aria-label="أقل">−</button><b>{ob.day}</b><button onClick={() => upd({ day: clamp(ob.day + 1, 1, ob.n) })} aria-label="أكتر">+</button></div></div>
      </>)}
      <div className="row">{sheet && <button className="btn ghost" onClick={onCancel}>إلغاء</button>}<button className="btn" onClick={onGo}>{sheet ? 'احفظ' : 'ابدأ'}</button></div>
    </>
  );
}

export default function App() {
  const [s, setS] = useState(load);
  const [tab, setTab] = useState('home');
  const [sheet, setSheet] = useState(null);
  const [ob, setOb] = useState({ mode: 'stay', work: true, day: 1, n: 5, anchor: todayN() });
  const [k, setK] = useState(1);
  const [sel, setSel] = useState(null);
  const [my, setMy] = useState(() => { const d = new Date(todayN() * D); return { y: d.getUTCFullYear(), m: d.getUTCMonth() }; });
  const [evt, setEvt] = useState('');
  const [rs, setRs] = useState(false);
  const [hm, setHm] = useState(false);
  const [hf, setHf] = useState(() => (hijriOk ? toHijri(todayN()) : { d: 1, m: 1, y: 1447 }));
  const [viaH, setViaH] = useState(false);
  const [lv, setLv] = useState(() => ({ t: 'e', a: todayN(), n: 1 }));
  const [toast, setToast] = useState(null);
  const undo = useRef(null);
  const bk = useRef(null);
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_, r) { if (r) setInterval(() => r.update(), 60 * 60 * 1000); },
  });
  const [intro, setIntro] = useState(() => !seenIntro());
  const upd = needRefresh
    ? <div className="toast upd"><span>فيه نسخة جديدة من التطبيق</span><button onClick={() => updateServiceWorker(true)}>حدّث</button></div>
    : null;

  useEffect(() => { try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch { /* storage unavailable */ } }, [s]);
  useEffect(() => { navigator.storage?.persist?.(); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 8000); return () => clearTimeout(t); }, [toast]);

  const go = (t) => { setTab(t); window.scrollTo(0, 0); };
  const obGo = () => { setS(startState(ob, s)); setSheet(null); setTab('home'); };

  if (intro) return <><Intro onDone={() => { markIntro(); setIntro(false); }} />{upd}</>;

  if (!s) {
    return (
      <div className="wrap"><h1 className="h">أهلاً بيك</h1>
        <p className="mut">سؤالين بس وبعدها تعرف أي يوم تختاره هو شغل ولا إجازة.</p>
        <SetupForm ob={ob} setOb={setOb} sheet={false} onGo={obGo} />
        {upd}
      </div>
    );
  }

  const okEv = (id) => setS({ ...s, events: s.events.map((e) => (e.id === id ? { ...e, chg: undefined } : e)) });
  const delEv = (id) => setS({ ...s, events: s.events.filter((e) => e.id !== id) });
  const editEv = (id, date) => setS({ ...s, events: s.events.map((e) => (e.id === id ? { ...e, date, h: undefined, chg: undefined } : e)) });
  const goH = () => {
    const y = +hf.y;
    const n = y >= 1300 && y <= 1600 ? fromHijri(y, +hf.m, +hf.d, off) : null;
    if (n == null) { setToast({ t: 'التاريخ ده مش موجود (ممكن الشهر يكون 29 يوم)' }); return; }
    const g = new Date(n * D);
    setSel(n); setViaH(true); setMy({ y: g.getUTCFullYear(), m: g.getUTCMonth() });
  };
  const addEv = () => {
    setS({ ...s, seq: s.seq + 1, events: [...s.events, { id: s.seq, date: toS(sel), title: evt.trim() || 'مناسبة', ...(viaH ? { h: true } : {}) }] });
    setEvt(''); setToast({ t: 'اتحفظت المناسبة' });
  };
  const confirmDelay = () => {
    const n = extend(s, k, todayN());
    n.events = n.events.map((e) => { const d = toN(e.date), a = info(s, d).work, b = info(n, d).work; return a !== b ? { ...e, chg: a ? 'شغل' : 'إجازة' } : e; });
    undo.current = s; setS(n); setSheet(null); setToast({ t: 'اتسجّل التأخير', u: true });
  };
  const doUndo = () => { if (undo.current) setS(undo.current); undo.current = null; setToast(null); };
  const openSetup = () => {
    if (s.mode === 'shift') { setOb({ mode: 'shift', work: true, day: 1, n: 5, anchor: s.sh.anchor }); setSheet('setup'); return; }
    const i = info(s, todayN());
    setOb({ mode: 'stay', work: i.work, day: Math.min(i.day, s.n), n: s.n, anchor: todayN() }); setSheet('setup');
  };
  const importEv = () => {
    try {
      const arr = JSON.parse(bk.current.value); let q = s.seq;
      const events = arr.filter((e) => e && /^\d{4}-\d{2}-\d{2}$/.test(e.date)).map((e) => ({ id: q++, date: e.date, title: String(e.title || 'مناسبة') }));
      setS({ ...s, events, seq: q }); setToast({ t: 'اتستوردت ' + events.length + ' مناسبة' });
    } catch { setToast({ t: 'النص مش صحيح' }); }
  };
  const setOff = (off, msg) => {
    const n = { ...s, sh: { ...s.sh, off } };
    n.events = s.events.map((e) => { const d = toN(e.date), a = status(s, d).kind, b = status(n, d).kind; return a !== b ? { ...e, chg: KIND[a][1].split(' (')[0] } : e; });
    undo.current = s; setS(n); setSheet(null); setToast({ t: msg, u: true });
  };
  const delLeave = (r) => setOff(s.sh.off.filter((x) => x !== r), 'اتحذفت الإجازة');
  const openLeave = () => { setLv({ t: 'e', a: todayN(), n: 1 }); setSheet('leave'); };
  const reset = () => { if (rs) { setS(null); setRs(false); } else setRs(true); };

  const t = todayN();
  const st = s.settings || {}, off = st.hOff || 0;
  const setSt = (p) => setS({ ...s, settings: { ...st, ...p } });

  const home = () => (s.mode === 'shift' ? homeShift() : homeStay());
  const homeStay = () => {
    const i = info(s, t), c = cycleAt(s, t), left = i.pEnd - t + 1, o = t - c.start;
    const up = s.events.filter((e) => toN(e.date) >= t).sort(byDate).slice(0, 2);
    return (<>
      <h1 className="h">جدولي</h1>
      <div className={'hero ' + (i.work ? 'work' : 'leave')}>
        <div className="tag">{i.work ? 'أنت في الشغل' : 'أنت في إجازتك'}</div>
        <div className="num">{i.day}<span>من {i.n}</span></div>
        <div className="rib">{Array.from({ length: 2 * c.n }, (_, x) => <i key={x} className={(x < c.n ? 'rw' : 'rl') + (x < o ? ' p' : '') + (x === o ? ' t' : '')} />)}</div>
        <div className="nx">{i.work ? 'هتنزل' : 'هترجع الشغل'} {after(left)}</div>
        <div className="mut">{short(i.pEnd + 1)}{hijriOk ? '، ' + hLabel(i.pEnd + 1, off) : ''}</div>
        {hijriOk && <div className="mut">النهارده: {hLabel(t, off)} هـ</div>}
      </div>
      <div className="row">
        <button className="btn" onClick={() => go('cal')}>اختار تاريخ</button>
        {i.work && <button className="btn sec" onClick={() => { setK(1); setSheet('delay'); }}>اتأخرت في الشغل</button>}
      </div>
      {up.length > 0 && <><h2 className="h2">مناسبات جاية</h2>{up.map((e) => <EvRow key={e.id} s={s} e={e} off={off} onOk={okEv} />)}</>}
    </>);
  };

  const homeShift = () => {
    const i = status(s, t), now = new Date(), hr = now.getHours() + now.getMinutes() / 60;
    const inSh = (isShift(s, t) && hr >= 9) || (isShift(s, t - 1) && hr < 9);
    let nx = t; while (nx < t + 800 && !(isShift(s, nx) && (nx > t || hr < 9))) nx++;
    const hrs = (nx - t) * 24 + 9 - hr;
    const live = inSh ? 'أنت في الشيفت دلوقتي، بيخلص ' + (isShift(s, t) ? 'بكره' : 'النهارده') + ' الساعة 9 ص'
      : 'الشيفت الجاي ' + short(nx) + ' الساعة 9 ص (' + (hrs < 48 ? 'بعد ' + Math.round(hrs) + ' ساعة' : after(nx - t)) + ')';
    const [c, label] = KIND[i.kind];
    const up = s.events.filter((e) => toN(e.date) >= t).sort(byDate).slice(0, 2);
    return (<>
      <h1 className="h">جدولي</h1>
      <div className={'hero ' + (c === 'w' ? 'work' : c === 'o' ? 'out' : 'leave')}>
        <div className="tag">النهارده</div>
        <div className="big">{label.split(' (')[0]}</div>
        <div className="rib">{Array.from({ length: 7 }, (_, x) => <i key={x} className={{ shift: 'rw', out: 'ro', rest: 'rl' }[shiftKind(s, t - 1 + x).kind] + (x < 1 ? ' p' : '') + (x === 1 ? ' t' : '')} />)}</div>
        <div className="nx">{live}</div>
        {hijriOk && <div className="mut">النهارده: {hLabel(t, off)} هـ</div>}
      </div>
      <div className="row"><button className="btn" onClick={() => go('cal')}>اختار تاريخ</button><button className="btn sec" onClick={openLeave}>سجّل غياب أو إجازة</button></div>
      {up.length > 0 && <><h2 className="h2">مناسبات جاية</h2>{up.map((e) => <EvRow key={e.id} s={s} e={e} off={off} onOk={okEv} />)}</>}
    </>);
  };

  const resultShift = (d) => {
    const i = status(s, d), [c, label] = KIND[i.kind], ex = s.events.find((e) => toN(e.date) === d);
    const hint = i.why ? WHY[i.why] + ': مفيش شغل' : { shift: 'الشيفت بيبدأ 9 ص وبيخلص 9 ص بكره', out: 'لسه مخلص شغل الصبح (لحد 9 ص) ومروح، وبعدها فاضي', rest: 'فاضي طول اليوم' }[i.kind];
    return (
      <div className={'hero ' + (c === 'w' ? 'work' : c === 'o' ? 'out' : 'leave')}>
        <div className="tag">{short(d)}</div>
        {hijriOk && <div className="mut">{hLabel(d, off)} هـ{d - t > 25 ? ' (تقريبي)' : ''}</div>}
        <div className="big">{label.split(' (')[0]}</div>
        <div>{hint}</div>
        <div style={{ marginTop: 14 }}>{ex ? 'محفوظ كمناسبة: ' + ex.title
          : <div className="row"><input value={evt} onChange={(e) => setEvt(e.target.value)} placeholder="اسم المناسبة" style={{ flex: 2 }} /><button className="btn" onClick={addEv}>احفظ المناسبة</button></div>}</div>
      </div>
    );
  };

  const leaveView = () => {
    const b = lv.a + lv.n - 1, rng = { a: lv.a, b, t: lv.t }, n2 = { ...s, sh: { ...s.sh, off: [...s.sh.off, rng] } };
    const lost = []; for (let d = lv.a; d <= b; d++) if (isShift(s, d)) lost.push(d);
    let back = b + 1; while (back < b + 800 && !isShift(n2, back)) back++;
    return (<>
      <h2 className="h2" style={{ marginTop: 0 }}>سجّل غياب أو إجازة</h2>
      <div className="card"><b>النوع</b>
        <div className="seg"><button className={lv.t === 'e' ? 'on a' : ''} onClick={() => setLv({ ...lv, t: 'e', n: 1 })}>عارضة / طارئة</button><button className={lv.t === 'v' ? 'on a' : ''} onClick={() => setLv({ ...lv, t: 'v', n: 5 })}>إجازة سنوية</button></div></div>
      <div className="card"><b>من تاريخ</b>
        <input type="date" value={toS(lv.a)} onChange={(e) => e.target.value && setLv({ ...lv, a: toN(e.target.value) })} style={{ marginTop: 8 }} />
        <b style={{ display: 'block', marginTop: 14 }}>كام يوم؟</b>
        <div className="step"><button onClick={() => setLv({ ...lv, n: Math.max(1, lv.n - 1) })} aria-label="أقل">−</button><b>{lv.n}</b><button onClick={() => setLv({ ...lv, n: Math.min(60, lv.n + 1) })} aria-label="أكتر">+</button></div>
        {lv.t === 'v' && <div className="row" style={{ marginTop: 10 }}>{[5, 10].map((x) => <button key={x} className="btn sec" onClick={() => setLv({ ...lv, n: x })}>{x} أيام</button>)}</div>}</div>
      <ul className="pv">
        <li>{lost.length ? 'الشيفتات اللي هتتلغي: ' + lost.map((d) => dm(d)).join('، ') : 'مفيش شيفت بيقع في الأيام دي'}</li>
        <li>أول شيفت بعدها: {short(back)}</li>
      </ul>
      <div className="row"><button className="btn ghost" onClick={() => setSheet(null)}>إلغاء</button><button className="btn" onClick={() => setOff([...s.sh.off, rng], 'اتسجّل')}>سجّل</button></div>
    </>);
  };

  const result = (d) => {
    if (s.mode === 'shift') return resultShift(d);
    const i = info(s, d), cur = cycleAt(s, t), conf = d < cur.start + 2 * cur.n, ex = s.events.find((e) => toN(e.date) === d);
    return (
      <div className={'hero ' + (i.work ? 'work' : 'leave')}>
        <div className="tag">{short(d)}</div>
        {hijriOk && <div className="mut">{hLabel(d, off)} هـ{d - t > 25 ? ' (تقريبي)' : ''}</div>}
        <div className="big">يوم {i.day} من {i.work ? 'شغلك' : 'إجازتك'}</div>
        <div>{i.work ? 'الشغل ده' : 'الإجازة دي'} من {dm(i.pStart)} لحد {dm(i.pEnd)} ({days(i.n)})</div>
        <span className="badge">{conf ? 'مؤكد' : 'حسب جدولك المعتاد'}</span>
        {!conf && <div className="mut" style={{ marginTop: 6 }}>لو اتأخرت في الشغل قبل اليوم ده، الرقم ممكن يتحرك.</div>}
        <div style={{ marginTop: 14 }}>{ex ? 'محفوظ كمناسبة: ' + ex.title
          : <div className="row"><input value={evt} onChange={(e) => setEvt(e.target.value)} placeholder="اسم المناسبة" style={{ flex: 2 }} /><button className="btn" onClick={addEv}>احفظ المناسبة</button></div>}</div>
      </div>
    );
  };

  const cal = () => {
    const { y, m } = my, first = Math.round(Date.UTC(y, m, 1) / D), dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), off = (new Date(first * D).getUTCDay() + 1) % 7;
    const evd = new Set(s.events.map((e) => toN(e.date)));
    const step = (v) => { let mm = m + v, yy = y; if (mm < 0) { mm = 11; yy--; } if (mm > 11) { mm = 0; yy++; } setMy({ y: yy, m: mm }); };
    return (<>
      <h1 className="h">التقويم</h1>
      <div className="mh"><button onClick={() => step(-1)}>السابق</button><div style={{ textAlign: 'center' }}><b>{fmt(first, { month: 'long', year: 'numeric' })}</b>{hijriOk && <div className="mut">{hRange(first, dim, off)}</div>}</div><button onClick={() => step(1)}>التالي</button></div>
      <div className="cal">
        {['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'].map((x) => <div key={x} className="wd">{x}</div>)}
        {Array.from({ length: off }, (_, x) => <div key={'o' + x} />)}
        {Array.from({ length: dim }, (_, x) => {
          const d = first + x, i = status(s, d), kc = i.mode === 'shift' ? { shift: 'w ks', out: 'o', rest: 'l' }[i.kind] : i.work ? 'w' : 'l', ch = i.mode === 'shift' ? { shift: 'ش', out: 'ن', rest: 'إ' }[i.kind] : i.work ? 'ش' : 'إ';
          return <button key={d} aria-label={short(d)} onClick={() => { setSel(d); setViaH(false); }} className={'c ' + kc + (d === t ? ' t' : '') + (d === sel ? ' s' : '') + (evd.has(d) ? ' e' : '')}>{x + 1}<small>{ch + (st.hCells && hijriOk ? ' ' + toHijri(d, off).d : '')}</small></button>;
        })}
      </div>
      <div className="leg"><span><i style={{ background: 'var(--work)' }} />{s.mode === 'shift' ? 'يوم الشيفت (ش)' : 'شغل (ش)'}</span><span><i style={{ background: 'var(--leave)' }} />إجازة (إ)</span>{s.mode === 'shift' && <span><i style={{ background: 'var(--acc)' }} />يوم النزول (ن)</span>}<span>نقطة حمرا = مناسبة</span></div>
      {hijriOk && <div className="seg" style={{ margin: '4px 0 10px' }}><button className={hm ? '' : 'on a'} onClick={() => setHm(false)}>تاريخ ميلادي</button><button className={hm ? 'on a' : ''} onClick={() => setHm(true)}>تاريخ هجري</button></div>}
      {hm && hijriOk ? (
        <div style={{ marginBottom: 14 }}>
          <div className="row">
            <select aria-label="اليوم" value={hf.d} onChange={(e) => setHf({ ...hf, d: +e.target.value })}>{Array.from({ length: 30 }, (_, x) => <option key={x} value={x + 1}>{x + 1}</option>)}</select>
            <select aria-label="الشهر" value={hf.m} onChange={(e) => setHf({ ...hf, m: +e.target.value })} style={{ flex: 2 }}>{MONTHS.map((n, x) => <option key={x} value={x + 1}>{n}</option>)}</select>
            <input aria-label="السنة" type="number" inputMode="numeric" value={hf.y} onChange={(e) => setHf({ ...hf, y: e.target.value })} />
          </div>
          <button className="btn" onClick={goH} style={{ width: '100%', marginTop: 10 }}>اعرض اليوم</button>
        </div>
      ) : <>
      <label className="mut" htmlFor="dp">أو اكتب التاريخ</label>
      <input type="date" id="dp" value={sel ? toS(sel) : ''} style={{ margin: '6px 0 14px' }}
        onChange={(e) => { if (!e.target.value) return; const n = toN(e.target.value), d = new Date(n * D); setSel(n); setViaH(false); setMy({ y: d.getUTCFullYear(), m: d.getUTCMonth() }); }} />
      </>}
      {sel ? result(sel) : <p className="mut">دوس على أي يوم وهقولك هو يوم كام من شغلك أو إجازتك.</p>}
    </>);
  };

  const evs = () => {
    const l = s.events.slice().sort(byDate);
    return (<><h1 className="h">مناسباتي</h1>
      {l.length ? l.map((e) => <EvRow key={e.id} s={s} e={e} del off={off} onOk={okEv} onDel={delEv} onEdit={editEv} />)
        : <div className="card"><p>لسه مفيش مناسبات محفوظة.</p><button className="btn" onClick={() => go('cal')}>اختار تاريخ واحفظه</button></div>}
    </>);
  };

  const more = () => (<>
    <h1 className="h">المزيد</h1>
    {hijriOk && <div className="card"><b>التاريخ الهجري</b>
      <p className="mut">النهارده: {hLabel(t, off)} هـ. لو مختلف عن المعلن عندك، صحّحه بيوم (+ يقدّمه، − يأخّره).</p>
      <div className="step"><button onClick={() => setSt({ hOff: Math.max(-1, off - 1) })} aria-label="يوم أقل">−</button><b>{off > 0 ? '+' + off : off}</b><button onClick={() => setSt({ hOff: Math.min(1, off + 1) })} aria-label="يوم أكتر">+</button></div>
      <label style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 14 }}><input type="checkbox" checked={!!st.hCells} onChange={(e) => setSt({ hCells: e.target.checked })} style={{ width: 22, height: 22 }} />اعرض اليوم الهجري في التقويم</label></div>}
    {s.mode === 'shift' && <div className="card"><b>الغياب والإجازات</b>
      {s.sh.off.length ? s.sh.off.slice().sort((a, b) => a.a - b.a).map((r, x) => (
        <div key={x} className="chg" style={{ color: 'var(--tx)' }}><span>{WHY[r.t]}: {dm(r.a)}{r.b > r.a ? ' لحد ' + dm(r.b) : ''}</span><button className="btn ghost" onClick={() => delLeave(r)}>حذف</button></div>
      )) : <p className="mut">مفيش غياب مسجّل.</p>}
      <button className="btn sec" onClick={openLeave} style={{ width: '100%', marginTop: 10 }}>سجّل غياب أو إجازة</button></div>}
    <div className="card"><b>شرح التطبيق</b><p className="mut">شاشات سريعة تعرّفك التطبيق بيعمل إيه.</p>
      <button className="btn sec" onClick={() => setIntro(true)} style={{ width: '100%' }}>اعرض الشرح</button></div>
    <div className="card"><b>ضبط الجدول من الأول</b><p className="mut">لو الجدول مش مظبوط، أو عاوز تغيّر النظام (إقامة أو شيفت)، اضبطه من هنا. المناسبات بتفضل زي ما هي.</p>
      <button className="btn sec" onClick={openSetup} style={{ width: '100%' }}>صحّح النهارده</button></div>
    <div className="card"><b>نسخة احتياطية للمناسبات</b><p className="mut">انسخ النص ده واحفظه. ولصقه هنا بعدين يرجّع المناسبات.</p>
      <textarea ref={bk} key={JSON.stringify(s.events)} defaultValue={JSON.stringify(s.events.map((e) => ({ date: e.date, title: e.title })))} />
      <button className="btn sec" onClick={importEv} style={{ width: '100%', marginTop: 8 }}>استيراد من النص</button></div>
    <div className="card"><p className="mut">كل البيانات محفوظة على الموبايل ده بس.</p>
      <button className="lnk" onClick={reset}>{rs ? 'اضغط تاني للتأكيد: مسح كل البيانات' : 'مسح كل البيانات'}</button></div>
  </>);

  const delayView = () => {
    const cur = cycleAt(s, t), nn = cur.n + k, c = extend(s, k, t);
    const chg = s.events.filter((e) => { const d = toN(e.date); return info(s, d).work !== info(c, d).work; });
    return (<>
      <h2 className="h2" style={{ marginTop: 0 }}>اتأخرت في الشغل</h2>
      <div className="card"><b>كام يوم زيادة؟</b>
        <div className="step"><button onClick={() => setK(Math.max(1, k - 1))} aria-label="أقل">−</button><b>{k}</b><button onClick={() => setK(Math.min(6, k + 1))} aria-label="أكتر">+</button></div></div>
      <ul className="pv">
        <li>الشغل هيبقى {days(nn)} بدل {days(cur.n)}</li>
        <li>هتنزل {short(cur.start + nn)} بدل {dm(cur.start + cur.n)}</li>
        <li>الإجازة هتبقى {days(nn)}، وهترجع {short(cur.start + 2 * nn)}</li>
        <li>بعدها الجدول يرجع {s.n} و{s.n} زي ما هو</li>
        <li>{chg.length ? '⚠ مناسبات هيتغيّر وضعها: ' + chg.map((e) => e.title).join('، ') : '✓ مفيش مناسبات هتتأثر'}</li>
      </ul>
      <div className="row"><button className="btn ghost" onClick={() => setSheet(null)}>إلغاء</button><button className="btn" onClick={confirmDelay}>أكّد التأخير</button></div>
    </>);
  };

  const views = { home, cal, ev: evs, more };
  return (<>
    <div className="wrap">{views[tab]()}</div>
    <nav>{[['home', 'الرئيسية'], ['cal', 'التقويم'], ['ev', 'مناسباتي'], ['more', 'المزيد']].map(([key, l]) =>
      <button key={key} className={tab === key ? 'on' : ''} onClick={() => go(key)}>{l}</button>)}</nav>
    {sheet && <div className="sheet"><div>{sheet === 'delay' ? delayView() : sheet === 'leave' ? leaveView()
      : <><h2 className="h2" style={{ marginTop: 0 }}>ضبط الجدول</h2><SetupForm ob={ob} setOb={setOb} sheet onGo={obGo} onCancel={() => setSheet(null)} /></>}</div></div>}
    {upd}
    {toast && <div className="toast"><span>{toast.t}</span>{toast.u && <button onClick={doUndo}>تراجع</button>}</div>}
  </>);
}
