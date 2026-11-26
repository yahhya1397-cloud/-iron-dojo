import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

/* =====================================================================
   WORDS  (grouped by chapter; each chapter's world uses its own words)
   ===================================================================== */
const W = {};
function bank(ch, list) { return list.map(([en, ar, em, ex]) => { W[en] = { en, ar, em, ex, ch }; return en; }); }
const BANKS = [
  bank(0, [['punch', 'لكمة', '👊', 'A fast punch.'], ['kick', 'ركلة', '🦵', 'A strong kick.'], ['fight', 'يقاتل', '🥋', 'We fight today.'], ['win', 'يفوز', '🏆', 'I want to win.'],
    ['lose', 'يخسر', '😞', 'I do not lose.'], ['hit', 'يضرب', '💥', 'Hit the bag.'], ['block', 'يصدّ', '🛡️', 'Block his punch.'], ['strong', 'قوي', '💪', 'He is strong.'],
    ['weak', 'ضعيف', '🥀', 'He is weak now.'], ['fast', 'سريع', '💨', 'Kaito is fast.'], ['ready', 'مستعد', '✅', 'Are you ready?'], ['brave', 'شجاع', '🦁', 'Be brave.']]),
  bank(1, [['hand', 'يد', '✋', 'Close your hand.'], ['foot', 'قدم', '🦶', 'Move your foot.'], ['head', 'رأس', '🙆', 'Protect your head.'], ['eye', 'عين', '👁️', 'Open your eyes.'],
    ['arm', 'ذراع', '🦾', 'My arm is strong.'], ['leg', 'ساق', '🦿', 'Use your leg.'], ['run', 'يركض', '🏃', 'Run to the boat.'], ['stop', 'توقّف', '🛑', 'Stop the boat!'],
    ['open', 'يفتح', '🚪', 'Open the door.'], ['close', 'يغلق', '🔐', 'Close the box.'], ['carry', 'يحمل', '📦', 'Carry the box.'], ['boat', 'قارب', '⛵', 'A big boat.']]),
  bank(2, [['tree', 'شجرة', '🌳', 'A tall tree.'], ['wind', 'ريح', '🌬️', 'The wind is fast.'], ['water', 'ماء', '💧', 'Drink water.'], ['river', 'نهر', '🏞️', 'Cross the river.'],
    ['rain', 'مطر', '🌧️', 'I like the rain.'], ['sun', 'شمس', '☀️', 'The sun is hot.'], ['green', 'أخضر', '🟢', 'The forest is green.'], ['leaf', 'ورقة شجر', '🍃', 'A small leaf.'],
    ['mountain', 'جبل', '⛰️', 'A high mountain.'], ['animal', 'حيوان', '🐾', 'A wild animal.'], ['fire', 'نار', '🔥', 'Make a fire.'], ['night', 'ليل', '🌙', 'It is night.']]),
  bank(3, [['street', 'شارع', '🛣️', 'A long street.'], ['car', 'سيارة', '🚗', 'A fast car.'], ['phone', 'هاتف', '📱', 'Call me on the phone.'], ['city', 'مدينة', '🏙️', 'A big city.'],
    ['light', 'ضوء', '💡', 'Turn on the light.'], ['money', 'مال', '💰', 'I have no money.'], ['shop', 'متجر', '🏪', 'The shop is open.'], ['building', 'مبنى', '🏢', 'A tall building.'],
    ['friend', 'صديق', '🤝', 'You are my friend.'], ['help', 'يساعد', '🆘', 'Help me, please!'], ['bus', 'حافلة', '🚌', 'Take the bus.'], ['food', 'طعام', '🍔', 'I want food.']]),
  bank(4, [['happy', 'سعيد', '😊', 'I am happy.'], ['sad', 'حزين', '😢', 'Do not be sad.'], ['angry', 'غاضب', '😠', 'He is angry.'], ['afraid', 'خائف', '😨', 'I am not afraid.'],
    ['learn', 'يتعلّم', '📖', 'I learn every day.'], ['study', 'يذاكر', '📚', 'Study for the exam.'], ['exam', 'اختبار', '📝', 'The exam is easy.'], ['teacher', 'معلّم', '👨‍🏫', 'My teacher helps me.'],
    ['future', 'مستقبل', '🔭', 'A bright future.'], ['dream', 'حلم', '💭', 'I have a dream.'], ['power', 'قوة', '⚡', 'Words are power.'], ['champion', 'بطل', '🥇', 'You are a champion.']]),
];
// Movement commands heard while running (Total Physical Response)
const CMDS = {
  jump: { en: 'jump', ar: 'اقفز', em: '⬆️', key: '↑ / Space' }, roll: { en: 'roll', ar: 'تدحرج', em: '⬇️', key: '↓' },
  left: { en: 'left', ar: 'يسار', em: '⬅️', key: '←' }, right: { en: 'right', ar: 'يمين', em: '➡️', key: '→' },
};
for (const c of Object.values(CMDS)) if (!W[c.en]) W[c.en] = { en: c.en, ar: c.ar, em: c.em, ex: c.en[0].toUpperCase() + c.en.slice(1) + '!', ch: 0, cmd: true };

/* =====================================================================
   CHARACTERS + STORY
   ===================================================================== */
const CHARS = {
  FARIS: { name: 'FARIS', color: '#f0c35a', v: 'rounded', pitch: 1, pal: { main: 0xf3efe6, joint: 0xc8962e, em: 0x2a1200 } },
  SENSEI: { name: 'SENSEI RYU', color: '#e8d3a0', v: 'buttery', pitch: .8, pal: { main: 0x6b4a2c, joint: 0xd8b25a, em: 0x140800 } },
  KAITO: { name: 'KAITO', color: '#49c6ff', v: 'glassy', pitch: 1.1, pal: { main: 0x1d2a3a, joint: 0x2fb8ff, em: 0x00121c } },
  GORO: { name: 'GORO · THE BULL', color: '#ff8a4a', v: 'buttery', pitch: .6, scale: 1.18, pal: { main: 0x4a1a12, joint: 0xb87333, em: 0x140400 } },
  MEI: { name: 'MEI · THE WIND', color: '#4fe0a8', v: 'airy', pitch: 1.3, scale: .93, pal: { main: 0x0f5a46, joint: 0xf4efe2, em: 0x00140c } },
  VIPER: { name: 'VIPER', color: '#ff4fd8', v: 'glassy', pitch: .9, pal: { main: 0x141414, joint: 0xff2bd6, em: 0x1a0014 } },
  NULL: { name: 'MASTER NULL', color: '#b18cff', v: 'buttery', pitch: .5, scale: 1.12, pal: { main: 0x0b0710, joint: 0x9b5cff, em: 0x12052a } },
  NARRATOR: { name: '', color: '#a9a293', v: 'rounded', pitch: 1 },
};
const SKINS = [
  { id: 'classic', name: 'CLASSIC', ar: 'الكلاسيكي', cost: 0, pal: { main: 0xf3efe6, joint: 0xc8962e, em: 0x2a1200 } },
  { id: 'shadow', name: 'SHADOW', ar: 'الظل', cost: 300, pal: { main: 0x1c1c24, joint: 0xe23b3b, em: 0x160000 } },
  { id: 'crimson', name: 'CRIMSON', ar: 'القرمزي', cost: 600, pal: { main: 0x8a1414, joint: 0xf0c35a, em: 0x200000 } },
  { id: 'jade', name: 'JADE', ar: 'اليَشم', cost: 900, pal: { main: 0x0f6a4a, joint: 0xe8f0e0, em: 0x001a10 } },
  { id: 'gold', name: 'GOLDEN', ar: 'الذهبي', cost: 1400, pal: { main: 0xd8b25a, joint: 0x3a2a10, em: 0x2a1800 } },
  { id: 'neon', name: 'NEON', ar: 'النيون', cost: 2000, pal: { main: 0x101018, joint: 0x49c6ff, em: 0x00303a } },
];
const skinPal = () => (SKINS.find(k => k.id === store.get('skin', 'classic')) || SKINS[0]).pal;
const CHAPTERS = [
  { theme: 'dojo', name: 'THE IRON DOJO', ar: 'دوجو الحديد', icon: '🥋', enemy: 'KAITO', ally: 'SENSEI', hp: 100, dmg: 9, tmod: 0, speed: 7, bpm: 108, runEvents: 7, tutorial: true,
    sentence: ['I', 'am', 'ready', 'to', 'fight'], sAr: 'أنا مستعد للقتال',
    intro: [['SENSEI', 'Faris, the big tournament is in one week.', 'يا فارس، البطولة الكبرى بعد أسبوع.'],
      ['SENSEI', 'But first, you must fight Kaito.', 'لكن أولًا، يجب أن تقاتل كايتو.'],
      ['KAITO', 'I am fast. I am strong. You cannot win.', 'أنا سريع. أنا قوي. لا يمكنك الفوز.'],
      ['SENSEI', 'Warm up first. Run, listen, and move!', 'سخّن أولًا. اركض، استمع، وتحرّك!']],
    taunt: ['KAITO', 'Are you ready? Let us fight!', 'هل أنت مستعد؟ لنتقاتل!'],
    outro: [['KAITO', 'You are strong, Faris. You win.', 'أنت قوي يا فارس. لقد فزت.'],
      ['NARRATOR', 'BOOM! The dojo doors break open!', 'بوم! أبواب الدوجو تنكسر!'],
      ['SENSEI', 'Oh no! Master Null took the Book of Power!', 'لا! المعلّم نَل سرق كتاب القوة!'],
      ['SENSEI', 'Without the book, people forget their words.', 'بدون الكتاب، ينسى الناس كلماتهم.'],
      ['SENSEI', 'He dropped one page. The book has five pages. Find them all!', 'لقد أسقط صفحة. للكتاب خمس صفحات. اعثر عليها كلها!'],
      ['KAITO', 'I will help you. We are friends now.', 'سأساعدك. نحن أصدقاء الآن.']] },
  { theme: 'harbor', name: 'NIGHT HARBOR', ar: 'ميناء الليل', icon: '⚓', enemy: 'GORO', ally: 'KAITO', hp: 120, dmg: 13, tmod: 1.5, speed: 8, bpm: 100, runEvents: 9,
    sentence: ['My', 'hands', 'are', 'strong'], sAr: 'يداي قويتان',
    intro: [['KAITO', 'This is the night harbor. Be careful.', 'هذا ميناء الليل. كن حذرًا.'],
      ['FARIS', 'I see a big man near the boats.', 'أرى رجلًا ضخمًا قرب القوارب.'],
      ['GORO', 'I am Goro, the Bull. My hands are very strong!', 'أنا غورو، الثور. يداي قويتان جدًا!'],
      ['GORO', 'Null gave me a page. Come and take it!', 'نَل أعطاني صفحة. تعال وخذها!']],
    taunt: ['GORO', 'I will throw you into the water!', 'سأرميك في الماء!'],
    outro: [['GORO', 'Stop! Stop! You are stronger than me.', 'توقف! توقف! أنت أقوى مني.'],
      ['GORO', 'Null is in the bamboo forest. Go north.', 'نَل في غابة الخيزران. اذهب شمالًا.'],
      ['FARIS', 'Thank you, Goro. Now we have two pages!', 'شكرًا يا غورو. الآن معنا صفحتان!']] },
  { theme: 'forest', name: 'BAMBOO FOREST', ar: 'غابة الخيزران', icon: '🎋', enemy: 'MEI', ally: 'KAITO', hp: 100, dmg: 8, tmod: -1.5, speed: 8.5, bpm: 118, runEvents: 9,
    sentence: ['I', 'am', 'fast', 'like', 'the', 'wind'], sAr: 'أنا سريع مثل الريح',
    intro: [['FARIS', 'The forest is green and quiet.', 'الغابة خضراء وهادئة.'],
      ['MEI', 'Go home, boy. The wind is faster than you.', 'عُد إلى بيتك يا فتى. الريح أسرع منك.'],
      ['KAITO', 'That is Mei. She moves like the wind!', 'هذه مَي. إنها تتحرك مثل الريح!']],
    taunt: ['MEI', 'You cannot catch the wind!', 'لا يمكنك الإمساك بالريح!'],
    outro: [['MEI', 'You are fast... and kind.', 'أنت سريع... وطيّب.'],
      ['MEI', 'Null has my little brother. I had no choice.', 'نَل يحتجز أخي الصغير. لم يكن لدي خيار.'],
      ['FARIS', 'Come with us. We will help him.', 'تعالي معنا. سنساعده.'],
      ['MEI', 'Thank you. Go to the city. Viper has a page.', 'شكرًا. اذهبوا إلى المدينة. فايبر معه صفحة.']] },
  { theme: 'city', name: 'NEON CITY', ar: 'مدينة النيون', icon: '🌃', enemy: 'VIPER', ally: 'MEI', hp: 110, dmg: 10, tmod: -.5, speed: 9, bpm: 124, runEvents: 10,
    sentence: ['The', 'city', 'is', 'safe', 'now'], sAr: 'المدينة آمنة الآن',
    intro: [['MEI', 'Look at the lights! The city never sleeps.', 'انظر إلى الأضواء! المدينة لا تنام.'],
      ['VIPER', 'Welcome to my city. Here, I make the rules.', 'أهلًا بك في مدينتي. هنا أنا أضع القوانين.'],
      ['VIPER', 'You want the page? Win it, if you can!', 'تريد الصفحة؟ اربحها إن استطعت!']],
    taunt: ['VIPER', 'My city, my street, my fight!', 'مدينتي، شارعي، قتالي!'],
    outro: [['VIPER', 'Okay, okay! Take the page.', 'حسنًا، حسنًا! خذ الصفحة.'],
      ['VIPER', 'Null is at the snow temple, on the mountain.', 'نَل في معبد الثلج، على الجبل.'],
      ['SENSEI', 'Faris, I am proud of you. Be brave.', 'يا فارس، أنا فخور بك. كن شجاعًا.']] },
  { theme: 'temple', name: 'SNOW TEMPLE', ar: 'معبد الثلج', icon: '🏔️', enemy: 'NULL', ally: 'MEI', hp: 150, dmg: 12, tmod: 0, speed: 9.5, bpm: 132, runEvents: 10, boss: true,
    sentence: ['Words', 'are', 'my', 'power'], sAr: 'الكلمات هي قوتي',
    intro: [['FARIS', 'It is very cold here. But I am not afraid.', 'الجو بارد جدًا هنا. لكنني لست خائفًا.'],
      ['NULL', 'So, you are the boy with the words.', 'إذن، أنت الفتى صاحب الكلمات.'],
      ['NULL', 'Without words, people are weak. I want a silent world!', 'بدون كلمات، الناس ضعفاء. أريد عالمًا صامتًا!'],
      ['MEI', 'Where is my brother?!', 'أين أخي؟!'],
      ['NULL', 'Beat me first... if you can.', 'اهزمني أولًا... إن استطعت.']],
    taunt: ['NULL', 'Your words cannot save you.', 'كلماتك لن تنقذك.'],
    phase2: ['NULL', 'Enough! Now see my real power!', 'كفى! الآن انظر إلى قوتي الحقيقية!'],
    outro: [['NULL', 'No... your words are too strong.', 'لا... كلماتك قوية جدًا.'],
      ['MEI', 'My brother is free! Thank you, Faris!', 'أخي حُرّ! شكرًا يا فارس!'],
      ['SENSEI', 'The Book of Power is complete again.', 'كتاب القوة اكتمل من جديد.'],
      ['SENSEI', 'You learned many words. You are a true champion!', 'تعلّمت كلمات كثيرة. أنت بطل حقيقي!']] },
];

/* =====================================================================
   STORAGE
   ===================================================================== */
const store = {
  get(k, d) { try { const v = localStorage.getItem('iw_' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('iw_' + k, JSON.stringify(v)); } catch {} },
};
const mastery = store.get('mastery', {});
const prog = store.get('prog', { done: 0, stars: {} });
const lvl = (w) => (mastery[w.en]?.lvl ?? 0);
function mark(w, ok) {
  const m = mastery[w.en] || { lvl: 0, seen: 0, ok: 0 };
  m.seen++; if (ok) { m.ok++; m.lvl = Math.min(4, m.lvl + 1); } else m.lvl = Math.max(0, m.lvl - 1);
  mastery[w.en] = m; store.set('mastery', mastery);
}

/* =====================================================================
   DOM HELPERS
   ===================================================================== */
const $ = (s) => document.querySelector(s);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function banner(text, cls = '', ms = 1300) { const b = $('#banner'); b.textContent = text; b.className = 'banner show ' + cls; return sleep(ms).then(() => { b.className = 'banner'; }); }
function floatText(t, side) { const f = el('div', 'float ' + side, t); document.body.append(f); setTimeout(() => f.remove(), 1100); }
function flash(c) { const f = $('#flash'); f.className = 'flash ' + c; void f.offsetWidth; f.className = 'flash ' + c + ' on'; }
const clickOnce = (...els) => new Promise(r => { const h = (e) => { e?.stopPropagation?.(); els.forEach(x => x.onclick = null); r(); }; els.forEach(x => x.onclick = h); });
async function fade(fn) { const f = $('#fade'); f.classList.add('on'); await sleep(420); await fn(); await sleep(80); f.classList.remove('on'); await sleep(300); }

/* =====================================================================
   VOICE
   ===================================================================== */
let ttsCap = null, dict = null, sampleCap = null, audioOn = true;
let speechGen = 0, speedLvl = Math.min(1, store.get('speed', 1));
const SPEED_F = [1, .78]; // 0 = normal, 1 = clear & steady for beginners (≈ the slowest Claude voice allows)
const voice = {
  async say(text, { rate = .9, v = 'rounded', pitch = 1 } = {}) {
    if (!audioOn) return;
    const r = rate * SPEED_F[speedLvl];
    if (ttsCap) { try { await ttsCap.speak(text, { voice: v, rate: Math.max(.7, r), language: 'en' }); return; } catch (e) { if (e?.code === 'not_granted') ttsCap = null; else return; } }
    try {
      const s = window.speechSynthesis; if (!s) return; s.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = Math.max(.6, r); u.pitch = pitch;
      const vs = s.getVoices(); const pick = vs.find(x => /Google US English/i.test(x.name)) || vs.find(x => /en[-_]US/i.test(x.lang) && /Natural|Online/i.test(x.name)) || vs.find(x => /en[-_]US/i.test(x.lang)); if (pick) u.voice = pick;
      await new Promise(res => { u.onend = res; u.onerror = res; s.speak(u); setTimeout(res, 9000); });
    } catch {}
  },
  // Teacher-style reading: smooth meaning groups ("the big tournament / is in one week") with a short breath between them.
  async sayChunks(text, { v = 'rounded', pitch = 1 } = {}, onChunk) {
    const g = ++speechGen; const groups = chunkWords(text.split(/\s+/).filter(Boolean));
    for (const [from, to, words] of groups) {
      if (g !== speechGen || !audioOn) return; onChunk?.(from, to);
      await voice.say(words.join(' '), { v, pitch, rate: .75 });
      if (g !== speechGen) return; await sleep(/[.!?]$/.test(words[words.length - 1]) ? 420 : 260);
    }
  },
  stop() { speechGen++; try { ttsCap?.stop(); } catch {} try { window.speechSynthesis?.cancel(); } catch {} },
};
const BREAK_BEFORE = new Set(['and', 'but', 'because', 'so', 'to', 'in', 'on', 'at', 'with', 'for', 'from', 'of', 'into', 'near', 'like', 'than', 'if']);
function chunkWords(ws) {
  const out = []; const segs = []; let st = 0;
  ws.forEach((w, i) => { if (/[,.!?;:]$/.test(w) || i === ws.length - 1) { segs.push([st, i]); st = i + 1; } });
  const split = (from, to) => { const len = to - from + 1; if (len <= 6) { out.push([from, to, ws.slice(from, to + 1)]); return; }
    let best = -1; for (let k = from + 2; k <= to - 1; k++) { if (BREAK_BEFORE.has(ws[k].toLowerCase().replace(/[^a-z]/g, '')) && (best < 0 || Math.abs(k - (from + len / 2)) < Math.abs(best - (from + len / 2)))) best = k; }
    if (best < 0) best = from + Math.ceil(len / 2); split(from, best - 1); split(best, to); };
  segs.forEach(([f, t]) => split(f, t)); return out;
}
const SPEED_UI = [['🐇', 'سرعة عادية'], ['🚶', 'واضح ومتأنٍّ']];
function drawSpeed() { const b = $('#speedBtn'); b.textContent = SPEED_UI[speedLvl][0]; b.title = 'سرعة الصوت: ' + SPEED_UI[speedLvl][1]; }
$('#speedBtn').onclick = (e) => { e.stopPropagation(); speedLvl = (speedLvl + 1) % 2; store.set('speed', speedLvl); drawSpeed(); floatText(SPEED_UI[speedLvl][1], 'mid'); voice.say('Faris, the big tournament is in one week.', { v: 'rounded', rate: .9 }); };
drawSpeed();
const sayAs = (who, text) => { const c = CHARS[who] || CHARS.NARRATOR; return voice.say(text, { v: c.v, pitch: c.pitch, rate: .85 }); };

/* =====================================================================
   AUDIO FX + MUSIC
   ===================================================================== */
let AC = null, master = null, musicGain = null, musicTimer = null, musicIntense = false, bpm = 108;
function audioInit() {
  if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  master = AC.createGain(); master.gain.value = .8; master.connect(AC.destination);
  musicGain = AC.createGain(); musicGain.gain.value = .3; musicGain.connect(master);
}
const NB = {}; function noiseBuf(d) { if (NB[d]) return NB[d]; const b = AC.createBuffer(1, AC.sampleRate * d, AC.sampleRate); const x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; return NB[d] = b; }
function sfx(type) {
  if (!AC || !audioOn) return; const t = AC.currentTime;
  const env = (g, a, p, d, t0 = t) => { g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(p, t0 + a); g.gain.exponentialRampToValueAtTime(.0001, t0 + d); };
  const osc = (type, f0, f1, dur, vol, t0 = t) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur); env(g, .005, vol, dur, t0); o.connect(g).connect(master); o.start(t0); o.stop(t0 + dur + .05); };
  const noise = (f, q, vol, dur, kind = 'lowpass') => { const n = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain(); n.buffer = noiseBuf(.4); fl.type = kind; fl.frequency.value = f; fl.Q.value = q; env(g, .003, vol, dur); n.connect(fl).connect(g).connect(master); n.start(t); };
  if (type === 'hit') { osc('sine', 180, 40, .28, .9); noise(1600, 1, .6, .12); }
  else if (type === 'big') { osc('sine', 140, 35, .6, 1.2); noise(2400, 1, .9, .3); }
  else if (type === 'block') { osc('square', 900, 500, .12, .15); noise(4000, 3, .4, .08, 'bandpass'); }
  else if (type === 'whoosh') { const n = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); n.buffer = noiseBuf(.4); f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(3000, t + .2); env(g, .05, .35, .3); n.connect(f).connect(g).connect(master); n.start(t); }
  else if (type === 'ok') [660, 990, 1320].forEach((f, i) => osc('triangle', f, 0, .35, .22, t + i * .06));
  else if (type === 'tick') { osc('sine', 880, 0, .09, .3); osc('sine', 1320, 0, .12, .25, t + .1); }
  else if (type === 'coin') { osc('square', 988, 0, .08, .12); osc('square', 1319, 0, .25, .12, t + .08); }
  else if (type === 'bad') osc('sawtooth', 160, 90, .35, .25);
  else if (type === 'charge') osc('sawtooth', 110, 880, 1, .25);
  else if (type === 'gong') [110, 164, 221, 330].forEach((f, i) => osc('sine', f * (1 + i * .003), 0, 3, .4 / (i + 1)));
}
function drum(t, f, v, d) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .45, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(musicGain); o.start(t); o.stop(t + d + .05); }
function rim(t, v) { const n = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); n.buffer = noiseBuf(.4); f.type = 'highpass'; f.frequency.value = 3000; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .06); n.connect(f).connect(g).connect(musicGain); n.start(t, 0, .08); }
function musicStart() {
  if (!AC || musicTimer) return; let step = 0, next = AC.currentTime + .1; const pat = 'X..x..X.X...x.x.';
  musicTimer = setInterval(() => {
    const s16 = 60 / bpm / 4;
    while (next < AC.currentTime + .25) {
      const p = pat[step % 16]; if (p === 'X') drum(next, 90, .9, .5); else if (p === 'x') drum(next, 140, .45, .25);
      if (musicIntense && step % 2 === 1) rim(next, .12);
      if (step % 64 === 0) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = [55, 49, 58, 52][(step / 64) % 4 | 0];
        g.gain.setValueAtTime(.0001, next); g.gain.exponentialRampToValueAtTime(.16, next + .4); g.gain.exponentialRampToValueAtTime(.0001, next + s16 * 62); o.connect(g).connect(musicGain); o.start(next); o.stop(next + s16 * 64); }
      next += s16; step++;
    }
  }, 60);
}

/* =====================================================================
   RENDERER
   ===================================================================== */
const canvas = $('#stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x07080c); scene.fog = new THREE.FogExp2(0x07080c, .07);
const camera = new THREE.PerspectiveCamera(38, 1, .1, 200);
const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .55, .5, .82); composer.addPass(bloom); composer.addPass(new OutputPass());
const hemi = new THREE.HemisphereLight(0x8899cc, 0x120a06, .35); scene.add(hemi);
const key = new THREE.SpotLight(0xfff2dd, 90, 30, Math.PI / 5.5, .45, 1.4); key.position.set(0, 9, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; scene.add(key, key.target);
const rimL = new THREE.DirectionalLight(0xff8a3c, 2.2); rimL.position.set(-6, 3, -4); scene.add(rimL);
const rimR = new THREE.DirectionalLight(0x3cc8ff, 2.2); rimR.position.set(6, 3, -4); scene.add(rimR);

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t;
}
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .7, ...o });
const GLOW = (c, i = 2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i });
function mesh(geo, mat, x = 0, y = 0, z = 0, shadow = false) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (shadow) { m.castShadow = true; m.receiveShadow = true; } return m; }
const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
function textTex(text, { w = 512, h = 160, bg = null, fg = '#fff', glow = null, font = '700 96px Lexend, Arial, sans-serif', border = null } = {}) {
  return canvasTex(w, h, (g) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } if (border) { g.strokeStyle = border; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16); }
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; if (glow) { g.shadowColor = glow; g.shadowBlur = 28; }
    g.fillStyle = fg; g.fillText(text, w / 2, h / 2 + 6); if (glow) g.fillText(text, w / 2, h / 2 + 6);
  });
}
function noiseTex(base, specks, repeat, extra) {
  return canvasTex(512, 512, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) { g.fillStyle = specks[i % specks.length]; g.globalAlpha = Math.random() * .35; const s = Math.random() * 3 + 1; g.fillRect(Math.random() * w, Math.random() * h, s, s); }
    g.globalAlpha = 1; extra?.(g, w, h); }, repeat);
}

/* =====================================================================
   THEMES  (each = arena backdrop + scrolling props for the running stage)
   ===================================================================== */
function addFloor(root, tex, o = {}) { const f = mesh(new THREE.PlaneGeometry(44, 130), M(0xffffff, { map: tex, roughness: .5, ...o }), 0, 0, -45); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; root.add(f); }
function runRow(run, n, gap, build) { const props = []; for (let i = 0; i < n; i++) { const g = new THREE.Group(); build(g, i); g.position.z = 12 - i * gap; run.add(g); props.push(g); } return props; }
function pointLight(parent, c, i, x, y, z, d = 9) { const l = new THREE.PointLight(c, i, d, 1.6); l.position.set(x, y, z); parent.add(l); return l; }
const THEMES = {
  dojo() {
    const root = new THREE.Group(), arena = new THREE.Group(), run = new THREE.Group(); root.add(arena, run);
    const tex = canvasTex(1024, 1024, (g, w, h) => { for (let i = 0; i < 8; i++) { const y = i * h / 8, b = 28 + Math.random() * 10; g.fillStyle = `rgb(${b + 22},${b + 10},${b})`; g.fillRect(0, y, w, h / 8);
      for (let k = 0; k < 60; k++) { g.strokeStyle = `rgba(0,0,0,${Math.random() * .25})`; g.beginPath(); const yy = y + Math.random() * h / 8; g.moveTo(0, yy); g.bezierCurveTo(w * .3, yy + 4, w * .6, yy - 4, w, yy + 2); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, y, w, 3); } }, [4, 13]);
    addFloor(root, tex, { roughness: .35, metalness: .15 });
    const shojiTex = canvasTex(1024, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffcf8a'); gr.addColorStop(1, '#ff9a4a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#1a0f08'; for (let x = 0; x <= w; x += w / 8) g.fillRect(x - 5, 0, 10, h); for (let y = 0; y <= h; y += h / 5) g.fillRect(0, y - 4, w, 8); });
    const shojiMat = new THREE.MeshStandardMaterial({ map: shojiTex, emissive: 0xffffff, emissiveMap: shojiTex, emissiveIntensity: .55, roughness: 1 });
    const beam = M(0x1b120c, { roughness: .6 });
    arena.add(mesh(new THREE.PlaneGeometry(16, 4.5), shojiMat, 0, 2.6, -6));
    for (const x of [-8.2, -4, 0, 4, 8.2]) arena.add(mesh(BOX(.45, 6, .45), beam, x, 3, -5.8, true));
    arena.add(mesh(BOX(17, .5, .5), beam, 0, 5.1, -5.7));
    arena.add(mesh(new THREE.PlaneGeometry(4, 1), M(0xffffff, { map: textTex('IRON DOJO', { w: 1024, h: 256, bg: '#5c0d0d', fg: '#f2d58a', border: '#d8b25a', font: '700 150px Teko, Impact, sans-serif' }), emissive: 0x220000 }), 0, 4.35, -5.5));
    const matTex = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#7a1414'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9b98a'; g.fillRect(40, 40, w - 80, h - 80);
      for (let i = 0; i < 600; i++) { g.strokeStyle = `rgba(90,70,30,${Math.random() * .25})`; g.beginPath(); const x = 40 + Math.random() * (w - 80); g.moveTo(x, 40); g.lineTo(x, h - 40); g.stroke(); } });
    const mat = mesh(BOX(8, .08, 4), M(0xffffff, { map: matTex, roughness: .8 }), 0, .04, 0); mat.receiveShadow = true; arena.add(mat);
    for (const [x, z] of [[-3.4, -4.6], [3.4, -4.6], [-6.5, -1.5], [6.5, -1.5]]) { const l = mesh(new THREE.SphereGeometry(.26, 20, 16), GLOW(0xff5a2a, 2.2), x, 2.5, z); l.scale.y = 1.3; arena.add(l); pointLight(arena, 0xff7a3a, 6, x, 2.5, z); }
    const props = runRow(run, 12, 8, (g) => { for (const s of [-1, 1]) { g.add(mesh(BOX(.4, 4.2, .4), beam, s * 4.3, 2.1, 0, true)); const p = mesh(new THREE.PlaneGeometry(8, 3.4), shojiMat, s * 4.5, 1.9, -4); p.rotation.y = -s * Math.PI / 2; g.add(p);
      const l = mesh(new THREE.SphereGeometry(.22, 16, 12), GLOW(0xff5a2a, 2.4), s * 3.8, 2.8, 0); l.scale.y = 1.3; g.add(l); } g.add(mesh(BOX(9, .35, .35), beam, 0, 4.3, 0)); });
    return { root, arena, run, props, tex, bg: 0x07080c, fogD: .07, hemi: [0x8899cc, 0x120a06, .35], key: 0xfff2dd, rimL: 0xff8a3c, rimR: 0x3cc8ff, parts: 'embers', gate: 0xf0c35a };
  },
  harbor() {
    const root = new THREE.Group(), arena = new THREE.Group(), run = new THREE.Group(); root.add(arena, run);
    const tex = noiseTex('#22262c', ['#0d0f12', '#3a4048', '#1a1d22'], [5, 15], (g, w, h) => { for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(10,14,22,.55)'; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 20 + Math.random() * 50, 10 + Math.random() * 20, 0, 0, 7); g.fill(); }
      g.fillStyle = '#c9a227'; for (let y = 0; y < h; y += 128) g.fillRect(w / 2 - 4, y, 8, 64); });
    addFloor(root, tex, { roughness: .22, metalness: .45 });
    const crate = (c) => M(c, { roughness: .8, map: canvasTex(128, 128, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 8; g.strokeRect(4, 4, 120, 120); g.beginPath(); g.moveTo(4, 4); g.lineTo(124, 124); g.stroke(); }) });
    const cr = [crate(0x8a5a2b), crate(0x2b5a8a), crate(0x8a2b2b)];
    const steel = M(0x2a2f38, { metalness: .6, roughness: .4 });
    // arena: containers, crane, ship, moon
    for (const [x, y, z, c] of [[-6, 1.2, -5, 1], [-6, 3.6, -5, 2], [-3.4, 1.2, -6, 0], [5.5, 1.2, -5.2, 2], [7.5, 1.2, -4, 0], [5.5, 3.6, -5.2, 1]]) arena.add(mesh(BOX(2.4, 2.4, 2.4), cr[c], x, y, z, true));
    arena.add(mesh(BOX(.5, 12, .5), steel, 2, 6, -12)); arena.add(mesh(BOX(9, .5, .5), steel, 5, 11.6, -12)); arena.add(mesh(BOX(.12, 6, .12), steel, 8.6, 8.6, -12));
    arena.add(mesh(BOX(18, 3, 3), M(0x111318), -4, 1.5, -14)); for (let i = 0; i < 8; i++) arena.add(mesh(BOX(.5, .35, .1), GLOW(0xffd27a, 2), -11 + i * 2, 2.2, -12.45));
    arena.add(mesh(new THREE.SphereGeometry(1.6, 32, 16), GLOW(0xdfe8ff, 1.4), 9, 12, -30));
    for (const x of [-4.5, 4.5]) { arena.add(mesh(BOX(.15, 4.5, .15), steel, x, 2.25, -3.2)); arena.add(mesh(new THREE.SphereGeometry(.22, 12, 8), GLOW(0xffb35a, 3), x, 4.5, -3.2)); pointLight(arena, 0xffb35a, 8, x, 4.3, -3, 10); }
    pointLight(arena, 0x6a9cff, 4, 0, 6, 4, 14);
    const props = runRow(run, 12, 8, (g, i) => { for (const s of [-1, 1]) { const c = cr[(i + (s > 0)) % 3]; g.add(mesh(BOX(2, 2, 2), c, s * 4.6, 1, 0, true)); if (i % 2) g.add(mesh(BOX(2, 2, 2), cr[(i + 1) % 3], s * 4.6, 3, 0, true));
      if (i % 3 === 0) { g.add(mesh(BOX(.12, 4.5, .12), steel, s * 3.4, 2.25, 3)); g.add(mesh(new THREE.SphereGeometry(.2, 12, 8), GLOW(0xffb35a, 3), s * 3.4, 4.5, 3)); } } });
    return { root, arena, run, props, tex, bg: 0x04070e, fogD: .06, hemi: [0x5a78b8, 0x05070a, .45], key: 0xcfe0ff, rimL: 0xffa04a, rimR: 0x4a8cff, parts: 'rain', gate: 0x6ab8ff };
  },
  forest() {
    const root = new THREE.Group(), arena = new THREE.Group(), run = new THREE.Group(); root.add(arena, run);
    const tex = noiseTex('#2a3a22', ['#1a2614', '#3e5530', '#4a3a22', '#556b2f'], [5, 15]);
    addFloor(root, tex, { roughness: .95 });
    const bam = [M(0x6f9a3a, { roughness: .5 }), M(0x88b048, { roughness: .5 }), M(0x4f7a2a, { roughness: .5 })];
    const bamboo = (parent, x, z, h) => { const m = bam[Math.random() * 3 | 0]; const r = .07 + Math.random() * .06; const c = mesh(new THREE.CylinderGeometry(r, r, h, 8), m, x, h / 2, z, true); parent.add(c);
      for (let y = 1; y < h; y += 1.1) parent.add(mesh(new THREE.CylinderGeometry(r * 1.15, r * 1.15, .06, 8), bam[2], x, y, z)); };
    for (let i = 0; i < 70; i++) bamboo(arena, (Math.random() - .5) * 20, -4 - Math.random() * 8, 6 + Math.random() * 5);
    for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1; bamboo(arena, s * (5 + Math.random() * 4), -2 + Math.random() * 4, 7 + Math.random() * 4); }
    const rock = M(0x5a5f58, { roughness: .9 }); for (const [x, z, s] of [[-3.5, -3, .8], [4, -3.4, 1.1], [6, .5, .6]]) { const r = mesh(new THREE.DodecahedronGeometry(s), rock, x, s * .5, z, true); arena.add(r); }
    const sh = mesh(new THREE.CircleGeometry(.12, 12), GLOW(0xc8ff7a, 3)); for (let i = 0; i < 18; i++) { const f = sh.clone(); f.position.set((Math.random() - .5) * 12, .5 + Math.random() * 3, -1 - Math.random() * 5); arena.add(f); }
    pointLight(arena, 0xb8ff8a, 4, -3, 3, -2, 10); pointLight(arena, 0x8affd8, 4, 3, 3, -2, 10);
    const props = runRow(run, 12, 8, (g) => { for (const s of [-1, 1]) for (let k = 0; k < 4; k++) bamboo(g, s * (3.6 + Math.random() * 3), (Math.random() - .5) * 6, 6 + Math.random() * 4); });
    return { root, arena, run, props, tex, bg: 0x08120c, fogD: .085, hemi: [0x9ad48a, 0x0a1206, .55], key: 0xf4ffd8, rimL: 0xc8ff7a, rimR: 0x4fe0a8, parts: 'leaves', gate: 0x7aff9a };
  },
  city() {
    const root = new THREE.Group(), arena = new THREE.Group(), run = new THREE.Group(); root.add(arena, run);
    const tex = noiseTex('#2a2830', ['#1a1820', '#3a3844', '#4a4050'], [5, 15], (g, w, h) => { g.fillStyle = 'rgba(255,255,255,.08)'; for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 2); });
    addFloor(root, tex, { roughness: .45, metalness: .25 });
    const winTex = (hue) => canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#0a0a12'; g.fillRect(0, 0, w, h); for (let y = 10; y < h; y += 24) for (let x = 10; x < w; x += 22) { if (Math.random() < .45) { g.fillStyle = Math.random() < .3 ? hue : '#ffd9a0'; g.globalAlpha = .4 + Math.random() * .6; g.fillRect(x, y, 12, 14); } } g.globalAlpha = 1; });
    const bmats = [winTex('#ff4fd8'), winTex('#49c6ff'), winTex('#ffe27a')].map(t => new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .9, roughness: .8 }));
    for (let i = 0; i < 14; i++) { const w = 2.5 + Math.random() * 3, h = 8 + Math.random() * 18; arena.add(mesh(BOX(w, h, 3), bmats[i % 3], -20 + i * 3.1, h / 2 - 2, -16 - Math.random() * 10)); }
    const signs = [['OPEN', '#ff4fd8'], ['HOTEL', '#49c6ff'], ['CAFE', '#ffe27a'], ['TAXI', '#4fe08a'], ['SHOP', '#ff4fd8'], ['BANK', '#49c6ff'], ['FOOD', '#ff8a3c']];
    const sign = (t, c) => new THREE.MeshBasicMaterial({ map: textTex(t, { fg: '#fff', glow: c, font: '700 110px Teko, Impact, sans-serif' }), transparent: true });
    [[-5, 4.2, -6.5], [4.6, 5, -7], [-1.2, 6.5, -9]].forEach(([x, y, z], i) => arena.add(mesh(new THREE.PlaneGeometry(3, .95), sign(...signs[i]), x, y, z)));
    const rail = M(0x3a3a48, { metalness: .7, roughness: .3 });
    arena.add(mesh(BOX(20, .1, .1), rail, 0, 1.1, -4.5)); for (let x = -10; x <= 10; x += 1.2) arena.add(mesh(BOX(.06, 1.1, .06), rail, x, .55, -4.5));
    arena.add(mesh(BOX(2.2, 1.4, 1.6), M(0x5a5a66, { metalness: .5 }), -6, .7, -2.6, true)); arena.add(mesh(BOX(1.6, 1, 1.6), M(0x5a5a66, { metalness: .5 }), 6.2, .5, -2, true));
    pointLight(arena, 0xff2bd6, 10, -5, 3, -3, 12); pointLight(arena, 0x2bc8ff, 10, 5, 3, -3, 12);
    const props = runRow(run, 12, 8, (g, i) => { for (const s of [-1, 1]) { const h = 6 + Math.random() * 14; g.add(mesh(BOX(3, h, 4), bmats[(i + (s > 0)) % 3], s * 7, h / 2 - 1, 0));
      if (i % 2 === 0) { const sg = signs[(i + (s > 0 ? 3 : 0)) % signs.length]; const p = mesh(new THREE.PlaneGeometry(2.4, .75), sign(...sg), s * 5.4, 3.2 + Math.random(), 1); p.rotation.y = -s * Math.PI / 2.6; g.add(p); }
      g.add(mesh(BOX(1.2, .9, 1.2), M(0x55555f, { metalness: .5 }), s * 3.6, .45, 2, true)); } });
    return { root, arena, run, props, tex, bg: 0x0a0614, fogD: .035, hemi: [0x8a6aff, 0x100818, .5], key: 0xffffff, rimL: 0xff2bd6, rimR: 0x2bc8ff, parts: 'neon', gate: 0xff4fd8 };
  },
  temple() {
    const root = new THREE.Group(), arena = new THREE.Group(), run = new THREE.Group(); root.add(arena, run);
    const tex = noiseTex('#d8dee8', ['#ffffff', '#b8c2d0', '#c8d0dc'], [5, 15]);
    addFloor(root, tex, { roughness: .9 });
    const red = M(0x9a1a14, { roughness: .5 }), stone = M(0x6a6e78, { roughness: .9 }), snow = M(0xf2f6ff, { roughness: .9 }), pine = M(0x1e3a2a, { roughness: .9 });
    for (const x of [-3, 3]) arena.add(mesh(new THREE.CylinderGeometry(.25, .3, 5.5, 16), red, x, 2.75, -5, true));
    arena.add(mesh(BOX(8.4, .4, .5), red, 0, 5.5, -5)); arena.add(mesh(BOX(7.2, .3, .4), red, 0, 4.7, -5)); arena.add(mesh(BOX(8.6, .12, .6), snow, 0, 5.76, -5));
    const lantern = (p, x, z, light) => { p.add(mesh(BOX(.5, 1, .5), stone, x, .5, z, true)); p.add(mesh(BOX(.6, .5, .6), GLOW(0xffb35a, 1.5), x, 1.25, z)); p.add(mesh(new THREE.ConeGeometry(.55, .4, 4), stone, x, 1.7, z)); p.add(mesh(BOX(.7, .08, .7), snow, x, 1.55, z)); if (light) pointLight(p, 0xffb35a, 5, x, 1.3, z, 7); };
    lantern(arena, -4.5, -2.5, true); lantern(arena, 4.5, -2.5, true);
    const tree = (p, x, z, s = 1) => { p.add(mesh(new THREE.CylinderGeometry(.12 * s, .16 * s, 1.2 * s, 8), M(0x3a2618), x, .6 * s, z)); for (let k = 0; k < 3; k++) { p.add(mesh(new THREE.ConeGeometry((1.2 - k * .3) * s, 1.4 * s, 10), pine, x, (1.4 + k * .8) * s, z, true)); p.add(mesh(new THREE.ConeGeometry((1 - k * .3) * s, .6 * s, 10), snow, x, (1.9 + k * .8) * s, z)); } };
    for (const [x, z, s] of [[-7, -4, 1.3], [-9, -1, 1], [7.5, -4.5, 1.4], [9, -1, 1.1], [-5.5, -7, 1.2], [6, -8, 1.3]]) tree(arena, x, z, s);
    for (const [x, z, h] of [[-18, -40, 22], [0, -48, 30], [16, -38, 20], [-8, -55, 26]]) { arena.add(mesh(new THREE.ConeGeometry(h * .7, h, 6), M(0x3a4458, { roughness: 1 }), x, h / 2 - 1, z)); arena.add(mesh(new THREE.ConeGeometry(h * .25, h * .36, 6), snow, x, h * .82 - 1, z)); }
    const aura = pointLight(arena, 0x9b5cff, 0, 1.1, 1.4, .8, 6); aura.userData.aura = true;
    const props = runRow(run, 12, 8, (g, i) => { for (const s of [-1, 1]) { tree(g, s * (4.4 + Math.random() * 2), (Math.random() - .5) * 4, 1 + Math.random() * .5); if (i % 3 === 0) lantern(g, s * 3.3, 2, false); } if (i % 4 === 0) { for (const x of [-3, 3]) g.add(mesh(new THREE.CylinderGeometry(.2, .24, 5, 12), red, x, 2.5, -2)); g.add(mesh(BOX(7.6, .35, .4), red, 0, 5, -2)); } });
    return { root, arena, run, props, tex, bg: 0x0e1220, fogD: .045, hemi: [0xbfd0ff, 0x2a3040, .6], key: 0xeaf0ff, rimL: 0xffb35a, rimR: 0x9b5cff, parts: 'snow', gate: 0xb18cff, aura };
  },
};
const themeRoot = new THREE.Group(); scene.add(themeRoot);
let theme = null, mode = 'arena';
function disposeTree(o, keepGeo) { o.traverse(n => { if (n.geometry && !keepGeo) n.geometry.dispose(); const ms = n.material ? (Array.isArray(n.material) ? n.material : [n.material]) : []; ms.forEach(m => { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); }); }); }
function setTheme(name) {
  if (theme?.name === name) return; if (theme) { themeRoot.remove(theme.root); disposeTree(theme.root); }
  theme = THEMES[name](); theme.name = name; themeRoot.add(theme.root);
  scene.background.setHex(theme.bg); scene.fog.color.setHex(theme.bg); scene.fog.density = theme.fogD;
  hemi.color.setHex(theme.hemi[0]); hemi.groundColor.setHex(theme.hemi[1]); hemi.intensity = theme.hemi[2];
  key.color.setHex(theme.key); rimL.color.setHex(theme.rimL); rimR.color.setHex(theme.rimR);
  makeParticles(theme.parts); setMode(mode);
}
function setMode(m) { mode = m; if (!theme) return; theme.arena.visible = m === 'arena'; theme.run.visible = m === 'run'; }

/* ---------- weather / ambience particles ---------- */
let parts = null;
function makeParticles(type) {
  if (parts) { scene.remove(parts.obj); parts.obj.geometry.dispose(); parts.obj.material.dispose(); }
  const rain = type === 'rain'; const n = rain ? 900 : 600; const pos = new Float32Array(n * (rain ? 6 : 3));
  for (let i = 0; i < n; i++) { const x = (Math.random() - .5) * 24, y = Math.random() * 9, z = -40 + Math.random() * 48;
    if (rain) { pos.set([x, y, z, x - .03, y - .35, z], i * 6); } else pos.set([x, y, z], i * 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const conf = { embers: [0xffc98a, .03, .55], leaves: [0x9ad44a, .07, .85], neon: [0xff7ae8, .035, .5], snow: [0xffffff, .07, .9] }[type] || [0xffffff, .03, .5];
  const obj = rain ? new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x9fb8d8, transparent: true, opacity: .45 }))
    : new THREE.Points(geo, new THREE.PointsMaterial({ color: conf[0], size: conf[1], transparent: true, opacity: conf[2], depthWrite: false, blending: type === 'leaves' || type === 'snow' ? THREE.NormalBlending : THREE.AdditiveBlending }));
  scene.add(obj); parts = { type, obj, n, rain, t: 0 };
}
function updateParticles(dt, scroll) {
  if (!parts) return; const a = parts.obj.geometry.attributes.position.array; parts.t += dt; const st = parts.rain ? 6 : 3;
  for (let i = 0; i < parts.n; i++) { const o = i * st; let dy = 0, dx = 0;
    switch (parts.type) { case 'rain': dy = -16 * dt; dx = -.5 * dt; break; case 'snow': dy = -.7 * dt; dx = Math.sin(parts.t + i) * .2 * dt; break; case 'leaves': dy = -.55 * dt; dx = (.4 + Math.sin(parts.t * 2 + i) * .5) * dt; break; default: dy = .06 * dt; }
    for (let v = 0; v < st; v += 3) { a[o + v] += dx; a[o + v + 1] += dy; a[o + v + 2] += scroll; }
    if (a[o + 1] < 0 || a[o + 1] > 9) { const ny = a[o + 1] < 0 ? 9 : 0; const d = ny - a[o + 1]; for (let v = 0; v < st; v += 3) a[o + v + 1] += d; }
    if (a[o + 2] > 8) for (let v = 0; v < st; v += 3) a[o + v + 2] -= 48;
    if (a[o] > 12) for (let v = 0; v < st; v += 3) a[o + v] -= 24;
  }
  parts.obj.geometry.attributes.position.needsUpdate = true;
}

/* ---------- sparks + energy orbs ---------- */
const sparks = [], orbs = [];
const sparkGeo = new THREE.SphereGeometry(.025, 6, 6);
function burst(pos, color = 0xffd27a, n = 40, speed = 4) {
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.copy(pos);
    scene.add(m); sparks.push({ m, v: new THREE.Vector3(Math.random() - .5, Math.random() - .2, Math.random() - .5).normalize().multiplyScalar(speed * (.4 + Math.random())), life: .5 + Math.random() * .4 }); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(.05, .12, 32), new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  ring.position.copy(pos); ring.lookAt(camera.position); scene.add(ring); sparks.push({ m: ring, ring: true, life: .35 });
}
function energyOrb(from, to, color) {
  return new Promise(done => { const m = new THREE.Mesh(new THREE.SphereGeometry(.22, 24, 24), new THREE.MeshBasicMaterial({ color }));
    const halo = new THREE.Mesh(new THREE.SphereGeometry(.4, 24, 24), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.add(halo); m.add(new THREE.PointLight(color, 25, 6, 1.5)); m.position.copy(from); scene.add(m);
    const o = { t: 0, update(dt) { this.t += dt * 1.6; const k = Math.min(1, this.t); m.position.lerpVectors(from, to, k); halo.scale.setScalar(1 + Math.sin(this.t * 40) * .15);
      if (k >= 1) { scene.remove(m); m.geometry.dispose(); orbs.splice(orbs.indexOf(o), 1); done(); } } }; orbs.push(o); });
}

/* =====================================================================
   FIGHTERS
   ===================================================================== */
let BASE = null, CLIPS = [];
class Fighter {
  constructor(id) {
    const c = CHARS[id]; this.id = id; this.cfg = c; this.pal = id === 'FARIS' ? skinPal() : c.pal; this.scale = c.scale || 1; this.hp = 100; this.maxHp = 100; this.side = -1;
    this.root = SkeletonUtils.clone(BASE); this.mats = [];
    this.root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; const j = /joint/i.test(o.material.name);
      o.material = new THREE.MeshStandardMaterial({ color: j ? this.pal.joint : this.pal.main, roughness: j ? .25 : .55, metalness: j ? .75 : .05, emissive: this.pal.em }); o.material.userData.joint = j; this.mats.push(o.material); } });
    this.root.scale.setScalar(this.scale);
    this.group = new THREE.Group(); this.group.add(this.root); scene.add(this.group);
    this.mixer = new THREE.AnimationMixer(this.root); this.actions = {}; for (const cl of CLIPS) this.actions[cl.name] = this.mixer.clipAction(cl);
    this.idleName = 'Idle_Loop'; this.cur = null; this.lunge = 0; this.lungeT = 0; this.shake = 0; this.tw = null; this.homeX = 0;
    this.mixer.addEventListener('finished', (e) => { if (e.action !== this.cur || this.hold) return; const n = this.thenName; this.thenName = null; this.play(n || this.idleName, { loop: !n }); });
    this.play(this.idleName, { loop: true });
  }
  place(x, z, rotY) { this.homeX = x; this.group.position.set(x, 0, z); this.group.rotation.y = rotY; this.group.visible = true; }
  play(name, { loop = false, fade = .12, speed = 1, hold = false, then = null } = {}) {
    const a = this.actions[name]; if (!a) return 0; a.reset(); a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = !loop; a.timeScale = speed;
    if (this.cur && this.cur !== a) a.crossFadeFrom(this.cur, fade, true); a.play(); this.cur = a; this.hold = hold; this.thenName = then; return a.getClip().duration / speed;
  }
  idle() { this.hold = false; this.play(this.idleName, { loop: true, fade: .25 }); }
  lungeTo(d, t) { this.lunge = d; this.lungeT = t; this.le = 0; }
  moveTo(x, dur, anim = 'Walk_Loop') { if (anim) this.play(anim, { loop: true, fade: .2 }); return new Promise(r => { this.tw = { from: this.group.position.x, to: x, t: 0, dur, r }; }); }
  glow(hex, k) { for (const m of this.mats) { m.emissive.setHex(k > 0 ? hex : this.pal.em); m.emissiveIntensity = k > 0 ? k : 1; } }
  update(dt) {
    this.mixer.update(dt);
    if (this.tw) { const w = this.tw; w.t += dt; const k = Math.min(1, w.t / w.dur); this.group.position.x = w.from + (w.to - w.from) * (k * k * (3 - 2 * k)); if (k >= 1) { this.homeX = w.to; this.tw = null; this.idle(); w.r(); } }
    else if (this.lungeT > 0) { this.le += dt; const k = Math.min(1, this.le / this.lungeT); this.group.position.x = this.homeX - this.side * this.lunge * Math.sin(k * Math.PI); if (k >= 1) { this.lungeT = 0; this.group.position.x = this.homeX; } }
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 3); this.group.position.z = this.baseZ + (Math.random() - .5) * this.shake * .15; }
  }
  get baseZ() { return this._bz ?? 0; } set baseZ(v) { this._bz = v; }
  recolor(pal) { this.pal = pal; for (const m of this.mats) { m.color.setHex(m.userData.joint ? pal.joint : pal.main); m.emissive.setHex(pal.em); } }
  chest() { return new THREE.Vector3(this.group.position.x - this.side * .1, 1.35 * this.scale, this.group.position.z); }
  dispose() { scene.remove(this.group); this.mats.forEach(m => m.dispose()); this.mixer.stopAllAction(); }
}
const cast = {}; let player = null, enemy = null, ally = null;
function setupCast(C) {
  for (const k in cast) { cast[k].dispose(); delete cast[k]; }
  player = cast.FARIS = new Fighter('FARIS'); enemy = cast[C.enemy] = new Fighter(C.enemy); ally = C.ally ? (cast[C.ally] = new Fighter(C.ally)) : null;
  enemy.side = 1; placeForArena();
}
function placeForArena() {
  player.side = -1; player.place(-1.05, 0, Math.PI / 2); player.baseZ = 0;
  enemy.place(1.05 + (enemy.scale - 1) * .6, 0, -Math.PI / 2); enemy.baseZ = 0;
  if (ally) { if (ally.id === 'SENSEI') { ally.place(0, -2.6, 0); ally.baseZ = -2.6; ally.idleName = 'Idle_FoldArms_Loop'; } else { ally.place(-2.7, -1.6, Math.PI / 2.6); ally.baseZ = -1.6; } ally.idle(); }
  player.idleName = 'Idle_Loop'; player.idle(); enemy.idleName = 'Idle_Loop'; enemy.idle(); enemy.glow(0, 0);
}

/* =====================================================================
   CAMERA + LOOP
   ===================================================================== */
const cam = { pos: new THREE.Vector3(0, 1.8, 5.2), look: new THREE.Vector3(0, 1.1, 0), tPos: new THREE.Vector3(0, 1.8, 5.2), tLook: new THREE.Vector3(0, 1.1, 0), shake: 0, orbit: 0, mode: 'orbit', speed: .02 };
const camShot = (p, l, mode = 'shot') => { cam.tPos.set(...p); cam.tLook.set(...l); cam.mode = mode; };
const FIGHT_CAM = () => camShot([0, 1.45, 4.7], [0, .85, 0]);
const WIDE_CAM = () => camShot([0, 1.9, 5.8], [0, 1.1, 0]);
function shotOn(f) { const p = f.group.position; camShot([p.x * .5 + (p.z < -1 ? 0 : 0), 1.55 * f.scale, p.z + 3.1], [p.x, 1.4 * f.scale, p.z]); }
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h; camera.fov = w / h < 1 ? 58 : 38; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
let hitStop = 0; const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  let dt = Math.min(clock.getDelta(), .05) * (TEST?.ts || 1); const t = clock.elapsedTime; if (hitStop > 0) { hitStop -= dt; dt *= .05; }
  for (const k in cast) cast[k].update(dt);
  let scroll = 0; if (runner.on) scroll = runnerUpdate(dt);
  if (cam.mode === 'orbit') { cam.orbit += dt * .1; cam.tPos.set(Math.sin(cam.orbit) * 5.4, 1.9, Math.cos(cam.orbit) * 5.4); cam.tLook.set(0, 1.1, 0); }
  if (cam.mode === 'runner' && player) { const x = player.group.position.x * .55; cam.tPos.set(x, 2.35, 5); cam.tLook.set(x, 1.2, -8); }
  const k = 1 - Math.pow(cam.speed, dt); cam.pos.lerp(cam.tPos, k); cam.look.lerp(cam.tLook, k);
  camera.position.copy(cam.pos); if (cam.shake > 0) { cam.shake = Math.max(0, cam.shake - dt * 2.5); camera.position.x += (Math.random() - .5) * cam.shake * .25; camera.position.y += (Math.random() - .5) * cam.shake * .2; }
  camera.position.y += Math.sin(t * .6) * .02; camera.lookAt(cam.look);
  updateParticles(dt, scroll);
  for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.life -= dt;
    if (s.ring) { s.m.scale.addScalar(dt * 9); s.m.material.opacity = Math.max(0, s.life * 3); } else { s.v.y -= 9 * dt; s.m.position.addScaledVector(s.v, dt); s.m.material.opacity = Math.max(0, s.life * 2); }
    if (s.life <= 0) { scene.remove(s.m); s.m.material.dispose(); if (s.ring) s.m.geometry.dispose(); sparks.splice(i, 1); } }
  for (const o of orbs.slice()) o.update(dt);
  composer.render();
}

/* =====================================================================
   DIALOGUE  (karaoke reading support, tap a gold word to hear it)
   ===================================================================== */
let arHelp = store.get('arHelp', true);
function powerLines(lines) {
  if (lines.length < 3) return new Set();
  const idx = lines.map((l, i) => i).filter(i => lines[i][0] !== 'NARRATOR');
  idx.sort((a, b) => (lines[b][0] === 'FARIS') - (lines[a][0] === 'FARIS') || lines[a][1].split(' ').length - lines[b][1].split(' ').length);
  return new Set(idx.slice(0, lines.length >= 4 ? 2 : 1));
}
async function dialog(lines, { cams = true, skippable = false } = {}) {
  const box = $('#dlg'); box.hidden = false; const power = powerLines(lines);
  $('#dlgSkip').hidden = !(skippable && !STRICT()); let skipped = false;
  let i = 0, prevF = null; const doneLines = new Set();
  while (i < lines.length) {
    const [who, en, ar] = lines[i];
    const c = CHARS[who] || CHARS.NARRATOR; const f = cast[who];
    if (prevF && prevF !== f && !prevF.hold) prevF.idle(); prevF = f;
    $('#dlgWho').textContent = c.name; $('#dlgWho').style.color = c.color; box.style.setProperty('--who', c.color);
    $('#dlgAr').textContent = ar; $('#dlgAr').hidden = !arHelp;
    $('#dlgCount').textContent = lines.length > 1 ? `${i + 1} / ${lines.length}` : ''; $('#dlgBack').disabled = i === 0;
    const line = $('#dlgLine'); line.replaceChildren();
    const spans = en.split(' ').map(tok => { const bare = tok.toLowerCase().replace(/[^a-z]/g, ''); const w = W[bare] && !W[bare].cmd ? W[bare] : null;
      const sp = el('span', 'tok' + (w ? ' key' : ''), tok); if (w) sp.onclick = (e) => { e.stopPropagation(); voice.say(w.en, { rate: .8 }); gloss(sp, w); }; line.append(sp, document.createTextNode(' ')); return sp; });
    if (cams) { if (f) { shotOn(f); if (f !== enemy || !enemy.hold) f.play('Idle_Talking_Loop', { loop: true, fade: .3 }); } else if (who === 'NARRATOR') { cam.shake = .8; sfx('big'); WIDE_CAM(); } else WIDE_CAM(); }
    let kt = 0;
    const playLine = (slow) => { clearInterval(kt); voice.stop(); spans.forEach(s => s.classList.remove('lit'));
      if (slow) { voice.sayChunks(en, { v: c.v, pitch: c.pitch }, (from, to) => { spans.forEach((s, j) => { s.classList.toggle('lit', j <= to); s.classList.toggle('now', j >= from && j <= to); }); }).then(() => spans.forEach(s => s.classList.remove('now'))); return; }
      let k = 0; kt = setInterval(() => { spans[k]?.classList.add('lit'); if (++k > spans.length) clearInterval(kt); }, 360 / SPEED_F[speedLvl]);
      voice.say(en, { v: c.v, pitch: c.pitch, rate: .9 }); };
    $('#dlgReplay').onclick = (e) => { e.stopPropagation(); playLine(false); };
    $('#dlgSlow').onclick = (e) => { e.stopPropagation(); playLine(true); };
    playLine(false);
    // Strict mode: every line must be spoken. Balanced mode: only ⚡ power lines invite speaking, as an optional bonus.
    const isPower = power.has(i); const must = !!dict && STRICT(); const offer = !!dict && (must || isPower);
    const fb = $('#dlgFb'); fb.replaceChildren(); $('#dlgSay').hidden = !offer; $('#dlgSay').classList.toggle('power', isPower && !must); const nextBtn = $('#dlgNext'); nextBtn.disabled = must && !doneLines.has(i);
    $('#dlgMicLbl').textContent = must ? 'اضغط وقل الجملة' : '⚡ قلها واربح طاقة'; box.classList.toggle('powerline', isPower && !must);
    if (offer) {
      if (!must && !doneLines.has(i)) fb.append(el('span', 'pwhint', 'جملة قوة ⚡ اختيارية: قلها لتبدأ القتال القادم بطاقة إضافية'));
      const T = sayToks(en); const got = T.map(() => doneLines.has(i)); let fails = 0;
      if (doneLines.has(i)) fb.append(wordsFeedback({ T, res: got }), el('div', 'fsok', '✓'));
      $('#dlgMic').onclick = (e) => { e.stopPropagation(); if (cap || doneLines.has(i)) return; voice.stop(); clearInterval(kt);
        captureSpeech(t => { fb.textContent = t; }).then(async r => {
          const chk = speechCheck(en, r.text); chk.res.forEach((ok, j) => { if (ok) got[j] = true; }); const ratio = got.filter(Boolean).length / got.length;
          const all = got.every(Boolean) || (!STRICT() && (ratio >= .8 || fails >= 2));
          fb.replaceChildren(wordsFeedback({ T, res: got }), voiceChip(r.url, r.conf));
          if (all) { doneLines.add(i); sfx('ok'); const gain = got.every(Boolean) ? 20 : 10; fb.append(el('div', 'fsok', got.every(Boolean) ? pickOne(['PERFECT! 🌟', 'GREAT! 🌟', 'EXCELLENT! 🌟']) : 'قريب جدًا! أحسنت 👏'));
            if (!must) { game.bonus = Math.min(60, (game.bonus || 0) + gain); addXP(5); floatText(`+${gain} ⚡`, 'mid'); } nextBtn.disabled = false; if (autoVoice && r.url) await playMine(r.url); }
          else { fails++; sfx('bad'); fb.append(el('div', 'fstry', got.some(Boolean) ? 'أحسنت! بقيت الكلمات الحمراء، قلها بوضوح 💪' : 'لم أسمعها بوضوح. حاول مرة أخرى 💪')); if (fails % 2 === 0) voice.sayChunks(en, { v: c.v, pitch: c.pitch }); }
        }).catch(err => { fb.textContent = micMsg(err); nextBtn.disabled = false; }); };
    }
    const step = await new Promise(r => { $('#dlgNext').onclick = (e) => { e.stopPropagation(); r(1); }; $('#dlgBack').onclick = (e) => { e.stopPropagation(); if (i > 0) r(-1); }; $('#dlgSkip').onclick = (e) => { e.stopPropagation(); r('skip'); }; });
    $('#dlgNext').onclick = $('#dlgBack').onclick = $('#dlgSkip').onclick = null;
    clearInterval(kt); voice.stop(); try { if (cap && dict?.active()) dict.stop(); } catch {}
    if (step === 'skip') { skipped = true; break; }
    i = Math.max(0, i + step);
  }
  if (prevF && !prevF.hold) prevF.idle();
  box.hidden = true; box.classList.remove('powerline'); return skipped;
}
function gloss(anchor, w) { const g = $('#gloss'); g.replaceChildren(el('b', '', w.en), el('span', '', ' = ' + w.ar + ' ' + w.em)); g.hidden = false;
  const r = anchor.getBoundingClientRect(); g.style.left = Math.max(8, Math.min(innerWidth - 230, r.left)) + 'px'; g.style.top = (r.top - 50) + 'px'; clearTimeout(gloss.t); gloss.t = setTimeout(() => g.hidden = true, 2200); }
$('#arToggle').onclick = (e) => { e.stopPropagation(); arHelp = !arHelp; store.set('arHelp', arHelp); $('#dlgAr').hidden = !arHelp; $('#arToggle').classList.toggle('on', arHelp); };
$('#arToggle').classList.toggle('on', arHelp);

/* =====================================================================
   RUNNING STAGE  (travel between places: gates = words, shouted commands = movement)
   ===================================================================== */
const LANES = [-1.6, 0, 1.6];
const runner = { on: false };
const TEST = /[?&]autotest/.test(location.search) ? (window.__T = { runner }) : null;
function gateMesh(words, color) {
  const g = new THREE.Group(); const post = M(0x1a1410, { roughness: .6 }); const glowM = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  words.forEach((w, i) => { const x = LANES[i];
    g.add(mesh(BOX(.14, 2.6, .14), post, x - .62, 1.3, 0, true), mesh(BOX(.14, 2.6, .14), post, x + .62, 1.3, 0, true), mesh(BOX(1.5, .16, .2), post, x, 2.6, 0));
    g.add(mesh(new THREE.PlaneGeometry(1.1, 2.4), glowM, x, 1.2, 0));
    const lbl = mesh(new THREE.PlaneGeometry(1.45, .5), new THREE.MeshBasicMaterial({ map: textTex(w, { bg: '#0d0f16', fg: '#fff', border: '#' + color.toString(16).padStart(6, '0') }) }), x, 3.05, 0); g.add(lbl); });
  return g;
}
function cmdMesh(type, color) {
  const g = new THREE.Group(); const m = GLOW(color, 1.6); const wood = M(0x3a2a1a);
  if (type === 'jump') { g.add(mesh(new THREE.CylinderGeometry(.22, .22, 5.4, 12), wood, 0, .3, 0, true)); g.children[0].rotation.z = Math.PI / 2; g.add(mesh(BOX(5.4, .06, .46), m, 0, .55, 0)); }
  if (type === 'roll') { for (const x of [-2.6, 2.6]) g.add(mesh(BOX(.16, 2, .16), wood, x, 1, 0)); g.add(mesh(BOX(5.4, .3, .3), wood, 0, 1.5, 0, true)); g.add(mesh(BOX(5.4, .06, .34), m, 0, 1.3, 0)); }
  if (type === 'left' || type === 'right') { const blocked = type === 'left' ? [1, 2] : [0, 1]; for (const i of blocked) { g.add(mesh(BOX(1.3, 1.3, 1.3), M(0x6a4a2a), LANES[i], .65, 0, true)); g.add(mesh(BOX(1.32, .1, 1.32), m, LANES[i], 1.32, 0)); } }
  return g;
}
function runnerStart(C, words) {
  return new Promise(done => {
    const plan = ['gate', 'cmd', 'gate', 'cmd', 'gate', 'gate', 'cmd', 'gate', 'cmd', 'gate'].slice(0, C.runEvents);
    Object.assign(runner, { on: true, C, words, plan, idx: 0, objs: [], lane: 1, speed: C.speed, jumpT: 0, rollT: 0, coins: 0, misses: 0, done, ending: 0, cmdN: 0 });
    setMode('run'); for (const k in cast) cast[k].group.visible = false;
    player.group.visible = true; player.group.position.set(0, 0, 0); player.group.rotation.y = Math.PI; player.idleName = 'Sprint_Loop'; player.idle(); player.lungeT = 0; player.tw = null; player.baseZ = 0;
    cam.mode = 'runner'; $('#rhud').hidden = false; $('#rCoins').textContent = '0'; runnerHud(); $('#rPrompt').hidden = true; $('#rCmd').className = 'rcmd';
    setTimeout(spawnNext, 900);
  });
}
function spawnNext() {
  if (!runner.on || runner.idx >= runner.plan.length) return;
  const kind = runner.plan[runner.idx++]; const color = theme.gate;
  if (kind === 'gate') {
    const pool = runner.words; const w = W[pool[(Math.random() * pool.length) | 0]];
    const others = shuffle(pool.filter(x => x !== w.en)).slice(0, 2); const correct = Math.random() * 3 | 0; const labels = others.slice(); labels.splice(correct, 0, w.en);
    const g = gateMesh(labels, color); g.position.z = -62; theme.root.add(g);
    runner.objs.push({ kind, g, w, correct, labels }); gatePrompt(w, labels);
  } else {
    const opts = ['jump', 'roll', 'left', 'right']; const type = runner.C.tutorial && runner.cmdN < 4 ? opts[runner.cmdN] : opts[Math.random() * 4 | 0]; runner.cmdN++;
    const g = cmdMesh(type, color); g.position.z = -62; theme.root.add(g); runner.objs.push({ kind, g, type, announced: false });
  }
}
function gatePrompt(w, labels) {
  const p = $('#rPrompt'); p.hidden = false; const L = lvl(w); const body = $('#rpBody'); body.replaceChildren();
  const s = el('button', 'spk', '🔊'); s.onclick = () => voice.say(w.en, { rate: .8 });
  if (L <= 1) body.append(el('span', 'rpem', w.em)); if (L === 0 || L >= 3) body.append(el('span', 'rpar', w.ar)); body.append(s);
  $('#rpHint').textContent = L >= 3 ? 'Find the English word · اعثر على الكلمة' : 'Run through the right gate · اعبر البوابة الصحيحة';
  if (L < 3) setTimeout(() => voice.say(w.en, { rate: .8 }), 300);
  const lanes = $('#rLanes'); lanes.replaceChildren(); labels.forEach((t, i) => { const b = el('button', 'lane', t); b.onclick = () => setLane(i); lanes.append(b); }); runnerHud();
}
function setLane(i) { if (!runner.on) return; runner.lane = Math.max(0, Math.min(2, i)); runnerHud(); }
function doJump() { if (!runner.on || runner.jumpT > 0 || runner.rollT > 0) return; runner.jumpT = .85; player.play('NinjaJump_Start', { speed: 1.25 }); sfx('whoosh'); }
function doRoll() { if (!runner.on || runner.jumpT > 0 || runner.rollT > 0) return; runner.rollT = .9; player.play('Roll', { speed: 1.35 }); sfx('whoosh'); }
function runnerHud() { document.querySelectorAll('#rLanes .lane').forEach((b, i) => b.classList.toggle('cur', i === runner.lane)); $('#rProgBar').style.width = (runner.idx / runner.plan.length * 100) + '%'; }
addEventListener('keydown', (e) => {
  if (!$('#dlg').hidden) { const k = e.key;
    if (k === 'r' || k === 'R') { $('#dlgReplay').click(); return; }
    if (k === 'Enter' || k === 'ArrowRight' || k === ' ') { e.preventDefault(); $('#dlgNext').click(); return; }
    if (k === 'ArrowLeft' || k === 'Backspace') { e.preventDefault(); if (!$('#dlgBack').disabled) $('#dlgBack').click(); return; } }
  if (!$('#fsPanel').hidden && (e.key === 'r' || e.key === 'R')) { $('#fsReplay').click(); return; }
  if (runner.on) { const k = e.key; if (k === 'ArrowLeft' || k === 'a') setLane(runner.lane - 1); else if (k === 'ArrowRight' || k === 'd') setLane(runner.lane + 1); else if (k === 'ArrowUp' || k === ' ' || k === 'w') { e.preventDefault(); doJump(); } else if (k === 'ArrowDown' || k === 's') { e.preventDefault(); doRoll(); } return; }
  if (answerResolve) { const n = +e.key; if (n >= 1 && n <= 4) document.querySelectorAll('#opts .opt')[n - 1]?.click(); }
});
$('#rJump').onclick = doJump; $('#rRoll').onclick = doRoll;
function runnerUpdate(dt) {
  const R = runner; const d = R.speed * dt * (R.ending ? Math.max(0, 1 - R.ending) : 1);
  theme.tex.offset.y += d / 10;
  for (const p of theme.props) { p.position.z += d; if (p.position.z > 14) p.position.z -= theme.props.length * 8; }
  const px = player.group.position; px.x += (LANES[R.lane] - px.x) * Math.min(1, dt * 12);
  if (R.jumpT > 0) { R.jumpT -= dt; px.y = Math.sin(Math.PI * (1 - Math.max(0, R.jumpT) / .85)) * 1.15; } else px.y = 0;
  if (R.rollT > 0) R.rollT -= dt;
  for (let i = R.objs.length - 1; i >= 0; i--) { const o = R.objs[i]; const z0 = o.g.position.z; o.g.position.z += d; const z = o.g.position.z;
    if (o.kind === 'cmd' && !o.announced && z > -34) { o.announced = true; announce(o.type); }
    if (!o.done && z0 < -.2 && z >= -.2) { o.done = true; resolveObj(o); }
    if (z > 10) { theme.root.remove(o.g); disposeTree(o.g); R.objs.splice(i, 1); }
    if (o.done && !o.spawnedNext && z > -24) { o.spawnedNext = true; spawnNext(); } }
  if (!R.ending && R.idx >= R.plan.length && R.objs.every(o => o.done) && R.objs.every(o => o.g.position.z > 4)) { R.ending = .0001; finishRun(); }
  if (R.ending) R.ending = Math.min(1, R.ending + dt * .8);
  return d;
}
function announce(type) {
  const c = CMDS[type]; const b = $('#rCmd'); b.replaceChildren(el('div', 'rcw', c.en.toUpperCase() + '!'), el('div', 'rck', c.em + '  ' + c.key)); if (runner.C.tutorial) b.append(el('div', 'rca', c.ar));
  b.className = 'rcmd show'; voice.say(c.en[0].toUpperCase() + c.en.slice(1) + '!', { v: 'glassy', rate: 1 });
}
function resolveObj(o) {
  const R = runner; let ok, w;
  if (o.kind === 'gate') { ok = R.lane === o.correct; w = o.w; mark(w, ok); $('#rPrompt').hidden = true; }
  else { w = W[o.type]; ok = o.type === 'jump' ? R.jumpT > 0 : o.type === 'roll' ? R.rollT > 0 : o.type === 'left' ? R.lane === 0 : R.lane === 2; mark(w, ok); $('#rCmd').className = 'rcmd'; }
  if (ok) { R.coins++; $('#rCoins').textContent = R.coins; sfx('coin'); burst(new THREE.Vector3(player.group.position.x, 1.4, -.5), theme.gate, 30, 3); floatText(['GREAT!', 'NICE!', 'GOOD!'][Math.random() * 3 | 0], 'mid'); }
  else { R.misses++; sfx('bad'); player.play('Hit_Chest'); cam.shake = .6; flash('red'); R.speed = Math.max(6, R.speed - .4); showTeach(w, false, o.kind === 'gate' ? 2200 : 1600); }
  runnerHud();
}
async function finishRun() {
  await sleep(700); runner.on = false; $('#rhud').hidden = true; player.idleName = 'Idle_Loop';
  for (const o of runner.objs) { theme.root.remove(o.g); disposeTree(o.g); } runner.objs = []; theme.tex.offset.y = 0;
  runner.done({ coins: runner.coins, misses: runner.misses });
}

/* =====================================================================
   FIGHT
   ===================================================================== */
function addXP(n) { store.set('xp', store.get('xp', 0) + n); }
const xpBalance = () => store.get('xp', 0) - store.get('spent', 0);
const game = { bonus: 0, combo: 0, special: 0, timeBudget: 11, correct: 0, total: 0, met: new Set(), queue: [] };
function fightPool(ci) {
  const own = BANKS[ci].slice(); const review = BANKS.slice(0, ci).flat().map(e => W[e]).sort((a, b) => lvl(a) - lvl(b)).slice(0, 4).map(w => w.en);
  return own.concat(review);
}
function nextWord(pool) {
  if (!game.queue.length) { const ws = pool.map(e => W[e]).sort((a, b) => lvl(a) - lvl(b)); game.queue = shuffle(ws.slice(0, 8)).concat(shuffle(ws.slice(8))); }
  return game.queue.shift();
}
function syllables(word) { const m = word.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy]*$|[^aeiouy](?=[^aeiouy]))?/gi); return m && m.join('').length === word.length ? m : [word]; }
function bigWord(w) { const d = el('div', 'bigword'); syllables(w.en).forEach((s, i) => d.append(el('span', 'syl' + (i % 2 ? ' alt' : ''), s))); return d; }
let answerResolve = null, timerRAF = 0, hoverOK = true;
function ask(w, pool, { defend = false, tmod = 0 } = {}) {
  const level = lvl(w); const type = ['meaning', 'picture', 'listen', 'spell', 'listen'][level];
  $('#qPanel').hidden = false; $('#qPanel').classList.toggle('defend', defend); const body = $('#qbody'); body.replaceChildren(); const opts = $('#opts'); opts.replaceChildren(); opts.className = 'opts';
  const others = shuffle(pool.filter(x => x !== w.en).map(e => W[e])).slice(0, 3); const prompt = el('div', 'qprompt'); const say = () => voice.say(w.en, { rate: .8 });
  const spk = el('button', 'spk', '🔊'); spk.onclick = say; let choices, correctKey = w.en;
  const label = defend ? '🛡️ DEFEND · ' : '⚔️ ATTACK · ';
  if (type === 'meaning') { $('#qType').textContent = label + 'READ IT · ما معنى الكلمة؟'; prompt.append(bigWord(w), spk); choices = shuffle([w, ...others]).map(x => ({ key: x.en, label: x.ar, ar: true })); }
  else if (type === 'picture') { $('#qType').textContent = label + 'SEE IT · اختر الكلمة'; prompt.append(el('div', 'emoji', w.em), el('div', 'arhint', w.ar), spk); choices = shuffle([w, ...others]).map(x => ({ key: x.en, label: x.en })); }
  else if (type === 'listen') { $('#qType').textContent = label + 'HEAR IT · استمع واختر'; const b = el('button', 'spk big', '🔊'); b.onclick = say; prompt.append(b); choices = shuffle([w, ...others]).map(x => ({ key: x.en, label: x.en })); }
  else { $('#qType').textContent = label + 'SPELL IT · أكمل الحرف الناقص'; const idx = Math.max(0, w.en.search(/[aeiou]/)); const letter = w.en[idx];
    const sw = el('div', 'bigword'); sw.append(el('span', 'syl', w.en.slice(0, idx)), el('span', 'gap', '_'), el('span', 'syl', w.en.slice(idx + 1))); prompt.append(el('div', 'emoji sm', w.em), sw, spk);
    choices = shuffle([letter, ...shuffle(['a', 'e', 'i', 'o', 'u'].filter(c => c !== letter)).slice(0, 3)]).map(c => ({ key: c, label: c })); correctKey = letter; opts.classList.add('letters'); }
  if (arHelp && type !== 'meaning') { const exb = el('button', 'ex', '🔊 ' + w.ex); exb.onclick = () => voice.say(w.ex, { rate: .75 }); prompt.append(exb); }
  body.append(prompt); if (TEST) TEST.key = correctKey;
  choices.forEach((c, i) => { const b = el('button', 'opt' + (c.ar ? ' ar' : '')); b.dataset.key = c.key; b.append(el('span', 'kbd', String(i + 1)), el('span', 'lbl', c.label));
    if (!c.ar && type !== 'spell') b.addEventListener('mouseenter', () => { if (hoverOK) voice.say(c.label, { rate: .85 }); }); b.onclick = () => answer(c.key === correctKey, b); opts.append(b); });
  if (type !== 'meaning' || level === 0) setTimeout(say, 250);
  const total = Math.max(5, game.timeBudget + tmod) * 1000 + (type === 'listen' ? 2000 : 0); const start = performance.now(); const bar = $('#tBar');
  cancelAnimationFrame(timerRAF); const tick = () => { const k = 1 - (performance.now() - start) / total; bar.style.width = Math.max(0, k * 100) + '%'; bar.classList.toggle('low', k < .3); if (k <= 0) { answer(false, null, true); return; } timerRAF = requestAnimationFrame(tick); };
  timerRAF = requestAnimationFrame(tick);
  return new Promise(res => { answerResolve = (ok, timeout) => res({ ok, timeout, frac: (performance.now() - start) / total, correctKey }); });
}
function answer(ok, btn, timeout) { if (!answerResolve) return; cancelAnimationFrame(timerRAF); const r = answerResolve; answerResolve = null; document.querySelectorAll('#opts .opt').forEach(b => b.disabled = true); if (btn) btn.classList.add(ok ? 'good' : 'badc'); r(ok, timeout); }
async function showTeach(w, ok, ms) { const t = $('#teach'); t.replaceChildren(el('div', 'temoji', w.em), el('div', 'ten', w.en), el('div', 'tar', w.ar), el('div', 'tex', w.ex)); t.className = 'teach show ' + (ok ? 'ok' : 'no');
  voice.say(ok ? w.en : `${w.en}. ${w.ex}`, { rate: .85 }); await sleep(ms || (ok ? 900 : 2300)); t.className = 'teach'; }
function hud() {
  const pe = Math.max(0, player.hp), ee = Math.max(0, enemy.hp / enemy.maxHp * 100);
  $('#hpP').style.width = pe + '%'; $('#hpE').style.width = ee + '%'; setTimeout(() => { $('#hpPt').style.width = pe + '%'; $('#hpEt').style.width = ee + '%'; }, 450);
  $('#spBar').style.width = game.special + '%'; $('#spWrap').classList.toggle('full', game.special >= 100); $('#combo').hidden = game.combo < 2; $('#comboN').textContent = game.combo;
}
async function playerAttack(perfect) {
  const mv = ['Punch_Jab', 'Punch_Cross', 'Melee_Hook'][Math.min(game.combo - 1, 2)] || 'Punch_Jab';
  sfx('whoosh'); player.lungeTo(.55 + (enemy.scale - 1), .5); const d = player.play(mv, { speed: 1.25 }); await sleep(Math.min(d * 420, 330));
  enemy.hp = Math.max(0, enemy.hp - Math.round(7 + game.combo * 1.5 + (perfect ? 4 : 0))); enemy.shake = 1;
  enemy.play(Math.random() < .5 ? 'Hit_Chest' : 'Hit_Head', { speed: 1.1 }); burst(enemy.chest(), perfect ? 0x7ad9ff : 0xffd27a, perfect ? 60 : 35); sfx('hit');
  hitStop = perfect ? .12 : .07; cam.shake = perfect ? .9 : .5; floatText(perfect ? 'PERFECT!' : ['NICE!', 'GOOD!', 'STRONG!', 'FAST!'][Math.random() * 4 | 0], 'right'); hud(); await sleep(650);
}
async function blockCounter() {
  sfx('whoosh'); enemy.lungeTo(.5, .5); enemy.play('Melee_Hook', { speed: 1.2 }); await sleep(260);
  player.play('Sword_Block', { speed: 1.4 }); burst(new THREE.Vector3(-.3, 1.4, 0), 0x49c6ff, 40, 3); sfx('block'); floatText('BLOCKED!', 'mid'); await sleep(450);
  await playerAttack(false);
}
async function enemyAttack(C, heavy) {
  const mv = heavy ? 'Melee_Hook' : ['Punch_Jab', 'Punch_Cross', 'Melee_Hook'][Math.random() * 3 | 0];
  sfx('whoosh'); enemy.lungeTo(.55 + (enemy.scale - 1) * .5, .5); const d = enemy.play(mv, { speed: 1.2 }); await sleep(Math.min(d * 420, 330));
  player.hp = Math.max(0, player.hp - Math.round(C.dmg * (heavy ? 1.5 : 1))); player.shake = 1;
  if (heavy && player.hp > 0) player.play('Hit_Knockback', { then: 'LayToIdle' }); else player.play('Hit_Chest');
  burst(player.chest(), 0xff5a4a, heavy ? 50 : 30); sfx(heavy ? 'big' : 'hit'); hitStop = .06; cam.shake = heavy ? 1 : .6; flash('red'); hud(); await sleep(heavy ? 1600 : 600);
}
let spResolve = null;
const SPECIALS = [{ say: 'Power Punch!', ar: 'لكمة القوة' }, { say: 'Fire Strike!', ar: 'ضربة النار' }, { say: 'I am strong!', ar: 'أنا قوي' }, { say: 'Be brave!', ar: 'كن شجاعًا' }];
const norm = (s) => (s || '').toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
function lev(a, b) { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }

/* ---------- pronunciation check: every word of the target must be recognized ---------- */
const CONTRACT = [[/\bi'm\b/g, 'i am'], [/\bit's\b/g, 'it is'], [/\bhe's\b/g, 'he is'], [/\bshe's\b/g, 'she is'], [/\bthat's\b/g, 'that is'], [/\blet's\b/g, 'let us'], [/\bdon't\b/g, 'do not'], [/\bdoesn't\b/g, 'does not'], [/\bcan't\b/g, 'can not'], [/\bcannot\b/g, 'can not'],
  [/\byou're\b/g, 'you are'], [/\bwe're\b/g, 'we are'], [/\bthey're\b/g, 'they are'], [/\bwasn't\b/g, 'was not'], [/\bisn't\b/g, 'is not'], [/\baren't\b/g, 'are not'], [/\bi'll\b/g, 'i will'], [/\bwe'll\b/g, 'we will']];
const DIGITS = { 0: 'zero', 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten' };
function expand(s) { let t = (s || '').toLowerCase().replace(/[’`]/g, "'"); for (const [r, v] of CONTRACT) t = t.replace(r, v); return t.replace(/\b(10|[0-9])\b/g, (m) => DIGITS[m]); }
const sayToks = (s) => norm(expand(s)).split(' ').filter(Boolean);
// Story names are often heard differently by speech recognition; accept close forms for names only.
const NAME_ALTS = { kaito: ['kyoto', 'kite', 'kaido', 'kato', 'kaitou', 'kaiito'], mei: ['may', 'me', 'mae', 'mai'], null: ['knoll', 'nole', 'nil', 'noel', 'nul', 'nulle'], goro: ['gorro', 'gora', 'gorow', 'gorrow'],
  faris: ['farris', 'ferris', 'paris', 'fares', 'pharis'], ryu: ['rio', 'ryo', 'ru'], sensei: ['sensay', 'sensai', 'sense', 'sensei'], viper: ['vipers', 'viber'] };
function wordOk(t, w) { if (t === w) return true; const alts = NAME_ALTS[t]; return !!alts && (alts.includes(w) || lev(t, w) <= 2); }
function speechCheck(target, said) {
  const T = sayToks(target), S = sayToks(said), used = new Set();
  const res = T.map(t => { const i = S.findIndex((w, k) => !used.has(k) && wordOk(t, w)); if (i >= 0) { used.add(i); return true; } return false; });
  return { T, res, all: res.length > 0 && res.every(Boolean) };
}
function wordsFeedback(chk) { const d = el('div', 'wfb'); chk.T.forEach((w, i) => d.append(el('span', 'w ' + (chk.res[i] ? 'ok' : 'miss'), w))); return d; }

/* ---------- recording the student's own voice (to hear himself) ---------- */
let autoVoice = store.get('myvoice2', false);
/* ---------- parent settings: balanced (speaking = power) or strict (every line must be spoken) ---------- */
const settings = { mode: store.get('mode', 'balanced') };
const STRICT = () => settings.mode === 'strict';
// Fair checking for beginners: in balanced mode 80% of the words is enough, and after 2 tries we move on with encouragement.
function judgeSpeech(target, text, tries = 0) {
  const chk = speechCheck(target, text); const ratio = chk.res.filter(Boolean).length / Math.max(1, chk.res.length);
  const pass = chk.all || (!STRICT() && (ratio >= .8 || tries >= 2));
  return { chk, pass, close: pass && !chk.all };
}
const recorder = {
  stream: null, mr: null, chunks: [],
  async start() { if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return;
    try { if (!this.stream) this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      this.chunks = []; this.mr = new MediaRecorder(this.stream); this.mr.ondataavailable = (e) => { if (e.data.size) this.chunks.push(e.data); }; this.mr.start(); } catch { this.mr = null; } },
  stop() { return new Promise(res => { const mr = this.mr; this.mr = null; if (!mr || mr.state === 'inactive') { res(null); return; }
    mr.onstop = () => { const blob = new Blob(this.chunks, { type: mr.mimeType || 'audio/webm' }); res(blob.size > 1500 ? URL.createObjectURL(blob) : null); }; try { mr.stop(); } catch { res(null); } }); },
};
function playMine(url) { if (!url) return Promise.resolve(); voice.stop(); const a = new Audio(url); return new Promise(res => { a.onended = res; a.onerror = res; a.play().catch(res); setTimeout(res, 12000); }); }
function voiceChip(url, conf) {
  const d = el('div', 'vchip');
  if (url) { const b = el('button', 'vplay', '▶️ اسمع صوتي'); b.onclick = (e) => { e.stopPropagation(); playMine(url); }; d.append(b); }
  if (typeof conf === 'number') { const p = Math.round(conf * 100); const m = el('span', 'clar ' + (p >= 80 ? 'hi' : p >= 65 ? 'mid' : 'lo'), `🗣️ وضوح النطق ${p}%`); d.append(m); }
  return d;
}
function drawMyVoice() { const b = $('#myVoiceBtn'); if (!b) return; b.hidden = !(STANDALONE && window.MediaRecorder); b.classList.toggle('on', autoVoice); b.title = autoVoice ? 'تشغيل صوتي تلقائيًا: مفعّل' : 'تشغيل صوتي تلقائيًا: متوقف'; const pv = $('#pVoice'); if (pv) pv.checked = autoVoice; }
$('#myVoiceBtn').onclick = (e) => { e.stopPropagation(); autoVoice = !autoVoice; store.set('myvoice2', autoVoice); drawMyVoice(); floatText(autoVoice ? 'سأُسمعك صوتك تلقائيًا' : 'لن أُسمعك صوتك تلقائيًا', 'mid'); };

/* ---------- one spoken answer: recognition + recording, auto-stops after a short silence ---------- */
let cap = null;
function captureSpeech(onText) {
  return new Promise((resolve, reject) => {
    if (!dict) { reject({ code: 'unavailable' }); return; }
    cap = { text: '', conf: 1, gotConf: false, onText, resolve, timer: 0, max: 0 };
    voice.stop(); // never let the microphone hear the game's own voice
    const go = () => dict.start({ language: 'en-US' }).then(() => { sfx('tick'); recorder.start(); if (cap) cap.max = setTimeout(() => { if (dict.active()) dict.stop(); }, 20000); }).catch(e => { cap = null; reject(e || {}); });
    if (STANDALONE) setTimeout(go, 250); else go(); // Claude's dictation must start inside the click itself
  });
}
function wireDictation() {
  dict.onPartial(({ text }) => { if (!cap || !text) return; clearTimeout(cap.timer); cap.onText?.((cap.text + ' ' + (text || '')).trim() + '…'); });
  dict.onFinal(({ text, confidence }) => { if (!cap) return; cap.text = (cap.text + ' ' + (text || '')).replace(/\s+/g, ' ').trim();
    if (typeof confidence === 'number' && confidence > 0) { cap.conf = Math.min(cap.conf, confidence); cap.gotConf = true; }
    cap.onText?.(cap.text); clearTimeout(cap.timer); cap.timer = setTimeout(() => { if (dict.active()) dict.stop(); }, 2200); });
  dict.onState(({ state }) => { const live = state !== 'idle'; document.querySelectorAll('#tkMic,#spMic,#fsMic,#dlgMic').forEach(b => b.classList.toggle('live', live));
    $('#spMicLbl').textContent = live ? '🔴 تكلّم الآن…' : 'اضغط وقل العبارة'; $('#fsMicLbl').textContent = live ? '🔴 تكلّم الآن…' : 'اضغط وقل الجملة'; $('#dlgMicLbl').textContent = live ? '🔴 تكلّم الآن…' : 'اضغط وقل الجملة';
    if (!live && cap) { const c = cap; cap = null; clearTimeout(c.timer); clearTimeout(c.max); recorder.stop().then(url => c.resolve({ text: c.text.trim(), conf: c.gotConf ? c.conf : null, url })); } });
  markMic();
}
const micMsg = (e) => e?.code === 'not_granted' ? 'اسمح للموقع باستخدام الميكروفون من أيقونة الإعدادات بجانب الرابط، ثم حدّث الصفحة.' : e?.code === 'no_mic' ? 'لم يُعثر على ميكروفون.' : 'تعذّر تشغيل الميكروفون.';

/* ---------- special move: say the phrase clearly ---------- */
async function special() {
  const sp = SPECIALS[Math.random() * SPECIALS.length | 0]; $('#qPanel').hidden = true; const p = $('#spPanel'); p.hidden = false; sfx('charge'); player.play('Spell_Simple_Enter', { then: 'Spell_Simple_Idle_Loop' });
  camShot([-2.6, 1.5, 3.4], [0, 1.3, 0]); $('#spSay').textContent = sp.say; $('#spAr').textContent = sp.ar; $('#spHeard').textContent = '';
  $('#spMic').hidden = !dict; $('#spTypeWrap').hidden = !!dict; $('#spHint').hidden = !!dict; $('#spType').value = ''; if (!dict) setTimeout(() => $('#spType').focus(), 50);
  $('#spReplay').onclick = () => voice.say(sp.say, { rate: .75, v: 'glassy' });
  voice.say(sp.say, { rate: .85, v: 'glassy' });
  let tries = 0, ok = false;
  for (;;) {
    const heard = await new Promise(res => { spResolve = res; }); spResolve = null;
    if (heard === null) break;
    const text = typeof heard === 'string' ? heard : heard.text; const J = judgeSpeech(sp.say, text, tries); const chk = J.chk;
    const fb = $('#spHeard'); fb.replaceChildren(wordsFeedback(chk)); if (heard?.url || typeof heard?.conf === 'number') fb.append(voiceChip(heard.url, heard.conf));
    if (J.pass) { ok = true; if (J.close) fb.append(el('div', 'fsok', 'قريب جدًا! 💥')); if (autoVoice && heard?.url) await playMine(heard.url); break; }
    tries++; sfx('bad'); fb.append(el('div', 'sptry', tries >= 3 ? 'NEXT TIME!' : 'Again! قلها بوضوح مرة أخرى 💪'));
    if (tries >= 3) { await sleep(900); break; }
    if (tries === 2) voice.sayChunks(sp.say, { v: 'glassy' });
  }
  try { if (dict?.active()) await dict.stop(); } catch {}
  await sleep(400); p.hidden = true; FIGHT_CAM();
  if (ok) { banner(sp.say.toUpperCase(), 'gold', 1100); sfx('ok'); const d = player.play('Spell_Simple_Shoot'); await sleep(Math.min(d * 450, 600));
    await energyOrb(new THREE.Vector3(player.group.position.x + .4, 1.4, 0), enemy.chest(), 0x49c6ff);
    enemy.hp = Math.max(0, enemy.hp - 28); enemy.play('Hit_Knockback', { then: 'LayToIdle' }); burst(enemy.chest(), 0x7ad9ff, 120, 6); sfx('big'); hitStop = .2; cam.shake = 1.4; flash('blue'); game.special = 0; hud(); await sleep(1700); }
  else { player.idle(); floatText('NEXT TIME!', 'left'); game.special = 60; hud(); await sleep(400); }
}
$('#spMic').onclick = () => { if (!dict || !spResolve || cap) return;
  captureSpeech(t => { $('#spHeard').textContent = t; }).then(r => { if (spResolve) spResolve(r); }).catch(e => { $('#spHeard').textContent = micMsg(e); $('#spTypeWrap').hidden = false; }); };
$('#spTypeGo').onclick = () => spResolve && spResolve($('#spType').value);
$('#spType').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); spResolve && spResolve($('#spType').value); } });
$('#spSkip').onclick = () => spResolve && spResolve(null);

/* ---------- final strike: arrange the words, then SAY the sentence clearly ---------- */
async function finalStrike(C) {
  enemy.play('Idle_No_Loop', { loop: true, fade: .3 }); enemy.hold = true; camShot([-1.6, 1.5, 3.2], [.6, 1.2, 0]); musicIntense = false;
  const p = $('#fsPanel'); p.hidden = false; $('#fsAr').textContent = C.sAr; const slots = $('#fsSlots'), tiles = $('#fsTiles'); slots.replaceChildren(); tiles.replaceChildren();
  $('#fsSay').hidden = true; $('#fsFb').replaceChildren(); $('#fsHint').textContent = 'رتّب الكلمات لتكوّن الجملة، ثم قلها بصوتك.';
  const target = C.sentence; const sentence = target.join(' '); let pos = 0, miss = 0; target.forEach(() => slots.append(el('span', 'slot', '')));
  $('#fsReplay').onclick = () => voice.say(sentence, { rate: .75 });
  voice.say(sentence, { rate: .8 });
  await new Promise(done => { shuffle(target.map((t, i) => ({ t, i }))).forEach(({ t }) => { const b = el('button', 'tile', t); b.onclick = () => {
    if (t === target[pos]) { slots.children[pos].textContent = t; slots.children[pos].classList.add('fill'); b.disabled = true; b.classList.add('used'); sfx('coin'); voice.say(t, { rate: .9 }); pos++; miss = 0; if (pos === target.length) done(); }
    else { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); sfx('bad'); if (++miss >= 2) [...tiles.children].find(x => !x.disabled && x.textContent === target[pos])?.classList.add('hint'); } }; tiles.append(b); }); });
  // Step 2: say it.
  tiles.replaceChildren(); sfx('ok'); $('#fsHint').textContent = '🎤 الآن قل الجملة بصوتك بوضوح لتنفّذ الضربة النهائية'; $('#fsSay').hidden = false; const fb = $('#fsFb');
  $('#fsMic').hidden = !dict; $('#fsDone').hidden = !!dict; $('#fsNoSpeak').hidden = !dict || STRICT();
  await sleep(300); await voice.say(sentence, { rate: .8 });
  if (!dict) await clickOnce($('#fsDone'));
  else {
    let fails = 0;
    for (;;) {
      const r = await new Promise(res => { $('#fsMic').onclick = () => { if (cap) return; fb.replaceChildren(); captureSpeech(t => { fb.textContent = t; }).then(res).catch(e => res({ error: e })); }; $('#fsNoSpeak').onclick = () => { if (!cap) res({ skip: true }); }; });
      if (r.skip) break;
      if (r.error) { fb.textContent = micMsg(r.error); $('#fsDone').hidden = false; await clickOnce($('#fsDone')); break; }
      const J = judgeSpeech(sentence, r.text, fails); const chk = J.chk; const clear = !STRICT() || r.conf == null || r.conf >= .6;
      fb.replaceChildren(wordsFeedback(chk), voiceChip(r.url, r.conf));
      if (J.pass && clear) { sfx('ok'); fb.append(el('div', 'fsok', J.close ? 'قريب جدًا! هيا ننهي القتال 💥' : 'PERFECT! نطق ممتاز 🌟')); if (autoVoice && r.url) await playMine(r.url); else await sleep(900); break; }
      fails++; sfx('bad'); fb.append(el('div', 'fstry', !chk.all ? 'الكلمات الحمراء لم تُسمع بوضوح. حاول مرة أخرى 💪' : 'الكلمات صحيحة! قلها بصوت أوضح قليلًا.'));
      if (autoVoice && r.url) await playMine(r.url);
      if (fails % 2 === 0) await voice.sayChunks(sentence, {});
    }
  }
  await sleep(300); p.hidden = true; FIGHT_CAM();
  await banner('FINAL STRIKE', 'gold', 900); const d = player.play('Spell_Simple_Shoot'); await sleep(Math.min(d * 450, 600));
  await energyOrb(new THREE.Vector3(player.group.position.x + .4, 1.4, 0), enemy.chest(), 0xffd27a);
  burst(enemy.chest(), 0xffd27a, 160, 7); sfx('big'); hitStop = .35; cam.shake = 1.4; flash('blue'); enemy.hold = false; enemy.play('Death01', { hold: true });
}
if (TEST) TEST.fs = (i = 0) => finalStrike(CHAPTERS[i]);
async function bossPhase2(C) {
  $('#qPanel').hidden = true; sfx('charge'); enemy.play('Spell_Simple_Enter', { then: 'Spell_Simple_Idle_Loop' }); enemy.glow(0x9b5cff, 1.6); if (theme.aura) theme.aura.intensity = 12;
  await dialog([C.phase2]); bpm = 150; musicIntense = true; enemy.idleName = 'Idle_Loop'; enemy.idle(); FIGHT_CAM(); await banner('PHASE 2', 'red', 1000);
}

/* ---------- speaking inside the fight: the enemy's super attack is blocked only by shouting the word ---------- */
async function shoutBlock(C, w) {
  enemy.glow(0xff2020, 1.2); sfx('charge'); cam.shake = .5; await banner('SUPER ATTACK!', 'red', 800);
  const p = $('#shPanel'); p.hidden = false; $('#shWord').textContent = w.en.toUpperCase(); $('#shEm').textContent = w.em; $('#shAr').textContent = arHelp ? w.ar : ''; $('#shFb').textContent = '';
  voice.say(w.en, { rate: .85 }); const bar = $('#shBar'); const total = 8000 + game.timeBudget * 150; const t0 = performance.now(); let started = false, raf = 0;
  const result = await new Promise(res => {
    const tick = () => { const k = 1 - (performance.now() - t0) / total; bar.style.width = Math.max(0, k * 100) + '%'; if (k <= 0 && !started) { res(false); return; } raf = requestAnimationFrame(tick); }; tick();
    const go = () => { if (started || cap) return; started = true; captureSpeech(tx => { $('#shFb').textContent = tx; }).then(r => { const ws = sayToks(r.text); res(ws.some(x => x === w.en || lev(x, w.en) <= (w.en.length > 4 ? 1 : 0))); }).catch(() => res(false)); };
    $('#shMic').onclick = go; shoutKey = go;
  });
  cancelAnimationFrame(raf); shoutKey = null; p.hidden = true; enemy.glow(0, 0);
  if (result) {
    sfx('block'); player.play('Sword_Block', { speed: 1.3 }); burst(new THREE.Vector3(-.3, 1.4, 0), 0x49c6ff, 70, 4); banner('ROAR BLOCK!', 'gold', 900); mark(w, true); game.correct++; game.total++;
    await sleep(500); game.combo++; await playerAttack(true); enemy.hp = Math.max(0, enemy.hp - 8); game.special = Math.min(100, game.special + 25); hud();
  } else { mark(w, false); game.total++; game.combo = 0; showTeach(w, false, 1800); await enemyAttack(C, true); }
}
let shoutKey = null;
addEventListener('keydown', (e) => { if (shoutKey && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); shoutKey(); } });

async function fight(C, ci, startHp, customPool) {
  const pool = customPool || fightPool(ci); game.queue = []; game.combo = 0; game.special = Math.min(100, game.bonus || 0); game.bonus = 0; game.correct = 0; game.total = 0;
  placeForArena(); player.hp = startHp; enemy.hp = enemy.maxHp = C.hp; if (theme.aura) theme.aura.intensity = 0; bpm = C.bpm;
  player.group.position.x = -3.4; enemy.group.position.x = 3.6; WIDE_CAM(); $('#hud').hidden = false; $('#eName').textContent = CHARS[C.enemy].name; hud();
  await Promise.all([player.moveTo(-1.05, 1.4), enemy.moveTo(1.05 + (enemy.scale - 1) * .6, 1.4)]);
  await dialog([C.taunt]); FIGHT_CAM(); musicIntense = true; if (game.special > 0) floatText(`⚡ +${game.special}`, 'mid');
  sfx('gong'); await banner(CHARS[C.enemy].name, '', 1000); voice.say('Fight!', { v: 'glassy', rate: 1 }); await banner('FIGHT!', 'red', 800);
  let n = 0, phase2 = false;
  while (player.hp > 0 && enemy.hp > 0) {
    if (game.special >= 100) { await special(); continue; }
    if (C.boss && !phase2 && enemy.hp <= enemy.maxHp / 2) { phase2 = true; await bossPhase2(C); }
    if (dict && n > 0 && n % 5 === 4) { n++; const w2 = nextWord(pool); game.met.add(w2.en); await shoutBlock(C, w2); hud(); continue; }
    const defend = n % 3 === 2; n++; const w = nextWord(pool); game.met.add(w.en);
    if (defend) { enemy.glow(0xff2020, .5); sfx('charge'); }
    const r = await ask(w, pool, { defend, tmod: C.tmod + (phase2 ? -2 : 0) }); enemy.glow(phase2 ? 0x9b5cff : 0, phase2 ? 1.6 : 0);
    game.total++; hoverOK = false; setTimeout(() => hoverOK = true, 400);
    if (r.ok) { game.correct++; game.combo++; sfx('ok'); mark(w, true); const perfect = r.frac < .4; if (perfect) game.timeBudget = Math.max(6, game.timeBudget - .5);
      game.special = Math.min(100, game.special + (perfect ? 30 : 22)); $('#qPanel').hidden = true; showTeach(w, true); defend ? await blockCounter() : await playerAttack(perfect); }
    else { game.combo = 0; sfx('bad'); mark(w, false); game.queue.splice(2, 0, w); game.timeBudget = Math.min(15, game.timeBudget + 1);
      document.querySelectorAll('#opts .opt').forEach(b => { if (b.dataset.key === r.correctKey) b.classList.add('good'); }); if (r.timeout) floatText('TOO SLOW', 'left');
      await sleep(300); $('#qPanel').hidden = true; const t = showTeach(w, false); await enemyAttack(C, defend); await t; }
    hud();
  }
  $('#qPanel').hidden = true; $('#combo').hidden = true;
  const won = enemy.hp <= 0;
  if (won) await finalStrike(C); else { player.play('Death01', { hold: true }); sfx('big'); cam.shake = 1.2; }
  musicIntense = false; await banner('K.O.', 'red', 1400); $('#hud').hidden = true;
  const winner = won ? player : enemy; camShot([winner.group.position.x * 1.1 + (won ? 1.2 : -1.2), 1.4, 3.2], [winner.group.position.x, 1.1, 0]);
  winner.play(won ? 'Dance_Loop' : 'Idle_FoldArms_Loop', { loop: true, fade: .3 }); winner.hold = true;
  await banner(won ? 'YOU WIN!' : 'TRY AGAIN!', won ? 'gold' : '', 1500); winner.hold = false;
  return won;
}

/* =====================================================================
   CHAPTER FLOW
   ===================================================================== */
async function chapterCard(ci, C) {
  const c = $('#card'); $('#cardN').textContent = 'CHAPTER ' + (ci + 1); $('#cardT').textContent = C.name; $('#cardA').textContent = C.ar; c.hidden = false; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on');
  sfx('gong'); voice.say(`Chapter ${ci + 1}. ${C.name.toLowerCase()}.`, { v: 'glassy', rate: .95 }); await sleep(2600); c.hidden = true;
}
async function playChapter(ci) {
  const C = CHAPTERS[ci]; bpm = C.bpm; game.met = new Set();
  await fade(() => { setTheme(C.theme); setMode('arena'); setupCast(C); WIDE_CAM(); cam.pos.set(0, 2.6, 8); });
  await chapterCard(ci, C);
  const replay = prog.done > ci; game.bonus = 0;
  await dialog(C.intro, { skippable: replay });
  await banner('RUN!', 'gold', 800);
  const runWords = BANKS[ci].concat(ci > 0 ? BANKS[ci - 1].slice(0, 4) : []);
  let runP; await fade(() => { runP = runnerStart(C, runWords); }); const run = await runP;
  await banner('ARRIVED', 'gold', 900);
  let won = false, tries = 0;
  while (!won) {
    await fade(() => { setMode('arena'); placeForArena(); WIDE_CAM(); });
    const startHp = tries ? 100 : Math.max(70, 100 - run.misses * 5);
    if (!tries && run.misses) floatText(`HP ${startHp}`, 'left');
    won = await fight(C, ci, startHp); tries++;
    if (!won) { $('#lose').hidden = false; await clickOnce($('#loseBtn')); $('#lose').hidden = true; }
  }
  placeForArena(); WIDE_CAM(); enemy.play('Idle_No_Loop', { loop: true }); enemy.hold = false;
  await dialog(C.outro, { skippable: replay });
  const acc = game.total ? game.correct / game.total : 0; const stars = acc >= .95 ? 3 : acc >= .8 ? 2 : 1;
  const first = prog.done === ci; prog.done = Math.max(prog.done, ci + 1); prog.stars[ci] = Math.max(prog.stars[ci] || 0, stars); store.set('prog', prog);
  await reward(ci, C, { acc, stars, coins: run.coins, first });
  if (ci === CHAPTERS.length - 1 && first) await ending();
  return first;
}
function reward(ci, C, r) {
  return new Promise(done => {
    const p = $('#results'); p.hidden = false; cam.mode = 'orbit';
    const xp = game.correct * 10 + r.coins * 5 + 50; addXP(xp);
    $('#rTitle').textContent = 'CHAPTER CLEAR'; $('#rPage').textContent = `📜 PAGE ${ci + 1} / 5`; $('#rStars').textContent = '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars);
    $('#rAcc').textContent = Math.round(r.acc * 100) + '%'; $('#rCoinsR').textContent = r.coins; $('#rXp').textContent = '+' + xp;
    const list = $('#rList'); list.replaceChildren();
    [...game.met].map(e => W[e]).filter(Boolean).sort((a, b) => lvl(a) - lvl(b)).forEach(w => { const row = el('button', 'wrow'); row.append(el('span', 'wem', w.em), el('span', 'wen', w.en), el('span', 'war', w.ar));
      const dots = el('span', 'wlvl'); for (let i = 0; i < 4; i++) dots.append(el('i', i < lvl(w) ? 'on' : '')); row.append(dots); row.onclick = () => voice.say(`${w.en}. ${w.ex}`, { rate: .85 }); list.append(row); });
    const sl = $('#rLines'); sl.replaceChildren();
    [...C.intro, C.taunt, ...(C.phase2 ? [C.phase2] : []), ...C.outro].forEach(([who, en, ar]) => { const ch = CHARS[who] || CHARS.NARRATOR; const row = el('button', 'lrow');
      const tx = el('span', 'ltx'); tx.append(el('b', '', en), el('span', 'lar', ar)); const nm = el('span', 'lwho', ch.name.split(' ·')[0] || '—'); nm.style.color = ch.color;
      row.append(el('span', 'lspk', '🔊'), nm, tx); row.onclick = () => voice.say(en, { v: ch.v, pitch: ch.pitch, rate: .8 }); sl.append(row); });
    rv.ci = ci;
    $('#contBtn').onclick = () => { p.hidden = true; done(); };
  });
}
async function ending() {
  const e = $('#ending'); e.hidden = false; cam.mode = 'orbit'; sfx('gong'); const endLine = 'The Book of Power is complete. People remember their words again. Faris is a true champion.';
  $('#endReplay').onclick = () => voice.say(endLine, { v: 'buttery', rate: .8 }); voice.say(endLine, { v: 'buttery', rate: .85 });
  await clickOnce($('#endBtn')); e.hidden = true;
}

/* =====================================================================
   DAILY CHALLENGE · DOJO SHOP · PARENT SETTINGS
   ===================================================================== */
const dayStr = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
function dailyState() { const d = store.get('daily', { last: '', streak: 0 }); const y = dayStr(new Date(Date.now() - 864e5)); const today = dayStr();
  return { ...d, doneToday: d.last === today, alive: d.last === today || d.last === y }; }
async function playDaily() {
  const maxCi = Math.min(prog.done, CHAPTERS.length) - 1; const ci = Math.floor(Math.random() * (maxCi + 1)); const base = CHAPTERS[ci];
  const C = { ...base, hp: 90, boss: false, phase2: null, taunt: [base.enemy, 'Daily challenge! Are you ready?', 'تحدي اليوم! هل أنت مستعد؟'] };
  const pool = BANKS.slice(0, prog.done).flat().map(e => W[e]).sort((a, b) => lvl(a) - lvl(b)).slice(0, 14).map(w => w.en);
  game.met = new Set(); game.bonus = 0;
  await fade(() => { setTheme(C.theme); setMode('arena'); setupCast(C); if (ally) ally.group.visible = false; WIDE_CAM(); });
  const c = $('#card'); $('#cardN').textContent = 'DAILY CHALLENGE'; $('#cardT').textContent = '🔥 ' + C.name; $('#cardA').textContent = 'تحدي اليوم'; c.hidden = false; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); sfx('gong'); await sleep(2600); c.hidden = true;
  const won = await fight(C, ci, 100, pool);
  const st = dailyState(); let xp = game.correct * 10 + (won ? 50 : 10);
  if (won && !st.doneToday) { const streak = st.alive ? st.streak + 1 : 1; store.set('daily', { last: dayStr(), streak }); xp *= 2; }
  addXP(xp); const st2 = dailyState();
  $('#drTitle').textContent = won ? 'DAILY CLEAR' : 'NICE TRY'; $('#drStreak').textContent = `🔥 ${st2.alive ? st2.streak : 0}`; $('#drXp').textContent = '+' + xp;
  $('#drMsg').textContent = won ? (st.doneToday ? 'أنهيت تحدي اليوم مسبقًا. النقاط المضاعفة مرة واحدة في اليوم.' : 'ممتاز! نقاط مضاعفة، والسلسلة مستمرة. عُد غدًا!') : 'لا بأس! جرّب مرة أخرى لتحافظ على السلسلة.';
  $('#dailyRes').hidden = false; await clickOnce($('#drBtn')); $('#dailyRes').hidden = true;
}
function openShop() {
  const sh = $('#shop'); sh.hidden = false; const grid = $('#shopGrid'); const owned = new Set(store.get('owned', ['classic'])); const cur = store.get('skin', 'classic');
  $('#shopBal').textContent = xpBalance(); grid.replaceChildren();
  SKINS.forEach(k => { const card = el('div', 'skin' + (k.id === cur ? ' cur' : ''));
    const sw = el('div', 'swatch'); sw.style.background = `linear-gradient(135deg, #${k.pal.main.toString(16).padStart(6, '0')} 55%, #${k.pal.joint.toString(16).padStart(6, '0')} 55%)`;
    card.append(sw, el('b', '', k.name), el('span', 'sar', k.ar));
    const btn = el('button', 'btn'); if (k.id === cur) { btn.textContent = 'EQUIPPED ✓'; btn.disabled = true; }
    else if (owned.has(k.id)) { btn.textContent = 'EQUIP'; btn.onclick = () => { store.set('skin', k.id); player?.recolor(k.pal); sfx('ok'); openShop(); }; }
    else { btn.textContent = `${k.cost} XP`; btn.disabled = xpBalance() < k.cost; btn.onclick = () => { if (xpBalance() < k.cost) return; store.set('spent', store.get('spent', 0) + k.cost); owned.add(k.id); store.set('owned', [...owned]); store.set('skin', k.id); player?.recolor(k.pal); sfx('coin'); floatText('NEW OUTFIT!', 'mid'); openShop(); }; }
    card.append(btn); grid.append(card); });
}
$('#shopClose').onclick = () => { $('#shop').hidden = true; refreshMapHeader(); };
function openParent() { $('#parent').hidden = false; document.querySelector(`input[name=pmode][value=${settings.mode}]`).checked = true; $('#pVoice').checked = autoVoice; }
document.querySelectorAll('input[name=pmode]').forEach(r => r.onchange = () => { settings.mode = r.value; store.set('mode', r.value); });
$('#pVoice').onchange = () => { autoVoice = $('#pVoice').checked; store.set('myvoice2', autoVoice); drawMyVoice(); };
$('#parentClose').onclick = () => { $('#parent').hidden = true; };
function refreshMapHeader() { const st = dailyState(); const db = $('#dailyBtn'); db.disabled = prog.done < 1;
  db.querySelector('span').textContent = prog.done < 1 ? 'تحدي اليوم 🔒' : st.doneToday ? 'تحدي اليوم ✓' : 'تحدي اليوم';
  $('#streakN').textContent = st.alive ? st.streak : 0; $('#xpTotal2').textContent = store.get('xp', 0); }

/* =====================================================================
   WORLD MAP  (travel between places)
   ===================================================================== */
const NODES = [[10, 78], [31, 56], [50, 72], [70, 42], [88, 18]];
function mapPath() { const pts = NODES.map(([x, y]) => [x * 10, y * 5.6]); let d = `M${pts[0][0]},${pts[0][1]}`; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; d += ` C${x0 + (x1 - x0) * .5},${y0} ${x0 + (x1 - x0) * .5},${y1} ${x1},${y1}`; } return d; }
function showMap(animateFrom = -1) {
  return new Promise(async (pick) => {
    cam.mode = 'orbit'; const m = $('#map'); m.hidden = false; const nodes = $('#mapNodes'); nodes.replaceChildren();
    $('#mapPath').setAttribute('d', mapPath()); $('#mapPathDone').setAttribute('d', mapPath());
    const path = $('#mapPathDone'); const L = path.getTotalLength(); const seg = (i) => { if (i <= 0) return 0; let lo = 0, hi = L; const [tx] = NODES[i]; for (let k = 0; k < 30; k++) { const mid = (lo + hi) / 2; if (path.getPointAtLength(mid).x < tx * 10) lo = mid; else hi = mid; } return hi; };
    const doneLen = (i) => seg(Math.min(i, NODES.length - 1)); path.style.strokeDasharray = L; path.style.strokeDashoffset = L - doneLen(animateFrom >= 0 ? animateFrom : prog.done);
    $('#mapPages').textContent = `📜 ${Math.min(prog.done, 5)} / 5`; refreshMapHeader();
    $('#dailyBtn').onclick = () => { if (prog.done < 1) return; audioInit(); musicStart(); m.hidden = true; pick('daily'); }; $('#shopBtn').onclick = () => { audioInit(); openShop(); }; $('#parentBtn').onclick = openParent;
    const badges = [];
    CHAPTERS.forEach((C, i) => { const [x, y] = NODES[i]; const unlocked = i <= prog.done;
      const node = el('div', 'node' + (unlocked ? '' : ' locked') + (i < prog.done ? ' done' : '') + (i === Math.min(prog.done, 4) ? ' next' : '')); node.style.left = x + '%'; node.style.top = y + '%';
      const b = el('button', 'nbtn'); b.disabled = !unlocked; b.append(el('span', 'nicon', unlocked ? C.icon : '🔒'), el('span', 'nname', C.name), el('span', 'nar', C.ar));
      if (prog.stars[i]) b.append(el('span', 'nstars', '★'.repeat(prog.stars[i]) + '☆'.repeat(3 - prog.stars[i])));
      b.onclick = () => { if (!unlocked) return; audioInit(); musicStart(); m.hidden = true; pick(i); }; node.append(b);
      if (i < prog.done) { const t = el('button', 'ntalk'); t.title = 'Sensei review'; t.onclick = () => { audioInit(); openReview(i, 'map'); }; node.append(t); badges.push([t, i]); }
      nodes.append(node); });
    refreshMapBadges = () => { const reps = store.get('reports', {}); badges.forEach(([t, i]) => { t.textContent = reps[i] ? `🎙️ ${reps[i].best}/15 ★` : '🎙️ مراجعة مع المعلم'; }); }; refreshMapBadges();
    const tok = $('#mapTok'); const putTok = (len) => { const p = path.getPointAtLength(len); tok.style.left = p.x / 10 + '%'; tok.style.top = p.y / 5.6 + '%'; };
    const target = Math.min(prog.done, 4);
    if (animateFrom >= 0 && animateFrom !== target) { const a = doneLen(animateFrom), b = doneLen(target); putTok(a); await sleep(500); sfx('whoosh');
      const t0 = performance.now(); await new Promise(r => { const step = () => { const k = Math.min(1, (performance.now() - t0) / 1800); const e = k * k * (3 - 2 * k); const len = a + (b - a) * e; putTok(len); path.style.strokeDashoffset = L - len; if (k < 1) requestAnimationFrame(step); else r(); }; step(); }); sfx('coin'); }
    else putTok(doneLen(target));
  });
}

/* =====================================================================
   SENSEI REVIEW  (structured talk about the chapter's events)
   5 questions, easy → hard. Each question: up to 3 tries with growing help
   (hint word → sentence frame → listen & repeat), stars, specific praise,
   then a report card saved for the parent.
   ===================================================================== */
const Q = (q, ar, keys, model, hint, frame) => ({ q, ar, keys, model, hint, frame });
const REVIEW = [
  [Q('Is Kaito fast?', 'هل كايتو سريع؟', [['yes']], 'Yes, Kaito is fast.', '💨 fast', 'Yes, Kaito is ___.'),
   Q('Who is your teacher?', 'من هو معلّمك؟', [['sensei', 'ryu']], 'My teacher is Sensei Ryu.', '🥋 Sensei …', 'My teacher is ___.'),
   Q('Who did you fight?', 'من قاتلت؟', [['kaito']], 'I fought Kaito.', '💙 K…', 'I fought ___.'),
   Q('What did Master Null take?', 'ماذا أخذ المعلّم نَل؟', [['book']], 'He took the Book of Power.', '📖 the B… of Power', 'He took the ___ of Power.'),
   Q('Is Kaito your friend now? Why?', 'هل كايتو صديقك الآن؟ لماذا؟', [['yes', 'friend']], 'Yes, Kaito is my friend now because he helps me.', '🤝 friend, because, help', 'Yes, Kaito is my ___ now because ___.')],
  [Q('Is Goro small?', 'هل غورو صغير؟', [['no', 'big']], 'No, Goro is big and strong.', '💪 big, strong', 'No, Goro is ___.'),
   Q('Where did you fight Goro?', 'أين قاتلت غورو؟', [['harbor', 'harbour', 'boat', 'boats', 'water', 'port', 'sea']], 'I fought Goro at the harbor.', '⚓ har…', 'I fought Goro at the ___.'),
   Q('What is very strong on Goro?', 'ما الشيء القوي جدًا عند غورو؟', [['hand', 'hands', 'arm', 'arms']], 'His hands are very strong.', '✋ h…', 'His ___ are very strong.'),
   Q('Where is Master Null now?', 'أين المعلّم نَل الآن؟', [['forest', 'bamboo']], 'Null is in the bamboo forest.', '🎋 forest', 'Null is in the ___.'),
   Q('How many pages do you have now?', 'كم صفحة معك الآن؟', [['two', '2']], 'I have two pages.', '📜📜', 'I have ___ pages.')],
  [Q('Is the forest green?', 'هل الغابة خضراء؟', [['yes', 'green']], 'Yes, the forest is green.', '🟢 green', 'Yes, the forest is ___.'),
   Q('Who did you fight in the forest?', 'من قاتلت في الغابة؟', [['mei', 'may']], 'I fought Mei.', '🍃 M…', 'I fought ___.'),
   Q('Mei is fast like the … ?', 'مَي سريعة مثل ... ؟', [['wind']], 'Mei is fast like the wind.', '🌬️ w…', 'Mei is fast like the ___.'),
   Q('Why did Mei help Null?', 'لماذا ساعدت مَي نَل؟', [['brother']], 'Because Null has her little brother.', '👦 her little b…', 'Because Null has her little ___.'),
   Q('Where do you go next?', 'إلى أين تذهب بعد ذلك؟', [['city']], 'We go to the city.', '🏙️ c…', 'We go to the ___.')],
  [Q('Does the city sleep?', 'هل تنام المدينة؟', [['no', 'never']], 'No, the city never sleeps.', '🌃 never', 'No, the city never ___.'),
   Q('Who makes the rules in the city?', 'من يضع القوانين في المدينة؟', [['viper']], 'Viper makes the rules.', '🐍 V…', '___ makes the rules.'),
   Q('What can you see in the city?', 'ماذا ترى في المدينة؟', [['light', 'lights', 'building', 'buildings', 'car', 'cars', 'shop', 'shops', 'sign', 'signs', 'bus', 'street', 'taxi', 'hotel', 'cafe']], 'I can see lights and tall buildings.', '💡🏢 lights, buildings', 'I can see ___.'),
   Q('Where is Master Null now?', 'أين المعلّم نَل الآن؟', [['temple', 'mountain', 'snow']], 'Null is at the snow temple.', '🏔️ temple', 'Null is at the snow ___.'),
   Q('What did Sensei say to you?', 'ماذا قال لك المعلّم؟', [['proud', 'brave']], 'He said, "I am proud of you. Be brave."', '🦁 proud, brave', 'He said, "Be ___."')],
  [Q('Is it hot at the temple?', 'هل الجو حار في المعبد؟', [['no', 'cold']], 'No, it is very cold.', '❄️ cold', 'No, it is very ___.'),
   Q('Were you afraid?', 'هل كنت خائفًا؟', [['no', 'not']], 'No, I was not afraid.', '😨 not afraid', 'No, I was not ___.'),
   Q('What does Null want?', 'ماذا يريد نَل؟', [['silent', 'silence', 'quiet']], 'He wants a silent world.', '🤫 silent', 'He wants a ___ world.'),
   Q('What is your power?', 'ما هي قوتك؟', [['word', 'words']], 'Words are my power.', '⚡ W…', '___ are my power.'),
   Q('How do you feel now? Why?', 'كيف تشعر الآن؟ لماذا؟', [['happy', 'proud', 'good', 'great', 'strong', 'champion', 'glad', 'tired', 'excited']], 'I am happy because I am a champion.', '😊 happy, because', 'I am ___ because ___.')],
];
const PRAISE_FIRST = ['Perfect! A full, correct sentence!', 'Excellent! Clear and correct!', 'Great answer! Full sentence!'];
const PRAISE_FIX = ['Well done! You fixed it!', 'Yes! Much better!', 'Great! You did it!'];
const pickOne = (a) => a[Math.random() * a.length | 0];
const rv = { ci: 0, qi: 0, attempt: 1, stars: [], said: [], saidUrls: [], mode: 'answer', busy: false, back: 'results', repeatTries: 0, target: '', pending: 0, correction: '' };
const toks = (s) => norm(s).split(' ').filter(Boolean);
const hasKey = (ws, alts) => alts.some(a => ws.some(x => x === a || (a.length > 4 && lev(x, a) <= 1)));
function localEval(q, text) { const ws = toks(text); return { ws, meaning: q.keys.every(g => hasKey(ws, g)), full: ws.length >= 3 }; }
function repeatScore(model, text) { const m = toks(model), ws = toks(text); return m.filter(w => ws.some(x => x === w || (w.length > 4 && lev(x, w) <= 1))).length / m.length; }
function storyText(ci) { const C = CHAPTERS[ci]; return [...C.intro, C.taunt, ...(C.phase2 ? [C.phase2] : []), ...C.outro].map(([w, en]) => `${CHARS[w]?.name || 'Narrator'}: ${en}`).join('\n'); }
function senseiSays(en, ar, extra) { const b = addBubble('sensei', en, ar); if (extra) b.append(extra); voice.say(en, { v: 'buttery', rate: .85 }); return b; }
function addBubble(who, text, ar, tip) {
  const b = el('div', 'bub ' + who); b.append(el('div', 'en', text)); if (ar && arHelp) b.append(el('div', 'ar', ar)); if (tip) b.append(el('div', 'tip', '💡 ' + tip));
  if (who === 'sensei' && text !== '…') { const s = el('button', 'bspk', '🔊'); s.title = 'Listen again'; s.onclick = () => voice.say(text, { v: 'buttery', rate: .8 }); b.append(s); }
  $('#tkLog').append(b); $('#tkLog').scrollTop = 1e6; return b;
}
function frameCard(text, cls = 'frame') { const d = el('div', cls); text.split('___').forEach((part, i) => { if (i) d.append(el('span', 'blank', '_____')); d.append(document.createTextNode(part)); }); return d; }
function modelCard(text) { const d = el('div', 'model'); d.append(el('span', '', text)); const s = el('button', 'spk', '🔊'); s.onclick = () => voice.say(text, { v: 'buttery', rate: .7 }); d.append(s); return d; }
function drawDots() { const d = $('#tkDots'); d.replaceChildren(); REVIEW[rv.ci].forEach((_, i) => { const s = rv.stars[i]; const e = el('span', 'dot' + (i === rv.qi && rv.mode !== 'done' ? ' cur' : '') + (s ? ' done' : ''), s ? '★'.repeat(s) : String(i + 1)); d.append(e); }); }
function setInputEnabled(on) { $('#tkSend').disabled = !on; $('#tkInput').disabled = !on; $('#tkMic').disabled = !on; if (on) $('#tkInput').focus(); }

async function openReview(ci, back) {
  Object.assign(rv, { ci, qi: 0, attempt: 1, stars: [], said: [], saidUrls: [], mode: 'answer', busy: false, back, repeatTries: 0 });
  $('#tkLog').replaceChildren(); $('#tkReport').hidden = true; $('#tkLog').hidden = false; $('.tkin').hidden = false;
  $('#tkSub').textContent = `مراجعة مرحلة: ${CHAPTERS[ci].ar} · أجب بصوتك 🎤 أو بالكتابة`; $('#talk').hidden = false; audioInit();
  senseiSays(`Let's talk about the ${CHAPTERS[ci].name.toLowerCase()}. I have five questions. Answer in full sentences.`, 'لنتحدث عن هذه المرحلة. عندي خمسة أسئلة. أجب بجمل كاملة.');
  await sleep(2600); askQuestion(0);
}
function askQuestion(i) {
  rv.qi = i; rv.attempt = 1; rv.mode = 'answer'; rv.repeatTries = 0; drawDots(); const q = REVIEW[rv.ci][i];
  const b = senseiSays(q.q, q.ar); b.classList.add('question'); b.prepend(el('div', 'qn', `QUESTION ${i + 1} / 5`)); setInputEnabled(true);
}
async function judge(q, text, viaVoice) {
  const loc = localEval(q, text); let ai = null;
  if (sampleCap) {
    const prompt = `You are Sensei Ryu, a kind English teacher. Your student is an Arabic-speaking teenager, beginner level (A1), who reads slowly.
Story of the chapter he just played:
${storyText(rv.ci)}

Question: "${q.q}"
Model answer: "${q.model}"
Student's answer (attempt ${rv.attempt} of 3${viaVoice ? ', spoken and transcribed by speech recognition, so ignore capitals and punctuation' : ''}): "${text}"

Judge it:
- meaning: true if the answer is correct for the story (accept synonyms, other correct details, and small grammar mistakes).
- full: true if it is a complete sentence with a subject and a verb (not one or two words). A short reply like "Yes, he is." counts as full.
Reply with ONLY a JSON object:
{"meaning": true|false, "full": true|false,
 "praise": "if meaning and full: one short English praise (max 8 words) that names exactly what he did well, else empty",
 "feedback": "if not both: one short, kind English sentence (max 10 words) that does NOT reveal the answer, else empty",
 "correction": "if meaning and full but with a grammar mistake: the corrected sentence, else empty",
 "tip_ar": "one short Arabic tip about his mistake, or empty"}`;
    try { ai = await sampleCap.json(prompt, { modelTier: 'quick' }); } catch (e) { ai = null; }
  }
  const meaning = loc.meaning || ai?.meaning === true; const full = (loc.full || ai?.full === true) && !(ai && ai.full === false && loc.ws.length < 3);
  return { meaning, full, ws: loc.ws, praise: String(ai?.praise || '').slice(0, 120), feedback: String(ai?.feedback || '').slice(0, 140), correction: String(ai?.correction || '').slice(0, 200), tip: String(ai?.tip_ar || '').slice(0, 160) };
}
async function reviewSend(viaVoice = false, rec = null) {
  const text = (rec ? rec.text : $('#tkInput').value).trim(); if (!text || rv.busy || rv.mode === 'done') return; $('#tkInput').value = '';
  const me = addBubble('me', text); if (rec && (rec.url || typeof rec.conf === 'number')) me.append(voiceChip(rec.url, rec.conf));
  rv.busy = true; setInputEnabled(false); const q = REVIEW[rv.ci][rv.qi];
  if (rec?.url && autoVoice) await playMine(rec.url);
  if (rv.mode === 'repeat' || rv.mode === 'clarity') {
    const target = rv.mode === 'repeat' ? q.model : rv.target;
    if (dict && !viaVoice && STRICT()) { senseiSays('Please say it with your voice. Press 🎤', 'من فضلك قلها بصوتك. اضغط زر 🎤', modelCard(target)); rv.busy = false; setInputEnabled(true); return; }
    const J = viaVoice ? judgeSpeech(target, text, rv.repeatTries) : { pass: repeatScore(target, text) >= .7, chk: { all: repeatScore(target, text) >= .7, T: sayToks(target), res: [] } }; const chk = J.chk;
    const clear = !viaVoice || rec?.conf == null || rec.conf >= (STRICT() ? .65 : .45);
    if (J.pass && clear) {
      if (rv.mode === 'repeat') await success(q, text, 1, 'You said it! Great job!', viaVoice, '', '', rec);
      else await success(q, text, rv.pending, pickOne(['Perfect! Very clear!', 'Excellent pronunciation!', 'Clear and correct!']), viaVoice, rv.correction, '', rec);
      return;
    }
    rv.repeatTries++; sfx('bad');
    const b = senseiSays(chk.all ? 'Almost! Say it a little more clearly.' : 'Almost! Try again.', chk.all ? 'قريب! الكلمات صحيحة، قلها بوضوح أكثر.' : 'قريب! الكلمات الحمراء لم تُسمع بوضوح. حاول مرة أخرى.', viaVoice ? wordsFeedback(chk) : null);
    b.append(modelCard(target));
    if (rv.repeatTries % 2 === 0) setTimeout(() => voice.sayChunks(target, { v: 'buttery' }), 1800);
    if (rv.repeatTries >= 5) { const sk = el('button', 'btn ghost skip', 'تخطَّ ▸'); sk.onclick = () => { sk.remove(); rv.stars[rv.qi] = rv.stars[rv.qi] || 0; nextQuestion(); }; b.append(sk); }
    rv.busy = false; setInputEnabled(true); return;
  }
  const typing = addBubble('sensei', '…'); const r = await judge(q, text, viaVoice); typing.remove();
  if (r.meaning && r.full) {
    const stars = Math.max(1, 4 - rv.attempt);
    const praise = r.praise || (r.ws.includes('because') ? "Great! You used 'because'!" : rv.attempt === 1 ? (r.ws.length >= 6 ? 'Wow! A long, full sentence!' : pickOne(PRAISE_FIRST)) : pickOne(PRAISE_FIX));
    if (viaVoice && typeof rec?.conf === 'number' && rec.conf < (STRICT() ? .65 : .45)) {
      Object.assign(rv, { mode: 'clarity', target: r.correction || text, pending: stars, correction: r.correction, repeatTries: 0 });
      senseiSays('Correct answer! Now say it again, more clearly.', 'إجابة صحيحة! الآن قلها مرة أخرى بوضوح أكثر.', modelCard(rv.target)); rv.busy = false; setInputEnabled(true); return;
    }
    await success(q, text, stars, praise, viaVoice, r.correction, r.tip, rec); return;
  }
  rv.attempt++; sfx('bad');
  if (r.meaning && !r.full) {
    if (rv.attempt > 3) return startRepeat(q);
    senseiSays(r.feedback || 'Good! Now say it in a full sentence.', 'جيد! الآن قلها في جملة كاملة.', frameCard(q.frame));
  } else if (rv.attempt === 2) {
    const hint = el('div', 'hintchip', '💡 Hint: ' + q.hint); senseiSays(r.feedback || 'Not quite. Think about the story.', 'ليس تمامًا. فكّر في القصة.', hint);
    if (r.tip) $('#tkLog').lastChild.append(el('div', 'tip', '💡 ' + r.tip));
  } else if (rv.attempt === 3) {
    senseiSays('Try again. Complete this sentence:', 'حاول مرة أخرى. أكمل هذه الجملة:', frameCard(q.frame));
  } else return startRepeat(q);
  rv.busy = false; setInputEnabled(true);
}
function startRepeat(q) {
  rv.mode = 'repeat'; rv.repeatTries = 0; senseiSays("Listen, then say it with me:", 'استمع، ثم قلها معي بصوتك:', modelCard(q.model));
  setTimeout(() => voice.sayChunks(q.model, { v: 'buttery' }), 1800); rv.busy = false; setInputEnabled(true);
}
async function success(q, text, stars, praise, viaVoice, correction, tip, rec) {
  rv.stars[rv.qi] = stars; rv.said.push(correction || text); rv.saidUrls.push(rec?.url || null); sfx('ok');
  const extra = el('div', 'praise'); extra.append(el('span', 'pstars', '★'.repeat(stars) + '☆'.repeat(3 - stars))); if (viaVoice) extra.append(el('span', 'pvoice', '🗣️ نطق واضح'));
  const b = senseiSays(praise, null, extra);
  if (correction && norm(correction) !== norm(text)) { const c = el('div', 'better'); c.append(el('span', 'bl', '✏️ Even better:'), modelCard(correction)); b.append(c); }
  if (tip) b.append(el('div', 'tip', '💡 ' + tip));
  drawDots(); await sleep(2600); nextQuestion();
}
function nextQuestion() { rv.busy = false; if (rv.qi + 1 < REVIEW[rv.ci].length) askQuestion(rv.qi + 1); else finishReview(); }
function finishReview() {
  rv.mode = 'done'; drawDots(); setInputEnabled(false);
  const total = REVIEW[rv.ci].reduce((a, _, i) => a + (rv.stars[i] || 0), 0);
  const level = total >= 13 ? ['EXCELLENT!', 'ممتاز!'] : total >= 9 ? ['VERY GOOD!', 'جيد جدًا!'] : ['GOOD START!', 'بداية جيدة!'];
  const reports = store.get('reports', {}); const prev = reports[rv.ci]; reports[rv.ci] = { stars: rv.stars.slice(), total, best: Math.max(total, prev?.best || 0), tries: (prev?.tries || 0) + 1, date: new Date().toISOString().slice(0, 10), said: rv.said.slice() }; store.set('reports', reports);
  const r = $('#tkReport'); r.replaceChildren(); r.hidden = false; $('#tkLog').hidden = true; $('.tkin').hidden = true;
  r.append(el('div', 'rpTitle', level[0]), el('div', 'rpAr', level[1] + ` حصلت على ${total} من 15 نجمة`), el('div', 'rpStars', '★'.repeat(Math.round(total / 3)) + '☆'.repeat(5 - Math.round(total / 3))));
  const qs = el('div', 'rpList'); REVIEW[rv.ci].forEach((q, i) => { const row = el('div', 'rpRow'); row.append(el('span', 'rpQ', q.q), el('span', 'rpS', '★'.repeat(rv.stars[i] || 0) + '☆'.repeat(3 - (rv.stars[i] || 0)))); qs.append(row); }); r.append(qs);
  if (rv.said.length) { r.append(el('div', 'rpH', '🗣️ جمل قلتها بنفسك:')); rv.said.forEach((s, i) => { const row = el('div', 'rpSaidRow'); const t = el('button', 'rpSaid'); t.append(el('span', '', '🔊 ' + s)); t.onclick = () => voice.say(s, { rate: .8 }); row.append(t); if (rv.saidUrls[i]) { const m = el('button', 'vplay', '▶️ صوتي'); m.onclick = () => playMine(rv.saidUrls[i]); row.append(m); } r.append(row); }); }
  const weak = REVIEW[rv.ci].filter((_, i) => (rv.stars[i] || 0) < 3); if (weak.length) { r.append(el('div', 'rpH', '📌 تدرّب على هذه الجمل:')); weak.forEach(q => r.append(modelCard(q.model))); }
  const acts = el('div', 'ractions'); const again = el('button', 'btn', 'TRY AGAIN ↻'); again.onclick = () => openReview(rv.ci, rv.back); const close = el('button', 'btn ghost', 'CLOSE'); close.onclick = closeReview; acts.append(again, close); r.append(acts);
  sfx('gong'); voice.say(`${level[0]} You got ${total} stars out of 15.`, { v: 'buttery', rate: .85 });
}
function closeReview() { voice.stop(); try { dict?.stop(); } catch {} $('#talk').hidden = true; if (rv.back === 'results') $('#results').hidden = false; else if (rv.back === 'map') refreshMapBadges(); }
let refreshMapBadges = () => {};
$('#senseiBtn').onclick = () => { $('#results').hidden = true; openReview(rv.ci, 'results'); };
$('#tkSend').onclick = () => reviewSend(false);
$('#tkInput').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); reviewSend(false); } });
$('#tkMic').onclick = () => {
  if (!dict) { showMicHelp(); return; } if (rv.busy) return;
  if (dict.active()) { dict.stop(); return; } $('#tkInput').value = '';
  captureSpeech(t => { $('#tkInput').value = t; }).then(r => { $('#tkInput').value = ''; if (r.text) reviewSend(true, r); })
    .catch((e) => { if (STANDALONE) { if (e?.code) lastMicError = e.code; showMicHelp(e?.code); return; } if (e?.code === 'not_granted' || e?.code === 'unavailable') { dict = null; markMic(); showMicHelp(e.code); } });
};
let permsCap = null, dictPerm = 'unknown';
function markMic() { $('#tkMic').classList.toggle('off', !dict); $('#tkMic').title = dict ? 'Speak · تكلّم' : 'Microphone help · مساعدة الميكروفون'; }
async function showMicHelp(code) {
  const h = $('#micHelp'); h.hidden = false;
  try { if (permsCap) dictPerm = await permsCap.state('dictation'); } catch {}
  if (STANDALONE) { const msg = !dict ? 'متصفحك لا يدعم التعرّف على الكلام. افتح اللعبة في Google Chrome.' : (code === 'not_granted' || lastMicError === 'not_granted') ? 'Chrome لم يسمح للعبة باستخدام الميكروفون: اضغط أيقونة الإعدادات بجانب الرابط في الأعلى ← الميكروفون ← سماح، ثم حدّث الصفحة (F5).' : lastMicError === 'no_mic' ? 'لم يُعثر على ميكروفون. تأكد من توصيله، ومن اختياره في إعدادات الصوت في Windows.' : 'حدث خطأ في الميكروفون (' + (lastMicError || code || '?') + '). حدّث الصفحة وحاول مرة أخرى.'; $('#mhWhy').textContent = msg; $('#mhState').textContent = 'web-speech: ' + (lastMicError || code || 'ok'); $('#mhPerm').hidden = true; return; }
  const why = code === 'not_granted' || dictPerm === 'denied' ? 'الإذن بالإملاء الصوتي مرفوض لهذه اللعبة. افتح الأذونات وفعّل «Dictation» ثم حدّث الصفحة (F5).'
    : dictPerm === 'unavailable' || !window.claude?.use ? 'ميكروفون Claude غير متاح في هذا المتصفح (قد يكون السبب لغة المتصفح أو نوعه). استخدم طريقة Windows أدناه.'
    : 'ميكروفون Claude غير متاح الآن. جرّب فتح الأذونات، أو استخدم طريقة Windows أدناه.';
  $('#mhWhy').textContent = why; $('#mhState').textContent = 'dictation: ' + dictPerm;
  $('#mhPerm').hidden = !permsCap;
}
$('#mhPerm').onclick = () => { permsCap?.manage().then(async () => { try { dictPerm = await permsCap.state('dictation'); $('#mhState').textContent = 'dictation: ' + dictPerm; if (dictPerm === 'granted' && !dict) $('#mhWhy').textContent = 'تم التفعيل. حدّث الصفحة (F5) ليظهر الميكروفون.'; } catch {} }).catch(() => { $('#mhWhy').textContent = 'افتح قائمة الصفحة (السهم بجانب اسم Iron Dojo في الأعلى) ثم الأذونات.'; }); };
$('#mhClose').onclick = () => { $('#micHelp').hidden = true; $('#tkInput').focus(); };
$('#mhFocus').onclick = () => { $('#micHelp').hidden = true; $('#tkInput').focus(); };
$('#tkClose').onclick = closeReview;

/* =====================================================================
   BOOT
   ===================================================================== */
async function loadModel(u) {
  const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status);
  const total = +r.headers.get('content-length') || 7e6; const rd = r.body.getReader(); const parts = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; setLoad(u, Math.min(1, got / total)); }
  const j = JSON.parse(await new Blob(parts).text()); const bin = Uint8Array.from(atob(j.buffers[0].uri.split(',')[1]), c => c.charCodeAt(0)); delete j.buffers[0].uri;
  const jb = new TextEncoder().encode(JSON.stringify(j)); const jl = (jb.length + 3) & ~3, bl = (bin.length + 3) & ~3; const out = new Uint8Array(28 + jl + bl); const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.length, true); dv.setUint32(12, jl, true); dv.setUint32(16, 0x4E4F534A, true); out.fill(0x20, 20, 20 + jl); out.set(jb, 20);
  dv.setUint32(20 + jl, bl, true); dv.setUint32(24 + jl, 0x004E4942, true); out.set(bin, 28 + jl);
  return new Promise((res, rej) => new GLTFLoader().parse(out.buffer, '', res, rej));
}
const loadProg = {}; function setLoad(u, p) { loadProg[u] = p; const v = Object.values(loadProg); $('#loadBar').style.width = (v.reduce((a, b) => a + b, 0) / 2 * 100 | 0) + '%'; }
const STANDALONE = !window.claude?.use;
// Chrome's built-in speech recognition, wrapped in the same shape as Claude's dictation (used only outside Claude).
function makeWebDict() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return null;
  let rec = null, state = 'idle'; const H = { partial: [], final: [], state: [] };
  const emit = (st, reason) => { state = st; H.state.forEach(h => h({ state: st, reason })); };
  return {
    start({ language = 'en-US' } = {}) {
      return new Promise((res, rej) => {
        if (rec) { res(); return; }
        rec = new SR(); rec.lang = language; rec.interimResults = true; rec.continuous = true; rec.maxAlternatives = 1; let started = false;
        rec.onstart = () => { started = true; emit('listening'); res(); };
        rec.onresult = (e) => { let interim = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) { const t = r[0].transcript.trim(); if (t) H.final.forEach(h => h({ text: ' ' + t, confidence: r[0].confidence })); } else interim += r[0].transcript; } if (interim) H.partial.forEach(h => h({ text: interim })); };
        rec.onerror = (e) => { const code = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'not_granted' : e.error === 'audio-capture' ? 'no_mic' : e.error; lastMicError = code; if (!started) rej({ code, message: e.error }); };
        rec.onend = () => { rec = null; emit('idle', 'stopped'); };
        emit('starting'); try { rec.start(); } catch (err) { rec = null; emit('idle'); rej({ code: 'unavailable' }); }
      });
    },
    stop() { return new Promise(r => { if (!rec) { r(); return; } const old = rec.onend; rec.onend = (ev) => { old && old(ev); r(); }; try { rec.stop(); } catch { r(); } }); },
    active() { return state !== 'idle'; },
    onPartial(h) { H.partial.push(h); return () => {}; }, onFinal(h) { H.final.push(h); return () => {}; }, onState(h) { H.state.push(h); return () => {}; },
  };
}
let lastMicError = '';
async function initCaps() { const c = window.claude; drawMyVoice();
  if (!c?.use) { const w = makeWebDict(); if (w) { dict = w; wireDictation(); } $('#senseiNote').hidden = true; return; }
  c.use('permissions').then(p => { permsCap = p; p?.state('dictation').then(v => { dictPerm = v; }).catch(() => {}); }).catch(() => {});
  c.use('tts').then(t => { ttsCap = t; }).catch(() => {}); c.use('dictation').then(d => { dict = d; if (d) wireDictation(); }).catch(() => {});
  c.use('sample').then(s => { sampleCap = s; $('#senseiNote').hidden = !!s; }).catch(() => {}); }
$('#muteBtn').onclick = () => { audioOn = !audioOn; if (master) master.gain.value = audioOn ? .8 : 0; $('#muteBtn').textContent = audioOn ? '🔊' : '🔇'; if (!audioOn) voice.stop(); };
$('#xpTotal').textContent = store.get('xp', 0);

setTheme('dojo'); loop(); initCaps();
Promise.all([loadModel('fighter.json'), loadModel('moves2.json')]).then(([a, b]) => {
  BASE = a.scene; CLIPS = [...a.animations, ...b.animations];
  setupCast(CHAPTERS[0]); enemy.play('Idle_FoldArms_Loop', { loop: true }); ally.group.visible = false;
  $('#loadWrap').hidden = true; $('#startBtn').hidden = false;
}).catch((e) => { console.error(e); $('#loadMsg').textContent = 'تعذّر تحميل المقاتلين. أعد تحميل الصفحة.'; });
$('#startBtn').onclick = async () => {
  audioInit(); musicStart(); $('#title').hidden = true;
  let from = -1;
  for (;;) { const ci = await showMap(from); if (ci === 'daily') { await playDaily(); from = -1; await fade(() => { setTheme(CHAPTERS[Math.min(prog.done, 4)].theme); setMode('arena'); setupCast(CHAPTERS[Math.min(prog.done, 4)]); if (ally) ally.group.visible = false; }); continue; }
    const before = prog.done; await playChapter(ci); from = prog.done > before ? before : -1;
    await fade(() => { setTheme(CHAPTERS[Math.min(prog.done, 4)].theme); setMode('arena'); setupCast(CHAPTERS[Math.min(prog.done, 4)]); if (ally) ally.group.visible = false; }); }
};
