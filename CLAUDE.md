# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# LiftLoop — notes for Claude Code

A gym workout logger with a big rest timer, built as a pet project. It started as a personal tracker and was turned into a general app: people pick how they train, and the app works out what to lift each day.

## Run it

The whole app is one file, `index.html`. Open it directly in a browser (works from `file://` and offline; only the Google Fonts link needs the network, and it falls back to system fonts). No build step: edit `index.html` and reload.

There is no build, lint or test tooling (and no Node on this machine). To check a change, open the repo's `index.html` from disk (a `file://` URL) in the browser pane and reload after each edit. Don't try to serve the folder with a local HTTP server: macOS privacy protection stops `/usr/bin/ruby` and similar tools from reading `~/Documents`, so they return 500s. The plan logic is reachable from the console as `window.Plan` (e.g. `Plan.target(...)`, `Plan.buildPlan(...)`, `Plan.todaysPlan(...)`), which is the easiest way to exercise it without clicking through the UI. Start from a clean state with `localStorage.clear()`.

## What it does

- **Plan builder** (`#plan`): split (upper/lower, full body, push/pull/legs), goal (muscle, strength, endurance → rep ranges and rest times), equipment the person has, which days are lift / HIIT / easy cardio / rest, cardio type (incline walk, running, elliptical, cycling), optional cardio finisher, and optional age and body weight (stored only; nothing uses them yet). Age, weight and cardio type can be changed on the saved plan without rebuilding. Generates a plan where each **slot** holds a **pair** of exercises from the same pool; the pair alternates session to session. Every slot can be edited (change either exercise, sets, add an alternate, remove, add new).
- **Today** (`#today`): opens on today's session automatically. A missed lifting day carries over until it's logged, even onto cardio or rest days (only days since the plan was created count). If every weekday is rest, Today offers no workout (a message links to the plan); ticked or hand-added workouts are still shown. Each exercise shows the target from **double progression** (all sets at the top of the range → +2.5 kg, or +5 kg on leg machines/barbell legs, and back to the bottom of the range; otherwise same weight, +1 rep per set). The weight box is prefilled with the target and editable; changing it carries the new weight to the remaining sets. Ticking a set starts the rest countdown in the sticky dock (beeps and vibrates at zero, ±15 s, skip). Cardio finisher with a countdown; HIIT day with a full interval program timer (5 min warm-up, hard/easy rounds that get harder every two weeks, 5 min cool-down).
- **Exercises** (`#library`): ~90 exercises with an animated stick-figure demo and 3 how-to cues each. Search, filter by muscle group and by the person's equipment. People can add their own strength or core exercises, borrowing a built-in movement's animation (or none), and delete them.
- **History** (`#history`): saved workouts, copy as text, export CSV, save and restore a JSON backup (restore is also offered on first-run setup).

- **First-time guide**: a welcome card on first-run setup, then a spotlight tour of Today and the tabs after the first plan is built (`WELCOME` / `TOUR` steps in `APP`). Replay with "How to use the app" on the Plan tab.

## Files

Everything lives in `index.html`. Each section starts with a `/* ===== NAME ... ===== */` banner — search for it:

| Section | What's in it |
| --- | --- |
| `STYLES` (`<style>`) | All styles. Light and dark via `light-dark()` |
| HTML body | Shell: timer dock, four views, tab bar / side rail, sheet, confirm dialog |
| `EXERCISES` script | `LIBRARY` (the exercise list), `EQUIP`, `GROUPS`. Add exercises here |
| `FIGURE` script | `Figure.mount(el, exercise)` — the animations |
| `PLAN` script | `Plan`: splits, goals, plan generation, targets, rotation, weekly schedule. No DOM |
| `APP` script | All UI and the timer |

The four scripts are plain `<script>` blocks sharing globals (`LIBRARY`, `Figure`, `Plan`), in that order; each block wraps itself in an IIFE and exports only via `window.X = ...` (`LIBRARY`/`EQUIP`/`GROUPS`, `Figure`, and the export list at the end of `PLAN`), so a new helper another block needs must be added to that export. The `APP` script reads and writes storage only through its `lsGet` / `lsSet` helpers. No framework, no dependencies, no build. The tab icon is an inline data-URI SVG; there is no web manifest (it can't work from `file://`).

## Data (localStorage)

- `ll-settings` — `{split, goal, equip[], week{0..6: lift|cardio|easy|rest}, finisher, finMin, since, cardio, age, kg, plan:{order[], sessions{name:[{pool, sets, pair:[exerciseId]}]}}}`
- `ll-current` — the workout in progress: `{id, date, session, ex:[...]}`. Lifting items: `{id, name, pair, n, kind, rest, why, sets:[{kg, reps, tk, tr, done}]}` (`tk`/`tr` = target kg/reps). Cardio: `{type:'cardio', name, min, inc, spd, lvl, hr, done, finisher}`. Intervals: `{type:'intervals', name, wk, hard, easy, n, dist, hr, done}`.
- `ll-hist` — finished workouts, newest first, same shape with only the ticked sets.
- `ll-custom` — the person's own exercises, same shape as `LIBRARY` entries plus `custom: true`, ids `custom-…`. `APP` pushes them into `LIBRARY` and `Plan.BY_ID` at start. `pattern: ''` means no demo.
- `ll-tour` — first-time guide state: `'welcome'` once the first card was read, `'done'` once finished or skipped. Per device, so not in backups.
- `ll-timer` — running timer `{ph:[{l, s, k}], i, endAt, after, ex}` so it survives a reload.
- `ll-skip` — date (`YYYY-MM-DD`) the person discarded today's workout, so it doesn't auto-open again that day.

A backup file is `{app:'liftloop', date, data:{key: value}}` for the keys in `BACKUP_KEYS` (all but `ll-timer`). A new stored key goes in that list, and `readBackup` should check it.

Dates are local `YYYY-MM-DD` strings (never `toISOString`, which is UTC).

## Adding an exercise

In the `EXERCISES` script in `index.html`:

```js
E('Cable row (wide grip)', 'rowseat', 'cable', 'Back', 'hpull', 'c', ['Cue one', 'Cue two', 'Cue three']);
```

Arguments: name, animation pattern (see `Figure.patterns`), equipment key, muscle group, pool (which plan slot it can fill), kind (`c` compound, `i` isolation, `core`, `hold` = seconds, `cardio`), cues. Options: `{per: 'per leg'}`, `{at: 'n' | 'p'}` to draw the load on the shoulders or hips. Order within a pool = preference when a plan is generated.

## Adding an animation

In the `FIGURE` script in `index.html`, add an entry to `P` with key poses `a` and `b` (or `cyc: u => pose` for a looping cardio cycle). A pose is a small rig, not joint positions: hip `p` (or neck `n` when the shoulders stay put), torso angle `t` (0 upright, 90 pointing right), optional spine curl `c`, then each limb as a target (`a1` ankle, `w1` / `wn1` / `wt1` wrist), solved with fixed bone lengths, or as angles (`L1`, `A1`, torso-relative `R1`). Far limbs (`2`) follow the near ones unless given. Start from a base (`ST` standing, `SUP` on a bench, `FLOOR`) with `pose(base, {...})`. The box is 120×120 with the floor at y≈108, facing right; `front: 1` draws a figure facing the viewer (lateral raises, flys). Optional: `props` (names or functions of the solved joints), `anchor` / `anchors` for cable lines, `grip`, `load`, `arc`, `tempo`, `period` in ms, `zoom`. The comment at the top of the `FIGURE` script lists every field. Keep limbs honest: bone lengths never change, knees bend forward, elbows don't hyperextend.

## Ideas / roadmap

- Make it installable as a phone app: needs hosting over https plus a web manifest and service worker.
- Swap the stick figures for richer animations (Lottie, or recorded clips) — keep `Figure.mount(el, exercise)` as the seam.
- Accounts and sync across devices (e.g. Supabase or Firebase) instead of localStorage.
- Native app: port to React Native / Expo; the `PLAN` and `EXERCISES` scripts are UI-free and can move over as they are.
- Progress charts per exercise (best weight, volume), personal records.
- Deload weeks (every 8th week, or after two weaker sessions in a row).
- Per-exercise weight caps and notes (e.g. "don't go above 120 kg on leg press").
- Plate calculator, warm-up set suggestions, supersets.
- Tests for the `PLAN` script (targets, rotation, carry-over).

## Things to keep

- Targets are suggestions: the weight box must stay editable, and a changed weight carries to the next sets.
- Rest timer works off a stored end time, so it stays right if the phone sleeps.
- `prefers-reduced-motion`: animations show a still before/after instead.
- 44 px touch targets, 16 px+ inputs (no iOS zoom).
