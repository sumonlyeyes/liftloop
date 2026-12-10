# LiftLoop — notes for Claude Code

A gym workout logger with a big rest timer, built as a pet project. It started as a personal tracker and was turned into a general app: people pick how they train, and the app works out what to lift each day.

## Run it

No build step. Open `index.html` in a browser, or serve the folder (better: the manifest and clipboard need http):

```
npx serve .
```

## What it does

- **Plan builder** (`#plan`): split (upper/lower, full body, push/pull/legs), goal (muscle, strength, endurance → rep ranges and rest times), equipment the person has, which days are lift / HIIT / easy cardio / rest, optional cardio finisher. Generates a plan where each **slot** holds a **pair** of exercises from the same pool; the pair alternates session to session. Every slot can be edited (change either exercise, sets, add an alternate, remove, add new).
- **Today** (`#today`): opens on today's session automatically. A missed lifting day carries over until it's logged, even onto cardio or rest days. Each exercise shows the target from **double progression** (all sets at the top of the range → +2.5 kg, or +5 kg on leg machines/barbell legs, and back to the bottom of the range; otherwise same weight, +1 rep per set). The weight box is prefilled with the target and editable; changing it carries the new weight to the remaining sets. Ticking a set starts the rest countdown in the sticky dock (beeps and vibrates at zero, ±15 s, skip). Cardio finisher with a countdown; HIIT day with a full interval program timer (5 min warm-up, hard/easy rounds that get harder every two weeks, 5 min cool-down).
- **Exercises** (`#library`): ~90 exercises with an animated stick-figure demo and 3 how-to cues each. Search, filter by muscle group and by the person's equipment.
- **History** (`#history`): saved workouts, copy as text, export CSV.

## Files

| File | What's in it |
| --- | --- |
| `index.html` | Shell: timer dock, four views, bottom tabs, sheet, confirm dialog |
| `styles.css` | All styles. Light and dark via `light-dark()` |
| `src/exercises.js` | `LIBRARY` (the exercise list), `EQUIP`, `GROUPS`. Add exercises here |
| `src/figure.js` | `Figure.mount(el, exercise)` — the animations. Each movement pattern is two poses |
| `src/plan.js` | `Plan`: splits, goals, plan generation, targets, rotation, weekly schedule. No DOM |
| `src/app.js` | All UI and the timer |

Everything is plain scripts sharing globals (`LIBRARY`, `Figure`, `Plan`), loaded in that order. No framework, no dependencies.

## Data (localStorage)

- `ll-settings` — `{split, goal, equip[], week{0..6: lift|cardio|easy|rest}, finisher, finMin, plan:{order[], sessions{name:[{pool, sets, pair:[exerciseId]}]}}}`
- `ll-current` — the workout in progress: `{id, date, session, ex:[...]}`. Lifting items: `{id, name, pair, n, kind, rest, why, sets:[{kg, reps, tk, tr, done}]}` (`tk`/`tr` = target kg/reps). Cardio: `{type:'cardio', name, min, inc, spd, lvl, hr, done, finisher}`. Intervals: `{type:'intervals', name, wk, hard, easy, n, dist, hr, done}`.
- `ll-hist` — finished workouts, newest first, same shape with only the ticked sets.
- `ll-timer` — running timer `{ph:[{l, s, k}], i, endAt, after, ex}` so it survives a reload.

Dates are local `YYYY-MM-DD` strings (never `toISOString`, which is UTC).

## Adding an exercise

In `src/exercises.js`:

```js
E('Cable row (wide grip)', 'rowseat', 'cable', 'Back', 'hpull', 'c', ['Cue one', 'Cue two', 'Cue three']);
```

Arguments: name, animation pattern (see `Figure.patterns`), equipment key, muscle group, pool (which plan slot it can fill), kind (`c` compound, `i` isolation, `core`, `hold` = seconds, `cardio`), cues. Options: `{per: 'per leg'}`, `{at: 'n' | 'p'}` to draw the load on the shoulders or hips. Order within a pool = preference when a plan is generated.

## Adding an animation

In `src/figure.js`, add an entry to `P` with poses `a` and `b`. Build poses from a base (`STAND`, `SEAT`, `LIE`, `HINGE`, `PLANK`, `BENCH`, `ROWSEAT`) with `pose(base, {joint: [x, y]})`; far limbs follow the near ones unless given. The box is 120×120 with the floor at y≈108, facing right. Optional: `props` (bench, seat, recline, bar, plat, pad, tread, bike, erg), `anchor` for cable lines, `feet: 1`, `period` in ms.

## Ideas / roadmap

- Make it installable offline: add a service worker (manifest is already there).
- Swap the stick figures for richer animations (Lottie, or recorded clips) — keep `Figure.mount(el, exercise)` as the seam.
- Accounts and sync across devices (e.g. Supabase or Firebase) instead of localStorage.
- Native app: port to React Native / Expo; `plan.js` and `exercises.js` are UI-free and can move over as they are.
- Progress charts per exercise (best weight, volume), personal records.
- Deload weeks (every 8th week, or after two weaker sessions in a row).
- Per-exercise weight caps and notes (e.g. "don't go above 120 kg on leg press").
- Plate calculator, warm-up set suggestions, supersets.
- Tests for `plan.js` (targets, rotation, carry-over).

## Things to keep

- Targets are suggestions: the weight box must stay editable, and a changed weight carries to the next sets.
- Rest timer works off a stored end time, so it stays right if the phone sleeps.
- `prefers-reduced-motion`: animations show a still before/after instead.
- 44 px touch targets, 16 px+ inputs (no iOS zoom).
