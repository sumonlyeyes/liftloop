/* Exercise library.
   pool  = the slot an exercise can fill in a plan (exercises in the same pool rotate with each other)
   kind  = c compound, i isolation, core, hold (reps are seconds), cardio (minutes)
   equip = bb barbell, db dumbbells, kb kettlebell, cable, machine, bw bodyweight, cardio
   pattern = which animation in figure.js; at = where the load sits if not in the hands
   Order inside a pool matters: earlier entries are preferred when a plan is built. */
(function () {
  const L = [];
  const E = (name, pattern, equip, group, pool, kind, cues, x = {}) =>
    L.push({ id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), name, pattern, equip, group, pool, kind, cues, ...x });

  /* ---- Legs: quads ---- */
  E('Back squat', 'squat', 'bb', 'Legs', 'quad', 'c', ['Bar on upper back, brace your core', 'Sit down between your heels, knees track over toes', 'Drive up through mid-foot'], { at: 'n' });
  E('Leg press', 'legpress', 'machine', 'Legs', 'quad', 'c', ['Feet shoulder-width, mid-platform', 'Lower until knees reach about 90°', 'Press without locking your knees']);
  E('Goblet squat', 'squat', 'db', 'Legs', 'quad', 'c', ['Hold one dumbbell at your chest', 'Elbows inside the knees at the bottom', 'Keep your chest up']);
  E('Hack squat machine', 'squat', 'machine', 'Legs', 'quad', 'c', ['Back flat on the pad', 'Lower under control', 'Push through the whole foot']);
  E('Front squat', 'squat', 'bb', 'Legs', 'quad', 'c', ['Bar on front of shoulders, elbows high', 'Stay upright as you sit down', 'Drive up chest-first'], { at: 'n' });
  E('Bodyweight squat', 'squat', 'bw', 'Legs', 'quad', 'c', ['Arms forward for balance', 'Hips back and down', 'Stand tall at the top']);
  E('Jump squat', 'squat', 'bw', 'Legs', 'quad', 'c', ['Quarter-to-half squat', 'Jump explosively', 'Land softly and go again']);
  /* lunges & single leg */
  E('Dumbbell forward lunge', 'lunge', 'db', 'Legs', 'lunge', 'c', ['Long step forward', 'Back knee drops toward the floor', 'Push back to standing'], { per: 'per leg' });
  E('Reverse lunge', 'lunge', 'db', 'Legs', 'lunge', 'c', ['Step back, not forward: easier on the knees', 'Front shin stays fairly upright', 'Drive through the front heel'], { per: 'per leg' });
  E('Bulgarian split squat', 'lunge', 'db', 'Legs', 'lunge', 'c', ['Rear foot on a bench', 'Drop straight down', 'Most weight on the front leg'], { per: 'per leg' });
  E('Walking lunge', 'lunge', 'db', 'Legs', 'lunge', 'c', ['Step forward each rep', 'Torso tall', 'Control each landing'], { per: 'per leg' });
  E('Step-up', 'lunge', 'db', 'Legs', 'lunge', 'c', ['Whole foot on the box', 'Push through the top leg only', 'Lower slowly'], { per: 'per leg' });
  E('Bodyweight lunge', 'lunge', 'bw', 'Legs', 'lunge', 'c', ['Hands on hips', 'Back knee toward the floor', 'Alternate legs'], { per: 'per leg' });
  E('Leg extension', 'legext', 'machine', 'Legs', 'quadIso', 'i', ['Pad on lower shins', 'Squeeze your quads at the top', 'Lower for 2–3 seconds']);
  /* ---- Legs: hamstrings & glutes ---- */
  E('Romanian deadlift', 'hinge', 'bb', 'Legs', 'hinge', 'c', ['Soft knees, push hips back', 'Bar slides down your thighs', 'Stop when your hamstrings are stretched']);
  E('Dumbbell Romanian deadlift', 'hinge', 'db', 'Legs', 'hinge', 'c', ['Dumbbells close to your legs', 'Flat back, hips back', 'Squeeze glutes to stand']);
  E('Conventional deadlift', 'hinge', 'bb', 'Legs', 'hinge', 'c', ['Bar over mid-foot', 'Brace, then push the floor away', 'Lock out with your glutes, not your back']);
  E('Kettlebell swing', 'swing', 'kb', 'Legs', 'hinge', 'c', ['Hike the bell back between your legs', 'Snap your hips forward', 'Arms just guide it to chest height']);
  E('Good morning', 'hinge', 'bb', 'Legs', 'hinge', 'c', ['Bar on upper back', 'Hips back with a flat back', 'Go only as low as your hamstrings allow'], { at: 'n' });
  E('Back extension', 'hinge', 'bw', 'Legs', 'hinge', 'c', ['Hips on the pad', 'Lower with a flat back', 'Rise until your body is in a line']);
  E('Hip thrust', 'bridge', 'bb', 'Legs', 'glute', 'c', ['Upper back on a bench, bar on hips', 'Drive hips up, chin tucked', 'Pause and squeeze at the top'], { at: 'p' });
  E('Glute bridge', 'bridge', 'bw', 'Legs', 'glute', 'c', ['Feet flat, knees bent', 'Push through your heels', 'Squeeze glutes at the top']);
  E('Single-leg glute bridge', 'bridge', 'bw', 'Legs', 'glute', 'c', ['One foot planted, other leg up', 'Keep hips level', 'Pause at the top'], { per: 'per leg' });
  E('Lying leg curl', 'legcurl', 'machine', 'Legs', 'hamIso', 'i', ['Pad just above your heels', 'Hips stay down on the bench', 'Lower slowly']);
  E('Seated leg curl', 'legcurl', 'machine', 'Legs', 'hamIso', 'i', ['Thigh pad snug', 'Curl heels under the seat', 'Control the way back']);
  /* ---- Legs: calves ---- */
  E('Standing calf raise', 'calf', 'machine', 'Legs', 'calf', 'i', ['Balls of feet on the edge', 'Full stretch at the bottom', 'Pause at the top']);
  E('Calf raise on the leg press', 'calf', 'machine', 'Legs', 'calf', 'i', ['Balls of feet at the bottom of the plate', 'Knees straight but not locked', 'Full range each rep']);
  E('Dumbbell calf raise', 'calf', 'db', 'Legs', 'calf', 'i', ['Stand on a step', 'Hold dumbbells at your sides', 'Slow on the way down']);
  E('Bodyweight calf raise', 'calf', 'bw', 'Legs', 'calf', 'i', ['Hold a wall for balance', 'Rise all the way up', 'Try single-leg when easy']);

  /* ---- Chest ---- */
  E('Barbell bench press', 'bench', 'bb', 'Chest', 'hpush', 'c', ['Shoulder blades pinched, feet planted', 'Lower to mid-chest', 'Press up and slightly back']);
  E('Dumbbell bench press', 'bench', 'db', 'Chest', 'hpush', 'c', ['Dumbbells over your chest', 'Lower to the sides of your chest', 'Press up together']);
  E('Machine chest press', 'chestpress', 'machine', 'Chest', 'hpush', 'c', ['Handles at mid-chest height', 'Press out, don’t lock elbows', 'Slow return']);
  E('Push-up', 'pushup', 'bw', 'Chest', 'hpush', 'c', ['Hands under shoulders, body in a line', 'Chest to just above the floor', 'Push the floor away']);
  E('Incline dumbbell press', 'bench', 'db', 'Chest', 'ipush', 'c', ['Bench at 30°', 'Lower to upper chest', 'Press up over your face']);
  E('Incline machine press', 'chestpress', 'machine', 'Chest', 'ipush', 'c', ['Seat so handles line up with upper chest', 'Press up and out', 'Control the return']);
  E('Incline barbell bench press', 'bench', 'bb', 'Chest', 'ipush', 'c', ['Bench at 30°', 'Bar to upper chest', 'Elbows slightly tucked']);
  E('Incline push-up', 'pushup', 'bw', 'Chest', 'ipush', 'c', ['Hands on a bench or counter', 'Body straight', 'Lower the surface as you get stronger']);
  E('Pec deck', 'fly', 'machine', 'Chest', 'fly', 'i', ['Slight bend in the elbows', 'Hug the handles together', 'Feel the stretch on the way back']);
  E('Cable fly', 'fly', 'cable', 'Chest', 'fly', 'i', ['Step forward, slight lean', 'Arc your hands together', 'Control the stretch'], {});
  E('Dumbbell fly', 'fly', 'db', 'Chest', 'fly', 'i', ['Lying on a bench', 'Wide arc, soft elbows', 'Stop at a comfortable stretch']);

  /* ---- Back ---- */
  E('Lat pulldown', 'pulldown', 'cable', 'Back', 'vpull', 'c', ['Thighs locked under the pad', 'Pull the bar to your upper chest', 'Elbows down and back']);
  E('Pull-up', 'pullup', 'bw', 'Back', 'vpull', 'c', ['Hands just wider than shoulders', 'Pull your chest to the bar', 'Lower all the way']);
  E('Close-grip pulldown', 'pulldown', 'cable', 'Back', 'vpull', 'c', ['Neutral handle', 'Lean back slightly', 'Pull to your chest']);
  E('Assisted pull-up machine', 'pullup', 'machine', 'Back', 'vpull', 'c', ['More assistance = easier', 'Chest up to the handles', 'Slow on the way down']);
  E('Chin-up', 'pullup', 'bw', 'Back', 'vpull', 'c', ['Palms facing you', 'Chin over the bar', 'No swinging']);
  E('Straight-arm pulldown', 'pulldown', 'cable', 'Back', 'vpull', 'i', ['Arms nearly straight', 'Sweep the bar to your thighs', 'Feel your lats work']);
  E('Seated cable row', 'rowseat', 'cable', 'Back', 'hpull', 'c', ['Sit tall, slight knee bend', 'Pull the handle to your lower ribs', 'Squeeze your shoulder blades']);
  E('One-arm dumbbell row', 'rowbent', 'db', 'Back', 'hpull', 'c', ['Hand and knee on a bench', 'Pull the dumbbell to your hip', 'Don’t twist'], { per: 'per arm' });
  E('Chest-supported machine row', 'rowseat', 'machine', 'Back', 'hpull', 'c', ['Chest on the pad', 'Pull elbows back', 'Pause, then lower']);
  E('T-bar row', 'rowbent', 'bb', 'Back', 'hpull', 'c', ['Hinge over the bar, flat back', 'Pull to your chest', 'Count only the plates you add']);
  E('Barbell row', 'rowbent', 'bb', 'Back', 'hpull', 'c', ['Hinge to about 45°', 'Pull the bar to your belly button', 'Lower under control']);
  E('Face pull', 'rowseat', 'cable', 'Shoulders', 'rear', 'i', ['Rope at face height', 'Pull toward your forehead, elbows high', 'Squeeze the back of your shoulders']);

  /* ---- Shoulders ---- */
  E('Machine shoulder press', 'ohp', 'machine', 'Shoulders', 'vpush', 'c', ['Handles at shoulder height', 'Press straight up', 'Don’t arch your back']);
  E('Seated dumbbell shoulder press', 'ohp', 'db', 'Shoulders', 'vpush', 'c', ['Back against the pad', 'Dumbbells start by your ears', 'Press up, slightly together']);
  E('Overhead press', 'ohp', 'bb', 'Shoulders', 'vpush', 'c', ['Squeeze glutes, brace', 'Bar travels close to your face', 'Lock out overhead']);
  E('Arnold press', 'ohp', 'db', 'Shoulders', 'vpush', 'c', ['Start palms facing you', 'Rotate as you press', 'Reverse on the way down']);
  E('Pike push-up', 'pushup', 'bw', 'Shoulders', 'vpush', 'c', ['Hips high, body like an upside-down V', 'Head toward the floor between your hands', 'Press back up']);
  E('Lateral raise', 'raise', 'db', 'Shoulders', 'raise', 'i', ['Slight bend in the elbows', 'Raise out to shoulder height', 'Lead with your elbows']);
  E('Cable lateral raise', 'raise', 'cable', 'Shoulders', 'raise', 'i', ['Cable from the opposite side', 'Raise out to shoulder height', 'Slow on the way down'], {});
  E('Lateral raise machine', 'raise', 'machine', 'Shoulders', 'raise', 'i', ['Pads on the outside of your elbows', 'Raise to shoulder height', 'Pause at the top']);
  E('Front raise', 'raise', 'db', 'Shoulders', 'raise', 'i', ['Arms straight in front', 'Raise to eye level', 'No swinging']);
  E('Rear delt fly machine', 'reardelt', 'machine', 'Shoulders', 'rear', 'i', ['Face the pad', 'Sweep arms back wide', 'Squeeze, then return slowly']);
  E('Bent-over rear delt raise', 'reardelt', 'db', 'Shoulders', 'rear', 'i', ['Hinge forward, flat back', 'Raise dumbbells out wide', 'Light weight, slow']);

  /* ---- Arms ---- */
  E('Dumbbell curl', 'curl', 'db', 'Arms', 'curl', 'i', ['Elbows pinned to your sides', 'Curl and turn palms up', 'Lower fully']);
  E('Bicep curl machine', 'curl', 'machine', 'Arms', 'curl', 'i', ['Elbows on the pad', 'Curl up and squeeze', 'Lower slowly']);
  E('Cable curl', 'curl', 'cable', 'Arms', 'curl', 'i', ['Stand close to the stack', 'Curl without leaning back', 'Constant tension'], {});
  E('Hammer curl', 'curl', 'db', 'Arms', 'curl', 'i', ['Palms facing each other', 'Curl to your shoulder', 'Lower with control']);
  E('Barbell curl', 'curl', 'bb', 'Arms', 'curl', 'i', ['Hands shoulder-width', 'Keep elbows still', 'No hip swing']);
  E('Incline dumbbell curl', 'curl', 'db', 'Arms', 'curl', 'i', ['Lie back on an incline bench', 'Arms hang straight down', 'Curl without moving your elbows']);
  E('Triceps pushdown', 'pushdown', 'cable', 'Arms', 'tri', 'i', ['Elbows pinned to your sides', 'Push down until arms are straight', 'Let it rise to chest height']);
  E('Triceps extension machine', 'pushdown', 'machine', 'Arms', 'tri', 'i', ['Elbows on the pad', 'Extend fully', 'Control the return']);
  E('Overhead cable triceps extension', 'ohext', 'cable', 'Arms', 'tri', 'i', ['Face away from the stack', 'Elbows by your head', 'Extend overhead']);
  E('Overhead dumbbell triceps extension', 'ohext', 'db', 'Arms', 'tri', 'i', ['One dumbbell with both hands', 'Lower behind your head', 'Elbows point up']);
  E('Skull crusher', 'ohext', 'bb', 'Arms', 'tri', 'i', ['Lying on a bench', 'Lower the bar toward your forehead', 'Only your elbows move']);
  E('Close-grip push-up', 'pushup', 'bw', 'Arms', 'tri', 'c', ['Hands under your chest', 'Elbows brush your sides', 'Full lockout']);

  /* ---- Core ---- */
  E('Cable crunch', 'crunch', 'cable', 'Core', 'core', 'core', ['Kneel, rope by your head', 'Crunch your ribs to your hips', 'Hips stay still']);
  E('Ab crunch machine', 'crunch', 'machine', 'Core', 'core', 'core', ['Hold the handles, feet hooked', 'Curl your chest down', 'Slow return']);
  E('Crunch', 'crunch', 'bw', 'Core', 'core', 'core', ['Lower back on the floor', 'Lift shoulders, not your neck', 'Breathe out as you crunch']);
  E('Lying leg raise', 'legraise', 'bw', 'Core', 'core', 'core', ['Hands under your hips', 'Raise straight legs to vertical', 'Lower without arching']);
  E('Hanging knee raise', 'legraise', 'bw', 'Core', 'core', 'core', ['Hang from a bar', 'Pull your knees to your chest', 'No swinging']);
  E('Russian twist', 'crunch', 'bw', 'Core', 'core', 'core', ['Lean back, feet up if you can', 'Rotate side to side', 'Count each side as one rep']);
  E('Dead bug', 'legraise', 'bw', 'Core', 'core', 'core', ['Lower back pressed down', 'Extend opposite arm and leg', 'Alternate slowly']);
  E('Plank', 'plank', 'bw', 'Core', 'core', 'hold', ['Elbows under shoulders', 'Body in a straight line', 'Squeeze glutes and brace']);
  E('Side plank', 'plank', 'bw', 'Core', 'core', 'hold', ['Elbow under shoulder', 'Hips lifted in line', 'Each side'], { per: 'per side' });
  E('Mountain climbers', 'mtclimb', 'bw', 'Core', 'core', 'hold', ['Push-up position', 'Drive knees to chest, fast', 'Hips level']);

  /* ---- Cardio ---- */
  E('Incline walk', 'walk', 'cardio', 'Cardio', 'cardio', 'cardio', ['Don’t hold the rails', 'Steady pace you can talk at', 'Raise the incline before the speed']);
  E('Bike', 'bike', 'cardio', 'Cardio', 'cardio', 'cardio', ['Seat at hip height', 'Smooth circles', 'Easy: chatty pace']);
  E('Elliptical', 'walk', 'cardio', 'Cardio', 'cardio', 'cardio', ['Stand tall', 'Push and pull the handles', 'Steady rhythm']);
  E('Rowing machine', 'rower', 'cardio', 'Cardio', 'cardio', 'cardio', ['Legs, then lean, then arms', 'Reverse on the way back', 'Damper 4–6']);
  E('Stair climber', 'lunge', 'cardio', 'Cardio', 'cardio', 'cardio', ['Light grip on the rails', 'Whole foot on each step', 'Upright posture']);
  E('Jump rope', 'calf', 'cardio', 'Cardio', 'cardio', 'cardio', ['Small, quick hops', 'Turn the rope with your wrists', 'Land softly']);

  window.LIBRARY = L;
  window.EQUIP = { machine: 'Machines', cable: 'Cables', bb: 'Barbell', db: 'Dumbbells', kb: 'Kettlebell', bw: 'Bodyweight', cardio: 'Cardio machines' };
  window.GROUPS = ['Legs', 'Chest', 'Back', 'Shoulders', 'Arms', 'Core', 'Cardio'];
})();
