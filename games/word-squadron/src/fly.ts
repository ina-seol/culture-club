// 끝없는 비행: 누르면 비행기가 날아오르고, 놓으면 떨어집니다.
// 오른쪽에서 문이 세 개 뚫린 벽이 다가오고, 위 칸의 뜻(또는 소리)에 맞는 문으로 지나가면 점수.
// 지날수록 빨라집니다. 하트가 다 떨어지면 끝.
import { makeGate, rng, type Gate, type PoolWord } from './logic';

export const FIELD = { top: 166, bottom: 724 };
export const PLANE_X = 118;
const WALL_W = 46, GAP_H = 118, SPACING = 340;

export interface Wall { x: number; gate: Gate; gaps: { y0: number; y1: number }[]; done: boolean; flash: number; hit: number }
export interface FlyEvents {
  right(w: Wall): void; wrong(w: Wall, picked: number): void; crash(w: Wall): void; floor(): void; next(w: Wall | undefined): void;
}

export class Fly {
  y = (FIELD.top + FIELD.bottom) / 2; vy = 0; tilt = 0;
  walls: Wall[] = []; passed = 0; speed = 0; started = false;
  private r: () => number; private recent: string[] = []; private made = 0;
  constructor(private pool: PoolWord[], seed: number, private grade: number, private ev: FlyEvents) { this.r = rng(seed); this.speed = this.base; }
  get base() { return this.grade === 3 ? 125 : 150; }
  get cap() { return this.grade === 3 ? 270 : 330; }
  /** 지금 지나가야 할 벽 (아직 판정하지 않은 가장 가까운 것) */
  get current() { return this.walls.find((w) => !w.done); }

  flap() { this.started = true; this.vy = -430; }

  private spawn(x: number) {
    const listen = this.made > 0 && this.made % 4 === 3; // 네 번째 문마다 듣기
    const gate = makeGate(this.pool, this.r, this.recent, listen);
    this.recent = [gate.en, ...this.recent].slice(0, Math.min(8, Math.floor(this.pool.length / 2)));
    const slot = (FIELD.bottom - FIELD.top) / 3;
    const gaps = [0, 1, 2].map((i) => {
      const c = FIELD.top + slot * (i + 0.5) + (this.r() - 0.5) * 34;
      return { y0: c - GAP_H / 2, y1: c + GAP_H / 2 };
    });
    this.walls.push({ x, gate, gaps, done: false, flash: 0, hit: -1 });
    this.made++;
  }

  update(dt: number, running: boolean) {
    if (!this.walls.length) this.spawn(560);
    if (!this.started) { // 시작 전: 제자리에서 둥실
      this.y = (FIELD.top + FIELD.bottom) / 2 + Math.sin(performance.now() / 300) * 8;
      return;
    }
    this.vy = Math.min(640, this.vy + 1500 * dt);
    this.y += this.vy * dt;
    this.tilt += (Math.max(-0.5, Math.min(0.7, this.vy / 700)) - this.tilt) * Math.min(1, dt * 10);
    if (this.y < FIELD.top + 12) { this.y = FIELD.top + 12; this.vy = Math.max(0, this.vy); }
    if (this.y > FIELD.bottom - 14) { this.y = FIELD.bottom - 14; this.vy = -460; if (running) this.ev.floor(); }
    if (!running) return;
    for (const w of this.walls) { w.x -= this.speed * dt; w.flash = Math.max(0, w.flash - dt); }
    const last = this.walls[this.walls.length - 1];
    if (last.x < 540 + WALL_W - SPACING) this.spawn(last.x + SPACING);
    this.walls = this.walls.filter((w) => w.x > -WALL_W - 10);
    // 비행기가 벽 가운데를 지나는 순간에 판정
    const w = this.current;
    if (w && w.x + WALL_W / 2 <= PLANE_X) {
      w.done = true;
      const i = w.gaps.findIndex((g) => this.y > g.y0 + 4 && this.y < g.y1 - 4);
      w.hit = i;
      if (i === w.gate.answer) { this.passed++; this.speed = Math.min(this.cap, this.base + this.passed * 7); this.ev.right(w); }
      else if (i >= 0) { w.flash = 0.6; this.ev.wrong(w, i); }
      else { w.flash = 0.6; this.ev.crash(w); }
      this.ev.next(this.current);
    }
  }

  /** 시험용 자동 조종: 정답 문 가운데를 노립니다 */
  autopilot() {
    const w = this.current; if (!w) return;
    const g = w.gaps[w.gate.answer], aim = (g.y0 + g.y1) / 2 + 12;
    if (!this.started || (this.y > aim && this.vy > -60)) this.flap();
  }
}
export { WALL_W };
