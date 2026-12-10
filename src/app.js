/* LiftLoop UI: today's workout, exercise library, history, plan builder, timers.
   State lives in localStorage (see README for the keys). */
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const nice = s => pd(s).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  const X = id => Plan.BY_ID[id];
  const today = Plan.today;
  const RESTS = [30, 45, 60, 75, 90, 120, 150, 180, 240];
  const CARDIO = LIBRARY.filter(e => e.kind === 'cardio').map(e => e.name);
  const INTERVAL_MACHINES = ['Rowing machine', 'Bike', 'Elliptical'];
  const DAYS = [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun']];

  let S = lsGet('ll-settings');          // {split, goal, equip[], week{}, finisher, finMin, plan{order, sessions}}
  let cur = lsGet('ll-current');         // workout in progress
  let hist = lsGet('ll-hist') || [];     // finished workouts, newest first
  let draft = null;                      // plan setup form while editing
  let T = null, tickT = null, actx = null;
  const stops = [];                      // animation stop functions for the open sheet

  const isCard = e => e.type === 'cardio' || e.type === 'intervals';
  const doneCount = c => c ? c.ex.reduce((a, e) => a + (isCard(e) ? (e.done ? 1 : 0) : e.sets.filter(s => s.done).length), 0) : 0;
  const doneToday = () => hist.find(w => w.date === today());
  const todays = () => S ? Plan.todaysPlan(S, hist) : { session: '' };
  function save() { if (cur) cur.updated = Date.now(); lsSet('ll-current', cur); }
  function saveS() { lsSet('ll-settings', S); }

  /* ---------- building a workout ---------- */
  function buildEx(pair, n, id) {
    id = id || Plan.pick(hist, pair); const x = X(id), t = Plan.target(S, hist, x, n);
    return { id, name: x.name, pair, n, kind: x.kind, rest: Plan.restFor(S, x), why: t.why, est: !!t.est,
      sets: t.reps.map(r => ({ kg: t.kg, reps: r, tk: t.kg, tr: r, done: false })) };
  }
  const cardioEx = (min, finisher) => ({ type: 'cardio', name: 'Incline walk', tmin: min, min: String(min), inc: finisher ? '10' : '8', spd: '4.5', lvl: '', hr: '', done: false, finisher });
  function intervalsEx() { const wk = Plan.intervalWeek(hist), [h, e, n] = Plan.intervalPlan(wk); return { type: 'intervals', name: 'Rowing machine', wk, hard: h, easy: e, n, dist: '', hr: '', done: false }; }
  function loadSession(s, auto) {
    cur = { id: Date.now().toString(36), date: today(), start: Date.now(), session: s, ex: [], auto: !!auto };
    const slots = S.plan.sessions[s];
    if (slots) { cur.ex = slots.map(sl => buildEx(sl.pair, sl.sets)); if (S.finisher) cur.ex.push(cardioEx(S.finMin || 10, true)); }
    else if (s === 'Intervals') { cur.ex = [intervalsEx()]; const c = Plan.poolOptions('core', S.equip)[0]; if (c) cur.ex.push(buildEx([c.id], 2)); }
    else if (s === 'Easy cardio') cur.ex = [cardioEx(45, false)];
    save(); renderToday(); if (!auto) window.scrollTo({ top: 0 });
  }
  function toHist(c) {
    const w = JSON.parse(JSON.stringify(c)); w.end = w.end || Date.now(); delete w.auto;
    w.ex = w.ex.map(e => isCard(e) ? (e.done ? e : null) : ({ id: e.id, name: e.name, sets: e.sets.filter(s => s.done).map(s => ({ kg: s.kg, reps: s.reps, tk: s.tk })) })).filter(e => e && (isCard(e) || e.sets.length));
    hist = [w, ...hist.filter(h => h.id !== w.id)].sort((a, b) => (b.end || b.start) - (a.end || a.start));
    lsSet('ll-hist', hist);
  }
  /* Open on today's workout. An unfinished one from an earlier day is saved with whatever was ticked. */
  function autoOpen() {
    if (!S) return;
    if (cur && cur.date !== today()) { if (doneCount(cur)) toHist(cur); cur = null; save(); }
    if (cur || doneToday()) return;
    const p = todays().session; if (p && p !== 'Rest') loadSession(p, true);
  }

  /* ---------- views ---------- */
  const VIEWS = { today: 'today', library: 'lib', history: 'hist', plan: 'plan' };
  function route() {
    const h = location.hash.slice(1); let v = VIEWS[h] ? h : (S ? 'today' : 'plan');
    for (const k of Object.values(VIEWS)) $('v-' + k).hidden = k !== VIEWS[v];
    document.querySelectorAll('.tabs a').forEach(a => a.classList.toggle('on', a.dataset.v === VIEWS[v]));
    $('dock').hidden = v !== 'today' && !T;
    ({ today: renderToday, library: renderLib, history: renderHist, plan: renderPlan })[v]();
  }
  window.addEventListener('hashchange', route);

  /* ---------- TODAY ---------- */
  const tgtTxt = e => { const s = e.sets; if (!s.length) return ''; const kg = s[0].tk, reps = s.map(q => q.tr), u = e.kind === 'hold' ? ' s' : '';
    const r = reps.every(x => x === reps[0]) ? reps[0] + u + ' × ' + reps.length + ' sets' : reps.join(' · ') + u;
    return (kg === '' ? '' : kg + ' kg × ') + r; };
  const sel = (attr, i, list, val, lab) => `<select ${attr}="${i}" aria-label="${lab}">${list.map(m => `<option ${m === val ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select>`;
  const fld = (i, k, lab, val, mode) => `<label>${lab}<input inputmode="${mode || 'decimal'}" data-c="${k}" data-e="${i}" value="${esc(val)}"></label>`;
  const thumb = (name, i) => { const x = LIBRARY.find(e => e.name === name); return x ? `<button class="thumb" data-fig="${x.id}" data-info="${x.id}" aria-label="How to do ${esc(name)}"></button>` : '<span></span>'; };

  function cardHTML(e, i) {
    if (e.type === 'intervals') {
      const tot = 10 + Math.round(e.n * (e.hard + e.easy) / 60);
      return `<div class="ex ${e.done ? 'cdone' : ''}"><p class="cardh">Intervals · week ${e.wk}</p>
        <div class="exh">${thumb(e.name)}<h2>${esc(e.name)}</h2>${sel('data-mode', i, INTERVAL_MACHINES, e.name, 'Machine')}</div>
        <div class="tgt"><b class="num">${e.hard}s hard / ${e.easy}s easy × ${e.n}</b><span>5 min warm-up first, 5 min cool-down after · about ${tot} min</span></div>
        <div class="cg">${fld(i, 'dist', 'Distance (m)', e.dist, 'numeric')}${fld(i, 'hr', 'Avg HR', e.hr, 'numeric')}</div>
        <div class="exf"><button class="prim" data-prog="${i}">Start interval timer</button><button class="tick" data-cdone="${i}" aria-label="${e.done ? 'Undo' : 'Mark'} intervals done">✓</button></div></div>`;
    }
    const walk = e.name === 'Incline walk';
    const tl = e.tmin + ' min' + (walk ? ' · incline ' + e.inc + ' · speed ' + e.spd : ' · steady, chatty pace');
    return `<div class="ex ${e.done ? 'cdone' : ''}"><p class="cardh">${e.finisher ? 'Finisher' : 'Easy cardio'}</p>
      <div class="exh">${thumb(e.name)}<h2>${esc(e.name)}</h2>${sel('data-mode', i, CARDIO, e.name, 'Cardio type')}</div>
      <div class="tgt"><b class="num">${esc(tl)}</b><span>${e.finisher ? 'Straight after your last set' : 'A pace you could talk at'}</span></div>
      <div class="cg">${fld(i, 'min', 'Minutes', e.min, 'numeric')}${walk ? fld(i, 'inc', 'Incline', e.inc) + fld(i, 'spd', 'Speed', e.spd) : fld(i, 'lvl', 'Level', e.lvl, 'numeric')}${fld(i, 'hr', 'Avg HR', e.hr, 'numeric')}</div>
      <div class="exf"><button class="prim" data-ctimer="${i}">Start ${esc(e.min || e.tmin)}:00 timer</button><button class="tick" data-cdone="${i}" aria-label="${e.done ? 'Undo' : 'Mark'} cardio done">✓</button></div></div>`;
  }
  function exHTML(e, i) {
    const x = X(e.id) || {}, l = Plan.lastOf(hist, e.id), pair = e.pair || [], other = pair.filter(o => o !== e.id);
    const anyDone = e.sets.some(s => s.done), rotated = other.length && Plan.lastUsed(hist, e.id) < Plan.lastUsed(hist, other[0]);
    const unit = e.kind === 'hold' ? 'Sec' : 'Reps';
    return `<div class="ex">
      <div class="exh">${thumb(e.name)}<div><h2>${esc(e.name)}</h2>${x.per ? `<span class="meta">${esc(x.per)}</span>` : ''}</div>
        <label class="meta">Rest <select data-rest="${i}" aria-label="Rest for ${esc(e.name)}">${RESTS.map(r => `<option value="${r}" ${r == e.rest ? 'selected' : ''}>${fmt(r)}</option>`).join('')}</select></label></div>
      ${other.length ? `<div class="exf">${rotated ? '<span class="rot">Rotated in this time</span>' : ''}${anyDone ? '' : `<button class="swap" data-swap="${i}">Swap to ${esc(X(other[0]).name)}</button>`}</div>` : ''}
      <div class="tgt"><b class="num">${esc(tgtTxt(e))}</b><span class="${e.est ? 'est' : ''}">${esc(e.why)}</span></div>
      ${l ? `<div class="last">Last time (${esc(nice(l.date))}): ${esc(l.sets.map(s => (s[0] === '' ? 'bw' : s[0]) + '×' + s[1]).join(', '))}</div>` : ''}
      <table><thead><tr><th>Set</th><th>kg</th><th>${unit}</th><th></th></tr></thead><tbody>
      ${e.sets.map((s, j) => `<tr class="${s.done ? 'done' : ''}"><td class="n num">${j + 1}</td>
        <td><input inputmode="decimal" class="${s.tk !== '' && s.kg !== '' && String(s.kg) !== String(s.tk) ? 'chg' : ''}" data-f="kg" data-e="${i}" data-s="${j}" value="${esc(s.kg)}" placeholder="${x.equip === 'bw' ? 'bw' : 'kg'}" aria-label="Set ${j + 1} weight"></td>
        <td><input inputmode="numeric" data-f="reps" data-e="${i}" data-s="${j}" value="${esc(s.reps)}" placeholder="${unit.toLowerCase()}" aria-label="Set ${j + 1} ${unit}"></td>
        <td class="t"><button class="tick" data-tick="${i}-${j}" aria-label="${s.done ? 'Undo' : 'Done'} set ${j + 1}">✓</button></td></tr>`).join('')}
      </tbody></table>
      <div class="exf"><button data-add="${i}">+ Set</button><button class="ghost" data-del="${i}">− Last set</button>
        ${i > 0 ? `<button class="ghost" data-up="${i}">Move up</button>` : ''}<button class="ghost" data-rm="${i}">Remove</button></div></div>`;
  }
  function renderToday() {
    const v = $('v-today');
    if (!S) { v.innerHTML = `<div class="top"><h1>Welcome</h1></div><div class="empty"><b>Set up your plan first.</b><br>Pick a split, your goal, your equipment and your training days.<br><br><a class="prim" href="#plan" style="display:inline-grid;place-items:center;min-height:44px;padding:0 18px;border-radius:10px;text-decoration:none">Build my plan</a></div>`; return; }
    const tp = todays(), dt = doneToday(), tag = dt ? dt.session : tp.session;
    const list = [...S.plan.order, 'Intervals', 'Easy cardio'];
    let title = cur ? cur.session : tp.session === 'Rest' ? 'Rest day' : 'Today', body;
    if (!cur || !cur.ex.length) body = dt ? `<div class="empty"><b>${esc(dt.session)} done today.</b><br>It’s in History. Tap a session above to train again.</div>`
      : tp.session === 'Rest' ? '<div class="empty"><b>Rest day.</b><br>Training anyway? Tap a session above.</div>' : '<div class="empty">Nothing here yet. Tap a session above.</div>';
    else body = cur.ex.map((e, i) => isCard(e) ? cardHTML(e, i) : exHTML(e, i)).join('');
    const lift = cur ? cur.ex.filter(e => !isCard(e)) : [], d = lift.reduce((a, e) => a + e.sets.filter(s => s.done).length, 0), t = lift.reduce((a, e) => a + e.sets.length, 0);
    v.innerHTML = `<div class="top"><div><h1>${esc(title)}</h1><div class="meta">${esc(nice(today()))}${t ? ' · ' + d + ' of ' + t + ' sets done' : ''}${tp.catchUp && cur && cur.session === tp.session ? ' · catching up a missed session' : ''}</div></div></div>
      <div class="sess">${list.map(k => `<button class="chip ${cur && cur.session === k ? 'on' : ''}" data-s="${esc(k)}">${esc(k)}${k === tag ? '<span class="nx">Today</span>' : ''}</button>`).join('')}</div>
      <div id="exs">${body}</div>
      <div class="fin"><button id="addex">+ Add exercise</button></div>
      <div class="fin"><button class="prim" id="finish">Finish &amp; save workout</button><button class="ghost" id="discard">Discard</button></div>
      <p class="note" id="msg"></p>`;
    mountFigs(v);
  }
  function mountFigs(root) { root.querySelectorAll('[data-fig]').forEach(b => { const x = X(b.dataset.fig); if (x) Figure.mount(b, x); }); }

  /* ---------- timer: rest, cardio countdown or interval program ---------- */
  function beep(n = 3) { try { if (!actx) return; const t = actx.currentTime; [0, .35, .7].slice(0, n).forEach((d, k) => { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = k == 2 ? 1320 : 880; g.gain.setValueAtTime(.0001, t + d); g.gain.exponentialRampToValueAtTime(.5, t + d + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d + .28); o.connect(g).connect(actx.destination); o.start(t + d); o.stop(t + d + .3); }); } catch (e) {}
    try { navigator.vibrate && navigator.vibrate(n > 1 ? [300, 150, 300, 150, 500] : [250]); } catch (e) {} }
  function unlock() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } catch (e) {} }
  function run(ph, after, ex) { T = { ph, i: 0, endAt: Date.now() + ph[0].s * 1000, after, ex }; lsSet('ll-timer', T); clearInterval(tickT); tickT = setInterval(tick, 250); tick(); wake(); $('dock').hidden = false; }
  function stopTimer(msg) { T = null; lsSet('ll-timer', null); clearInterval(tickT); $('dock').className = 'dock idle'; $('clock').textContent = '0:00'; $('barf').style.width = '0'; $('dlab').innerHTML = msg || 'Tick a set to start your rest.'; }
  function nextPhase() { if (T.i < T.ph.length - 1) { T.i++; T.endAt = Date.now() + T.ph[T.i].s * 1000; lsSet('ll-timer', T); beep(T.ph[T.i].k === 'hard' ? 2 : 1); return true; } return false; }
  function tick() {
    if (!T) return; const p = T.ph[T.i], left = (T.endAt - Date.now()) / 1000, d = $('dock');
    if (left <= 0) { if (nextPhase()) return tick();
      const { after, ex } = T; clearInterval(tickT); T = null; lsSet('ll-timer', null); d.className = 'dock done'; $('clock').textContent = ex != null ? 'DONE' : 'GO'; $('barf').style.width = '100%';
      if (ex != null && cur && cur.ex[ex] && isCard(cur.ex[ex])) { cur.ex[ex].done = true; save(); if (!$('v-today').hidden) renderToday(); }
      $('dlab').innerHTML = ex != null ? '<b>Finished.</b> Add your numbers, then save the workout.' : '<b>Rest over.</b> ' + esc(after); beep(); return; }
    d.className = 'dock ' + (p.k || ''); $('clock').textContent = fmt(left); $('barf').style.width = (100 * (1 - left / p.s)) + '%';
    const nx = T.ph[T.i + 1];
    $('dlab').innerHTML = T.ph.length > 1 ? '<b>' + esc(p.l) + '</b>' + (nx ? ' · next: ' + esc(nx.l) + ' ' + fmt(nx.s) : ' · last stretch') : T.ex != null ? '<b>' + esc(T.after) + '</b> · keep going' : 'Resting · next up <b>' + esc(T.after) + '</b>';
  }
  let wl = null; async function wake() { try { if (navigator.wakeLock && !wl) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => wl = null); } } catch (e) {} }
  const pending = e => isCard(e) ? !e.done : e.sets.some(s => !s.done);
  function itemLabel(e) { if (isCard(e)) return e.name + (e.type === 'intervals' ? ' intervals' : ''); const k = e.sets.findIndex(s => !s.done), s = e.sets[k]; return e.name + ', set ' + (k + 1) + (s && s.kg !== '' ? ' · ' + s.kg + ' kg × ' + s.reps : ''); }
  function nextLabel(i) { const e = cur.ex[i]; if (pending(e)) return itemLabel(e); const n = cur.ex.slice(i + 1).find(pending) || cur.ex.find(pending); return n ? itemLabel(n) : 'All done — finish and save below'; }

  function ask(t, yes, fn) { $('dlgt').textContent = t; $('dlgy').textContent = yes; $('dlg').hidden = false; $('dlgy').onclick = () => { $('dlg').hidden = true; fn(); }; $('dlgn').onclick = () => $('dlg').hidden = true; }

  /* today events */
  const vt = $('v-today');
  vt.addEventListener('input', e => { const t = e.target;
    if (t.dataset.c) { cur.ex[+t.dataset.e][t.dataset.c] = t.value; save(); return; }
    if (t.dataset.f) { const s = cur.ex[+t.dataset.e].sets[+t.dataset.s]; s[t.dataset.f] = t.value; if (t.dataset.f === 'kg') t.classList.toggle('chg', s.tk !== '' && t.value !== '' && String(t.value) !== String(s.tk)); save(); } });
  vt.addEventListener('change', e => { const t = e.target;
    if (t.dataset.rest != null) { cur.ex[+t.dataset.rest].rest = +t.value; save(); }
    if (t.dataset.mode != null) { cur.ex[+t.dataset.mode].name = t.value; save(); renderToday(); } });
  vt.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.s) { const s = b.dataset.s; if (doneCount(cur)) ask('Start ' + s + '? The unsaved workout on screen will be cleared. Finish & save it first to keep it.', 'Start ' + s, () => loadSession(s)); else loadSession(s); return; }
    if (b.dataset.info) return openInfo(b.dataset.info);
    if (b.id === 'addex') return openPicker({ title: 'Add an exercise', onPick: id => { if (!cur) cur = { id: Date.now().toString(36), date: today(), start: Date.now(), session: 'Custom', ex: [] }; const k = cur.ex.findIndex(z => z.finisher); const ex = buildEx([id], 3, id); k >= 0 ? cur.ex.splice(k, 0, ex) : cur.ex.push(ex); save(); renderToday(); } });
    if (b.id === 'finish') { if (!doneCount(cur)) { $('msg').textContent = 'Tick at least one set or cardio before saving.'; return; } toHist(cur); cur = null; save(); stopTimer('Workout saved. Nice work.'); location.hash = '#history'; return; }
    if (b.id === 'discard') { if (cur) ask('Discard this workout? Ticked sets are not saved.', 'Discard', () => { cur = null; save(); stopTimer(); renderToday(); }); return; }
    if (b.dataset.tick) { const [i, j] = b.dataset.tick.split('-').map(Number), ex = cur.ex[i], s = ex.sets[j];
      if (!s.done) { if (s.kg === '' && s.tk !== '') s.kg = s.tk; if (s.reps === '') s.reps = s.tr ?? ''; s.done = true; s.t = Date.now();
        if (s.tk !== '' && String(s.kg) !== String(s.tk)) ex.sets.slice(j + 1).forEach(n => { if (!n.done && String(n.kg) === String(n.tk)) n.kg = s.kg; });
        unlock(); save(); renderToday(); startRest(ex.rest, nextLabel(i)); }
      else { s.done = false; save(); renderToday(); } return; }
    if (b.dataset.cdone) { const i = +b.dataset.cdone, ex = cur.ex[i]; ex.done = !ex.done; if (ex.done && T && T.ex === i) stopTimer('Cardio done. Add your numbers, then save the workout.'); save(); renderToday(); return; }
    if (b.dataset.ctimer) { const i = +b.dataset.ctimer, ex = cur.ex[i]; unlock(); run([{ l: ex.name, s: Math.max(1, +ex.min || ex.tmin) * 60, k: 'easy' }], ex.name, i); return; }
    if (b.dataset.prog) { const i = +b.dataset.prog, ex = cur.ex[i], ph = [{ l: 'Warm-up', s: 300, k: 'easy' }];
      for (let k = 1; k <= ex.n; k++) { ph.push({ l: 'HARD ' + k + ' of ' + ex.n, s: ex.hard, k: 'hard' }); ph.push({ l: 'Easy ' + k + ' of ' + ex.n, s: ex.easy, k: 'easy' }); }
      ph.push({ l: 'Cool-down', s: 300, k: 'easy' }); unlock(); run(ph, ex.name + ' intervals', i); return; }
    if (b.dataset.swap) { const i = +b.dataset.swap, ex = cur.ex[i]; cur.ex[i] = buildEx(ex.pair, ex.n || ex.sets.length, ex.pair.find(z => z !== ex.id)); save(); renderToday(); }
    if (b.dataset.add) { const ex = cur.ex[+b.dataset.add], p = ex.sets[ex.sets.length - 1] || {}; ex.sets.push({ kg: p.kg ?? '', reps: p.tr ?? p.reps ?? '', tk: p.tk ?? '', tr: p.tr, done: false }); save(); renderToday(); }
    if (b.dataset.del) { const ex = cur.ex[+b.dataset.del]; if (ex.sets.length > 1) { ex.sets.pop(); save(); renderToday(); } }
    if (b.dataset.up) { const i = +b.dataset.up; [cur.ex[i - 1], cur.ex[i]] = [cur.ex[i], cur.ex[i - 1]]; save(); renderToday(); }
    if (b.dataset.rm) { const i = +b.dataset.rm; ask('Remove ' + cur.ex[i].name + ' from this workout?', 'Remove', () => { cur.ex.splice(i, 1); save(); renderToday(); }); }
  });
  function startRest(sec, lab) { run([{ l: 'Resting', s: sec, k: '' }], lab); }
  $('minus').onclick = () => { if (T) { T.endAt = Math.max(Date.now() + 1000, T.endAt - 15000); lsSet('ll-timer', T); tick(); } };
  $('plus').onclick = () => { if (T) { T.endAt += 15000; T.ph[T.i].s += 15; lsSet('ll-timer', T); tick(); } };
  $('skip').onclick = () => { if (T && T.ph.length > 1 && nextPhase()) return tick(); stopTimer(T ? (T.ex != null ? 'Timer stopped.' : 'Rest skipped. Next up <b>' + esc(T.after) + '</b>') : null); };

  /* ---------- EXERCISE LIBRARY ---------- */
  let libQ = '', libG = 'All', libMine = true, io = null;
  function libList(pool, q, g, mine) {
    const s = (q || '').toLowerCase();
    return LIBRARY.filter(e => (!pool || e.pool === pool) && (!g || g === 'All' || e.group === g) && (!mine || !S || S.equip.includes(e.equip) || e.kind === 'cardio') && (!s || (e.name + ' ' + e.group + ' ' + (Plan.POOL_NAMES[e.pool] || '')).toLowerCase().includes(s)));
  }
  const cardsHTML = list => list.length ? `<div class="grid">${list.map(e => `<button class="card" data-pick="${e.id}"><div class="fbox" data-lazy="${e.id}"></div><b>${esc(e.name)}</b><span>${esc(EQUIP[e.equip] || '')} · ${esc(Plan.POOL_NAMES[e.pool] || e.group)}</span></button>`).join('')}</div>` : '<div class="empty">No exercises match.</div>';
  /* Animate only the cards on screen. */
  function lazyFigs(root) {
    if (io) io.disconnect();
    io = new IntersectionObserver(es => es.forEach(en => { const el = en.target;
      if (en.isIntersecting && !el._stop) el._stop = Figure.mount(el, X(el.dataset.lazy));
      else if (!en.isIntersecting && el._stop) { el._stop(); el._stop = null; } }), { rootMargin: '120px' });
    root.querySelectorAll('[data-lazy]').forEach(el => io.observe(el));
  }
  function renderLib() {
    const v = $('v-lib');
    v.innerHTML = `<div class="top"><div><h1>Exercises</h1><div class="meta">${LIBRARY.length} exercises with animated demos. Tap one for how-to cues.</div></div></div>
      <div class="lib-tools"><input id="lq" type="search" placeholder="Search, e.g. row, glutes, dumbbell" value="${esc(libQ)}" aria-label="Search exercises">
      <div class="scroll" id="lg">${['All', ...GROUPS].map(g => `<button class="chip ${g === libG ? 'on' : ''}" data-g="${g}">${g}</button>`).join('')}${S ? `<button class="chip ${libMine ? 'on' : ''}" data-mine="1">My equipment only</button>` : ''}</div></div>
      <div id="lres"></div>`;
    const draw = () => { $('lres').innerHTML = cardsHTML(libList(null, libQ, libG, libMine && S)); lazyFigs($('lres')); };
    draw();
    $('lq').oninput = e => { libQ = e.target.value; draw(); };
    $('lg').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.g) libG = b.dataset.g; if (b.dataset.mine) libMine = !libMine; renderLib(); };
    $('lres').onclick = e => { const b = e.target.closest('[data-pick]'); if (b) openInfo(b.dataset.pick); };
  }

  /* ---------- sheet: exercise info and pickers ---------- */
  function openSheet(html) { stops.splice(0).forEach(f => f()); $('sheet-in').innerHTML = html; $('sheet').hidden = false; $('sheet-in').scrollTop = 0; }
  function closeSheet() { stops.splice(0).forEach(f => f()); $('sheet').hidden = true; $('sheet-in').innerHTML = ''; if (io) io.disconnect(); if (!$('v-lib').hidden) lazyFigs($('lres')); }
  $('sheet').addEventListener('click', e => { if (e.target.id === 'sheet' || e.target.closest('[data-close]')) closeSheet(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('sheet').hidden) closeSheet(); });
  function openInfo(id) {
    const x = X(id), l = Plan.lastOf(hist, id), best = Plan.bestOf(hist, id), r = S ? Plan.range(S, x) : null;
    openSheet(`<div class="big" id="bigfig"></div><h2 id="sh-title">${esc(x.name)}</h2>
      <div class="tags" style="margin:8px 0"><span>${esc(x.group)}</span><span>${esc(EQUIP[x.equip])}</span><span>${esc(Plan.POOL_NAMES[x.pool])}</span>${r && x.kind !== 'cardio' ? `<span>${r[0]}–${r[1]}${x.kind === 'hold' ? ' s' : ' reps'}${x.per ? ' ' + esc(x.per) : ''}</span>` : ''}</div>
      <ol>${x.cues.map(c => `<li>${esc(c)}</li>`).join('')}</ol>
      ${l ? `<p class="meta">Last time (${esc(nice(l.date))}): ${esc(l.sets.map(s => (s[0] === '' ? 'bw' : s[0]) + '×' + s[1]).join(', '))}${best != null ? ' · best ' + best + ' kg' : ''}</p>` : ''}
      <div class="acts">${S && x.kind !== 'cardio' ? '<button class="prim" id="sh-add">Add to today</button>' : ''}<button data-close>Close</button></div>`);
    stops.push(Figure.mount($('bigfig'), x));
    const a = $('sh-add'); if (a) a.onclick = () => { if (!cur) cur = { id: Date.now().toString(36), date: today(), start: Date.now(), session: 'Custom', ex: [] }; const k = cur.ex.findIndex(z => z.finisher); const ex = buildEx([id], 3, id); k >= 0 ? cur.ex.splice(k, 0, ex) : cur.ex.push(ex); save(); closeSheet(); location.hash = '#today'; route(); };
  }
  /* Pick an exercise: opts {title, pool?, onPick(id)} */
  function openPicker(opts) {
    let all = !opts.pool, q = '';
    const draw = () => { $('pres').innerHTML = cardsHTML(libList(all ? null : opts.pool, q, 'All', !!S).filter(e => e.kind !== 'cardio')); lazyFigs($('pres')); };
    openSheet(`<h2 id="sh-title">${esc(opts.title)}</h2>
      <div class="lib-tools"><input id="pq" type="search" placeholder="Search" aria-label="Search exercises">${opts.pool ? `<div class="scroll"><button class="chip on" id="pall">Show all exercises</button></div>` : ''}</div>
      <div id="pres"></div><div class="acts"><button data-close>Cancel</button></div>`);
    draw();
    $('pq').oninput = e => { q = e.target.value; draw(); };
    const pa = $('pall'); if (pa) { pa.classList.toggle('on', all); pa.onclick = () => { all = !all; pa.classList.toggle('on', all); draw(); }; }
    $('pres').onclick = e => { const b = e.target.closest('[data-pick]'); if (b) { closeSheet(); opts.onPick(b.dataset.pick); } };
  }

  /* ---------- HISTORY ---------- */
  function cardTxt(e) { if (e.type === 'intervals') return e.name + ' intervals (' + e.hard + '/' + e.easy + ' × ' + e.n + ')' + (e.dist ? ', ' + e.dist + ' m' : '') + (e.hr ? ', avg HR ' + e.hr : '');
    return e.name + ': ' + (e.min || '?') + ' min' + (e.name === 'Incline walk' ? (e.inc ? ', incline ' + e.inc : '') + (e.spd ? ', speed ' + e.spd : '') : e.lvl ? ', level ' + e.lvl : '') + (e.hr ? ', avg HR ' + e.hr : ''); }
  function asText(w, head = true) {
    const lines = w.ex.map(e => isCard(e) ? (e.done ? cardTxt(e) : null) : e.sets.length ? e.name + ': ' + e.sets.map(q => (q.kg === '' ? 'bw' : q.kg) + 'x' + q.reps).join(', ') : null).filter(Boolean);
    return (head ? w.session + ' — ' + nice(w.date) + '\n' : '') + (lines.join('\n') || 'Nothing ticked');
  }
  function csv() {
    const q = v => /[",\n]/.test(String(v ?? '')) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v ?? '');
    const rows = [['Date', 'Session', 'Exercise', 'Set', 'kg', 'Reps', 'Notes']];
    for (const w of [...hist].reverse()) for (const e of w.ex) {
      if (isCard(e)) rows.push([w.date, w.session, e.type === 'intervals' ? e.name + ' intervals' : e.name, '', '', '', cardTxt(e).replace(/^[^:]*:\s*/, '')]);
      else e.sets.forEach((s, i) => rows.push([w.date, w.session, e.name, i + 1, s.kg, s.reps, s.tk !== '' && s.tk != null && String(s.kg) !== String(s.tk) ? 'target ' + s.tk : '']));
    }
    return rows.map(r => r.map(q).join(',')).join('\n');
  }
  function renderHist() {
    const v = $('v-hist');
    v.innerHTML = `<div class="top"><div><h1>History</h1><div class="meta">${hist.length} workout${hist.length === 1 ? '' : 's'} saved on this device</div></div>${hist.length ? '<button id="csv">Export CSV</button>' : ''}</div>
      ${hist.length ? hist.slice(0, 100).map((w, i) => { const n = w.ex.reduce((a, e) => a + (e.sets ? e.sets.length : 0), 0);
        return `<details class="hw"><summary>${esc(w.session)}<span>${esc(nice(w.date))}${n ? ' · ' + n + ' sets' : ''}${w.ex.some(isCard) ? ' · cardio' : ''}</span></summary><pre>${esc(asText(w, false))}</pre>
        <div class="hwb"><button data-copy="${i}">Copy as text</button><button class="ghost" data-hdel="${i}">Delete</button></div></details>`; }).join('') : '<div class="empty">Finish a workout and it lands here.</div>'}`;
  }
  $('v-hist').addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'csv') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv()], { type: 'text/csv' })); a.download = 'liftloop-' + today() + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
    if (b.dataset.copy != null) { try { await navigator.clipboard.writeText(asText(hist[+b.dataset.copy])); b.textContent = 'Copied'; } catch (er) { b.textContent = 'Select the text above to copy'; } setTimeout(() => b.textContent = 'Copy as text', 1800); }
    if (b.dataset.hdel != null) { const w = hist[+b.dataset.hdel]; ask('Delete the ' + w.session + ' from ' + nice(w.date) + '?', 'Delete', () => { hist = hist.filter(h => h !== w); lsSet('ll-hist', hist); renderHist(); }); }
  });

  /* ---------- PLAN ---------- */
  function newDraft() { return S ? { split: S.split, goal: S.goal, equip: [...S.equip], week: { ...S.week }, finisher: S.finisher, finMin: S.finMin } : { split: 'ul', goal: 'muscle', equip: ['machine', 'cable', 'bb', 'db', 'bw', 'cardio'], week: { ...Plan.DEFAULT_WEEK.ul }, finisher: true, finMin: 10 }; }
  const CYCLE = ['lift', 'cardio', 'easy', 'rest'];
  function weekHTML(wk, attr) { return `<div class="week">${DAYS.map(([d, n]) => `<button class="${wk[d]}" ${attr}="${d}" aria-label="${n}: ${Plan.DAY_TYPES[wk[d]]}. Tap to change."><b>${n}</b>${{lift:'Lift',cardio:'HIIT',easy:'Easy',rest:'Rest'}[wk[d]]}</button>`).join('')}</div>`; }
  function renderPlan() {
    const v = $('v-plan');
    if (!S || draft) {
      const D = draft = draft || newDraft();
      v.innerHTML = `<div class="top"><div><h1>${S ? 'Change your plan' : 'Build your plan'}</h1><div class="meta">Choose how you like to train. You can change any exercise afterwards.</div></div></div>
        <h3>Split</h3><div class="opts">${Object.entries(Plan.SPLITS).map(([k, s]) => `<button class="opt ${D.split === k ? 'on' : ''}" data-split="${k}"><b>${s.name}</b><span>${s.blurb}</span></button>`).join('')}</div>
        <h3>Goal</h3><div class="opts">${Object.entries(Plan.GOALS).map(([k, g]) => `<button class="opt ${D.goal === k ? 'on' : ''}" data-goal="${k}"><b>${g.name}</b><span>${g.c[0]}–${g.c[1]} reps on big lifts, ${g.i[0]}–${g.i[1]} on small ones</span></button>`).join('')}</div>
        <h3>Equipment you have</h3><div class="sess">${Object.entries(EQUIP).map(([k, n]) => `<button class="chip ${D.equip.includes(k) ? 'on' : ''}" data-eq="${k}">${n}</button>`).join('')}</div>
        <h3>Your week</h3><p class="note">Tap a day to switch between lift, HIIT (intervals), easy cardio and rest.</p>${weekHTML(D.week, 'data-day')}
        <h3>Cardio finisher</h3><div class="sess"><button class="chip ${D.finisher ? 'on' : ''}" data-fin="1">${D.finisher ? 'On' : 'Off'}: incline walk after lifting</button>
          ${D.finisher ? [5, 10, 15, 20].map(m => `<button class="chip ${D.finMin === m ? 'on' : ''}" data-finmin="${m}">${m} min</button>`).join('') : ''}</div>
        <div class="fin" style="margin-top:22px"><button class="prim" id="build">${S ? 'Rebuild my plan' : 'Build my plan'}</button>${S ? '<button class="ghost" id="cancel">Cancel</button>' : ''}</div>
        ${S ? '<p class="note">Rebuilding picks fresh exercises for every slot. Your history stays.</p>' : ''}`;
      return;
    }
    const sp = Plan.SPLITS[S.split];
    v.innerHTML = `<div class="top"><div><h1>Your plan</h1><div class="meta">${esc(sp.name)} · ${esc(Plan.GOALS[S.goal].name)} · ${S.equip.map(k => EQUIP[k]).join(', ')}</div></div><button id="edit">Change</button></div>
      <h3>Week</h3><p class="note">Tap a day to change it. A missed lifting day carries over to the next day until you log it.</p>${weekHTML(S.week, 'data-sday')}
      ${S.plan.order.map(name => `<h3>${esc(name)}</h3><div class="ex">${S.plan.sessions[name].map((sl, i) => `<div class="slot"><div><div class="pn">${esc(Plan.POOL_NAMES[sl.pool] || 'Extra')} · <select data-sets="${esc(name)}|${i}" aria-label="Sets">${[1, 2, 3, 4, 5].map(n => `<option ${n === sl.sets ? 'selected' : ''}>${n}</option>`).join('')}</select> sets</div>
        <div class="pr">${sl.pair.map((id, k) => `<button data-slot="${esc(name)}|${i}|${k}">${esc(X(id).name)}</button>`).join('')}${sl.pair.length < 2 ? `<button class="ghost" data-slot="${esc(name)}|${i}|1">+ Alternate</button>` : ''}</div></div>
        <button class="ghost" data-rmslot="${esc(name)}|${i}" aria-label="Remove slot">✕</button></div>`).join('')}
        <div class="exf"><button data-addslot="${esc(name)}">+ Add exercise</button></div></div>`).join('')}
      <p class="note">Each slot alternates between its two exercises, one per session. Tap an exercise to change it.</p>`;
  }
  $('v-plan').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const D = draft;
    if (D) {
      if (b.dataset.split) { D.split = b.dataset.split; D.week = { ...Plan.DEFAULT_WEEK[D.split] }; }
      if (b.dataset.goal) D.goal = b.dataset.goal;
      if (b.dataset.eq) { const k = b.dataset.eq; D.equip = D.equip.includes(k) ? D.equip.filter(x => x !== k) : [...D.equip, k]; }
      if (b.dataset.day) { const d = b.dataset.day; D.week[d] = CYCLE[(CYCLE.indexOf(D.week[d]) + 1) % 4]; }
      if (b.dataset.fin) D.finisher = !D.finisher;
      if (b.dataset.finmin) D.finMin = +b.dataset.finmin;
      if (b.id === 'cancel') draft = null;
      if (b.id === 'build') { if (!D.equip.length) D.equip = ['bw'];
        const go = () => { S = { ...D, plan: Plan.buildPlan(D.split, D.equip) }; draft = null; saveS(); if (cur && !doneCount(cur)) { cur = null; save(); } autoOpen(); renderPlan(); };
        if (S) ask('Rebuild your plan? Every slot gets fresh exercises. Your history stays.', 'Rebuild', go); else go(); return; }
      renderPlan(); return;
    }
    if (b.id === 'edit') { draft = newDraft(); renderPlan(); return; }
    if (b.dataset.sday) { const d = b.dataset.sday; S.week[d] = CYCLE[(CYCLE.indexOf(S.week[d]) + 1) % 4]; saveS(); renderPlan(); return; }
    if (b.dataset.slot) { const [name, i, k] = b.dataset.slot.split('|'), sl = S.plan.sessions[name][+i];
      openPicker({ title: 'Choose for ' + (Plan.POOL_NAMES[sl.pool] || 'this slot'), pool: sl.pool, onPick: id => { sl.pair[+k] = id; sl.pair = [...new Set(sl.pair)]; saveS(); renderPlan(); } }); return; }
    if (b.dataset.rmslot) { const [name, i] = b.dataset.rmslot.split('|'); ask('Remove this slot from ' + name + '?', 'Remove', () => { S.plan.sessions[name].splice(+i, 1); saveS(); renderPlan(); }); return; }
    if (b.dataset.addslot) { const name = b.dataset.addslot; openPicker({ title: 'Add to ' + name, onPick: id => { S.plan.sessions[name].push({ pool: X(id).pool, sets: 3, pair: [id] }); saveS(); renderPlan(); } }); }
  });
  $('v-plan').addEventListener('change', e => { const t = e.target; if (t.dataset.sets) { const [name, i] = t.dataset.sets.split('|'); S.plan.sessions[name][+i].sets = +t.value; saveS(); } });

  /* ---------- start ---------- */
  const tm = lsGet('ll-timer'); if (tm && tm.ph && tm.endAt) { T = tm; tickT = setInterval(tick, 250); tick(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (T) { wl = null; wake(); tick(); }
    if (S && ((cur && cur.date !== today()) || (!cur && !doneToday()))) { autoOpen(); if (!$('v-today').hidden) renderToday(); } });
  autoOpen(); route();
})();
