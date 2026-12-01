// 골목: 하늘(낮→밤), 집(창문·등불·간판), 거리, 이웃, 주인공, 빛 레이어.
import { el, pen, shape, blot, paint, inkDefs, f, PAPER } from './lib/ink.ts';
import { palette, applyPalette, nightTint, rgb, mix, toRGB, type Palette } from './lib/daynight.ts';
import { pendulum, seeded, clamp, lerp, ease, smooth, type Pendulum } from './lib/motion.ts';
import { Neighbour, Kid, type Look } from './figures.ts';
import type { Stop } from './logic.ts';
import { buildCourse, drawCourse, type Thing, type Star } from './course.ts';

declare global { interface Element { setAttribute(qualifiedName: string, value: string | number): void } }

export const W = 1200, H = 560, GROUND = 470;
// 이웃 사이가 넓어서 그 사이 길에서 달리고 점프합니다
export const START = 1900, GAP = 1700, KID_STOP = 300;
export const stopX = (i: number) => START + i * GAP;
export const SP = 1.7; // 장면 펜 (PEN × 사람 크기)
const SANS = '"Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';
const SERIF = '"Iowan Old Style","Palatino Linotype",Palatino,Georgia,"Noto Serif","Times New Roman",serif';
const WARM = toRGB('#ffcf7e');
const ACCENTS = ['#b3412d', '#3d4f7a', '#c99a3e', '#5d7a52', '#8a5a7a'];

const P = (g: Element, d: string, w = SP) => { const n = pen(g, w); n.setAttribute('d', d); return n; };
const S = (g: Element, d: string, w = SP) => { const n = shape(g, w); n.setAttribute('d', d); return n; };
const rect = (x0: number, y0: number, x1: number, y1: number) => `M${f(x0)} ${f(y0)} L${f(x1)} ${f(y0)} L${f(x1)} ${f(y1)} L${f(x0)} ${f(y1)}Z`;
/** 손으로 그은 듯 살짝 휘는 사각형 */
const wall = (x0: number, y0: number, x1: number, y1: number, r: () => number) =>
  `M${f(x0)} ${f(y1)} Q${f(x0 - 0.8 + r() * 1.6)} ${f((y0 + y1) / 2)} ${f(x0)} ${f(y0)} Q${f((x0 + x1) / 2)} ${f(y0 - 0.8 + r() * 1.6)} ${f(x1)} ${f(y0)} Q${f(x1 - 0.8 + r() * 1.6)} ${f((y0 + y1) / 2)} ${f(x1)} ${f(y1)}Z`;

// ------------------------------------------------------------------ 등불
export class Lantern {
  g: SVGGElement; body: SVGPathElement; glow: SVGEllipseElement; sw: Pendulum;
  state: 0 | 1 | 2 = 0; light = 0; x: number; y: number; float = -1; fx = 0; fy = 0;
  constructor(parent: Element, glowG: Element, x: number, y: number) {
    this.x = x; this.y = y;
    this.sw = pendulum(9, 1.2);
    this.g = el('g', { class: 'lantern' }, parent);
    P(this.g, `M0 0 L0 14`, SP * 0.7);
    const cap = blot(this.g); cap.setAttribute('d', 'M-7 14 L7 14 L6 18 L-6 18Z');
    this.body = paint(this.g, PAPER, SP * 0.9);
    this.body.setAttribute('d', 'M-6 18 Q-12 29 -6 41 L6 41 Q12 29 6 18Z');
    P(this.g, 'M-9.6 25 Q0 27 9.6 25 M-9.8 33 Q0 35 9.8 33', SP * 0.5);
    const bot = blot(this.g); bot.setAttribute('d', 'M-5 41 L5 41 L4 45 L-4 45Z');
    el('path', { d: 'M-14 0 L14 0 L14 50 L-14 50Z', fill: 'transparent', class: 'hit' }, this.g);
    this.glow = el('ellipse', { rx: 70, ry: 70, fill: 'url(#warmglow)', opacity: 0 }, glowG);
    this.g.addEventListener('pointerdown', () => this.sw.kick(2.4));
  }
  draw(dt: number, wind: number, Pl: Palette) {
    const a = this.sw.step(wind * 0.8, dt);
    const target = this.state === 2 ? 1 : this.state === 1 ? 0.55 : 0;
    this.light += (target - this.light) * Math.min(1, dt * 3);
    let x = this.x, y = this.y;
    if (this.float >= 0) { // 결과 화면: 하늘로 날아오름
      this.float += dt;
      const k = this.float;
      x = this.fx + Math.sin(k * 0.9 + this.fx) * 14; y = this.fy - k * 34;
      this.g.setAttribute('transform', `translate(${f(x)} ${f(y)}) rotate(${f(Math.sin(k * 1.3) * 6)})`);
    } else this.g.setAttribute('transform', `translate(${f(x)} ${f(y)}) rotate(${f(a * 57.3)})`);
    const lit = this.light;
    this.body.setAttribute('fill', rgb(mix(Pl.paper, WARM, lit)));
    const gx = x + Math.sin(a) * -30, gy = y + 30;
    this.glow.setAttribute('cx', f(gx)); this.glow.setAttribute('cy', f(gy));
    const r = 40 + 50 * lit;
    this.glow.setAttribute('rx', f(r)); this.glow.setAttribute('ry', f(r));
    this.glow.setAttribute('opacity', f(lit * (0.25 + 0.75 * Pl.lamp)));
  }
}

// ------------------------------------------------------------------ 간판
export class Sign {
  g: SVGGElement; en: SVGTextElement; ko: SVGTextElement; clip: SVGRectElement; sw: Pendulum;
  write = -1; w: number; x: number; y: number;
  constructor(parent: Element, defs: Element, id: string, x: number, y: number, word: string, meaning: string) {
    this.x = x; this.y = y; this.sw = pendulum(12, 1.6);
    this.w = Math.max(150, word.length * 19 + 50);
    const w = this.w;
    this.g = el('g', { class: 'sign' }, parent);
    P(this.g, `M${-w / 2 + 14} 0 L${-w / 2 + 18} 18 M${w / 2 - 14} 0 L${w / 2 - 18} 18`, SP * 0.7);
    S(this.g, `M${-w / 2} 18 Q0 15.6 ${w / 2} 18 L${w / 2 - 1} 64 Q0 66 ${-w / 2 + 1} 64Z`, SP);
    P(this.g, `M${-w / 2 + 6} 24 L${w / 2 - 6} 24 M${-w / 2 + 6} 58 L${w / 2 - 6} 58`, SP * 0.4);
    // 연필로 흐리게 적어 둔 한국어 뜻 → 맞히면 영어가 잉크로 써짐
    this.ko = el('text', { x: 0, y: 42, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-family': SANS, 'font-size': 24, 'font-weight': 700, fill: 'currentColor', opacity: 0.72 }, this.g);
    this.ko.textContent = meaning;
    const cp = el('clipPath', { id, class: 'sg' }, defs);
    this.clip = el('rect', { x: -w / 2, y: 18, width: 0, height: 48 }, cp);
    this.en = el('text', { x: 0, y: 42, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-family': SERIF, 'font-size': 32, 'font-style': 'italic', 'font-weight': 600, fill: 'currentColor', 'clip-path': `url(#${id})` }, this.g);
    this.en.textContent = word;
  }
  start() { this.write = 0; }
  draw(dt: number, wind: number) {
    const a = this.sw.step(wind * 0.25, dt);
    this.g.setAttribute('transform', `translate(${f(this.x)} ${f(this.y)}) rotate(${f(a * 30)})`);
    if (this.write >= 0) {
      this.write += dt;
      const k = ease(clamp(this.write / 1.1, 0, 1));
      this.clip.setAttribute('width', f(this.w * k));
      this.ko.setAttribute('opacity', f(0.72 * (1 - k)));
    }
  }
}

// ------------------------------------------------------------------ 집
interface Pane { n: SVGPathElement; glow: SVGEllipseElement; thr: number }
export interface House { g: SVGGElement; x0: number; x1: number; panes: Pane[]; lantern: Lantern; sign?: Sign; accent: string; door: SVGPathElement }

function drawHouse(layer: Element, glowG: Element, defs: Element, idx: number, cx: number, stop: Stop | null, r: () => number): House {
  const g = el('g', {}, layer);
  const w = 300 + r() * 70, h = 235 + r() * 70;
  const x0 = cx - w * 0.62, x1 = x0 + w, top = GROUND - h;
  const accent = ACCENTS[idx % ACCENTS.length];
  const roofKind = idx % 3;
  // 굴뚝 (지붕 뒤)
  if (roofKind !== 1) { const chx = x0 + w * (0.2 + r() * 0.15); S(g, wall(chx, top - 70, chx + 22, top + 10, r)); S(g, rect(chx - 3, top - 76, chx + 25, top - 68), SP * 0.9); }
  S(g, wall(x0, top, x1, GROUND, r));
  // 지붕
  if (roofKind === 0) { // 박공지붕 + 기와줄
    const peak = top - 60 - r() * 20;
    S(g, `M${x0 - 16} ${top + 4} L${(x0 + x1) / 2} ${peak} L${x1 + 16} ${top + 4} Q${(x0 + x1) / 2} ${top + 7} ${x0 - 16} ${top + 4}Z`);
    const lines: string[] = [];
    for (let k = 1; k < 5; k++) { const t = k / 5; lines.push(`M${f(lerp(x0 - 16, (x0 + x1) / 2, t))} ${f(lerp(top + 4, peak, t))} L${f(lerp(x1 + 16, (x0 + x1) / 2, t))} ${f(lerp(top + 4, peak, t))}`); }
    P(g, lines.join(' '), SP * 0.45);
  } else if (roofKind === 1) { // 평지붕 + 처마 장식
    S(g, rect(x0 - 10, top - 16, x1 + 10, top), SP);
    const d: string[] = [];
    for (let x = x0 - 4; x < x1 + 6; x += 13) d.push(`M${f(x)} ${f(top)} l0 6`);
    P(g, d.join(' ') + ` M${x0 - 10} ${top - 8} L${x1 + 10} ${top - 8}`, SP * 0.5);
  } else { // 곡선 기와 처마
    const eave = top + 6, ridge = top - 46;
    S(g, `M${x0 - 20} ${eave} Q${(x0 + x1) / 2} ${eave + 6} ${x1 + 20} ${eave} L${x1 - 26} ${ridge} L${x0 + 26} ${ridge}Z`);
    const ch: string[] = [], ends: string[] = [];
    for (let x = x0 - 14; x < x1 + 16; x += 11) {
      const t = (x - x0 + 20) / (w + 40);
      ch.push(`M${f(x)} ${f(eave + 2)} L${f(lerp(x0 + 26, x1 - 26, t))} ${ridge}`);
      ends.push(`M${f(x - 3)} ${f(eave + 3)} a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0Z`);
    }
    P(g, ch.join(' '), SP * 0.45);
    el('path', { d: ends.join(' '), fill: PAPER, stroke: 'currentColor', 'stroke-width': SP * 0.6 }, g);
    S(g, rect(x0 + 18, ridge - 10, x1 - 18, ridge + 1), SP * 0.9);
  }
  // 문 (집 앞 이웃이 서는 곳 왼쪽)
  const dw = 74, dh = 150, dx0 = cx - 150, dx1 = dx0 + dw;
  const door = paint(g, accent, SP);
  door.setAttribute('d', `M${dx0} ${GROUND} L${dx0} ${GROUND - dh + 14} Q${(dx0 + dx1) / 2} ${GROUND - dh - 6} ${dx1} ${GROUND - dh + 14} L${dx1} ${GROUND}Z`);
  P(g, `${rect(dx0 + 8, GROUND - dh + 26, dx1 - 8, GROUND - 60)} ${rect(dx0 + 8, GROUND - 50, dx1 - 8, GROUND - 12)}`, SP * 0.5);
  blot(g).setAttribute('d', `M${dx1 - 11} ${GROUND - 52} a2.6 2.6 0 1 0 5.2 0 a2.6 2.6 0 1 0 -5.2 0Z`);
  S(g, rect(dx0 - 8, GROUND - 4, dx1 + 8, GROUND + 2), SP * 0.8);
  // 창문들
  const panes: Pane[] = [];
  const win = (wx0: number, wy0: number, ww: number, wh: number) => {
    const n = el('path', { d: rect(wx0, wy0, wx0 + ww, wy0 + wh), fill: PAPER }, g);
    const glow = el('ellipse', { cx: wx0 + ww / 2, cy: wy0 + wh / 2, rx: ww + 24, ry: wh + 22, fill: 'url(#warmglow)', opacity: 0 }, glowG);
    el('path', { d: rect(wx0, wy0, wx0 + ww, wy0 + wh), fill: 'none', stroke: 'currentColor', 'stroke-width': SP }, g);
    P(g, `M${wx0 + ww / 2} ${wy0} L${wx0 + ww / 2} ${wy0 + wh} M${wx0} ${wy0 + wh / 2} L${wx0 + ww} ${wy0 + wh / 2}`, SP * 0.55);
    S(g, rect(wx0 - 6, wy0 + wh, wx0 + ww + 6, wy0 + wh + 6), SP * 0.8);
    panes.push({ n, glow, thr: 0.15 + r() * 0.5 });
  };
  const wy = top + 28;
  if (h > 265) { win(x0 + 30, wy, 54, 62); win(x1 - 90, wy, 54, 62); }
  else win(x1 - 96, wy + 6, 60, 58);
  if (dx0 - x0 > 110) win(x0 + 30, GROUND - 130, 62, 54);
  // 화분·통·벤치 같은 살림살이
  const prop = idx % 4;
  if (prop === 0) { S(g, `M${x0 + 18} ${GROUND} L${x0 + 14} ${GROUND - 22} L${x0 + 40} ${GROUND - 22} L${x0 + 36} ${GROUND}Z`, SP * 0.9); P(g, `M${x0 + 27} ${GROUND - 22} Q${x0 + 20} ${GROUND - 44} ${x0 + 12} ${GROUND - 48} M${x0 + 27} ${GROUND - 22} Q${x0 + 30} ${GROUND - 46} ${x0 + 40} ${GROUND - 52} M${x0 + 27} ${GROUND - 24} Q${x0 + 26} ${GROUND - 40} ${x0 + 27} ${GROUND - 58}`, SP * 0.8); }
  if (prop === 1) { S(g, `M${x1 - 40} ${GROUND} Q${x1 - 44} ${GROUND - 20} ${x1 - 40} ${GROUND - 40} L${x1 - 12} ${GROUND - 40} Q${x1 - 8} ${GROUND - 20} ${x1 - 12} ${GROUND}Z`); P(g, `M${x1 - 42} ${GROUND - 12} L${x1 - 10} ${GROUND - 12} M${x1 - 42} ${GROUND - 28} L${x1 - 10} ${GROUND - 28}`, SP * 0.6); }
  if (prop === 2) { P(g, `M${x0 + 10} ${GROUND - 26} L${x0 + 70} ${GROUND - 26} M${x0 + 16} ${GROUND - 26} L${x0 + 14} ${GROUND} M${x0 + 64} ${GROUND - 26} L${x0 + 66} ${GROUND} M${x0 + 10} ${GROUND - 34} L${x0 + 70} ${GROUND - 34}`, SP * 0.9); }
  // 등불 (문 오른쪽 벽에 건 고리)
  const lx = dx0 - 30, ly = GROUND - dh + 6;
  P(g, `M${lx + 18} ${ly - 4} L${lx} ${ly - 4} L${lx} ${ly}`, SP * 0.9);
  const lantern = new Lantern(layer, glowG, lx, ly);
  let sign: Sign | undefined;
  if (stop?.kind === 'sign') {
    // 이웃 오른쪽, 말풍선 아래 높이에 길 쪽으로 내민 간판
    const sw = Math.max(150, stop.say.length * 19 + 50);
    const sx = cx + 40 + sw / 2, sy = GROUND - 196;
    P(g, `M${cx + 34} ${sy} L${sx + sw / 2 - 4} ${sy} M${cx + 34} ${sy + 26} L${cx + 64} ${sy} M${cx + 34} ${sy - 6} L${cx + 34} ${sy + 32}`, SP * 1.1);
    sign = new Sign(layer, defs, `sg${idx}`, sx, sy, stop.say, stop.sayKo);
  }
  return { g, x0: x0 - 30, x1: x1 + 30, panes, lantern, sign, accent, door };
}

function drawTree(layer: Element, x: number, r: () => number) {
  const g = el('g', {}, layer);
  const h = 150 + r() * 60;
  P(g, `M${x - 5} ${GROUND} Q${x - 2} ${GROUND - h * 0.5} ${x - 6} ${GROUND - h * 0.7} M${x + 6} ${GROUND} Q${x + 3} ${GROUND - h * 0.5} ${x + 7} ${GROUND - h * 0.68}`, SP);
  const blobs: string[] = [];
  for (let k = 0; k < 4; k++) {
    const bx = x + (k - 1.5) * 24 + r() * 8, by = GROUND - h * 0.78 - (k % 2) * 24 - r() * 10, br = 30 + r() * 14;
    blobs.push(`M${f(bx - br)} ${f(by)} Q${f(bx - br)} ${f(by - br)} ${f(bx)} ${f(by - br)} Q${f(bx + br)} ${f(by - br)} ${f(bx + br)} ${f(by)} Q${f(bx + br)} ${f(by + br * 0.8)} ${f(bx)} ${f(by + br * 0.8)} Q${f(bx - br)} ${f(by + br * 0.8)} ${f(bx - br)} ${f(by)}Z`);
  }
  el('path', { d: blobs.join(' '), fill: PAPER, stroke: 'currentColor', 'stroke-width': SP, 'fill-rule': 'nonzero' }, g);
  const marks: string[] = [];
  for (let k = 0; k < 14; k++) { const mx = x - 40 + r() * 80, my = GROUND - h * 0.95 + r() * h * 0.35; marks.push(`M${f(mx)} ${f(my)} q3 -2 6 0`); }
  P(g, marks.join(' '), SP * 0.5);
  return g;
}

function drawFence(layer: Element, x0: number, x1: number) {
  const g = el('g', {}, layer);
  const d = [`M${x0} ${GROUND - 34} Q${(x0 + x1) / 2} ${GROUND - 36} ${x1} ${GROUND - 34}`, `M${x0} ${GROUND - 14} L${x1} ${GROUND - 14}`];
  for (let x = x0 + 6; x < x1; x += 14) d.push(`M${x} ${GROUND} L${x} ${GROUND - 44} l2 -4 l2 4`);
  P(g, d.join(' '), SP * 0.8);
  return g;
}

// ------------------------------------------------------------------ 장면 전체
const NEIGHBOURS: Look[] = [
  { hat: 'bowler', coat: '#6b5a4a', body: 'coat', legs: '#2a2a2a', prop: 'bag' },
  { hat: 'bun', coat: '#8a5a7a', body: 'dress', legs: '#3a3030', elder: true, prop: 'cane' },
  { hat: 'straw', coat: '#c99a3e', body: 'dress', legs: '#3a3030', hatColour: '#e2c07a' },
  { hat: 'cap', coat: '#5d7a52', body: 'shirt', legs: '#3d4f7a', kid: true, hatColour: '#3d4f7a' },
  { hat: 'beret', coat: '#3d4f7a', body: 'coat', legs: '#2a2a2a' },
  { hat: 'scarf', coat: '#7a8a96', body: 'apron', legs: '#2a2a2a', hatColour: '#b3412d', prop: 'broom' },
  { hat: 'pony', coat: '#b3412d', body: 'shirt', legs: '#2a2a2a', kid: true },
  { hat: 'short', coat: '#efe4cc', body: 'apron', legs: '#2a2a2a', prop: 'none' },
  { hat: 'bowler', coat: '#2f3a46', body: 'coat', legs: '#1c1c1c', elder: true, prop: 'cane' },
  { hat: 'bun', coat: '#5d7a52', body: 'dress', legs: '#3a3030' },
];
export const REACTIONS: Record<string, Array<'wave' | 'bow' | 'tip' | 'hop'>> = { kid: ['hop', 'wave'], hat: ['tip', 'wave', 'bow'], other: ['wave', 'bow'] };

export interface Visit { house: House; npc: Neighbour; look: Look; x: number }

export class Street {
  svg: SVGSVGElement; world: SVGGElement; glowW: SVGGElement; sky: SVGRectElement; skyStops: SVGStopElement[];
  stars: SVGGElement; moon: SVGPathElement; far: SVGGElement; clouds: SVGGElement;
  back!: SVGGElement; mid!: SVGGElement; front!: SVGGElement; defs: SVGDefsElement; filter: string; stripes: string;
  kid!: Kid; visits: Visit[] = []; things: Thing[] = []; pickups: Star[] = []; camX = 0; tau = 0.32; P: Palette = palette(0.32); endX = 0;
  private houses: House[] = []; private extras: SVGGElement[] = [];
  private streetPath!: SVGPathElement; private joints!: SVGPathElement; private plaza: SVGGElement | null = null;
  constructor(host: HTMLElement) {
    this.svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': '펜으로 그린 골목길' });
    host.appendChild(this.svg);
    const ink = inkDefs(this.svg, 'ink');
    this.defs = ink.defs; this.filter = ink.filter; this.stripes = ink.stripes;
    const lg = el('linearGradient', { id: 'sky', x1: 0, y1: 0, x2: 0, y2: 1 }, this.defs);
    this.skyStops = [el('stop', { offset: '0' }, lg), el('stop', { offset: '1' }, lg)];
    const rg = el('radialGradient', { id: 'warmglow' }, this.defs);
    el('stop', { offset: '0', 'stop-color': '#ffd894', 'stop-opacity': 0.9 }, rg);
    el('stop', { offset: '0.45', 'stop-color': '#f3a54d', 'stop-opacity': 0.35 }, rg);
    el('stop', { offset: '1', 'stop-color': '#f3a54d', 'stop-opacity': 0 }, rg);
    this.sky = el('rect', { width: W, height: H, fill: 'url(#sky)' }, this.svg);
    this.stars = el('g', {}, this.svg);
    const sr = seeded(5);
    for (let i = 0; i < 46; i++) el('circle', { cx: sr(0, W), cy: sr(10, 260), r: sr(0.6, 1.7), fill: '#f4eedd' }, this.stars);
    this.moon = el('path', { d: 'M1010 70 a30 30 0 1 0 30 44 a24 24 0 1 1 -30 -44Z', fill: '#f4eedd' }, this.svg);
    this.far = el('g', { opacity: 0.32, filter: this.filter }, this.svg);
    this.clouds = el('g', { filter: this.filter }, this.svg);
    this.world = el('g', { filter: this.filter }, this.svg);
    this.glowW = el('g', { style: 'mix-blend-mode:screen', 'pointer-events': 'none' }, this.svg);
    this.drawFar();
  }

  private drawFar() {
    // 먼 언덕과 지붕들 (시차 0.3)
    const r = seeded(21);
    const d: string[] = [];
    for (let k = 0; k < 14; k++) {
      const x = k * 520 - 200, y = GROUND - 130 - r(0, 50);
      d.push(`M${f(x)} ${GROUND - 60} Q${f(x + 130)} ${f(y)} ${f(x + 260)} ${f(y + 20)} Q${f(x + 400)} ${f(y + 50)} ${f(x + 560)} ${GROUND - 60}`);
    }
    P(this.far, d.join(' '), SP);
    const c = seeded(9);
    for (let k = 0; k < 6; k++) {
      const x = c(0, 2400), y = c(40, 160), s = c(0.7, 1.3);
      const cl = P(this.clouds, `M${f(x)} ${f(y)} q${f(14 * s)} ${f(-18 * s)} ${f(34 * s)} ${f(-6 * s)} q${f(14 * s)} ${f(-16 * s)} ${f(34 * s)} ${f(-2 * s)} q${f(18 * s)} ${f(-6 * s)} ${f(22 * s)} ${f(10 * s)} Z`, SP * 0.8);
      cl.setAttribute('fill', PAPER); cl.classList.add('pp');
    }
  }

  /** 새 산책: 집과 이웃을 다시 그립니다. */
  build(stops: Stop[], seed: number) {
    this.world.replaceChildren(); this.glowW.replaceChildren(); this.defs.querySelectorAll('clipPath.sg').forEach((n) => n.remove()); this.visits = []; this.houses = []; this.extras = []; this.plaza = null;
    const r = seeded(seed * 7 + 3);
    this.back = el('g', {}, this.world);
    this.mid = el('g', {}, this.world);
    this.front = el('g', {}, this.world);
    this.endX = stopX(stops.length - 1) + 760;
    const len = this.endX + 900;
    // 거리: 길바닥은 종이, 연석 두 줄, 보도블록 이음매
    this.streetPath = S(this.mid, `M-400 ${GROUND} L${len} ${GROUND} L${len} ${H + 10} L-400 ${H + 10}Z`, SP);
    const j: string[] = [`M-400 ${GROUND + 16} L${len} ${GROUND + 16}`];
    for (let x = -380; x < len; x += 46) j.push(`M${x} ${GROUND} l-2 16`);
    for (let x = -360; x < len; x += 140) j.push(`M${x + r(0, 40)} ${GROUND + 52 + r(0, 20)} q8 -2 16 0`);
    this.joints = P(this.mid, j.join(' '), SP * 0.5);
    // 시작 앞 풍경
    this.extras.push(drawTree(this.back, 300, r), drawFence(this.back, 420, 640), drawTree(this.back, 1150, r));
    stops.forEach((st, i) => {
      const x = stopX(i);
      const house = drawHouse(this.back, this.glowW, this.defs, i + seed, x, st, r);
      this.houses.push(house);
      const look = NEIGHBOURS[(i + seed) % NEIGHBOURS.length];
      const npc = new Neighbour(this.front, look);
      npc.x = x; npc.y = GROUND + 4; npc.dir = -1; npc.s = look.kid ? 1.8 : 1.68;
      this.visits.push({ house, npc, look, x });
      if (i < stops.length - 1) this.extras.push(drawTree(this.back, x + GAP * (i % 2 ? 0.35 : 0.6), r), drawFence(this.back, x + GAP * (i % 2 ? 0.55 : 0.25), x + GAP * (i % 2 ? 0.55 : 0.25) + 240));
    });
    // 길: 시작 → 첫 이웃, 이웃 → 다음 이웃, 마지막 이웃 → 광장
    const segs: [number, number][] = [[360, stopX(0) - KID_STOP]];
    for (let i = 1; i < stops.length; i++) segs.push([stopX(i - 1) - KID_STOP, stopX(i) - KID_STOP]);
    segs.push([stopX(stops.length - 1) - KID_STOP, this.endX]);
    const course = buildCourse(this.mid, segs, seed, GROUND);
    this.things = course.things; this.pickups = course.stars;
    this.drawPlaza(this.endX + 330);
    this.kid = new Kid(this.front, this.stripes);
    this.kid.x = 360; this.kid.y = GROUND + 6;
    this.camX = this.kid.x - 420;
  }

  private drawPlaza(x: number) {
    const g = el('g', {}, this.back);
    // 밤 광장: 큰 나무 두 그루와 가로등, 벤치
    drawTree(g, x - 70, seeded(4)); drawTree(g, x + 330, seeded(8));
    P(g, `M${x} ${GROUND} L${x} ${GROUND - 210} Q${x} ${GROUND - 236} ${x + 26} ${GROUND - 236} M${x - 8} ${GROUND} L${x + 8} ${GROUND}`, SP * 1.2);
    S(g, `M${x + 16} ${GROUND - 236} L${x + 40} ${GROUND - 236} L${x + 36} ${GROUND - 218} L${x + 20} ${GROUND - 218}Z`, SP);
    P(g, `M${x - 120} ${GROUND - 30} L${x - 40} ${GROUND - 30} M${x - 114} ${GROUND - 30} L${x - 116} ${GROUND} M${x - 46} ${GROUND - 30} L${x - 44} ${GROUND} M${x - 120} ${GROUND - 40} L${x - 40} ${GROUND - 40}`, SP);
    this.plaza = g;
    const lamp = el('ellipse', { cx: x + 28, cy: GROUND - 200, rx: 120, ry: 120, fill: 'url(#warmglow)', opacity: 0 }, this.glowW);
    (g as unknown as { lamp: SVGEllipseElement }).lamp = lamp;
  }

  lanterns() { return this.houses.map((h) => h.lantern); }

  /** 매 프레임: 하늘색, 카메라, 사람들, 등불 */
  draw(dt: number, wind: number, camTarget: number, rolling = false) {
    this.camX += (camTarget - this.camX) * Math.min(1, dt * 2.4);
    const P_ = (this.P = palette(this.tau));
    applyPalette(this.svg, P_);
    this.skyStops[0].setAttribute('stop-color', rgb(P_.top));
    this.skyStops[1].setAttribute('stop-color', rgb(P_.bottom));
    this.stars.setAttribute('opacity', f(P_.night));
    this.moon.setAttribute('opacity', f(P_.night * 0.95));
    this.far.setAttribute('transform', `translate(${f(-this.camX * 0.3)} 0)`);
    this.clouds.setAttribute('transform', `translate(${f(-this.camX * 0.12 + performance.now() * 0.002 * (1 + wind))} 0)`);
    const tr = `translate(${f(-this.camX)} 0)`;
    this.world.setAttribute('transform', tr);
    this.glowW.setAttribute('transform', tr);
    const v0 = this.camX - 200, v1 = this.camX + W + 200;
    for (const h of this.houses) {
      const on = h.x1 > v0 && h.x0 < v1;
      h.g.style.display = on ? '' : 'none';
      h.lantern.g.style.display = on || h.lantern.float >= 0 ? '' : 'none';
      if (h.sign) { h.sign.g.style.display = on ? '' : 'none'; h.sign.draw(dt, wind); }
      if (!on && h.lantern.float < 0) { h.lantern.glow.setAttribute('opacity', '0'); h.panes.forEach((p) => p.glow.setAttribute('opacity', '0')); continue; }
      h.door.setAttribute('fill', nightTint(h.accent, P_));
      for (const p of h.panes) {
        const lit = smooth(p.thr, p.thr + 0.2, P_.lamp);
        p.n.setAttribute('fill', rgb(mix(P_.paper, WARM, lit * 0.9)));
        p.glow.setAttribute('opacity', f(lit * 0.7));
      }
      h.lantern.draw(dt, wind, P_);
    }
    for (const v of this.visits) {
      const on = v.x > v0 && v.x < v1;
      v.npc.g.style.display = on ? '' : 'none';
      if (on) v.npc.draw(dt, wind);
    }
    if (this.plaza) (this.plaza as unknown as { lamp: SVGEllipseElement }).lamp.setAttribute('opacity', f(P_.lamp * 0.9));
    drawCourse(this.things, this.pickups, dt, performance.now() / 1000, v0, v1, this.kid.x, GROUND, rolling);
    return this.kid.draw(dt, wind);
  }
}
export { ease, lerp, clamp };
