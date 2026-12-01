// 사람들: 이웃(서 있다가 반응하는 어른·노인·아이)과 주인공 아이(달리고 멈추고 깡충).
// 모두 figure space(발 y=120, x=40, +x 를 봄)에서 그리고 place() 로 놓습니다.
import { el, pen, blot, paint, limb, solid, shoe, place, f, pt, PEN, PAPER, type Vec, type Limb } from './lib/ink.ts';
import { gait } from './lib/gait.ts';
import { spring, ease, clamp, smooth } from './lib/motion.ts';

export type Hat = 'bowler' | 'bun' | 'straw' | 'cap' | 'beret' | 'scarf' | 'short' | 'pony';
export type Reaction = 'wave' | 'bow' | 'tip' | 'hop' | 'tilt' | 'nod';

export interface Look {
  hat: Hat;
  coat: string;
  /** 'coat' 긴 외투, 'dress' 원피스, 'apron' 앞치마, 'shirt' 아이 윗옷 */
  body: 'coat' | 'dress' | 'apron' | 'shirt';
  legs: string; // 바지 색 (치마면 스타킹 색)
  hatColour?: string;
  kid?: boolean;
  elder?: boolean;
  prop?: 'cane' | 'bag' | 'broom' | 'none';
}

const ARM = 3.6, LEG = 4.2;

/** 서 있는 이웃 한 명 */
export class Neighbour {
  g: SVGGElement;
  x = 0; y = 0; dir: 1 | -1 = -1; s = 1.35;
  private look: Look;
  private legs: Limb[]; private shoes: SVGPathElement[];
  private upper: SVGGElement; private body: SVGPathElement; private bodyLine: SVGPathElement;
  private head: SVGEllipseElement; private hair: SVGPathElement; private hat: SVGPathElement; private hatBand: SVGPathElement;
  private arms: Limb[]; private prop: SVGPathElement; private mark: SVGPathElement;
  private sway = [spring(30, 6), spring(30, 6)];
  private react: Reaction | null = null; private rt = 0;
  private dims: { hipY: number; sh: Vec; head: Vec; hr: [number, number]; upper: number; lower: number; thigh: number; hem: number };

  constructor(parent: Element, look: Look) {
    this.look = look;
    const kid = !!look.kid;
    this.dims = kid
      ? { hipY: 92.6, sh: [41, 70], head: [41.6, 58.6], hr: [5.4, 6.4], upper: 10.5, lower: 9.5, thigh: 13, hem: 98 }
      : { hipY: 73.2, sh: [41, look.elder ? 43 : 41], head: [look.elder ? 44.4 : 42.6, look.elder ? 33.4 : 31.6], hr: [3.7, 4.7], upper: 17, lower: 16, thigh: 23, hem: look.body === 'dress' ? 100 : 92 };
    this.g = el('g', { class: 'npc' }, parent);
    const g = this.g;
    this.legs = [limb(g, kid ? 3.8 : LEG), limb(g, kid ? 3.8 : LEG)];
    this.legs.forEach((l) => solid(l, look.legs));
    this.shoes = [blot(g), blot(g)];
    this.prop = pen(g, PEN * 1.1);
    this.upper = el('g', {}, g);
    const u = this.upper;
    this.arms = [limb(u, kid ? 3.2 : ARM), limb(u, kid ? 3.2 : ARM)];
    u.insertBefore(this.arms[0].g, null);
    this.body = paint(u, look.coat);
    this.bodyLine = pen(u, PEN * 0.6);
    this.hair = blot(u);
    this.head = el('ellipse', { rx: this.dims.hr[0], ry: this.dims.hr[1], fill: PAPER, stroke: 'currentColor', 'stroke-width': PEN }, u);
    this.hat = look.hatColour ? paint(u, look.hatColour, PEN * 0.9) : blot(u);
    this.hatBand = pen(u, PEN * 0.7);
    u.appendChild(this.arms[1].g);
    this.mark = pen(g, PEN * 0.9);
    this.mark.setAttribute('opacity', '0');
    this.drawStatic();
  }

  /** 옷처럼 매 프레임 바뀌지 않는 부분 */
  private drawStatic() {
    const { sh, hem, hipY } = this.dims;
    const L = this.look;
    let d = '';
    if (L.body === 'shirt') d = `M${sh[0] - 5} ${sh[1] + 1} Q${sh[0]} ${sh[1] - 1.6} ${sh[0] + 5} ${sh[1] + 1} L${sh[0] + 5.6} ${hipY + 3} L${sh[0] - 6.4} ${hipY + 3}Z`;
    else if (L.body === 'dress') d = `M${sh[0] - 5.6} ${sh[1] + 1} Q${sh[0]} ${sh[1] - 2.2} ${sh[0] + 5.4} ${sh[1] + 1} L${sh[0] + 6.4} ${hipY - 6} Q${sh[0] + 11} ${hem - 10} ${sh[0] + 13} ${hem} L${sh[0] - 14} ${hem} Q${sh[0] - 11} ${hem - 10} ${sh[0] - 7.4} ${hipY - 6}Z`;
    else d = `M${sh[0] - 6} ${sh[1] + 1} Q${sh[0] - 1} ${sh[1] - 2.4} ${sh[0] + 5} ${sh[1] + 1} L${sh[0] + 6.6} ${hipY - 3} Q${sh[0] + 7.4} ${hem - 8} ${sh[0] + 7.6} ${hem} L${sh[0] - 9.4} ${hem + 1} L${sh[0] - 7.8} ${hipY - 3}Z`;
    this.body.setAttribute('d', d);
    // 단추 줄·앞치마 끈
    if (L.body === 'apron') this.bodyLine.setAttribute('d', `M${sh[0] - 4} ${sh[1] + 12} L${sh[0] + 6} ${sh[1] + 12} M${sh[0] - 2} ${sh[1] + 12} L${sh[0] - 3} ${hem - 2} L${sh[0] + 7} ${hem - 2} L${sh[0] + 6} ${sh[1] + 12}`);
    else if (L.body === 'coat') this.bodyLine.setAttribute('d', `M${sh[0] + 3} ${sh[1] + 4} L${sh[0] + 4.2} ${hem - 3}`);
    else if (L.body === 'dress') this.bodyLine.setAttribute('d', `M${sh[0] - 6} ${hipY - 6} Q${sh[0]} ${hipY - 4.6} ${sh[0] + 6.4} ${hipY - 6}`);
  }

  /** 반응 시작 (1.6초쯤 지나면 저절로 가만히 섭니다) */
  play(r: Reaction) { this.react = r; this.rt = 0; }
  get busy() { return this.react !== null; }

  draw(dt: number, wind: number) {
    const { hipY, sh, head, hr, upper, lower, thigh, hem } = this.dims;
    const L = this.look;
    let bow = 0, wave = 0, tip = 0, hop = 0, tilt = 0, nod = 0, wavePh = 0;
    if (this.react) {
      this.rt += dt;
      const T = this.rt;
      const env = (a: number, b: number, c: number) => (T < a ? ease(T / a) : T < b ? 1 : 1 - ease((T - b) / (c - b)));
      const end = { wave: 1.9, bow: 1.6, tip: 1.6, hop: 1.1, tilt: 1.4, nod: 1.0 }[this.react];
      if (this.react === 'wave') { wave = env(0.3, 1.5, 1.9); wavePh = Math.max(0, T - 0.25); }
      if (this.react === 'bow') bow = env(0.45, 0.95, 1.6) * (L.elder ? 18 : 26);
      if (this.react === 'tip') tip = env(0.35, 1.1, 1.6);
      if (this.react === 'hop') { const k = T < 0.5 ? T / 0.5 : T < 1 ? (T - 0.5) / 0.5 : 1; hop = T < 1 ? 4 * k * (1 - k) * 9 : 0; }
      if (this.react === 'tilt') tilt = env(0.25, 1.0, 1.4);
      if (this.react === 'nod') nod = Math.sin(clamp(T / 1.0, 0, 1) * Math.PI * 2) * 4 * (1 - T);
      if (T >= end) this.react = null;
    }
    place(this.g, this.x, this.y - hop * this.s, this.dir, this.s);
    // 다리: 서 있는 두 다리 (조금 벌림)
    const hip: Vec = [40, hipY];
    const ank: Vec[] = [[37.4, 118.4], [44, 118.4]];
    ank.forEach((a, i) => {
      const k: Vec = [(hip[0] + a[0]) / 2 + 1.1, (hip[1] + a[1]) / 2];
      this.legs[i].draw(L.body === 'dress' ? [[a[0] + (40 - a[0]) * 0.3, hem - 4], k, a] : [hip, k, a], [0.3, 0.8]);
      shoe(this.shoes[i], a, 0);
    });
    // 윗몸: 엉덩이를 축으로 숙이기
    const pivot = `${f(hip[0])} ${f(hipY - 2)}`;
    this.upper.setAttribute('transform', `rotate(${f(bow)} ${pivot})`);
    // 머리: 갸웃(오답), 끄덕
    const hc: Vec = [head[0] + tilt * 0.8, head[1] + nod * 0.3];
    const headRot = -tilt * 14 + nod * 3;
    this.head.setAttribute('cx', f(hc[0])); this.head.setAttribute('cy', f(hc[1]));
    this.head.setAttribute('transform', `rotate(${f(headRot)} ${pt(hc)})`);
    this.hair.setAttribute('transform', `rotate(${f(headRot)} ${pt(hc)})`);
    this.hat.setAttribute('transform', `rotate(${f(headRot)} ${pt(hc)})`);
    this.hatBand.setAttribute('transform', `rotate(${f(headRot)} ${pt(hc)})`);
    this.drawHead(hc, hr, tip * 5);
    // 팔: 먼 팔은 늘어뜨리고, 가까운 팔은 흔들기·모자 들기
    const s0: Vec = [sh[0] - 1, sh[1] + 2], s1: Vec = [sh[0] + 1.6, sh[1] + 2.4];
    const a0 = this.sway[0].step(wind * 2 - 3, dt) * Math.PI / 180;
    const e0: Vec = [s0[0] + upper * Math.sin(a0), s0[1] + upper * Math.cos(a0)];
    this.arms[0].draw([s0, e0, [e0[0] + lower * Math.sin(a0 + 0.12), e0[1] + lower * Math.cos(a0 + 0.12)]], [0.2, 0.5]);
    const a1 = this.sway[1].step(wind * 2 + 4, dt) * Math.PI / 180;
    let e1: Vec = [s1[0] + upper * Math.sin(a1), s1[1] + upper * Math.cos(a1)];
    let h1: Vec = [e1[0] + lower * Math.sin(a1 + 0.1), e1[1] + lower * Math.cos(a1 + 0.1)];
    if (wave > 0.001) {
      // 팔꿈치를 어깨 높이로, 손은 위에서 좌우로 (키 포즈 사이를 부드럽게)
      const side = Math.sin(wavePh * 9) * 0.5 * wave;
      const eU: Vec = [s1[0] + upper * 0.78, s1[1] - upper * 0.05];
      const hU: Vec = [eU[0] + lower * Math.sin(side + 0.15), eU[1] - lower * Math.cos(side + 0.15)];
      e1 = lerpV(e1, eU, wave); h1 = lerpV(h1, hU, wave);
    } else if (tip > 0.001) {
      const tgt: Vec = [hc[0] + 3.6, hc[1] - hr[1] - tip * 5];
      const eU: Vec = [s1[0] + upper * 0.62, s1[1] + upper * 0.2];
      e1 = lerpV(e1, eU, tip); h1 = lerpV(h1, tgt, tip);
    } else if (L.prop === 'cane') {
      e1 = [s1[0] + upper * 0.35, s1[1] + upper * 0.92]; h1 = [e1[0] + lower * 0.7, e1[1] + lower * 0.64];
    }
    this.arms[1].draw([s1, e1, h1], [0.2, 0.4]);
    // 소품 (지팡이·빗자루·가방)
    if (L.prop === 'cane' && wave < 0.01 && tip < 0.01) this.prop.setAttribute('d', `M${f(h1[0])} ${f(h1[1] - 1)} q2 -1.4 3 0 L${f(h1[0] + 4)} ${120}`);
    else if (L.prop === 'broom') this.prop.setAttribute('d', `M${f(e0[0] - 8)} ${f(s0[1] - 12)} L${f(e0[0] + 4)} 112 M${f(e0[0] + 1)} 111 l-1 9 M${f(e0[0] + 4)} 111 l1 9 M${f(e0[0] + 7)} 110 l3 9`);
    else if (L.prop === 'bag') { const hb = [e0[0] + lower * Math.sin(a0 + 0.12), e0[1] + lower * Math.cos(a0 + 0.12)]; this.prop.setAttribute('d', `M${f(hb[0] - 5)} ${f(hb[1] + 2)} Q${f(hb[0])} ${f(hb[1] - 3)} ${f(hb[0] + 5)} ${f(hb[1] + 2)} L${f(hb[0] + 6)} ${f(hb[1] + 12)} L${f(hb[0] - 6)} ${f(hb[1] + 12)}Z`); }
    else this.prop.setAttribute('d', '');
    // 물음표 (오답 때)
    this.mark.setAttribute('opacity', f(tilt));
    const mx = hc[0] + 9, my = hc[1] - hr[1] - 10;
    this.mark.setAttribute('d', `M${f(mx - 2.4)} ${f(my - 2)} Q${f(mx - 2)} ${f(my - 6)} ${f(mx + 1)} ${f(my - 5.6)} Q${f(mx + 4)} ${f(my - 4.6)} ${f(mx + 1.6)} ${f(my - 1)} Q${f(mx)} ${f(my + 0.6)} ${f(mx + 0.2)} ${f(my + 3)} M${f(mx + 0.2)} ${f(my + 5.6)} l0.1 0.4`);
  }

  private drawHead(hc: Vec, hr: [number, number], lift: number) {
    const [cx, cy] = hc, [rx, ry] = hr;
    const L = this.look;
    const hair = (d: string) => this.hair.setAttribute('d', d);
    const hat = (d: string) => this.hat.setAttribute('d', d);
    hair(''); hat(''); this.hatBand.setAttribute('d', '');
    switch (L.hat) {
      case 'bowler':
        hat(`M${f(cx - 6.4)} ${f(cy - 3.6 - lift)} L${f(cx + 6.6)} ${f(cy - 3.6 - lift)} Q${f(cx + 4.4)} ${f(cy - 5 - lift)} ${f(cx + 4)} ${f(cy - 8 - lift)} Q${f(cx)} ${f(cy - 11 - lift)} ${f(cx - 3.8)} ${f(cy - 8 - lift)} Q${f(cx - 4.2)} ${f(cy - 5 - lift)} ${f(cx - 6.4)} ${f(cy - 3.6 - lift)}Z`);
        break;
      case 'straw':
        hat(`M${f(cx - 9)} ${f(cy - 3 - lift)} Q${f(cx)} ${f(cy - 6.4 - lift)} ${f(cx + 9.4)} ${f(cy - 3 - lift)} Q${f(cx)} ${f(cy - 1.2 - lift)} ${f(cx - 9)} ${f(cy - 3 - lift)}Z M${f(cx - 3.8)} ${f(cy - 4.6 - lift)} Q${f(cx)} ${f(cy - 11 - lift)} ${f(cx + 4)} ${f(cy - 4.6 - lift)}Z`);
        this.hatBand.setAttribute('d', `M${f(cx - 3.9)} ${f(cy - 5.6 - lift)} Q${f(cx)} ${f(cy - 6.6 - lift)} ${f(cx + 4)} ${f(cy - 5.6 - lift)}`);
        break;
      case 'cap':
        hat(`M${f(cx - rx - 0.4)} ${f(cy - 1.4 - lift)} Q${f(cx - rx)} ${f(cy - ry - 2.6 - lift)} ${f(cx + 0.6)} ${f(cy - ry - 1.6 - lift)} Q${f(cx + rx + 0.4)} ${f(cy - ry - 1 - lift)} ${f(cx + rx + 0.4)} ${f(cy - 2 - lift)} L${f(cx + rx + 5.6)} ${f(cy - 1.2 - lift)} Q${f(cx + rx + 4)} ${f(cy + 0.2 - lift)} ${f(cx + rx)} ${f(cy - 0.4 - lift)} L${f(cx - rx - 0.4)} ${f(cy - 0.6 - lift)}Z`);
        break;
      case 'beret':
        hat(`M${f(cx - rx - 1.4)} ${f(cy - ry * 0.45)} Q${f(cx - rx - 1)} ${f(cy - ry - 3.6)} ${f(cx + 1)} ${f(cy - ry - 2.4)} Q${f(cx + rx + 3)} ${f(cy - ry - 1.6)} ${f(cx + rx + 1.6)} ${f(cy - ry * 0.4)} Q${f(cx)} ${f(cy - ry * 0.9)} ${f(cx - rx - 1.4)} ${f(cy - ry * 0.45)}Z`);
        break;
      case 'scarf':
        hat(`M${f(cx - rx - 1)} ${f(cy + 2)} Q${f(cx - rx - 1.6)} ${f(cy - ry - 2.6)} ${f(cx + 0.4)} ${f(cy - ry - 1.6)} Q${f(cx + rx + 1.4)} ${f(cy - ry - 1.2)} ${f(cx + rx + 0.6)} ${f(cy - 1)} Q${f(cx + 1)} ${f(cy - ry * 0.7)} ${f(cx - rx + 1)} ${f(cy + 1)} L${f(cx - rx + 0.6)} ${f(cy + ry + 2)} L${f(cx - rx - 2.4)} ${f(cy + ry + 3)}Z`);
        break;
      case 'bun':
        hair(`M${f(cx - rx - 0.3)} ${f(cy + 0.6)} Q${f(cx - rx - 0.8)} ${f(cy - ry - 0.8)} ${f(cx + 0.4)} ${f(cy - ry - 0.6)} Q${f(cx + rx + 0.4)} ${f(cy - ry)} ${f(cx + rx + 0.2)} ${f(cy - 1.4)} Q${f(cx)} ${f(cy - ry * 0.5)} ${f(cx - rx * 0.4)} ${f(cy - 0.6)} Q${f(cx - rx * 0.6)} ${f(cy + 1)} ${f(cx - rx - 0.3)} ${f(cy + 0.6)}Z ${ovalD(cx - rx * 0.9, cy - ry - 1.2, 2.6, 2.4)}`);
        break;
      case 'pony':
        hair(`M${f(cx - rx - 0.3)} ${f(cy + 0.6)} Q${f(cx - rx - 0.8)} ${f(cy - ry - 0.8)} ${f(cx + 0.4)} ${f(cy - ry - 0.6)} Q${f(cx + rx + 0.4)} ${f(cy - ry)} ${f(cx + rx + 0.2)} ${f(cy - 1.4)} Q${f(cx)} ${f(cy - ry * 0.5)} ${f(cx - rx * 0.4)} ${f(cy - 0.6)}Z M${f(cx - rx)} ${f(cy - ry * 0.4)} Q${f(cx - rx - 5)} ${f(cy)} ${f(cx - rx - 3.6)} ${f(cy + ry + 1)} Q${f(cx - rx - 1.4)} ${f(cy + 2)} ${f(cx - rx + 0.6)} ${f(cy - ry * 0.2)}Z`);
        break;
      case 'short':
        hair(`M${f(cx - rx - 0.3)} ${f(cy + 1)} Q${f(cx - rx - 0.9)} ${f(cy - ry - 1)} ${f(cx + 0.6)} ${f(cy - ry - 0.6)} Q${f(cx + rx + 0.6)} ${f(cy - ry - 0.2)} ${f(cx + rx + 0.3)} ${f(cy - 1.8)} Q${f(cx + 1)} ${f(cy - ry * 0.6)} ${f(cx - rx * 0.2)} ${f(cy - 1.4)} Q${f(cx - rx * 0.5)} ${f(cy + 1.4)} ${f(cx - rx - 0.3)} ${f(cy + 1)}Z`);
        break;
    }
  }
}

/** 공중 자세: 한 다리는 앞, 한 다리는 뒤 */
const AIR_PHASE = 0;
/** 주인공: 모자 쓴 아이. 달리기(gait run) ↔ 서기, 맞히면 깡충, 틀리면 고개 숙임. */
export class Kid {
  g: SVGGElement;
  x = 0; y = 0; s = 1.75;
  go = 0; // 0 서 있음 … 1 달림 (1보다 크면 더 빨리 달림)
  /** 공중에 떠 있으면 다리를 벌린 채 멈추고 팔을 올립니다 */
  air = false;
  private phase = 0;
  private run = gait({ kind: 'run' });
  private legs: Limb[]; private shoes: SVGPathElement[]; private shirt: SVGPathElement; private shorts: SVGPathElement;
  private head: SVGEllipseElement; private hair: SVGPathElement; private cap: SVGPathElement;
  private arms: Limb[]; private pack: SVGPathElement; private strap: SVGPathElement; private packLine: SVGPathElement;
  private swing = [spring(70, 10), spring(70, 10)]; private packS = spring(45, 6);
  private hopT = -1; private droopT = -1;
  constructor(parent: Element, stripes: string) {
    this.g = el('g', { class: 'kid' }, parent);
    const g = this.g;
    this.arms = [limb(g, 3.2), limb(g, 3.2)];
    this.pack = paint(g, '#d9a93a', PEN * 0.9);
    this.packLine = pen(g, PEN * 0.6);
    this.legs = [limb(g, 3.8), limb(g, 3.8)];
    this.shoes = [blot(g), blot(g)];
    this.shorts = paint(g, '#3d4f7a', PEN * 0.9);
    this.shirt = el('path', { fill: stripes, stroke: 'currentColor', 'stroke-width': PEN, 'stroke-linejoin': 'round' }, g);
    this.strap = pen(g, PEN * 0.9);
    this.hair = blot(g);
    this.head = el('ellipse', { rx: 5.4, ry: 6.4, fill: PAPER, stroke: 'currentColor', 'stroke-width': PEN }, g);
    this.cap = paint(g, '#b3412d', PEN * 0.9);
    g.appendChild(this.arms[1].g);
  }
  /** 달린 거리(장면 단위)를 돌려줍니다. 발이 미끄러지지 않게 속도 = gait.speed × scale × go */
  get speed() { return this.run.speed * this.s; }
  hop() { this.hopT = 0; }
  droop() { this.droopT = 0; }

  draw(dt: number, wind: number): number {
    if (!this.air) this.phase += (dt / this.run.period) * this.go;
    else { // 공중: 다리를 앞뒤로 벌린 자세로 부드럽게 맞춤
      const tgt = Math.round(this.phase - AIR_PHASE) + AIR_PHASE;
      this.phase += (tgt - this.phase) * Math.min(1, dt * 14);
    }
    const g1 = Math.min(1, this.go);
    const moved = this.speed * dt * this.go;
    this.x += moved;
    let hop = 0, droop = 0;
    if (this.hopT >= 0) { this.hopT += dt; const T = this.hopT; const k = (T % 0.45) / 0.45; hop = T < 0.9 ? 4 * k * (1 - k) * 11 : 0; if (T > 0.9) this.hopT = -1; }
    if (this.droopT >= 0) { this.droopT += dt; const T = this.droopT; droop = T < 0.3 ? ease(T / 0.3) : T < 1 ? 1 : 1 - ease((T - 1) / 0.4); if (T > 1.4) this.droopT = -1; }
    place(this.g, this.x, this.y - hop * this.s, 1, this.s);
    const p = this.run.pose(this.phase, g1);
    const b = p.bob;
    p.feet.forEach((fo, i) => { this.legs[i].draw([p.hip, fo.knee, fo.ankle], [0.3, 0.8]); shoe(this.shoes[i], fo.ankle, fo.pitch); });
    this.g.insertBefore(this.legs[p.front].g, this.shorts); this.g.insertBefore(this.shoes[p.front], this.shorts);
    const hip = p.hip;
    // 몸을 조금 앞으로 기울여 달림
    const lean = 4 * g1;
    const sh: Vec = [41 + lean, 70 + b];
    this.shorts.setAttribute('d', `M${f(hip[0] - 6.6 + lean * 0.3)} ${f(hip[1] - 4)} L${f(hip[0] + 5.8 + lean * 0.3)} ${f(hip[1] - 4)} L${f(hip[0] + 6.4)} ${f(hip[1] + 4.4)} L${f(hip[0] + 0.4)} ${f(hip[1] + 4.6)} L${f(hip[0] - 0.4)} ${f(hip[1] + 1.8)} L${f(hip[0] - 1.2)} ${f(hip[1] + 4.6)} L${f(hip[0] - 7)} ${f(hip[1] + 4.4)}Z`);
    this.shirt.setAttribute('d', `M${f(sh[0] - 5.4)} ${f(sh[1] + 1)} Q${f(sh[0])} ${f(sh[1] - 1.8)} ${f(sh[0] + 5)} ${f(sh[1] + 1)} L${f(hip[0] + 6 + lean * 0.3)} ${f(hip[1] - 1)} L${f(hip[0] - 7 + lean * 0.3)} ${f(hip[1] - 1)}Z`);
    // 가방은 스프링으로 흔들림
    const pk = this.packS.step(-g1 * 3 - wind * 1.2 + (hop ? -2 : 0), dt);
    const px = sh[0] - 7 + pk * 0.3, py = sh[1] + 2;
    this.pack.setAttribute('d', `M${f(px)} ${f(py)} Q${f(px - 6)} ${f(py)} ${f(px - 6.6 + pk * 0.4)} ${f(py + 8)} L${f(px - 6 + pk * 0.5)} ${f(py + 15)} Q${f(px - 2)} ${f(py + 17)} ${f(px + 1)} ${f(py + 15)}Z`);
    this.packLine.setAttribute('d', `M${f(px - 5.4 + pk * 0.4)} ${f(py + 8)} L${f(px)} ${f(py + 8)}`);
    this.strap.setAttribute('d', `M${f(sh[0] - 3.4)} ${f(sh[1] + 0.4)} Q${f(sh[0] - 1)} ${f(sh[1] + 6)} ${f(sh[0] - 4)} ${f(sh[1] + 12)}`);
    // 머리·모자
    const hc: Vec = [41.6 + lean * 1.1, 58.6 + b + droop * 2];
    const rot = droop * 14;
    this.head.setAttribute('cx', f(hc[0])); this.head.setAttribute('cy', f(hc[1]));
    const tr = `rotate(${f(rot)} ${pt([hc[0], hc[1] + 6])})`;
    [this.head, this.hair, this.cap].forEach((n) => n.setAttribute('transform', tr));
    const [cx, cy] = hc, rx = 5.4, ry = 6.4;
    this.hair.setAttribute('d', `M${f(cx - rx - 0.2)} ${f(cy + 1.4)} Q${f(cx - rx - 1.2)} ${f(cy - 2)} ${f(cx - rx + 1)} ${f(cy - 3)} L${f(cx - 1)} ${f(cy - 2.4)} Q${f(cx - 3)} ${f(cy + 1)} ${f(cx - rx - 0.2)} ${f(cy + 1.4)}Z`);
    this.cap.setAttribute('d', `M${f(cx - rx - 0.4)} ${f(cy - 1.4)} Q${f(cx - rx)} ${f(cy - ry - 2.6)} ${f(cx + 0.6)} ${f(cy - ry - 1.6)} Q${f(cx + rx + 0.4)} ${f(cy - ry - 1)} ${f(cx + rx + 0.4)} ${f(cy - 2)} L${f(cx + rx + 6)} ${f(cy - 1.2)} Q${f(cx + rx + 4.4)} ${f(cy + 0.4)} ${f(cx + rx)} ${f(cy - 0.4)} L${f(cx - rx - 0.4)} ${f(cy - 0.6)}Z`);
    // 팔: 다리와 반대로 흔들림. 깡충 뛸 때는 두 팔을 위로.
    const legSwing = (p.feet[0].ankle[0] - 40) / (this.run.stride / 2);
    const up = hop > 0.5 || this.air ? 1 : 0;
    const aF = this.swing[0].step((-legSwing * 40 * g1 + 6) * (1 - up) + up * 150, dt) * Math.PI / 180;
    const aN = this.swing[1].step((legSwing * 40 * g1 - 4) * (1 - up) + up * 160, dt) * Math.PI / 180;
    const arm = (l: Limb, s: Vec, a: number) => {
      const e: Vec = [s[0] + 10 * Math.sin(a), s[1] + 10 * Math.cos(a)];
      const bend = g1 > 0.3 ? 0.9 : 0.15;
      l.draw([s, e, [e[0] + 9 * Math.sin(a + bend), e[1] + 9 * Math.cos(a + bend)]], [0.2, 0.5]);
    };
    arm(this.arms[0], [sh[0] - 1, sh[1] + 2], aF);
    arm(this.arms[1], [sh[0] + 1.4, sh[1] + 2.2], aN);
    return moved;
  }
}

const lerpV = (a: Vec, b: Vec, t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const ovalD = (cx: number, cy: number, rx: number, ry: number) => `M${f(cx - rx)} ${f(cy)} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
export { smooth };
