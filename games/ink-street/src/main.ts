// 잉크 골목 산책 — 화면 흐름, 고르기, 소리, 테스트 훅(window.__omGame).
import { run } from './lib/ink.ts';
import { pointerWind, clamp, lerp } from './lib/motion.ts';
import { rgb } from './lib/daynight.ts';
import { LESSONS, type Grade } from './data.ts';
import { buildStroll, selfTest, STOPS, type Stop } from './logic.ts';
import { Street, stopX, W, H, GROUND, REACTIONS, KID_STOP } from './scene.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const card = $('game'), tray = $('tray'), choicesEl = $('choices'), promptEl = $('prompt');
const npcBubble = $('npcBubble'), npcEn = $('npcEn'), npcKo = $('npcKo'), meBubble = $('meBubble'), meText = $('meText');
const titleP = $('title'), resultP = $('result'), hud = $('hud'), lampsEl = $('lamps');

const TAU0 = 0.27, TAU1 = 0.87, KID_SCREEN = 380, RUN_SCREEN = 300;
type Screen = 'title' | 'walk' | 'ask' | 'answered' | 'walkEnd' | 'end';
interface Result { stop: Stop; tries: number }

const store = {
  get(): { grade: Grade; lessons: Record<string, number[]> } | null { try { return JSON.parse(localStorage.getItem('inkstreet:v1') || 'null'); } catch { return null; } },
  set(v: unknown) { try { localStorage.setItem('inkstreet:v1', JSON.stringify(v)); } catch { /* 저장 못 해도 괜찮음 */ } },
};
const saved = store.get();
const S = {
  screen: 'title' as Screen,
  grade: (saved?.grade ?? 3) as Grade,
  picked: { 3: saved?.lessons?.['3'] ?? [1, 2, 3], 4: saved?.lessons?.['4'] ?? [1, 2, 3] } as Record<Grade, number[]>,
  seed: 1,
  stops: [] as Stop[],
  cur: 0,
  tries: 0,
  locked: false,
  results: [] as Result[],
  timer: 0,
  endT: 0,
};

// ------------------------------------------------------------------ 소리
let ac: AudioContext | null = null;
function audio() { if (!ac) { try { ac = new AudioContext(); } catch { ac = null; } } if (ac?.state === 'suspended') ac.resume(); return ac; }
function tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.18, when = 0) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
}
const sfx = {
  right() { tone(784, 0.5, 'sine', 0.16); tone(1175, 0.7, 'sine', 0.12, 0.09); tone(1568, 0.9, 'triangle', 0.06, 0.18); },
  soft() { tone(659, 0.5, 'sine', 0.12); tone(988, 0.6, 'sine', 0.08, 0.1); },
  wrong() { tone(196, 0.28, 'triangle', 0.16); tone(165, 0.3, 'triangle', 0.1, 0.08); },
  tap() { tone(1046, 0.08, 'sine', 0.06); },
  jump() { tone(523, 0.12, 'square', 0.04); tone(784, 0.14, 'square', 0.03, 0.04); },
  jump2() { tone(784, 0.1, 'square', 0.035); tone(1175, 0.14, 'square', 0.03, 0.04); },
  star() { tone(1318, 0.16, 'triangle', 0.08); tone(1976, 0.22, 'triangle', 0.05, 0.05); },
  bump() { tone(140, 0.3, 'triangle', 0.22); tone(98, 0.35, 'sine', 0.18, 0.05); },
  rise(i: number) { tone(523 * Math.pow(2, (i % 7) / 7), 1.2, 'sine', 0.05, 0); },
};
const bgm = new Audio('./bgm.mp3');
bgm.loop = true; bgm.volume = 0.16;
let musicOn = true;
function setMusic(on: boolean) {
  musicOn = on; $('btnMusic').classList.toggle('off', !on);
  if (on && S.screen !== 'title') bgm.play().catch(() => {}); else bgm.pause();
}

// 말하기: 브라우저 영어 음성. 이웃마다 목소리 높이를 조금씩 다르게.
let voice: SpeechSynthesisVoice | null = null;
function pickVoice() {
  const vs = speechSynthesis?.getVoices?.() ?? [];
  voice = vs.find((v) => /en-US/i.test(v.lang) && /Google|Samantha|Aria|Jenny|Zira/i.test(v.name)) ?? vs.find((v) => /^en(-|_)US/i.test(v.lang)) ?? vs.find((v) => /^en/i.test(v.lang)) ?? null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function speak(text: string, pitch = 1, rate = 0.86) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US'; if (voice) u.voice = voice; u.pitch = pitch; u.rate = rate;
  bgm.volume = 0.06; u.onend = () => { bgm.volume = 0.16; };
  speechSynthesis.speak(u);
}
const npcPitch = (i: number) => [0.85, 1.15, 1.25, 1.45, 0.95, 1.1, 1.4, 1.0, 0.8, 1.2][i % 10];

// ------------------------------------------------------------------ 장면
const street = new Street($('stage'));
const wind = pointerWind(street.svg, 0.25);
street.build(buildStroll(S.grade, S.picked[S.grade], 1), 1);

// 이웃을 누르면 다시 말해 줍니다
street.svg.addEventListener('pointerdown', (e) => {
  const t = e.target as Element;
  if (t.closest('.npc') && (S.screen === 'ask' || S.screen === 'answered')) { replay(); return; }
  jumpPress();
});
street.svg.addEventListener('pointerup', jumpRelease);

function stopNow(): Stop | null { return S.stops[S.cur] ?? null; }

// ------------------------------------------------------------------ 달리기·점프
const FEET = GROUND + 6, GRAV = 2500, JUMP = 860, JUMP2 = 700, HW = 18;
const J = { vy: 0, onGround: true, jumps: 0, coyote: 0, buffer: 0, trip: 0, stars: 0, bumps: 0, auto: false };
const RUN = () => (S.grade === 3 ? 1.9 : 2.2);
const playing = () => S.screen === 'walk' || S.screen === 'walkEnd' || S.screen === 'ask' || S.screen === 'answered';
function jumpPress() { if (playing()) J.buffer = 0.16; }
/** 일찍 떼면 낮게 뜁니다 */
function jumpRelease() { if (J.vy < -330) J.vy = -330; }
const starsEl = $('stars');
function showStars() { starsEl.textContent = `★ ${J.stars}`; }

function physics(dt: number) {
  const kid = street.kid;
  if (!playing()) return;
  J.trip = Math.max(0, J.trip - dt); J.buffer -= dt; J.coyote -= dt;
  const steps = street.things.flatMap((t) => t.steps ?? []);
  // 상자 옆면에 막힘
  const dx = kid.speed * dt * kid.go;
  for (const s of steps) if (kid.y > s.top + 8 && kid.x + HW <= s.x0 + 1 && kid.x + HW + dx > s.x0) { kid.x = s.x0 - HW; kid.go = 0; }
  const nx = kid.x + kid.speed * dt * kid.go;
  let sup = FEET;
  for (const s of steps) if (nx + HW * 0.6 > s.x0 && nx - HW * 0.6 < s.x1 && kid.y <= s.top + 14) sup = Math.min(sup, s.top + 6);
  // 점프 (땅에서 막 떨어진 직후에도 됨) · 공중에서 한 번 더
  if (J.buffer > 0 && (J.onGround || J.coyote > 0) && J.trip < 0.5) { J.vy = -JUMP; J.onGround = false; J.jumps = 1; J.buffer = 0; J.coyote = 0; sfx.jump(); }
  else if (J.buffer > 0 && !J.onGround && J.jumps === 1) { J.vy = -JUMP2; J.jumps = 2; J.buffer = 0; sfx.jump2(); }
  if (J.onGround && kid.y < sup - 1) { J.onGround = false; J.coyote = 0.1; J.jumps = 1; }
  if (!J.onGround) {
    J.vy += GRAV * dt; kid.y += J.vy * dt;
    if (J.vy >= 0 && kid.y >= sup) { kid.y = sup; J.vy = 0; J.onGround = true; J.jumps = 0; }
  } else kid.y = sup;
  kid.air = !J.onGround;
  // 넘어지는 것: 웅덩이·고양이·공
  for (const t of street.things) {
    if (t.done || t.steps || J.trip > 0) continue;
    const overX = kid.x + HW > t.x0 + 10 && kid.x - HW < t.x1 - 10;
    const low = t.kind === 'puddle' ? J.onGround && kid.y >= FEET - 2 : kid.y > FEET - t.h + 6;
    if (overX && low) trip(t);
  }
  // 별 모으기
  for (const s of street.pickups) if (s.got < 0 && Math.abs(s.x - kid.x) < 30 && s.y > kid.y - 175 && s.y < kid.y + 12) { s.got = 0; J.stars++; sfx.star(); showStars(); }
  // 시험용 자동 점프
  if (J.auto && J.onGround) {
    const ahead = street.things.find((t) => !t.done && t.x0 - kid.x > -10 && t.x0 - kid.x < (t.kind === 'ball' ? 130 : 80) && (!t.steps || kid.y > t.steps[t.steps.length - 1].top + 8));
    if (ahead || (kid.go === 0 && S.screen.startsWith('walk'))) jumpPress();
  }
}
function trip(t: (typeof street.things)[number]) {
  t.done = true; t.t = 0;
  if (t.kind === 'ball') t.vx = 260;
  J.trip = 0.9; J.bumps++; J.stars = Math.max(0, J.stars - 2); showStars();
  street.kid.go = 0; street.kid.droop(); sfx.bump();
  if (J.onGround) { J.vy = -320; J.onGround = false; J.jumps = 2; }
}

function startStroll(seed = Math.floor(Math.random() * 1e6) + 1) {
  const lessons = S.picked[S.grade];
  if (!lessons.length) return;
  audio();
  S.seed = seed;
  S.stops = buildStroll(S.grade, lessons, seed);
  S.cur = 0; S.results = []; S.tries = 0; S.locked = false; S.endT = 0;
  Object.assign(J, { vy: 0, onGround: true, jumps: 0, coyote: 0, buffer: 0, trip: 0, stars: 0, bumps: 0 }); showStars();
  street.build(S.stops, seed % 97);
  street.tau = TAU0;
  titleP.hidden = true; resultP.hidden = true; hud.hidden = false; choicesEl.hidden = false; $('review').hidden = true;
  npcBubble.hidden = true; meBubble.hidden = true;
  lampsEl.replaceChildren(...S.stops.map(() => document.createElement('li')));
  setScreen('walk');
  setMusic(musicOn);
}

function setScreen(s: Screen) {
  S.screen = s;
  if (s === 'walk' || s === 'walkEnd') {
    npcBubble.hidden = true; meBubble.hidden = true;
    promptEl.textContent = (s === 'walk' ? `${S.cur + 1}번째 이웃에게 달려가요! ` : '광장으로 달려가요! ') + '스페이스·↑ 또는 화면을 눌러 점프 (공중에서 한 번 더)';
    renderChoices(null);
  }
  updateLamps();
}

function arrive() {
  const st = stopNow()!;
  S.tries = 0; S.locked = false;
  setScreen('ask');
  npcEn.textContent = st.kind === 'sign' ? 'Can you write my sign?' : st.say;
  npcKo.textContent = st.kind === 'sign' ? '간판에 영어 낱말을 써 줄래요?' : '';
  npcBubble.hidden = false; meBubble.hidden = true;
  npcBubble.style.animation = 'none'; void npcBubble.offsetWidth; npcBubble.style.animation = '';
  promptEl.textContent = st.kind === 'talk' ? '알맞은 대답을 골라요' : st.kind === 'meaning' ? '이웃이 한 말의 뜻을 골라요' : '간판에 쓸 영어 낱말을 골라요';
  renderChoices(st);
  street.visits[S.cur].npc.play('nod');
  speak(st.kind === 'sign' ? 'Can you write my sign?' : st.say, npcPitch(S.cur));
}

function renderChoices(st: Stop | null) {
  choicesEl.replaceChildren();
  const opts = st ? st.options : ['', '', ''];
  opts.forEach((o, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'choice' + (st?.kind === 'meaning' ? ' kor' : '') + (st ? '' : ' wait');
    b.disabled = !st;
    b.innerHTML = `<span class="k">${i + 1}</span><span class="t"></span>`;
    (b.querySelector('.t') as HTMLElement).textContent = o || '·  ·  ·';
    b.addEventListener('click', () => choose(i));
    choicesEl.appendChild(b);
  });
}

function choose(i: number) {
  const st = stopNow();
  if (S.screen !== 'ask' || !st || S.locked) return;
  const btn = choicesEl.children[i] as HTMLButtonElement | undefined;
  if (!btn || btn.disabled) return;
  const v = street.visits[S.cur];
  if (i !== st.answer) {
    S.tries++;
    btn.disabled = true; btn.classList.add('wrong');
    sfx.wrong(); v.npc.play('tilt'); street.kid.droop();
    if (st.kind === 'talk') npcKo.textContent = st.sayKo;
    if (st.kind === 'sign') npcKo.textContent = `힌트: ${st.say[0]} 로 시작해요 (${st.say.length}글자)`;
    if (S.tries >= 2) (choicesEl.children[st.answer] as HTMLElement).classList.add('pulse');
    if (st.kind === 'meaning') setTimeout(() => speak(st.say, npcPitch(S.cur), 0.75), 380);
    return;
  }
  // 정답
  S.locked = true;
  btn.classList.add('right'); btn.classList.remove('pulse');
  [...choicesEl.children].forEach((c) => ((c as HTMLButtonElement).disabled = true));
  const first = S.tries === 0;
  S.results.push({ stop: st, tries: S.tries });
  const lantern = v.house.lantern;
  lantern.state = first ? 2 : 1; lantern.sw.kick(1.8);
  first ? sfx.right() : sfx.soft();
  street.kid.hop();
  const pool = v.look.kid ? REACTIONS.kid : ['bowler', 'straw', 'beret', 'cap'].includes(v.look.hat) ? REACTIONS.hat : REACTIONS.other;
  setTimeout(() => v.npc.play(pool[(S.cur + S.seed) % pool.length]), 450);
  meText.textContent = st.options[st.answer];
  meText.className = st.kind === 'meaning' ? 'kor' : '';
  meBubble.hidden = false;
  if (st.kind === 'talk') { npcKo.textContent = st.sayKo; speak(st.options[st.answer], 1.35, 0.9); }
  else if (st.kind === 'sign') { v.house.sign?.start(); npcKo.textContent = st.sayKo; speak(st.say, 1.35, 0.85); }
  else { npcKo.textContent = ''; speak(st.say, npcPitch(S.cur), 0.82); }
  promptEl.textContent = first ? '좋아요! 등불이 환하게 켜졌어요' : '좋아요! 작은 등불이 켜졌어요';
  setScreen('answered');
  S.timer = st.kind === 'sign' ? 2.8 : 2.5;
}

function next() {
  S.cur++;
  setScreen(S.cur >= S.stops.length ? 'walkEnd' : 'walk');
}

function finish() {
  setScreen('end');
  S.endT = 0;
  const lit = S.results.filter((r) => r.tries === 0).length;
  // 켠 등불이 밤하늘로 날아오릅니다
  street.lanterns().forEach((L, i) => {
    if (L.state === 0) return;
    setTimeout(() => {
      L.float = 0; L.fx = street.camX + 160 + ((i * 97) % 880); L.fy = GROUND - 120 - ((i * 37) % 80);
      L.g.style.display = '';
      sfx.rise(i);
    }, 600 + i * 260);
  });
  setTimeout(() => {
    $('resTitle').textContent = lit === S.stops.length ? '골목의 등불을 모두 켰어요!' : `등불 ${lit + S.results.filter((r) => r.tries > 0).length}개를 켰어요`;
    $('resSub').textContent = `밝은 등불 ${lit}개 · 작은 등불 ${S.stops.length - lit}개 · 모은 별 ★${J.stars} · 꽈당 ${J.bumps}번`;
    const ul = $('review'); ul.replaceChildren();
    // 다시 맞힌 것부터 보여 줍니다 (복습)
    const sorted = [...S.results].sort((a, b) => b.tries - a.tries);
    for (const r of sorted) {
      const li = document.createElement('li');
      const st = r.stop;
      const en = st.kind === 'sign' ? st.say : st.kind === 'talk' ? `${st.say} → ${st.options[st.answer]}` : st.say;
      const ko = st.kind === 'talk' ? st.sayKo : st.sayKo;
      li.innerHTML = `<span class="mk ${r.tries ? 'dim' : 'lit'}">${r.tries ? '○' : '●'}</span><span class="en"></span><span class="ko"></span>`;
      (li.querySelector('.en') as HTMLElement).textContent = en;
      (li.querySelector('.ko') as HTMLElement).textContent = ko;
      li.addEventListener('click', () => speak(st.kind === 'talk' ? `${st.say} ${st.options[st.answer]}` : st.say));
      ul.appendChild(li);
    }
    resultP.hidden = false; choicesEl.hidden = true; ul.hidden = false;
    promptEl.textContent = '오늘 나눈 말 — 누르면 다시 들려줘요';
    ($('replay') as HTMLButtonElement).focus();
  }, 900 + S.stops.length * 260);
}

function replay() {
  const st = stopNow();
  if (!st || (S.screen !== 'ask' && S.screen !== 'answered')) return;
  speak(st.kind === 'sign' && S.screen === 'ask' ? 'Can you write my sign?' : st.say, npcPitch(S.cur), 0.78);
}

function updateLamps() {
  [...lampsEl.children].forEach((li, i) => {
    const r = S.results[i];
    li.className = r ? (r.tries ? 'dim' : 'lit') : i === S.cur && S.screen !== 'end' ? 'now' : '';
  });
}

function goTitle() {
  speechSynthesis?.cancel?.();
  S.screen = 'title';
  hud.hidden = true; resultP.hidden = true; choicesEl.hidden = false; $('review').hidden = true; npcBubble.hidden = true; meBubble.hidden = true; titleP.hidden = false;
  street.build(buildStroll(S.grade, S.picked[S.grade].length ? S.picked[S.grade] : [1], 1), 1);
  street.tau = TAU0;
  promptEl.textContent = '대답을 고르면 이웃이 반응하고, 집 앞 등불이 켜져요.';
  renderChoices(null);
  bgm.pause();
  renderTitle();
}

// ------------------------------------------------------------------ 시작 판
function renderTitle() {
  document.querySelectorAll<HTMLButtonElement>('.grades button').forEach((b) => b.setAttribute('aria-checked', String(+b.dataset.grade! === S.grade)));
  const box = $('lessons'); box.replaceChildren();
  for (const L of LESSONS[S.grade]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-pressed', String(S.picked[S.grade].includes(L.n)));
    b.innerHTML = `<b>${L.n}단원</b><span></span>`;
    (b.querySelector('span') as HTMLElement).textContent = L.title;
    b.addEventListener('click', () => {
      const p = S.picked[S.grade];
      S.picked[S.grade] = p.includes(L.n) ? p.filter((x) => x !== L.n) : [...p, L.n].sort((a, c) => a - c);
      sfx.tap(); save(); renderTitle();
    });
    box.appendChild(b);
  }
  const n = S.picked[S.grade].length;
  $('pickCount').textContent = n ? `${n}개 단원` : '단원을 하나 이상 골라요';
  ($('start') as HTMLButtonElement).disabled = !n;
  $('allLessons').textContent = n === LESSONS[S.grade].length ? '모두 지우기' : '모두 고르기';
}
const save = () => store.set({ grade: S.grade, lessons: { 3: S.picked[3], 4: S.picked[4] } });
document.querySelectorAll<HTMLButtonElement>('.grades button').forEach((b) => b.addEventListener('click', () => { S.grade = +b.dataset.grade! as Grade; save(); renderTitle(); }));
$('allLessons').addEventListener('click', () => { const all = LESSONS[S.grade].map((L) => L.n); S.picked[S.grade] = S.picked[S.grade].length === all.length ? [] : all; save(); renderTitle(); });
$('start').addEventListener('click', () => startStroll());
$('replay').addEventListener('click', () => startStroll());
$('again').addEventListener('click', goTitle);
$('btnHome').addEventListener('click', goTitle);
$('btnSay').addEventListener('click', replay);
$('btnMusic').addEventListener('click', () => setMusic(!musicOn));

addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') jumpRelease(); });
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key;
  if (S.screen === 'title') {
    if (k === '3' || k === '4') { S.grade = +k as Grade; save(); renderTitle(); }
    else if (k === 'Enter' && !(e.target as HTMLElement).closest('button')) startStroll();
    return;
  }
  if (k >= '1' && k <= '3') choose(+k - 1);
  else if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') { e.preventDefault(); jumpPress(); }
  else if (k === 'r' || k === 'R') replay();
  else if (k === 'm' || k === 'M') setMusic(!musicOn);
  else if (k === 'Escape') goTitle();
});

// ------------------------------------------------------------------ 매 프레임
function placeBubble(node: HTMLElement, x: number, y: number, maxX = 0.84) {
  const left = clamp((x - street.camX) / W, 0.18, maxX);
  node.style.left = `${(left * 100).toFixed(2)}%`;
  node.style.top = `${((y / H) * 100).toFixed(2)}%`;
  const tail = 50 + (((x - street.camX) / W - left) * card.clientWidth / Math.max(1, node.offsetWidth)) * 100;
  node.style.setProperty('--tail', `${clamp(tail, 14, 86)}%`);
}

let frames = 0;
run((t, dt) => {
  frames++;
  wind.step(t);
  const kid = street.kid;
  let camTarget = kid.x - KID_SCREEN;
  if (S.screen === 'walk' || S.screen === 'walkEnd') {
    const target = S.screen === 'walk' ? stopX(S.cur) - KID_STOP : street.endX;
    const dist = target - kid.x;
    const want = J.trip > 0 ? 0 : clamp(dist / 60, 0, RUN());
    kid.go = lerp(kid.go, want, Math.min(1, dt * 6));
    camTarget = kid.x - RUN_SCREEN + clamp(240 - dist, 0, KID_SCREEN - RUN_SCREEN);
    if (J.onGround && (dist < 1.5 || (kid.go < 0.03 && dist < 12 && J.trip <= 0))) { kid.go = 0; if (S.screen === 'walk') arrive(); else finish(); }
  } else {
    kid.go = lerp(kid.go, 0, Math.min(1, dt * 8));
    if (S.screen === 'answered') { S.timer -= dt; if (S.timer <= 0) next(); }
  }
  if (S.screen === 'end') camTarget = street.endX - KID_SCREEN - 140;
  // 하루가 흐름: 걸어간 거리만큼 아침 → 밤
  if (S.screen !== 'title') {
    const goal = S.screen === 'end' ? 0.9 : TAU0 + (TAU1 - TAU0) * clamp((kid.x - 360) / Math.max(1, street.endX - 360), 0, 1);
    street.tau += (goal - street.tau) * Math.min(1, dt * 1.5);
  }
  physics(dt);
  street.draw(dt, wind.value, camTarget, S.screen === 'walk' || S.screen === 'walkEnd');
  hud.style.setProperty('--hud', rgb(street.P.ink));
  if (!npcBubble.hidden) { const v = street.visits[S.cur]; if (v) placeBubble(npcBubble, v.x, GROUND - 190); }
  if (!meBubble.hidden) placeBubble(meBubble, kid.x, GROUND - 132, 0.6);
});

// ------------------------------------------------------------------ OpenGame 테스트 훅
declare global { interface Window { __omGame?: unknown } }
window.__omGame = {
  getState: () => ({ phase: S.screen === 'title' ? 'menu' : S.screen === 'end' ? 'win' : 'playing', running: S.screen !== 'title', tick: frames, screen: S.screen, grade: S.grade, lessons: S.picked[S.grade], seed: S.seed, cur: S.cur, total: S.stops.length, tau: +street.tau.toFixed(3), stop: stopNow() && { kind: stopNow()!.kind, say: stopNow()!.say, options: stopNow()!.options, answer: stopNow()!.answer }, tries: S.tries, x: Math.round(street.kid.x), y: Math.round(street.kid.y), onGround: J.onGround, stars: J.stars, bumps: J.bumps }),
  getStats: () => ({ answered: S.results.length, firstTry: S.results.filter((r) => r.tries === 0).length, retries: S.results.reduce((a, r) => a + r.tries, 0), lanterns: street.lanterns().map((L) => L.state) }),
  sendAction: (a: { type: string; index?: number; grade?: Grade; lessons?: number[]; seed?: number; on?: boolean }) => {
    if (a.type === 'start') { if (a.grade) S.grade = a.grade; if (a.lessons) S.picked[S.grade] = a.lessons; startStroll(a.seed ?? 7); }
    else if (a.type === 'choose') choose(a.index ?? 0);
    else if (a.type === 'chooseCorrect') { const st = stopNow(); if (st) choose(st.answer); }
    else if (a.type === 'skipWalk') { // 테스트용: 걷기·기다림을 건너뜀
      if (S.screen === 'answered') { S.timer = 0; }
      if (S.screen === 'walk') { street.kid.x = stopX(S.cur) - KID_STOP; street.camX = street.kid.x - KID_SCREEN; }
      if (S.screen === 'walkEnd') { street.kid.x = street.endX - 1; }
    }
    else if (a.type === 'autojump') J.auto = a.on ?? true;
    else if (a.type === 'jump') jumpPress();
    else if (a.type === 'home') goTitle();
    return window.__omGame && (window.__omGame as { getState: () => unknown }).getState();
  },
  runSelfTests: () => {
    const problems = selfTest();
    if (document.querySelectorAll('.choice').length !== 3) problems.push('고르기 단추가 3개가 아님');
    if (!street.svg.querySelector('#ink-edge')) problems.push('잉크 필터 없음');
    return { ok: problems.length === 0, problems, stops: STOPS };
  },
};

renderTitle();
renderChoices(null);
