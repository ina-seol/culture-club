import './style.css';
import { LESSONS, type Grade } from './data';
import { buildGame, selfTest, wordPool, ROUNDS, type Round, type Target } from './logic';
import { Fly, FIELD, PLANE_X, WALL_W, type FlyEvents } from './fly';
import { makeSprites, C, KINDS } from './sprites';
import { audio, sfx, speak, setMusic, isMusicOn } from './audio';
import QRCode from 'qrcode';
import { loadBoard, submitScore, cleanRoom, cleanName, weekKey, type Row, type GameMode } from './board';

const $ = (id: string) => document.getElementById(id)!;
const W = 540, H = 760, PY = 680, TOP = 44, PANEL = { x: 16, y: 52, w: 508, h: 100 };
const ROWS = [222, 326];
const FONT = 'Aggro, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';

// ---------- 저장 ----------
type Saved = { grade: Grade; lessons: Record<string, number[]>; music: boolean; best: Record<string, number>; room?: string; nick?: string; mode?: GameMode };
const store = {
  get(): Partial<Saved> { try { return JSON.parse(localStorage.getItem('wordsquad:v1') || '{}') ?? {}; } catch { return {}; } },
  set(v: Saved) { try { localStorage.setItem('wordsquad:v1', JSON.stringify(v)); } catch { /* 저장 못 해도 괜찮음 */ } },
};
const saved = store.get();

// ---------- 상태 ----------
type Screen = 'title' | 'intro' | 'play' | 'clear' | 'over' | 'result';
type Mode = 'enter' | 'form' | 'dive' | 'back' | 'leave';
interface Enemy { label: string; kind: number; slot: number; row: number; bx: number; by: number; hx: number; hy: number; x: number; y: number; mode: Mode; t: number; dur: number; p: number[]; flash: number; fired: boolean; lw: number; side: number }
interface Shot { x: number; y: number; vx: number; vy: number }
interface Bit { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number }
interface Float { x: number; y: number; text: string; sub?: string; color: string; life: number }
interface Drone { x: number; y: number; vx: number; ph: number }
interface Log { en: string; ko: string; ok: boolean; sentence?: boolean }

const S = {
  screen: 'title' as Screen, timer: 0, time: 0, frames: 0,
  grade: (saved.grade ?? 3) as Grade,
  picked: { 3: saved.lessons?.['3'] ?? [1, 2, 3], 4: saved.lessons?.['4'] ?? [1, 2, 3] } as Record<Grade, number[]>,
  best: { ...(saved.best ?? {}) } as Record<string, number>,
  mode: (saved.mode === 'fly' ? 'fly' : 'rounds') as GameMode, fly: null as Fly | null,
  music: saved.music ?? true,
  // 반 코드는 QR 주소(?room=3-2)가 먼저, 없으면 지난번 값
  room: cleanRoom(new URLSearchParams(location.search).get('room') ?? saved.room ?? ''),
  nick: cleanName(saved.nick ?? ''),
  seed: 1, rounds: [] as Round[], ri: 0, ti: 0, tries: 0, roundMiss: 0,
  score: 0, shown: 0, combo: 0, lives: 3, maxLives: 3, inv: 0, shake: 0,
  px: W / 2, cool: 0, diveT: 3, fireT: 3, droneT: 6,
  enemies: [] as Enemy[], shots: [] as Shot[], eshots: [] as Shot[], bits: [] as Bit[], floats: [] as Float[], drones: [] as Drone[],
  log: [] as Log[], first: 0, banner: '', bannerSub: '',
  keys: new Set<string>(), pointerX: null as number | null, firing: false, autopilot: false,
};
const round = () => S.rounds[S.ri];
const target = (): Target | undefined => round()?.targets[S.ti];
const save = () => store.set({ grade: S.grade, lessons: { 3: S.picked[3], 4: S.picked[4] }, music: S.music, best: S.best, room: S.room, nick: S.nick, mode: S.mode });
/** 이 기기의 최고 점수 칸: 학년 · 놀이 방법마다 */
const bestKey = () => (S.mode === 'fly' ? `f${S.grade}` : String(S.grade));

// ---------- 캔버스 ----------
const cv = $('cv') as HTMLCanvasElement;
const g = cv.getContext('2d')!;
let K = 1;
function fit() {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
  K = cv.width / W;
}
new ResizeObserver(fit).observe(cv);
const SP = makeSprites();

const font = (size: number, w = 700) => `${w} ${size}px ${FONT}`;
function text(s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'center', outline = true) {
  g.font = font(size); g.textAlign = align; g.textBaseline = 'middle';
  if (outline) { g.lineJoin = 'round'; g.lineWidth = Math.max(3, size / 5); g.strokeStyle = C.ink; g.strokeText(s, x, y); }
  g.fillStyle = color; g.fillText(s, x, y);
}
function measure(s: string, size: number) { g.font = font(size); return g.measureText(s).width; }
/** 모서리를 깎은 픽셀 상자 */
function box(x: number, y: number, w: number, h: number, fill: string, stroke: string, lw = 3, cut = 6) {
  g.beginPath();
  g.moveTo(x + cut, y); g.lineTo(x + w - cut, y); g.lineTo(x + w, y + cut); g.lineTo(x + w, y + h - cut);
  g.lineTo(x + w - cut, y + h); g.lineTo(x + cut, y + h); g.lineTo(x, y + h - cut); g.lineTo(x, y + cut); g.closePath();
  g.fillStyle = fill; g.fill();
  if (lw) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); }
}

// ---------- 별 ----------
const stars = Array.from({ length: 90 }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H, z: 1 + (i % 3), tw: Math.random() * 6 }));

// ---------- 난이도 ----------
const D = () => S.grade === 3
  ? { dive: Math.max(1.8, 3.8 - S.ri * 0.18), divers: 1, diveDur: 3.0, shot: 170, formFire: 0, lives: 4 }
  : { dive: Math.max(1.3, 3.0 - S.ri * 0.18), divers: 2, diveDur: 2.5, shot: 210, formFire: Math.max(1.8, 3.2 - S.ri * 0.15), lives: 3 };

// ---------- 곡선 ----------
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
function bez(p: number[], t: number) {
  const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return { x: a * p[0] + b * p[2] + c * p[4] + d * p[6], y: a * p[1] + b * p[3] + c * p[5] + d * p[7] };
}
// 두 줄이 서로 반대로 흔들려서, 뒷줄 목표 앞에 틈이 자꾸 생깁니다
const sway = (row: number) => Math.sin(S.time * 0.8) * 42 * (row ? -1 : 1);
const home = (e: Enemy) => ({ x: e.hx + sway(e.row), y: e.hy + Math.sin(S.time * 2 + e.slot) * 3 });

// ---------- 판 흐름 ----------
function startGame(seed = (Date.now() % 100000) + 1) {
  const lessons = S.picked[S.grade];
  if (!lessons.length) return;
  audio(); setMusic(S.music);
  S.seed = seed; S.rounds = buildGame(S.grade, lessons, seed);
  S.ri = 0; S.score = 0; S.shown = 0; S.combo = 0; S.log = []; S.first = 0;
  S.maxLives = D().lives; S.lives = S.maxLives; S.inv = 0; S.px = W / 2;
  S.shots = []; S.eshots = []; S.bits = []; S.floats = []; S.drones = [];
  $('title').hidden = true; $('result').hidden = true; $('tools').hidden = false;
  S.fly = null;
  if (S.mode === 'fly') startFly(seed); else startRound();
}

function startRound() {
  const R = round();
  S.ti = 0; S.tries = 0; S.roundMiss = 0; S.eshots = [];
  const n = R.labels.length, top = Math.ceil(n / 2);
  const xs = (k: number) => (k === 3 ? [100, 270, 440] : k === 2 ? [170, 370] : [270]);
  S.enemies = R.labels.map((label, i) => {
    const row = i < top ? 0 : 1, col = row ? i - top : i, rowN = row ? n - top : top;
    const hx = xs(rowN)[col], hy = ROWS[row], side = i % 2 ? 1 : -1;
    const sx = side < 0 ? -40 : W + 40;
    return {
      label, kind: (i + S.ri) % KINDS.length, slot: i, row, bx: 0, by: 0, hx, hy, x: sx, y: 120, mode: 'enter' as Mode,
      t: -i * 0.16, dur: 1.5, p: [sx, 120 + row * 40, W / 2 - side * 60, 40, hx - side * 120, hy + 160, hx, hy],
      flash: 0, fired: false, lw: measure(label, 20), side,
    };
  });
  S.screen = 'intro'; S.timer = 0;
  S.banner = `ROUND ${S.ri + 1}`;
  S.bannerSub = R.kind === 'meaning' ? '뜻을 보고 영어 낱말을 쏘세요' : R.kind === 'listen' ? '잘 듣고 들린 낱말을 쏘세요' : '문장 순서대로 낱말을 쏘세요';
  const d = D(); S.diveT = d.dive + 1.5; S.fireT = d.formFire + 1; S.droneT = 5 + Math.random() * 4;
}

function beginPlay() {
  S.screen = 'play'; S.timer = 0;
  announce(true);
}

/** 새 목표를 알려 줍니다(듣기는 낱말을, 문장은 처음에 문장 전체를 읽어 줌). */
function announce(first = false) {
  const R = round(), t = target();
  if (!t) return;
  if (R.kind === 'listen') speak(t.en, 0.8);
  else if (R.kind === 'sentence' && first) speak(R.sentence!.en, 0.8);
}
function replay() {
  if (S.mode === 'fly') { const c = S.fly?.current; if (c?.gate.listen && S.screen !== 'title') speak(c.gate.en, 0.72); return; }
  const R = round(); if (!R || (S.screen !== 'play' && S.screen !== 'intro')) return;
  if (R.kind === 'sentence') speak(R.sentence!.en, 0.75);
  else if (R.kind === 'listen' && target()) speak(target()!.en, 0.72);
  else if (target()) speak(target()!.en, 0.8);
}

function hitEnemy(e: Enemy) {
  const R = round(), t = target();
  if (!t || S.screen !== 'play') { e.flash = 0.15; return; }
  if (e.label === t.en) {
    // 맞음
    const ok = S.tries === 0;
    if (ok) S.first++;
    S.combo = ok ? S.combo + 1 : 0;
    const pts = 100 + Math.min(S.combo, 10) * 20 + (e.mode === 'dive' ? 50 : 0);
    S.score += pts;
    burst(e.x, e.y, KINDS[e.kind].pal.b, 26);
    sfx.right();
    S.enemies.splice(S.enemies.indexOf(e), 1);
    if (R.kind === 'sentence') {
      S.floats.push({ x: e.x, y: e.y - 10, text: `+${pts}`, color: C.yellow, life: 1 });
      let l = S.log.find((x) => x.sentence && x.en === R.sentence!.en);
      if (!l) S.log.push(l = { en: R.sentence!.en, ko: R.sentence!.ko, ok: true, sentence: true });
      if (!ok) l.ok = false;
    } else {
      S.floats.push({ x: e.x, y: e.y - 10, text: t.en, sub: t.ko, color: C.yellow, life: 1.6 });
      S.log.push({ en: t.en, ko: t.ko, ok });
      speak(t.en, 0.85);
    }
    S.ti++; S.tries = 0;
    if (S.ti >= R.targets.length) roundClear();
    else if (R.kind === 'listen') setTimeout(() => { if (S.screen === 'play') announce(); }, 900);
  } else if (e.mode === 'dive' || e.mode === 'back') {
    // 달려드는 비행선을 쏘면 막아 낸 것: 틀림으로 세지 않고 제자리로 돌려보냅니다
    e.flash = 0.2; e.mode = 'back'; e.t = 0; e.bx = e.x; e.by = e.y;
    S.score += 10; sfx.pop(); spark(e.x, e.y + 10);
    S.floats.push({ x: e.x, y: e.y, text: '막았다! +10', color: C.mint, life: 0.8 });
  } else {
    // 틀림: 튕겨 내고 그 비행선이 달려듭니다
    S.tries++; S.roundMiss++; S.combo = 0;
    e.flash = 0.25;
    sfx.wrong();
    spark(e.x, e.y + 20);
    if (R.kind !== 'sentence') {
      const w = LESSONS[S.grade].flatMap((L) => L.words).find((x) => x.en === e.label);
      S.floats.push({ x: e.x, y: e.y - 10, text: e.label, sub: w?.ko, color: C.red, life: 1.4 });
    } else S.floats.push({ x: e.x, y: e.y - 10, text: '순서가 달라요', color: C.red, life: 1.2 });
    if (e.mode === 'form') dive(e);
    if (R.kind === 'listen') setTimeout(() => { if (S.screen === 'play') announce(); }, 700);
  }
}

function roundClear() {
  const R = round();
  S.screen = 'clear'; S.timer = 0;
  const perfect = S.roundMiss === 0;
  const bonus = perfect ? 500 : 200;
  S.score += bonus;
  if (perfect && S.lives < S.maxLives) S.lives++;
  S.banner = perfect ? 'PERFECT!' : 'CLEAR!';
  S.bannerSub = `보너스 +${bonus}${perfect && S.lives <= S.maxLives ? '  ♥ 회복' : ''}`;
  for (const e of S.enemies) { e.mode = 'leave'; e.t = 0; }
  S.eshots = [];
  sfx.clear();
  if (R.kind === 'sentence') setTimeout(() => speak(R.sentence!.en, 0.8), 350);
}

function playerHit() {
  if (S.inv > 0 || S.screen !== 'play' && S.screen !== 'intro') return;
  S.lives--; S.combo = 0; S.inv = 2.2; S.shake = 0.4;
  burst(S.px, PY, C.orange, 40); burst(S.px, PY, C.yellow, 20);
  sfx.hurt(); S.eshots = [];
  if (S.lives <= 0) { S.screen = 'over'; S.timer = 0; S.banner = 'GAME OVER'; S.bannerSub = '배운 낱말을 확인해 봐요'; sfx.over(); }
}

function finish() {
  S.screen = 'result';
  const key = bestKey(), flying = S.mode === 'fly';
  const isBest = S.score > (S.best[key] ?? 0);
  if (isBest) S.best[key] = S.score;
  save();
  const cleared = S.ri >= ROUNDS;
  $('resEyebrow').textContent = flying ? `${S.grade}학년 · 끝없는 비행 · 문 ${S.fly?.passed ?? 0}개 통과` : cleared ? `${S.grade}학년 · ${ROUNDS}라운드 모두 통과` : `${S.grade}학년 · ${S.ri + 1}라운드에서 멈춤`;
  $('resTitle').textContent = flying ? (isBest ? '새 최고 기록!' : '멋진 비행!') : cleared ? (isBest ? '새 최고 기록!' : '임무 완료!') : '다시 출격해요!';
  $('resScore').textContent = String(S.score);
  $('resFirstLabel').textContent = flying ? '맞힌 문' : '한 번에 맞힘';
  const total = S.log.length;
  $('resFirst').textContent = `${S.log.filter((l) => l.ok).length} / ${total}`;
  $('resBest').textContent = String(S.best[key]);
  const ul = $('review'); ul.replaceChildren();
  for (const l of S.log) {
    const li = document.createElement('li');
    li.className = (l.ok ? '' : 'miss') + (l.sentence ? ' sent' : '');
    const b = document.createElement('button'); b.type = 'button';
    b.innerHTML = '<span class="en"></span><span class="ko"></span>' + (l.ok ? '' : '<span class="tag">다시</span>');
    b.querySelector('.en')!.textContent = l.en; b.querySelector('.ko')!.textContent = l.ko;
    b.addEventListener('click', () => speak(l.en, 0.8));
    li.append(b); ul.append(li);
  }
  $('tools').hidden = true; $('result').hidden = false;
  void postRank(S.score);
  ($('replay') as HTMLButtonElement).focus();
}

function goTitle() {
  S.screen = 'title'; S.enemies = []; S.shots = []; S.eshots = []; S.drones = [];
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  $('result').hidden = true; $('tools').hidden = true; $('title').hidden = false;
  renderTitle();
}

// ---------- 움직임 ----------
function dive(e: Enemy) {
  const tx = Math.max(40, Math.min(W - 40, S.px + (Math.random() - 0.5) * 120));
  e.mode = 'dive'; e.t = 0; e.fired = false; e.dur = D().diveDur;
  e.p = [e.x, e.y, e.x + e.side * 110, e.y - 90, tx, PY - 150, tx - e.side * 70, H + 60];
  sfx.dive();
}
function burst(x: number, y: number, color: string, n: number) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 260;
    S.bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.5, max: 1, color: Math.random() < 0.3 ? C.white : color, size: 3 + (Math.random() * 3 | 0) });
  }
}
function spark(x: number, y: number) {
  for (let i = 0; i < 10; i++) S.bits.push({ x, y, vx: (Math.random() - 0.5) * 220, vy: 80 + Math.random() * 160, life: 0.35, max: 0.35, color: C.white, size: 3 });
}
function enemyFire(x: number, y: number, aim: boolean) {
  const sp = D().shot;
  let vx = 0, vy = sp;
  if (aim) { const dx = S.px - x, dy = PY - y, m = Math.hypot(dx, dy); vx = (dx / m) * sp; vy = (dy / m) * sp; if (vy < sp * 0.6) { vy = sp * 0.6; } }
  S.eshots.push({ x, y, vx, vy });
}

/** 맞는 자리: 비행선 몸통 + 이름표 */
function hits(e: Enemy, x: number, y: number) {
  if (Math.abs(x - e.x) < 26 && y > e.y - 20 && y < e.y + 18) return true;
  return Math.abs(x - e.x) < e.lw / 2 + 9 && y > e.y + 18 && y < e.y + 48;
}
/** 자동 조종(시험용): 목표 앞을 다른 비행선이 막고 있는지 */
const blocked = (t: Enemy, x: number) => S.enemies.some((e) => e !== t && e.mode !== 'leave' && e.y > t.y && Array.from({ length: 8 }, (_, i) => t.y + 48 + i * 30).some((y) => hits(e, x, y)));

function update(dt: number) {
  S.time += dt; S.timer += dt; S.frames++;
  for (const s of stars) { s.y += s.z * 18 * dt * (S.screen === 'clear' ? 4 : 1); if (s.y > H) { s.y = -2; s.x = Math.random() * W; } }
  S.shown += (S.score - S.shown) * Math.min(1, dt * 8);
  if (S.screen === 'title' || S.screen === 'result') return;
  if (S.mode === 'fly' && S.fly) { updateFly(dt); return; }

  const d = D();
  S.inv = Math.max(0, S.inv - dt); S.shake = Math.max(0, S.shake - dt); S.cool -= dt;

  // 주인공
  const alive = S.screen !== 'over';
  if (alive) {
    let vx = 0;
    if (S.keys.has('left')) vx -= 1;
    if (S.keys.has('right')) vx += 1;
    let tx: number | null = S.pointerX;
    if (S.autopilot) { const e = S.enemies.find((x) => x.label === target()?.en); tx = e ? e.x : W / 2; }
    if (tx !== null) { const dx = tx - S.px; vx = Math.abs(dx) < 4 ? 0 : Math.sign(dx) * Math.min(1, Math.abs(dx) / 40); }
    S.px = Math.max(28, Math.min(W - 28, S.px + vx * 380 * dt));
    let fire = S.keys.has('fire') || S.firing;
    if (S.autopilot) { const e = S.enemies.find((x) => x.label === target()?.en); fire = !!e && Math.abs(e.x - S.px) < 12 && e.mode === 'form' && !blocked(e, S.px); }
    if (fire && S.cool <= 0 && S.shots.length < 2 && (S.screen === 'play' || S.screen === 'intro')) {
      S.shots.push({ x: S.px, y: PY - 26, vx: 0, vy: -760 }); S.cool = 0.2; sfx.shoot();
    }
  }

  // 내 총알
  for (const s of S.shots) s.y += s.vy * dt;
  S.shots = S.shots.filter((s) => {
    if (s.y < TOP) return false;
    for (const e of S.enemies) {
      if (e.mode === 'leave') continue;
      if (hits(e, s.x, s.y)) { hitEnemy(e); return false; }
    }
    for (const dr of S.drones) if (Math.abs(s.x - dr.x) < 18 && Math.abs(s.y - dr.y) < 16) {
      S.drones.splice(S.drones.indexOf(dr), 1); S.score += 50; sfx.pop(); burst(dr.x, dr.y, C.yellow, 12);
      S.floats.push({ x: dr.x, y: dr.y, text: '+50', color: C.yellow, life: 0.8 }); return false;
    }
    return true;
  });

  // 적
  const divers = S.enemies.filter((e) => e.mode === 'dive').length;
  for (const e of S.enemies) {
    e.flash = Math.max(0, e.flash - dt);
    e.t += dt;
    if (e.mode === 'enter') {
      if (e.t < 0) continue;
      const h = home(e); e.p[6] = h.x; e.p[7] = h.y;
      const q = bez(e.p, ease(Math.min(1, e.t / e.dur))); e.x = q.x; e.y = q.y;
      if (e.t >= e.dur) e.mode = 'form';
    } else if (e.mode === 'form') {
      const h = home(e); e.x = h.x; e.y = h.y;
    } else if (e.mode === 'dive') {
      const k = Math.min(1, e.t / e.dur), q = bez(e.p, k); e.x = q.x; e.y = q.y;
      if (!e.fired && k > 0.42 && S.screen === 'play') { e.fired = true; enemyFire(e.x, e.y + 16, true); }
      if (S.screen === 'play' && Math.abs(e.x - S.px) < 28 && Math.abs(e.y - PY) < 24) playerHit();
      if (k >= 1) { e.mode = 'back'; e.t = 0; e.x = e.bx = e.hx; e.y = e.by = -40; }
    } else if (e.mode === 'back') {
      const k = Math.min(1, e.t / 1.1), h = home(e);
      e.x = e.bx + (h.x - e.bx) * ease(k); e.y = e.by + (h.y - e.by) * ease(k);
      if (k >= 1) e.mode = 'form';
    } else if (e.mode === 'leave') {
      e.y -= (120 + e.t * 600) * dt;
    }
  }
  S.enemies = S.enemies.filter((e) => e.mode !== 'leave' || e.y > -80);

  if (S.screen === 'play') {
    S.diveT -= dt;
    if (S.diveT <= 0) {
      S.diveT = d.dive * (0.7 + Math.random() * 0.6);
      const pool = S.enemies.filter((e) => e.mode === 'form');
      if (pool.length && divers < d.divers) dive(pool[(Math.random() * pool.length) | 0]);
    }
    if (d.formFire) {
      S.fireT -= dt;
      if (S.fireT <= 0) {
        S.fireT = d.formFire * (0.7 + Math.random() * 0.6);
        const pool = S.enemies.filter((e) => e.mode === 'form');
        if (pool.length) { const e = pool[(Math.random() * pool.length) | 0]; enemyFire(e.x, e.y + 20, false); }
      }
    }
    // 보너스 편대: 낱말 없는 작은 비행선이 가로질러 가요
    S.droneT -= dt;
    if (S.droneT <= 0) {
      S.droneT = 9 + Math.random() * 6;
      const left = Math.random() < 0.5, y = 410 + Math.random() * 70;
      for (let i = 0; i < 4; i++) S.drones.push({ x: left ? -30 - i * 36 : W + 30 + i * 36, y, vx: left ? 170 : -170, ph: i });
    }
  }
  for (const dr of S.drones) { dr.x += dr.vx * dt; dr.y += Math.sin(S.time * 4 + dr.ph) * 30 * dt; }
  S.drones = S.drones.filter((dr) => dr.x > -200 && dr.x < W + 200);

  // 적 총알
  for (const s of S.eshots) { s.x += s.vx * dt; s.y += s.vy * dt; }
  S.eshots = S.eshots.filter((s) => {
    if (S.screen === 'play' && Math.abs(s.x - S.px) < 14 && Math.abs(s.y - PY) < 16) { playerHit(); return false; }
    return s.y < H + 10 && s.x > -10 && s.x < W + 10;
  });

  for (const b of S.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 0.96; b.vy *= 0.96; b.life -= dt; }
  S.bits = S.bits.filter((b) => b.life > 0);
  for (const f of S.floats) { f.y -= 28 * dt; f.life -= dt; }
  S.floats = S.floats.filter((f) => f.life > 0);

  // 화면 넘어가기
  if (S.screen === 'intro' && S.timer > 2.2 && S.enemies.every((e) => e.mode !== 'enter')) beginPlay();
  if (S.screen === 'clear' && S.timer > 2.3) { S.ri++; if (S.ri >= ROUNDS) finish(); else startRound(); }
  if (S.screen === 'over' && S.timer > 2.4) finish();
}

// ---------- 그리기 ----------
function draw() {
  g.setTransform(K, 0, 0, K, 0, 0);
  g.imageSmoothingEnabled = false;
  const sk = S.shake > 0 ? (Math.random() - 0.5) * 10 * S.shake : 0;
  g.translate(sk, sk * 0.6);

  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, C.sky0); grd.addColorStop(1, C.sky1);
  g.fillStyle = grd; g.fillRect(-10, -10, W + 20, H + 20);
  // 멀리 있는 픽셀 행성
  planet(458, 470);
  for (const s of stars) {
    const on = (Math.sin(S.time * 3 + s.tw) + 1) / 2;
    g.globalAlpha = 0.35 + on * 0.45 * (s.z / 3);
    g.fillStyle = s.z === 3 ? C.cream : C.star;
    g.fillRect(s.x | 0, s.y | 0, s.z === 3 ? 3 : 2, s.z === 3 ? 3 : 2);
  }
  g.globalAlpha = 1;

  if (S.screen === 'title' || S.screen === 'result') {
    // 시작·결과 화면 뒤: 주인공이 가운데서 대기
    g.drawImage(SP.ship[(S.time * 8 | 0) % 2], W / 2 - SP.ship[0].width / 2, PY - SP.ship[0].height / 2);
    g.setTransform(1, 0, 0, 1, 0, 0);
    return;
  }
  if (S.mode === 'fly' && S.fly) { drawFly(); g.setTransform(1, 0, 0, 1, 0, 0); return; }

  // 보너스 편대
  for (const dr of S.drones) { const im = SP.drone[(S.time * 6 | 0) % 2]; g.drawImage(im, dr.x - im.width / 2, dr.y - im.height / 2); }

  // 적 + 이름표
  const t = target();
  const hint = S.tries >= 2 && S.screen === 'play';
  for (const e of S.enemies) {
    const im = e.flash > 0 ? SP.flash[e.kind] : SP.enemy[e.kind][(S.time * 3 + e.slot) % 2 | 0];
    g.save(); g.translate(e.x, e.y);
    if (e.mode === 'dive') g.rotate(Math.sin(e.t * 6) * 0.25);
    g.drawImage(im, -im.width / 2, -im.height / 2);
    g.restore();
    const isT = hint && t && e.label === t.en;
    const pulse = isT ? (Math.sin(S.time * 10) + 1) / 2 : 0;
    const w = e.lw + 18, y = e.y + 33;
    box(e.x - w / 2, y - 14, w, 28, isT ? `rgba(255,207,58,${0.25 + pulse * 0.35})` : C.ink, isT ? C.yellow : KINDS[e.kind].pal.b, isT ? 3 : 2, 5);
    text(e.label, e.x, y + 1, 20, isT ? C.yellow : C.white, 'center', false);
  }

  // 총알
  for (const s of S.shots) { g.fillStyle = C.yellow; g.fillRect(s.x - 2, s.y - 8, 4, 16); g.fillStyle = C.white; g.fillRect(s.x - 1, s.y - 8, 2, 8); }
  for (const s of S.eshots) {
    const blink = (S.time * 12 | 0) % 2;
    g.fillStyle = blink ? C.pink : C.white;
    g.fillRect(s.x - 2, s.y - 6, 4, 12); g.fillRect(s.x - 6, s.y - 2, 12, 4);
  }

  // 주인공
  if (S.screen !== 'over' && !(S.inv > 0 && (S.time * 12 | 0) % 2)) {
    const im = SP.ship[(S.time * 10 | 0) % 2];
    g.drawImage(im, S.px - im.width / 2, PY - im.height / 2);
  }

  for (const b of S.bits) { g.globalAlpha = Math.min(1, b.life / b.max * 1.5); g.fillStyle = b.color; g.fillRect(b.x | 0, b.y | 0, b.size, b.size); }
  g.globalAlpha = 1;
  for (const f of S.floats) {
    g.globalAlpha = Math.min(1, f.life * 2);
    text(f.text, f.x, f.y - 34, 22, f.color);
    if (f.sub) text(f.sub, f.x, f.y - 10, 18, C.white);
  }
  g.globalAlpha = 1;

  hud();
  panel();
  if (S.screen === 'intro' || S.screen === 'clear' || S.screen === 'over') {
    const k = Math.min(1, S.timer * 4);
    g.globalAlpha = k;
    text(S.banner, W / 2, 470, 52, S.screen === 'over' ? C.red : C.yellow);
    text(S.bannerSub, W / 2, 520, 22, C.white);
    g.globalAlpha = 1;
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
}

function planet(cx: number, cy: number) {
  const r = 54, p = 6;
  g.globalAlpha = 0.5;
  for (let y = -r; y <= r; y += p) for (let x = -r; x <= r; x += p) {
    const dd = x * x + y * y;
    if (dd > r * r) continue;
    const lit = x + y < -r * 0.3;
    g.fillStyle = lit ? '#3d4aa8' : (Math.abs(y + x * 0.3) < 10 ? '#2c3690' : '#232c78');
    g.fillRect(cx + x, cy + y, p, p);
  }
  g.fillStyle = '#5a65c4';
  for (let x = -r - 30; x <= r + 30; x += p) { const y = Math.round((x * 0.22) / p) * p; if (Math.abs(x) > r - 10 || y > 0) g.fillRect(cx + x, cy + y + 4, p, p / 2 + 1); }
  g.globalAlpha = 1;
}

function hud() {
  g.fillStyle = C.ink; g.fillRect(0, 0, W, TOP);
  g.fillStyle = '#2b3373'; g.fillRect(0, TOP - 3, W, 3);
  text('SCORE', 14, 22, 13, C.mint, 'left', false);
  text(String(Math.round(S.shown)).padStart(5, '0'), 72, 23, 20, C.white, 'left', false);
  text(S.mode === 'fly' ? `GATE ${S.fly?.passed ?? 0}` : `ROUND ${Math.min(S.ri + 1, ROUNDS)}/${ROUNDS}`, W / 2, 23, 17, C.yellow, 'center', false);
  for (let i = 0; i < S.maxLives; i++) { const im = i < S.lives ? SP.heart : SP.heartOff; g.drawImage(im, W - 16 - (S.maxLives - i) * 34, 10); }
  if (S.combo >= 2) text(`${S.combo} COMBO`, 14, H - 54, 18, C.orange, 'left');
  // 아래 띠: 조작 안내 (오른쪽은 HTML 버튼 자리)
  g.fillStyle = C.ink; g.fillRect(0, H - 36, W, 36);
  g.fillStyle = '#2b3373'; g.fillRect(0, H - 36, W, 2);
  text(S.mode === 'fly' ? '스페이스 · ↑ · 화면 누르기 = 날아오르기   R 다시 듣기' : '← → 움직이기   스페이스 쏘기   R 다시 듣기', 14, H - 18, 13, C.grey, 'left', false);
}

function panel() {
  const R = round(); if (!R) return;
  const { x, y, w, h } = PANEL;
  box(x, y, w, h, 'rgba(11,16,48,.92)', C.yellow, 3, 8);
  const tag = R.kind === 'meaning' ? '이 뜻의 낱말을 쏘세요' : R.kind === 'listen' ? '들린 낱말을 쏘세요' : '문장 순서대로 쏘세요';
  text(tag, x + 16, y + 18, 14, C.mint, 'left', false);
  text(`${Math.min(S.ti + 1, R.targets.length)} / ${R.targets.length}`, x + w - 16, y + 18, 14, C.grey, 'right', false);
  const t = target();
  if (R.kind === 'meaning') {
    if (t) text(t.ko, W / 2, y + 60, fitSize(t.ko, 40, w - 40), C.cream);
  } else if (R.kind === 'listen') {
    speaker(W / 2 - 74, y + 60);
    text('눌러서 다시 듣기 · R', W / 2 + 60, y + 61, 20, C.cream, 'center', false);
  } else {
    text(R.sentence!.ko, W / 2, y + 44, fitSize(R.sentence!.ko, 22, w - 40), C.cream, 'center', false);
    const toks = R.targets.map((q) => q.en);
    const sizes = toks.map((q) => Math.max(40, measure(q, 20) + 12));
    const gap = 10, tw = sizes.reduce((a, b) => a + b, 0) + gap * (toks.length - 1);
    const sc = Math.min(1, (w - 30) / tw);
    let cx = W / 2 - (tw * sc) / 2;
    toks.forEach((q, i) => {
      const sw = sizes[i] * sc;
      if (i < S.ti) text(q, cx + sw / 2, y + 78, 20 * sc, C.yellow, 'center', false);
      else { g.fillStyle = i === S.ti ? C.yellow : C.grey; g.fillRect(cx + 2, y + 88, sw - 4, 3); if (i === S.ti && (S.time * 2 | 0) % 2) g.fillRect(cx + sw / 2 - 1, y + 68, 3, 16); }
      cx += sw + gap * sc;
    });
  }
}
const fitSize = (s: string, size: number, max: number) => Math.min(size, (size * max) / Math.max(1, measure(s, size)));
function speaker(x: number, y: number) {
  g.fillStyle = C.cream;
  g.fillRect(x - 14, y - 7, 9, 14);
  g.beginPath(); g.moveTo(x - 6, y - 7); g.lineTo(x + 6, y - 16); g.lineTo(x + 6, y + 16); g.lineTo(x - 6, y + 7); g.fill();
  const k = (S.time * 2) % 1;
  g.strokeStyle = C.cream; g.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    g.globalAlpha = speaking() ? Math.max(0, 1 - Math.abs(k * 3 - i)) * 0.9 + 0.1 : 0.4;
    g.beginPath(); g.arc(x + 8, y, 10 + i * 8, -0.7, 0.7); g.stroke();
  }
  g.globalAlpha = 1;
}
const speaking = () => 'speechSynthesis' in window && speechSynthesis.speaking;

// ---------- 시작 화면 ----------
function renderTitle() {
  document.querySelectorAll<HTMLButtonElement>('.grades button[data-grade]').forEach((b) => b.setAttribute('aria-checked', String(+b.dataset.grade! === S.grade)));
  document.querySelectorAll<HTMLButtonElement>('.modes button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.mode === S.mode)));
  const box = $('lessons'); box.replaceChildren();
  for (const L of LESSONS[S.grade]) {
    const b = document.createElement('button'); b.type = 'button';
    b.setAttribute('aria-pressed', String(S.picked[S.grade].includes(L.n)));
    b.innerHTML = `${L.n}단원<small></small>`; b.querySelector('small')!.textContent = L.title; b.title = L.title;
    b.addEventListener('click', () => {
      const p = S.picked[S.grade];
      S.picked[S.grade] = p.includes(L.n) ? p.filter((n) => n !== L.n) : [...p, L.n].sort((a, c) => a - c);
      save(); renderTitle();
    });
    box.append(b);
  }
  const n = S.picked[S.grade].length;
  $('pickCount').textContent = n ? `${n}개 단원` : '단원을 하나 이상 골라요';
  $('allLessons').textContent = n === LESSONS[S.grade].length ? '모두 지우기' : '모두 고르기';
  ($('start') as HTMLButtonElement).disabled = !n;
  const best = S.best[String(S.grade)];
  void best; void titleRank();
  $('keys').innerHTML = S.mode === 'fly'
    ? '<kbd>스페이스</kbd> 또는 <kbd>↑</kbd> · 화면 누르기 = 날아오르기 <kbd>R</kbd> 다시 듣기'
    : '<kbd>←</kbd><kbd>→</kbd> 움직이기 <kbd>스페이스</kbd> 쏘기 <kbd>R</kbd> 다시 듣기 · 화면을 누른 채 움직여도 돼요';
}
document.querySelectorAll<HTMLButtonElement>('.grades button[data-grade]').forEach((b) => b.addEventListener('click', () => { S.grade = +b.dataset.grade! as Grade; save(); renderTitle(); }));
document.querySelectorAll<HTMLButtonElement>('.modes button').forEach((b) => b.addEventListener('click', () => { S.mode = b.dataset.mode as GameMode; save(); renderTitle(); }));
$('allLessons').addEventListener('click', () => { const all = LESSONS[S.grade].map((L) => L.n); S.picked[S.grade] = S.picked[S.grade].length === all.length ? [] : all; save(); renderTitle(); });
$('start').addEventListener('click', () => startGame());
$('replay').addEventListener('click', () => startGame());
$('again').addEventListener('click', goTitle);
$('btnSay').addEventListener('click', replay);
$('btnHome').addEventListener('click', goTitle);
const musicBtn = () => $('btnMusic').classList.toggle('off', !S.music);
$('btnMusic').addEventListener('click', () => { S.music = !S.music; setMusic(S.music); musicBtn(); save(); });
musicBtn();



// ---------- 끝없는 비행 ----------
const flyHurt = () => {
  if (S.inv > 0 || S.screen !== 'play') return;
  S.lives--; S.combo = 0; S.inv = 1.4; S.shake = 0.35; sfx.hurt();
  burst(PLANE_X, S.fly!.y, C.orange, 30);
  if (S.lives <= 0) { S.screen = 'over'; S.timer = 0; S.banner = 'GAME OVER'; S.bannerSub = `문 ${S.fly!.passed}개 통과!`; sfx.over(); }
};
const koOf = (en: string) => LESSONS[S.grade].flatMap((L) => L.words).find((w) => w.en === en)?.ko;
const flyEvents: FlyEvents = {
  right(w) {
    S.combo++; const pts = 100 + Math.min(S.combo, 10) * 10; S.score += pts;
    sfx.right(); speak(w.gate.en, 0.85);
    S.log.push({ en: w.gate.en, ko: w.gate.ko, ok: true });
    const gp = w.gaps[w.gate.answer];
    burst(w.x + WALL_W / 2, (gp.y0 + gp.y1) / 2, C.mint, 18);
    S.floats.push({ x: PLANE_X + 90, y: S.fly!.y + 10, text: `+${pts}`, color: C.yellow, life: 0.9 });
  },
  wrong(w, i) {
    S.log.push({ en: w.gate.en, ko: w.gate.ko, ok: false });
    const gp = w.gaps[i], wl = w.gate.labels[i];
    S.floats.push({ x: w.x + 60, y: (gp.y0 + gp.y1) / 2, text: wl, sub: koOf(wl), color: C.red, life: 1.4 });
    sfx.wrong(); flyHurt();
  },
  crash(w) { S.log.push({ en: w.gate.en, ko: w.gate.ko, ok: false }); flyHurt(); },
  floor() { flyHurt(); },
  next(w) { if (w?.gate.listen && S.screen === 'play') setTimeout(() => speak(w.gate.en, 0.8), 250); },
};
function startFly(seed: number) {
  S.fly = new Fly(wordPool(S.grade, S.picked[S.grade]), seed, S.grade, flyEvents);
  S.screen = 'intro'; S.timer = 0;
  S.banner = '끝없는 비행'; S.bannerSub = '누르면 날아올라요 · 뜻에 맞는 문으로!';
}
function flap() {
  const f = S.fly; if (!f || S.screen === 'over') return;
  f.flap(); sfx.flap();
  if (S.screen === 'intro') { S.screen = 'play'; S.timer = 0; const c = f.current; if (c?.gate.listen) speak(c.gate.en, 0.8); }
}
function updateFly(dt: number) {
  S.inv = Math.max(0, S.inv - dt); S.shake = Math.max(0, S.shake - dt);
  const f = S.fly!;
  // 별은 옆으로 흘러갑니다 (위에서 아래로 흐른 만큼 되돌림)
  for (const s of stars) { s.y -= s.z * 18 * dt; s.x -= s.z * (f.started ? f.speed / 6 : 8) * dt; if (s.x < 0) { s.x = W; s.y = Math.random() * H; } }
  if (S.autopilot && S.screen !== 'over') { f.autopilot(); if (S.screen === 'intro') flap(); }
  f.update(dt, S.screen === 'play');
  for (const b of S.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 0.96; b.vy *= 0.96; b.life -= dt; }
  S.bits = S.bits.filter((b) => b.life > 0);
  for (const fl of S.floats) { fl.y -= 28 * dt; fl.life -= dt; }
  S.floats = S.floats.filter((fl) => fl.life > 0);
  if (S.screen === 'over' && S.timer > 2.2) finish();
}
const GATE_COL = [C.mint, C.yellow, C.pink];
function drawFly() {
  const f = S.fly!;
  for (const w of f.walls) {
    const x = w.x;
    const solid: [number, number][] = [];
    let y = FIELD.top;
    for (const gp of w.gaps) { solid.push([y, gp.y0]); y = gp.y1; }
    solid.push([y, FIELD.bottom]);
    for (const [a, b] of solid) {
      g.fillStyle = w.flash > 0 && (S.time * 12 | 0) % 2 ? C.red : '#3a4cb0'; g.fillRect(x, a, WALL_W, b - a);
      g.fillStyle = '#7d8cff'; g.fillRect(x, a, 4, b - a); g.fillRect(x + WALL_W - 4, a, 4, b - a);
      g.fillStyle = '#2b3373';
      for (let yy = a + 12; yy < b - 4; yy += 16) g.fillRect(x + 4, yy, WALL_W - 8, 3);
    }
    w.gaps.forEach((gp, i) => {
      const cy = (gp.y0 + gp.y1) / 2, lab = w.gate.labels[i];
      const lw = measure(lab, 19) + 18, cx = x + WALL_W / 2;
      const res = w.done ? (i === w.gate.answer ? C.mint : i === w.hit ? C.red : '#3a4170') : GATE_COL[i];
      box(cx - lw / 2, cy - 15, lw, 30, C.ink, res, w.done && i === w.gate.answer ? 4 : 2, 5);
      text(lab, cx, cy + 1, 19, w.done && i !== w.gate.answer ? C.grey : C.white, 'center', false);
    });
  }
  // 비행기 (오른쪽을 보고, 오르내림에 따라 기울어짐)
  if (S.screen !== 'over' && !(S.inv > 0 && (S.time * 12 | 0) % 2)) {
    const im = SP.ship[(S.time * 10 | 0) % 2];
    g.save(); g.translate(PLANE_X, f.y); g.rotate(Math.PI / 2 + f.tilt);
    g.drawImage(im, -im.width / 2, -im.height / 2); g.restore();
  }
  for (const b of S.bits) { g.globalAlpha = Math.min(1, b.life / b.max * 1.5); g.fillStyle = b.color; g.fillRect(b.x | 0, b.y | 0, b.size, b.size); }
  g.globalAlpha = 1;
  for (const fl of S.floats) {
    g.globalAlpha = Math.min(1, fl.life * 2);
    text(fl.text, fl.x, fl.y - 18, 22, fl.color);
    if (fl.sub) text(fl.sub, fl.x, fl.y + 6, 18, C.white);
  }
  g.globalAlpha = 1;
  hud();
  // 위 칸: 지금 지날 문의 뜻 (네 번째 문마다 소리)
  const { x, y, w, h } = PANEL;
  box(x, y, w, h, 'rgba(11,16,48,.92)', C.yellow, 3, 8);
  const c = f.current;
  text(c?.gate.listen ? '들린 낱말의 문으로 날아가요' : '이 뜻의 문으로 날아가요', x + 16, y + 18, 14, C.mint, 'left', false);
  text(`속도 ×${(f.speed / f.base).toFixed(1)}`, x + w - 16, y + 18, 14, C.grey, 'right', false);
  if (c) {
    if (c.gate.listen) { speaker(W / 2 - 74, y + 60); text('눌러서 다시 듣기 · R', W / 2 + 60, y + 61, 20, C.cream, 'center', false); }
    else text(c.gate.ko, W / 2, y + 60, fitSize(c.gate.ko, 40, w - 40), C.cream);
  }
  if (S.screen === 'intro' || S.screen === 'over') {
    g.globalAlpha = Math.min(1, S.timer * 4);
    text(S.banner, W / 2, 440, 46, S.screen === 'over' ? C.red : C.yellow);
    text(S.bannerSub, W / 2, 488, 21, C.white);
    if (S.screen === 'intro') text('스페이스 · ↑ · 화면 누르기', W / 2, 524, 17, C.grey, 'center', false);
    g.globalAlpha = 1;
  }
}

// ---------- 반 순위판 ----------
let boardCache: { key: string; rows: Row[] } | null = null;
function drawRank(rows: Row[], me: string) {
  const ol = $('rankList'); ol.replaceChildren();
  for (const r of rows.slice(0, 10)) {
    const li = document.createElement('li'); if (r.name === me) li.className = 'me';
    const n = document.createElement('span'); n.className = 'n'; n.textContent = r.name;
    const sc = document.createElement('span'); sc.className = 's'; sc.textContent = String(r.score);
    li.append(n, sc); ol.append(li);
  }
  const mine = rows.findIndex((r) => r.name === me);
  if (mine >= 10) { // 10등 밖이면 내 줄을 덧붙임
    const li = document.createElement('li'); li.className = 'me'; li.style.counterSet = `r ${mine}`;
    li.innerHTML = '<span class="n"></span><span class="s"></span>';
    li.querySelector('.n')!.textContent = rows[mine].name; li.querySelector('.s')!.textContent = String(rows[mine].score);
    ol.append(li);
  }
  if (!rows.length) { const li = document.createElement('li'); li.textContent = '아직 기록이 없어요. 첫 기록을 남겨 봐요!'; ol.append(li); }
}
async function postRank(score: number) {
  const box = $('rank');
  if (!S.room || !S.nick) { box.hidden = true; return; }
  box.hidden = false;
  $('rankTitle').textContent = `${S.room}반 이번 주 TOP 10 · ${S.mode === 'fly' ? '끝없는 비행' : '8라운드'}`;
  $('rankNote').textContent = '기록을 올리는 중…';
  $('rankList').replaceChildren();
  try {
    const r = await submitScore(S.room, S.nick, S.grade, S.mode, score);
    $('rankNote').textContent = r.result === 'kept' ? `이번 주 내 최고 ${r.best}점은 그대로예요` : r.result === 'new' ? '순위판에 처음 올라갔어요!' : '이번 주 내 최고 기록이 바뀌었어요!';
  } catch { $('rankNote').textContent = '기록을 올리지 못했어요 (인터넷 연결 확인)'; }
  try {
    const rows = await loadBoard(S.room, S.mode); boardCache = { key: S.room + weekKey() + S.mode, rows };
    drawRank(rows, S.nick);
  } catch { if (!$('rankNote').textContent?.includes('못했')) $('rankNote').textContent = '순위를 불러오지 못했어요'; }
}
/** 시작 화면 아래: 우리 반 이번 주 1~3등 */
async function titleRank() {
  const el = $('best');
  const mine = S.best[bestKey()];
  const base = mine ? `이 기기 ${S.grade}학년 ${S.mode === 'fly' ? '끝없는 비행' : '8라운드'} 최고 ${mine}점` : '';
  el.textContent = base;
  if (!S.room) return;
  try {
    const key = S.room + weekKey() + S.mode;
    const rows = boardCache?.key === key ? boardCache.rows : await loadBoard(S.room, S.mode);
    boardCache = { key, rows };
    if (rows.length) el.textContent = `${S.room}반 이번 주 ${S.mode === 'fly' ? '비행' : '작전'} ` + rows.slice(0, 3).map((r, i) => `${i + 1}위 ${r.name} ${r.score}`).join(' · ');
  } catch { /* 순위판이 없어도 게임은 그대로 */ }
}
function whoNote() {
  const n = $('whoNote');
  const ok = !!S.room && !!S.nick;
  n.classList.toggle('warn', !!S.room && !S.nick);
  n.textContent = ok ? `${S.room}반 순위에 「${S.nick}」(으)로 올라가요.` : S.room ? '이름(별명이나 번호)을 넣으면 순위에 올라가요.' : '반 코드와 이름을 넣으면 우리 반 이번 주 순위에 올라가요. 실명 대신 별명이나 번호를 써요.';
}
const roomIn = $('room') as HTMLInputElement, nickIn = $('nick') as HTMLInputElement;
roomIn.value = S.room; nickIn.value = S.nick;
roomIn.addEventListener('input', () => { S.room = cleanRoom(roomIn.value); save(); whoNote(); });
roomIn.addEventListener('change', () => { roomIn.value = S.room; void titleRank(); });
nickIn.addEventListener('input', () => { S.nick = cleanName(nickIn.value); save(); whoNote(); });
nickIn.addEventListener('change', () => { nickIn.value = S.nick; });
whoNote();

// 선생님: 반 QR (이 주소 + ?room=반코드)
$('showQr').addEventListener('click', async () => {
  if (!S.room) { roomIn.focus(); $('whoNote').textContent = '반 코드를 먼저 넣어 주세요 (예: 3-2).'; $('whoNote').classList.add('warn'); return; }
  const url = `${location.origin}${location.pathname}?room=${encodeURIComponent(S.room)}`;
  await QRCode.toCanvas($('qrCanvas') as HTMLCanvasElement, url, { width: 600, margin: 1, color: { dark: '#0b1030', light: '#ffffff' } });
  ($('qrCanvas') as HTMLCanvasElement).removeAttribute('style');
  $('qrRoom').textContent = `${S.room}반`;
  $('qrUrl').textContent = url;
  $('title').hidden = true; $('qrPanel').hidden = false;
});
$('qrClose').addEventListener('click', () => { $('qrPanel').hidden = true; $('title').hidden = false; });

// ---------- 입력 ----------
const KEYMAP: Record<string, string> = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'fire', ArrowUp: 'fire', KeyZ: 'fire', KeyJ: 'fire' };
window.addEventListener('keydown', (ev) => {
  const playing = S.screen !== 'title' && S.screen !== 'result';
  if (S.screen === 'title') {
    if (ev.target instanceof HTMLInputElement) { if (ev.key === 'Enter') (ev.target as HTMLInputElement).blur(); return; }
    if (!$('qrPanel').hidden) { if (ev.key === 'Escape') $('qrClose').click(); return; }
    if (ev.key === '3' || ev.key === '4') { S.grade = +ev.key as Grade; save(); renderTitle(); }
    if (ev.key === 'Enter' && !(ev.target instanceof HTMLButtonElement)) startGame();
    return;
  }
  if (ev.code === 'Escape') { goTitle(); return; }
  if (!playing) return;
  if (S.mode === 'fly') {
    if (['Space', 'ArrowUp', 'KeyW', 'KeyZ', 'KeyJ'].includes(ev.code)) { ev.preventDefault(); if (!ev.repeat) flap(); }
    if (ev.code === 'KeyR') replay();
    if (ev.code === 'KeyM') $('btnMusic').click();
    return;
  }
  const k = KEYMAP[ev.code];
  if (k) { S.keys.add(k); ev.preventDefault(); }
  if (ev.code === 'KeyR') replay();
  if (ev.code === 'KeyM') $('btnMusic').click();
});
window.addEventListener('keyup', (ev) => { const k = KEYMAP[ev.code]; if (k) S.keys.delete(k); });
window.addEventListener('blur', () => S.keys.clear());
const logical = (ev: PointerEvent) => { const r = cv.getBoundingClientRect(); return { x: ((ev.clientX - r.left) / r.width) * W, y: ((ev.clientY - r.top) / r.height) * H }; };
cv.addEventListener('pointerdown', (ev) => {
  if (S.screen === 'title' || S.screen === 'result') return;
  const p = logical(ev);
  if (p.y < PANEL.y + PANEL.h && p.y > PANEL.y) { replay(); return; }
  if (S.mode === 'fly') { flap(); return; }
  cv.setPointerCapture(ev.pointerId);
  S.pointerX = p.x; S.firing = true;
});
cv.addEventListener('pointermove', (ev) => { if (S.pointerX !== null) S.pointerX = logical(ev).x; });
const up = () => { S.pointerX = null; S.firing = false; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

// ---------- 글꼴과 루프 ----------
async function loadFonts() {
  try {
    await Promise.all([['700', 'SBAggroB'], ['400', 'SBAggroM']].map(async ([w, f]) => {
      const ff = new FontFace('Aggro', `url(./fonts/${f}.woff)`, { weight: w });
      document.fonts.add(ff); await ff.load();
    }));
  } catch { /* 글꼴이 없으면 기본 글꼴로 */ }
}
let last = performance.now();
function loop(now: number) {
  const dt = Math.min(1 / 30, (now - last) / 1000); last = now;
  update(dt); draw();
  requestAnimationFrame(loop);
}
renderTitle();
fit();
void loadFonts().then(() => { for (const e of S.enemies) e.lw = measure(e.label, 20); });
requestAnimationFrame(loop);

// ---------- 테스트 훅 (OpenGame playtest 와 같은 모양) ----------
declare global { interface Window { __omGame: unknown } }
window.__omGame = {
  getState: () => ({
    phase: S.screen === 'title' ? 'menu' : S.screen === 'result' ? (S.ri >= ROUNDS ? 'win' : 'lose') : 'playing',
    running: S.screen !== 'title' && S.screen !== 'result', tick: S.frames, screen: S.screen,
    grade: S.grade, lessons: S.picked[S.grade], seed: S.seed, round: S.ri, kind: round()?.kind, target: target()?.en, ti: S.ti,
    score: S.score, lives: S.lives, px: Math.round(S.px), mode: S.mode, fly: S.fly && { y: Math.round(S.fly.y), passed: S.fly.passed, speed: Math.round(S.fly.speed), gate: S.fly.current?.gate }, enemies: S.enemies.map((e) => ({ label: e.label, x: Math.round(e.x), y: Math.round(e.y), mode: e.mode })),
  }),
  getStats: () => ({ rounds: S.rounds.map((r) => ({ kind: r.kind, labels: r.labels, targets: r.targets.map((t) => t.en) })), log: S.log }),
  sendAction: (a: { type: string; grade?: Grade; lessons?: number[]; seed?: number; on?: boolean; label?: string; seconds?: number }) => {
    if (a.type === 'start') { if (a.grade) S.grade = a.grade; if (a.lessons) S.picked[S.grade] = a.lessons; startGame(a.seed ?? 7); }
    if (a.type === 'autopilot') S.autopilot = a.on ?? true;
    if (a.type === 'hit') { const e = S.enemies.find((x) => x.label === (a.label ?? target()?.en)); if (e) hitEnemy(e); }
    if (a.type === 'invincible') S.inv = 9999;
    if (a.type === 'home') goTitle();
    if (a.type === 'mode') { S.mode = (a.label === 'fly' ? 'fly' : 'rounds'); renderTitle(); }
    if (a.type === 'flap') flap();
    // 화면이 가려져 있어도 시험할 수 있게 시간을 직접 흘립니다
    if (a.type === 'advance') { for (let i = 0; i < Math.round((a.seconds ?? 1) * 60); i++) update(1 / 60); draw(); }
    return true;
  },
  runSelfTests: () => { const problems = selfTest(); return { ok: problems.length === 0, problems }; },
};
