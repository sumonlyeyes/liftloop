/* Plans, targets, rotation and the weekly schedule. No DOM in here. */
(function () {
  const BY_ID = Object.fromEntries(LIBRARY.map(e => [e.id, e]));

  /* Splits: each session is a list of [pool, sets]. Exercises in a pool rotate session to session. */
  const SPLITS = {
    ul: { name: 'Upper / lower', blurb: '4 lifting days. Each muscle twice a week.', sessions: {
      'Upper A': [['hpush', 3], ['vpull', 3], ['hpull', 3], ['vpush', 3], ['core', 3], ['curl', 2], ['tri', 2]],
      'Lower A': [['quad', 3], ['quadIso', 3], ['calf', 3], ['hamIso', 3], ['core', 3]],
      'Upper B': [['ipush', 3], ['hpull', 3], ['vpull', 3], ['fly', 2], ['rear', 3], ['tri', 2], ['curl', 2]],
      'Lower B': [['hinge', 3], ['lunge', 3], ['glute', 3], ['calf', 3], ['hamIso', 3], ['core', 2]] } },
    fb: { name: 'Full body', blurb: '2–3 lifting days. Everything, every session.', sessions: {
      'Full body A': [['quad', 3], ['hpush', 3], ['vpull', 3], ['hinge', 2], ['raise', 2], ['curl', 2], ['core', 2]],
      'Full body B': [['hinge', 3], ['ipush', 3], ['hpull', 3], ['lunge', 2], ['rear', 2], ['tri', 2], ['core', 2]] } },
    ppl: { name: 'Push / pull / legs', blurb: '3 or 6 lifting days. One focus per day.', sessions: {
      'Push': [['hpush', 3], ['vpush', 3], ['ipush', 3], ['raise', 3], ['tri', 3], ['fly', 2]],
      'Pull': [['vpull', 3], ['hpull', 3], ['hpull', 3], ['rear', 3], ['curl', 3], ['curl', 2]],
      'Legs': [['quad', 3], ['hinge', 3], ['lunge', 3], ['quadIso', 2], ['hamIso', 3], ['calf', 3], ['core', 3]] } }
  };
  const POOL_NAMES = { quad: 'Squat / press', lunge: 'Lunge', quadIso: 'Quads', hinge: 'Hinge', glute: 'Glutes', hamIso: 'Hamstrings', calf: 'Calves', hpush: 'Chest press', ipush: 'Incline press', fly: 'Chest fly', vpush: 'Shoulder press', raise: 'Side delts', rear: 'Rear delts', hpull: 'Row', vpull: 'Pulldown / pull-up', curl: 'Biceps', tri: 'Triceps', core: 'Core', cardio: 'Cardio' };
  const GOALS = {
    muscle: { name: 'Build muscle', c: [8, 12], i: [10, 15], core: [10, 15], hold: [30, 60], rest: { c: 120, i: 75, core: 60 } },
    strength: { name: 'Get stronger', c: [5, 8], i: [8, 12], core: [8, 12], hold: [30, 60], rest: { c: 180, i: 90, core: 60 } },
    endurance: { name: 'Endurance & fat loss', c: [12, 15], i: [15, 20], core: [15, 25], hold: [30, 60], rest: { c: 75, i: 45, core: 45 } }
  };
  const DAY_TYPES = { lift: 'Lift', cardio: 'Intervals', easy: 'Easy cardio', rest: 'Rest' };
  const DEFAULT_WEEK = {
    ul: { 1: 'lift', 2: 'lift', 3: 'cardio', 4: 'lift', 5: 'lift', 6: 'easy', 0: 'rest' },
    fb: { 1: 'lift', 2: 'cardio', 3: 'lift', 4: 'rest', 5: 'lift', 6: 'easy', 0: 'rest' },
    ppl: { 1: 'lift', 2: 'lift', 3: 'lift', 4: 'cardio', 5: 'lift', 6: 'lift', 0: 'rest' }
  };

  const ok = (e, equip) => equip.includes(e.equip);
  function poolOptions(pool, equip) { return LIBRARY.filter(e => e.pool === pool && ok(e, equip)); }

  /* Build a plan: every slot gets a pair of exercises to alternate between. A pool used twice in
     one session takes the next pair down the list, so the two slots differ. */
  function buildPlan(split, equip) {
    const S = SPLITS[split], sessions = {};
    for (const [name, slots] of Object.entries(S.sessions)) {
      const used = {};
      sessions[name] = slots.map(([pool, sets]) => {
        const o = poolOptions(pool, equip), k = used[pool] = (used[pool] ?? -2) + 2;
        const pair = o.slice(k, k + 2).map(e => e.id);
        if (!pair.length && o.length) pair.push(o[o.length - 1].id);
        return { pool, sets, pair };
      }).filter(s => s.pair.length);
    }
    return { order: Object.keys(sessions), sessions };
  }

  /* ---------- history helpers (hist = newest first) ---------- */
  function lastOf(hist, id) {
    for (const w of hist) { const e = w.ex.find(z => z.id === id && z.sets); if (!e) continue;
      const s = e.sets.filter(q => q.reps !== '' && !isNaN(+q.reps)).map(q => [q.kg === '' ? '' : +q.kg, +q.reps]);
      if (s.length) return { date: w.date, sets: s }; }
    return null;
  }
  function bestOf(hist, id) { let b = null; for (const w of hist) for (const e of w.ex) if (e.id === id && e.sets) for (const s of e.sets) if (s.kg !== '' && (b == null || +s.kg > b)) b = +s.kg; return b; }
  const lastUsed = (hist, id) => { const w = hist.find(w => w.ex.some(e => e.id === id && e.sets)); return w ? w.date : ''; };
  const pick = (hist, pair) => pair.reduce((a, b) => lastUsed(hist, b) < lastUsed(hist, a) ? b : a);
  const lastSess = (hist, s) => { const w = hist.find(w => w.session === s); return w ? w.date : ''; };

  function range(settings, ex) { const g = GOALS[settings.goal] || GOALS.muscle; return ex.kind === 'hold' ? g.hold : ex.kind === 'core' ? g.core : ex.kind === 'c' ? g.c : g.i; }
  function restFor(settings, ex) { const g = GOALS[settings.goal] || GOALS.muscle; return ex.kind === 'c' ? g.rest.c : ex.kind === 'i' ? g.rest.i : g.rest.core; }
  function step(ex) { if (ex.equip === 'bw') return 0; if (ex.group === 'Legs' && ['bb', 'machine'].includes(ex.equip) && ex.kind === 'c') return 5; return ex.equip === 'machine' && ex.group === 'Legs' ? 5 : 2.5; }
  const r2 = n => Math.round(n * 100) / 100;

  /* Double progression: all sets at the top of the range → add weight and drop to the bottom;
     otherwise keep the weight and add a rep to each set. */
  function target(settings, hist, ex, n) {
    const [lo, hi] = range(settings, ex), inc = step(ex), L = lastOf(hist, ex.id), fill = r => Array(n).fill(r);
    if (!L) return { kg: '', reps: fill(lo), why: ex.equip === 'bw' ? 'Bodyweight. Aim for ' + lo + (ex.kind === 'hold' ? ' s.' : ' reps.') : 'First time: pick a weight you can do ' + lo + ' times with 2–3 reps to spare.', est: 1 };
    const cnt = {}; L.sets.forEach(s => cnt[s[0]] = (cnt[s[0]] || 0) + 1);
    const kgKey = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || b - a)[0], kg = kgKey === '' ? '' : +kgKey;
    const rs = L.sets.filter(s => String(s[0]) === String(kg)).map(s => s[1]);
    const up = ex.kind === 'hold' ? 5 : 1;
    if (rs.every(r => r >= hi)) {
      if (!inc || kg === '') return { kg, reps: fill(hi), why: ex.kind === 'hold' ? 'Top of the range: try a harder version.' : 'Top of the range: slow the lowering or try a harder version.' };
      return { kg: r2(kg + inc), reps: fill(lo), why: '+' + inc + ' kg: you hit ' + hi + ' on every set last time.' };
    }
    return { kg, reps: Array.from({ length: n }, (_, i) => Math.min(hi, (rs[i] ?? rs[rs.length - 1]) + up)), why: ex.kind === 'hold' ? 'Hold ' + up + ' s longer than last time.' : 'Same weight, aim for one more rep per set.' };
  }

  /* ---------- week ---------- */
  const ds = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const today = () => ds(new Date());
  function weekStart() { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return ds(d); }
  function nextLift(settings, hist) { const o = settings.plan.order; return o.reduce((a, b) => lastSess(hist, b) < lastSess(hist, a) ? b : a, o[0]); }
  /* Today's session. A missed lifting day is carried over: until it's logged it stays "Today",
     even on a cardio or rest day. */
  function todaysPlan(settings, hist) {
    const g = new Date().getDay(), wk = settings.week, t = today(), ws = weekStart();
    const liftDays = [1, 2, 3, 4, 5, 6, 0].filter(d => wk[d] === 'lift');
    const passed = liftDays.filter(d => (d === 0 ? 7 : d) < (g === 0 ? 7 : g)).length;
    const done = new Set(hist.filter(w => w.date >= ws && w.date < t && settings.plan.order.includes(w.session)).map(w => w.session + w.date)).size;
    if (passed > done || wk[g] === 'lift') return { session: nextLift(settings, hist), catchUp: wk[g] !== 'lift' };
    return { session: wk[g] === 'cardio' ? 'Intervals' : wk[g] === 'easy' ? 'Easy cardio' : 'Rest' };
  }
  function intervalWeek(hist) { const f = hist.filter(w => w.session === 'Intervals').map(w => w.date).sort()[0]; if (!f) return 1; const [y, m, d] = f.split('-').map(Number); return Math.floor((new Date(today() + 'T00:00') - new Date(y, m - 1, d)) / 864e5 / 7) + 1; }
  const intervalPlan = wk => wk <= 2 ? [30, 90, 8] : wk <= 4 ? [45, 75, 8] : wk <= 6 ? [60, 60, 8] : [60, 60, 10];

  window.Plan = { SPLITS, GOALS, POOL_NAMES, DAY_TYPES, DEFAULT_WEEK, BY_ID, poolOptions, buildPlan, lastOf, bestOf, lastUsed, pick, range, restFor, target, todaysPlan, intervalWeek, intervalPlan, today };
})();
