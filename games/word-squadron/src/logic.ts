// 한 판(8라운드)을 시드로 고정해서 만듭니다. 화면과 상관없이 점검할 수 있게 순수 함수만 둡니다.
import { LESSONS, KO, WORD_SKIP, type Grade, type Word } from './data';

export type Kind = 'meaning' | 'listen' | 'sentence';
export interface Target { en: string; ko: string; lesson: number }
export interface Round {
  kind: Kind;
  /** 적 비행선에 적힌 글자 (화면 배치 순서) */
  labels: string[];
  /** 차례로 맞혀야 할 것. 문장 라운드는 문장 낱말 순서 그대로 */
  targets: Target[];
  /** 문장 라운드의 문장과 뜻 */
  sentence?: { en: string; ko: string };
}

export const ROUNDS = 8;
export const SHIPS = 6;
const PLAN: Kind[] = ['meaning', 'meaning', 'listen', 'sentence', 'meaning', 'listen', 'meaning', 'sentence'];

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function shuffle<T>(a: T[], r: () => number): T[] { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
export const tokens = (s: string) => s.split(/\s+/).filter(Boolean);

export interface PoolWord extends Word { lesson: number }

/** 고른 단원의 낱말. 6개가 안 되면 그 학년의 앞 단원 낱말로 채웁니다(복습). */
export function wordPool(grade: Grade, lessons: number[]): PoolWord[] {
  const seen = new Set<string>();
  const take = (ns: number[]) => {
    const out: PoolWord[] = [];
    for (const L of LESSONS[grade]) if (ns.includes(L.n)) for (const w of L.words) {
      const k = norm(w.en);
      if (WORD_SKIP.has(w.en) || w.en.length > 14 || seen.has(k)) continue;
      seen.add(k); out.push({ ...w, lesson: L.n });
    }
    return out;
  };
  const pool = take(lessons);
  if (pool.length < SHIPS + 2) {
    const max = Math.max(...lessons);
    const extra = LESSONS[grade].map((L) => L.n).filter((n) => !lessons.includes(n)).sort((a, b) => Math.abs(a - max) - Math.abs(b - max));
    for (const n of extra) { if (pool.length >= SHIPS + 4) break; pool.push(...take([n])); }
  }
  return pool;
}

function sentencePool(grade: Grade, lessons: number[]) {
  const out: { en: string; ko: string; lesson: number }[] = [];
  for (const L of LESSONS[grade]) if (lessons.includes(L.n)) for (const s of L.sentences) {
    const n = tokens(s).length;
    if (KO[s] && n >= 2 && n <= 5 && !out.some((o) => o.en === s)) out.push({ en: s, ko: KO[s], lesson: L.n });
  }
  return out;
}

export function buildGame(grade: Grade, lessons: number[], seed: number): Round[] {
  const r = rng(seed);
  const words = wordPool(grade, lessons);
  const sents = shuffle(sentencePool(grade, lessons), r);
  const allTokens = [...new Set(LESSONS[grade].flatMap((L) => L.sentences.flatMap(tokens)))];
  const used = new Map<string, number>();
  const rounds: Round[] = [];
  let si = 0;

  for (const kind0 of PLAN) {
    let kind = kind0;
    if (kind === 'sentence' && !sents.length) kind = 'meaning';

    if (kind === 'sentence') {
      const s = sents[si++ % sents.length];
      const tk = tokens(s.en);
      const mine = new Set(tk.map(norm));
      const decoys = shuffle(allTokens.filter((t) => !mine.has(norm(t))), r).slice(0, Math.max(1, Math.min(2, SHIPS - tk.length)));
      rounds.push({ kind, sentence: { en: s.en, ko: s.ko }, labels: shuffle([...tk, ...decoys], r), targets: tk.map((t) => ({ en: t, ko: s.ko, lesson: s.lesson })) });
      continue;
    }

    // 적게 나온 낱말부터, 한 라운드 안에서는 뜻이 겹치지 않게 6개
    const order = shuffle(words, r).sort((a, b) => (used.get(a.en) ?? 0) - (used.get(b.en) ?? 0));
    const pick: PoolWord[] = [];
    for (const w of order) {
      if (pick.length >= SHIPS) break;
      if (pick.some((p) => p.ko === w.ko || norm(p.en) === norm(w.en))) continue;
      pick.push(w);
    }
    const targets = pick.slice(0, 4);
    for (const t of targets) used.set(t.en, (used.get(t.en) ?? 0) + 1);
    rounds.push({ kind, labels: shuffle(pick.map((p) => p.en), r), targets: targets.map((t) => ({ en: t.en, ko: t.ko, lesson: t.lesson })) });
  }
  return rounds;
}

export interface Gate { labels: string[]; answer: number; en: string; ko: string; listen: boolean }
/** 끝없는 비행의 문 하나: 정답 1 + 뜻이 다른 오답 2, 최근에 나온 정답은 피합니다. */
export function makeGate(pool: PoolWord[], r: () => number, recent: string[], listen: boolean): Gate {
  const fresh = pool.filter((w) => !recent.includes(w.en));
  const t = (fresh.length ? fresh : pool)[Math.floor(r() * (fresh.length || pool.length))];
  const others = shuffle(pool.filter((w) => w.ko !== t.ko && norm(w.en) !== norm(t.en)), r);
  const picks = [t];
  for (const w of others) { if (picks.length >= 3) break; if (!picks.some((p) => p.ko === w.ko || norm(p.en) === norm(w.en))) picks.push(w); }
  const labels = shuffle(picks.map((p) => p.en), r);
  return { labels, answer: labels.indexOf(t.en), en: t.en, ko: t.ko, listen };
}

/** 모든 학년·단원(하나씩, 전부) 조합을 여러 시드로 만들어 보고 문제를 모읍니다. */
export function selfTest(): string[] {
  const bad: string[] = [];
  for (const g of [3, 4] as Grade[]) {
    const all = LESSONS[g].map((L) => L.n);
    const combos = [...all.map((n) => [n]), all, all.slice(0, 3)];
    for (const ls of combos) for (const seed of [1, 7, 42]) {
      const tag = `G${g} [${ls.length > 3 ? 'all' : ls.join(',')}] s${seed}`;
      const game = buildGame(g, ls, seed);
      if (game.length !== ROUNDS) bad.push(`${tag}: ${game.length} rounds`);
      game.forEach((R, i) => {
        const t = `${tag} R${i + 1}`;
        if (R.labels.length < 3 || R.labels.length > SHIPS) bad.push(`${t}: ${R.labels.length} ships`);
        if (R.targets.length < 2) bad.push(`${t}: only ${R.targets.length} targets`);
        for (const x of R.targets) if (!R.labels.includes(x.en)) bad.push(`${t}: target ${x.en} not on a ship`);
        if (R.kind === 'sentence') {
          if (R.targets.map((x) => x.en).join(' ') !== R.sentence!.en) bad.push(`${t}: sentence order`);
          const own = new Set(R.targets.map((x) => norm(x.en)));
          if (R.labels.filter((l) => !own.has(norm(l))).length < 1) bad.push(`${t}: no decoy`);
        } else {
          if (new Set(R.labels.map(norm)).size !== R.labels.length) bad.push(`${t}: duplicate word`);
          const kos = R.labels.map((l) => [...LESSONS[g].flatMap((L) => L.words)].find((w) => w.en === l)?.ko);
          if (new Set(kos).size !== kos.length) bad.push(`${t}: duplicate meaning`);
          if (!R.targets.every((x) => x.ko)) bad.push(`${t}: missing meaning`);
        }
      });
    }
  }
  // 끝없는 비행: 문마다 보기 3개, 정답 하나, 뜻이 겹치지 않음
  for (const g of [3, 4] as Grade[]) for (const L of LESSONS[g]) {
    const pool = wordPool(g, [L.n]), r = rng(L.n);
    for (let i = 0; i < 40; i++) {
      const gate = makeGate(pool, r, [], false);
      const kos = gate.labels.map((l) => pool.find((w) => w.en === l)!.ko);
      if (gate.labels.length !== 3 || gate.answer < 0 || new Set(kos).size !== 3) { bad.push(`fly G${g} L${L.n}: bad gate ${gate.labels.join('/')}`); break; }
    }
  }
  return bad;
}
