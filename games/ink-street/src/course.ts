// 이웃 사이 길: 점프로 넘는 장애물(웅덩이·잠든 고양이·굴러오는 공), 올라설 수 있는 상자, 모을 별.
import { el, pen, shape, paint, f, PAPER } from './lib/ink.ts';
import { seeded, clamp } from './lib/motion.ts';

export type Kind = 'puddle' | 'crate' | 'crates' | 'cat' | 'ball';
const SP = 1.7;

export interface Thing {
  kind: Kind; x0: number; x1: number; h: number; g: SVGGElement;
  /** 부딪힌 뒤에는 다시 넘어지지 않게 */
  done: boolean; t: number; vx: number;
  /** 이 장애물이 놓인 길의 시작(앞 이웃 자리). 아이가 이 길에 들어와야 공이 굴러옵니다 */
  seg0: number;
  /** 상자 계단: 칸마다 높이 */
  steps?: { x0: number; x1: number; top: number }[];
  parts?: Record<string, SVGElement>;
}
export interface Star { x: number; y: number; g: SVGGElement; got: number }

const GROUND_OF = { v: 470 };
const P = (g: Element, d: string, w = SP) => { const n = pen(g, w); n.setAttribute('d', d); return n; };
const starD = (r: number) => {
  const p: string[] = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; p.push(`${f(Math.cos(a) * rr)} ${f(Math.sin(a) * rr)}`); }
  return `M${p.join(' L')}Z`;
};

function crateAt(g: Element, x0: number, y1: number, s: number) {
  const b = paint(g, '#d9a96a', SP); b.setAttribute('d', `M${x0} ${y1} L${x0} ${y1 - s} L${x0 + s} ${y1 - s} L${x0 + s} ${y1}Z`);
  P(g, `M${x0 + 6} ${y1 - s + 6} L${x0 + s - 6} ${y1 - 6} M${x0 + s - 6} ${y1 - s + 6} L${x0 + 6} ${y1 - 6} M${x0 + 4} ${y1 - s + 4} L${x0 + s - 4} ${y1 - s + 4} L${x0 + s - 4} ${y1 - 4} L${x0 + 4} ${y1 - 4}Z`, SP * 0.5);
}

function make(kind: Kind, x: number, layer: Element): Thing {
  const G = GROUND_OF.v;
  const g = el('g', { class: 'ob' }, layer);
  const t: Thing = { kind, x0: x, x1: x, h: 0, g, done: false, t: 0, vx: 0, seg0: 0 };
  if (kind === 'puddle') {
    t.x1 = x + 120;
    el('path', { d: `M${x} ${G + 8} Q${x + 60} ${G - 6} ${x + 120} ${G + 8} Q${x + 60} ${G + 24} ${x} ${G + 8}Z`, fill: '#9cc4dc', stroke: 'currentColor', 'stroke-width': SP }, g);
    P(g, `M${x + 26} ${G + 9} q10 -4 20 0 M${x + 64} ${G + 13} q10 -4 22 0`, SP * 0.5);
  } else if (kind === 'crate') {
    t.x1 = x + 70; t.h = 70; t.steps = [{ x0: x, x1: x + 70, top: G - 70 }];
    crateAt(g, x, G, 70);
  } else if (kind === 'crates') {
    // 낮은 상자에 올라서서 높은 상자로 — 계단
    t.x1 = x + 140; t.h = 130;
    t.steps = [{ x0: x, x1: x + 70, top: G - 64 }, { x0: x + 70, x1: x + 140, top: G - 130 }];
    crateAt(g, x, G, 64); crateAt(g, x + 70, G, 66); crateAt(g, x + 70, G - 66, 64);
  } else if (kind === 'cat') {
    t.x1 = x + 76; t.h = 38;
    const body = shape(g, SP);
    body.setAttribute('d', `M${x + 4} ${G} Q${x} ${G - 30} ${x + 34} ${G - 34} Q${x + 62} ${G - 34} ${x + 66} ${G - 14} L${x + 76} ${G - 26} L${x + 74} ${G - 8} Q${x + 72} ${G} ${x + 62} ${G}Z`);
    body.setAttribute('fill', '#e8a65a'); body.classList.remove('pp');
    P(g, `M${x + 66} ${G - 14} L${x + 64} ${G - 30} L${x + 70} ${G - 22} M${x + 20} ${G - 26} q6 4 12 0 M${x + 36} ${G - 30} q6 4 12 0 M${x + 4} ${G - 4} Q${x - 14} ${G - 6} ${x - 10} ${G - 22}`, SP * 0.7);
    P(g, `M${x + 68} ${G - 10} q2 1.4 4 0`, SP * 0.6);
    const z = el('text', { x: x + 80, y: G - 44, 'font-size': 22, 'font-style': 'italic', fill: 'currentColor', 'font-family': 'Georgia,serif' }, g);
    z.textContent = 'z z';
    t.parts = { z };
  } else {
    // 굴러오는 공: 그룹 원점을 공 가운데로 두고 옮깁니다
    t.x1 = x + 44; t.h = 44;
    const inner = el('g', {}, g);
    const b = paint(inner, '#b3412d', SP); b.setAttribute('d', 'M-22 0 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0Z');
    P(inner, 'M-21 -6 Q0 4 21 -6 M-6 -21 Q4 0 -6 21', SP * 0.7);
    t.parts = { inner };
    g.setAttribute('transform', `translate(${x + 22} ${G - 22})`);
  }
  return t;
}

/** 길 하나(a~b)에 장애물과 별을 놓습니다. first 는 처음 길(연습): 웅덩이 하나만. */
export function buildCourse(layer: Element, segs: [number, number][], seed: number, ground: number) {
  GROUND_OF.v = ground;
  const r = seeded(seed * 13 + 5);
  const things: Thing[] = [], stars: Star[] = [];
  const starLayer = el('g', {}, layer);
  const addStar = (x: number, y: number) => {
    const g = el('g', { class: 'star' }, starLayer);
    const s = paint(g, '#e8b931', SP * 0.8); s.setAttribute('d', starD(13));
    stars.push({ x, y, g, got: -1 });
  };
  const arc = (cx: number, top: number, n = 3, spread = 56) => { for (let k = 0; k < n; k++) { const u = n === 1 ? 0 : k / (n - 1) - 0.5; addStar(cx + u * spread * (n - 1), top + Math.abs(u) * 40); } };
  segs.forEach(([a, b], i) => {
    const kinds: Kind[] = i === 0 ? ['puddle'] : ['puddle', 'crate', 'cat', 'ball', 'crates', 'crate', 'cat', 'ball'];
    let x = a + 520;
    let n = 0;
    while (x < b - 360 && n < (i === 0 ? 1 : 3)) {
      const kind = i === 0 ? 'puddle' : kinds[Math.floor(r(0, kinds.length))];
      const t = make(kind, x, layer);
      t.seg0 = a;
      things.push(t);
      const mid = (t.x0 + t.x1) / 2;
      if (kind === 'crate' || kind === 'crates') { arc(mid, ground - t.h - 70, kind === 'crates' ? 3 : 2, 40); }
      else if (kind === 'ball') arc(x - 80, ground - 120, 3);
      else arc(mid, ground - 130, 3);
      x = t.x1 + r(360, 520); n++;
    }
    // 길 끝 쪽에 별 몇 개 (그냥 달리면 먹는 높이)
    if (b - x > 200) for (let k = 0; k < 3; k++) addStar(x + k * 50, ground - 40);
  });
  return { things, stars };
}

/** 매 프레임: 화면에 보이는 것만 움직이고 그립니다. */
export function drawCourse(things: Thing[], stars: Star[], dt: number, time: number, v0: number, v1: number, kidX: number, ground: number, rolling: boolean) {
  for (const t of things) {
    const on = t.x1 > v0 - 200 && t.x0 < v1 + 200;
    t.g.style.display = on ? '' : 'none';
    if (!on) continue;
    if (t.kind === 'ball') {
      if (!t.done) t.vx = rolling && kidX > t.seg0 + 5 && t.x0 - kidX < 900 && t.x0 > kidX - 400 ? -150 : 0;
      if (t.done) t.vx = Math.max(t.vx, 260);
      t.x0 += t.vx * dt; t.x1 = t.x0 + 44;
      t.t += (t.vx * dt) / 22;
      t.g.setAttribute('transform', `translate(${f(t.x0 + 22)} ${ground - 22})`);
      t.parts!.inner.setAttribute('transform', `rotate(${f((t.t * 180) / Math.PI)})`);
    } else if (t.kind === 'cat') {
      if (t.done) { t.t += dt; t.g.setAttribute('transform', `translate(${f(t.t * 520)} ${f(-Math.sin(clamp(t.t * 3, 0, Math.PI)) * 60)})`); if (t.t > 1.5) t.g.style.display = 'none'; }
      else t.parts!.z.setAttribute('opacity', f(0.4 + 0.6 * Math.abs(Math.sin(time * 1.4))));
    }
  }
  for (const s of stars) {
    const on = s.x > v0 - 60 && s.x < v1 + 60;
    s.g.style.display = on && s.got < 0.4 ? '' : 'none';
    if (!on) continue;
    if (s.got >= 0) {
      s.got += dt;
      const k = s.got / 0.4;
      s.g.setAttribute('transform', `translate(${f(s.x)} ${f(s.y - k * 40)}) scale(${f(1 + k)})`);
      s.g.setAttribute('opacity', f(1 - k));
    } else s.g.setAttribute('transform', `translate(${f(s.x)} ${f(s.y + Math.sin(time * 3 + s.x) * 4)}) rotate(${f(Math.sin(time * 2 + s.x) * 12)})`);
  }
}
export { PAPER };
