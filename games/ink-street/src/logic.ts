// 산책(만남 목록) 만들기 — 화면과 떨어진 순수 규칙이라 시드가 같으면 늘 같은 산책이 나옵니다.
import { LESSONS, KO, PAIRS, SIGN_SKIP, type Grade, type Word } from './data.ts';

export type Kind = 'talk' | 'meaning' | 'sign';
export interface Stop {
  kind: Kind;
  lesson: number;
  /** 이웃이 하는 영어 말 (sign 은 간판 낱말의 영어) */
  say: string;
  /** say 의 한국어 뜻 (힌트·복습용) */
  sayKo: string;
  options: string[];
  answer: number;
  word?: Word;
}

export const STOPS = 10;
export const MIX = { talk: 5, meaning: 2 }; // 나머지는 간판

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const shuffle = <T>(arr: T[], r: () => number): T[] => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

function withAnswer(correct: string, wrong: string[], r: () => number): { options: string[]; answer: number } {
  const options = shuffle([correct, ...wrong.slice(0, 2)], r);
  return { options, answer: options.indexOf(correct) };
}

/** 정답과 뜻이 같은 문장(“아니, 그렇지 않아.” 같은)은 오답으로 쓰지 않습니다. */
function meaningDistractors(grade: Grade, sentence: string, prefer: Set<number>, r: () => number): string[] {
  const ko = KO[sentence];
  const seen = new Set([ko]);
  const near: string[] = [], far: string[] = [];
  for (const L of LESSONS[grade]) for (const s of L.sentences) {
    const k = KO[s];
    if (!k || seen.has(k)) continue;
    seen.add(k);
    (prefer.has(L.n) ? near : far).push(k);
  }
  return [...shuffle(near, r), ...shuffle(far, r)].slice(0, 2);
}

function wordDistractors(grade: Grade, w: Word, prefer: Set<number>, r: () => number): string[] {
  const near: string[] = [], far: string[] = [];
  const seen = new Set([w.en.toLowerCase()]);
  for (const L of LESSONS[grade]) for (const x of L.words) {
    const k = x.en.toLowerCase();
    if (seen.has(k) || x.ko === w.ko || SIGN_SKIP.has(x.en)) continue;
    seen.add(k);
    (prefer.has(L.n) ? near : far).push(x.en);
  }
  // 같은 단원 낱말을 먼저 섞어 쓰되, 너무 쉬운 판이 되지 않게 하나는 다른 단원에서 올 수 있게 합니다.
  const a = shuffle(near, r), b = shuffle(far, r);
  return (a.length >= 2 ? [a[0], r() < 0.5 && b.length ? b[0] : a[1]] : [...a, ...b]).slice(0, 2);
}

export function buildStroll(grade: Grade, lessons: number[], seed: number, count = STOPS): Stop[] {
  const r = rng(seed);
  const pick = new Set(lessons);
  const units = LESSONS[grade].filter((L) => pick.has(L.n));

  const talks: Stop[] = shuffle(PAIRS.filter((p) => p.g === grade && pick.has(p.n)), r).map((p) => {
    const correct = p.a[Math.floor(r() * p.a.length)];
    return { kind: 'talk', lesson: p.n, say: p.q, sayKo: KO[p.q] ?? '', ...withAnswer(correct, [...p.wrong], r) };
  });
  const talked = new Set(talks.map((t) => t.say));
  const meanings: Stop[] = shuffle(units.flatMap((L) => L.sentences.filter((s) => KO[s] && !talked.has(s)).map((s) => ({ s, n: L.n }))), r)
    .map(({ s, n }) => ({ kind: 'meaning', lesson: n, say: s, sayKo: KO[s], ...withAnswer(KO[s], meaningDistractors(grade, s, pick, r), r) }));
  const signs: Stop[] = shuffle(units.flatMap((L) => L.words.filter((w) => !SIGN_SKIP.has(w.en)).map((w) => ({ w, n: L.n }))), r)
    .map(({ w, n }) => ({ kind: 'sign', lesson: n, say: w.en, sayKo: w.ko, word: w, ...withAnswer(w.en, wordDistractors(grade, w, pick, r), r) }));

  // 대화를 먼저 채우고, 모자라면 뜻 → 간판 순으로 채웁니다.
  const take: Stop[] = [];
  const t = talks.slice(0, MIX.talk);
  const m = meanings.slice(0, MIX.meaning + (MIX.talk - t.length));
  take.push(...t, ...m);
  take.push(...signs.slice(0, count - take.length));
  if (take.length < count) take.push(...meanings.slice(m.length, m.length + count - take.length));
  if (take.length < count) take.push(...talks.slice(t.length, t.length + count - take.length));
  // 단원 하나만 고르면 모자랄 수 있어서, 대화에 쓴 문장의 뜻 묻기와 간판에서 뺐던 낱말(한 글자 제외)도 씁니다.
  if (take.length < count) {
    const more: Stop[] = shuffle(units.flatMap((L) => L.sentences.filter((s) => KO[s] && talked.has(s)).map((s) => ({ s, n: L.n }))), r)
      .map(({ s, n }) => ({ kind: 'meaning', lesson: n, say: s, sayKo: KO[s], ...withAnswer(KO[s], meaningDistractors(grade, s, pick, r), r) }));
    const words: Stop[] = shuffle(units.flatMap((L) => L.words.filter((w) => SIGN_SKIP.has(w.en) && w.en.length > 1).map((w) => ({ w, n: L.n }))), r)
      .map(({ w, n }) => ({ kind: 'sign', lesson: n, say: w.en, sayKo: w.ko, word: w, ...withAnswer(w.en, wordDistractors(grade, w, pick, r), r) }));
    take.push(...[...more, ...words].slice(0, count - take.length));
  }

  // 같은 종류가 세 번 이어지지 않게 섞습니다.
  let order = shuffle(take, r);
  for (let tries = 0; tries < 40 && hasRun(order); tries++) order = shuffle(take, r);
  return order;
}
const hasRun = (s: Stop[]) => s.some((x, i) => i >= 2 && s[i - 1].kind === x.kind && s[i - 2].kind === x.kind);

/** 모든 학년·단원 조합에서 규칙이 지켜지는지 확인합니다. 문제가 없으면 빈 배열. */
export function selfTest(): string[] {
  const bad: string[] = [];
  for (const g of [3, 4] as Grade[]) {
    for (const L of LESSONS[g]) for (const s of L.sentences) if (!KO[s]) bad.push(`G${g} L${L.n} 뜻 없음: ${s}`);
    for (const p of PAIRS.filter((x) => x.g === g)) {
      for (const w of p.wrong) if (p.a.includes(w)) bad.push(`오답이 정답과 같음: ${p.q}`);
      if (!LESSONS[g].some((L) => L.n === p.n)) bad.push(`없는 단원: G${g} L${p.n}`);
    }
    const all = LESSONS[g].map((L) => L.n);
    const combos = [all, ...all.map((n) => [n]), all.slice(0, 3)];
    for (const c of combos) for (let seed = 1; seed <= 25; seed++) {
      const s = buildStroll(g, c, seed);
      const tag = `G${g} [${c.join(',')}] #${seed}`;
      if (s.length < 6) bad.push(`${tag}: 만남이 ${s.length}개뿐`);
      for (const x of s) {
        if (x.options.length !== 3) bad.push(`${tag}: 보기 ${x.options.length}개 (${x.say})`);
        if (new Set(x.options).size !== x.options.length) bad.push(`${tag}: 보기 중복 (${x.say})`);
        if (x.answer < 0) bad.push(`${tag}: 정답 없음 (${x.say})`);
        if (x.kind === 'meaning' && x.options.filter((o) => o === x.sayKo).length !== 1) bad.push(`${tag}: 뜻 정답 이상 (${x.say})`);
      }
    }
  }
  return bad;
}
