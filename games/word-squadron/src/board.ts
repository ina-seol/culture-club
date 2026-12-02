// 반 순위판: 컬처클럽 Firebase(Firestore)에 REST로 직접 붙습니다(SDK 없이 가볍게).
// 로그인 없음. 문서 하나 = 한 반 · 한 주 · 한 이름의 최고 점수. 규칙은 firebase/firestore.rules 의 wordSquadronScores.
import cfg from '../../../cloud/firebase.client.json';

const BASE = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents`;
const COL = 'wordSquadronScores';
const DOC = `projects/${cfg.projectId}/databases/(default)/documents/${COL}`;

export interface Row { name: string; score: number; grade: number }
/** 순위판은 놀이 방법마다 따로: 8라운드 작전(rounds) · 끝없는 비행(fly) */
export type GameMode = 'rounds' | 'fly';

/** 반 코드: 숫자 · 영문 · 한글 · 하이픈, 12자까지 (예: 3-2, 4반) */
export const cleanRoom = (s: string) => s.trim().replace(/\s+/g, '').replace(/[^0-9A-Za-z가-힣-]/g, '').slice(0, 12);
/** 이름: 앞뒤 공백 없이 10자까지, / < > 는 뺍니다 */
export const cleanName = (s: string) => [...s.replace(/[/<>]/g, '').trim()].slice(0, 10).join('').trim();

/** 한국 시간 기준 ISO 주 (월요일 시작), 예: 2026-W49 */
export function weekKey(d = new Date()) {
  const k = new Date(d.getTime() + 9 * 3600e3);
  const t = new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear();
  const w = Math.ceil(((t.getTime() - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7);
  return `${y}-W${String(w).padStart(2, '0')}`;
}

const q = (path: string) => `${BASE}${path}${path.includes('?') ? '&' : '?'}key=${cfg.apiKey}`;
const idOf = (room: string, week: string, mode: GameMode, name: string) => `${room}_${week}_${mode}_${name}`;

async function post(path: string, body: unknown) {
  const r = await fetch(q(path), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${r.status}`);
  return r.json();
}

/** 이번 주 우리 반 기록 (점수 높은 순) */
export async function loadBoard(room: string, mode: GameMode, week = weekKey()): Promise<Row[]> {
  const res = await post(':runQuery', {
    structuredQuery: {
      from: [{ collectionId: COL }],
      where: { fieldFilter: { field: { fieldPath: 'board' }, op: 'EQUAL', value: { stringValue: `${room}_${week}_${mode}` } } },
      limit: 200,
    },
  }) as { document?: { fields: Record<string, { stringValue?: string; integerValue?: string }> } }[];
  return res.filter((x) => x.document).map((x) => {
    const f = x.document!.fields;
    return { name: f.name?.stringValue ?? '', score: Number(f.score?.integerValue ?? 0), grade: Number(f.grade?.integerValue ?? 0) };
  }).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'ko'));
}

export type Submit = 'new' | 'better' | 'kept';
/** 점수를 올립니다. 이번 주 내 기록보다 높을 때만 바뀝니다. */
export async function submitScore(room: string, name: string, grade: number, mode: GameMode, score: number): Promise<{ result: Submit; best: number }> {
  const week = weekKey(), id = idOf(room, week, mode, name);
  const got = await fetch(q(`/${COL}/${encodeURIComponent(id)}`));
  let pre: Record<string, unknown> = { exists: false }, best = -1;
  if (got.ok) {
    const d = await got.json() as { updateTime: string; fields: { score?: { integerValue?: string } } };
    best = Number(d.fields.score?.integerValue ?? 0);
    if (score <= best) return { result: 'kept', best };
    pre = { updateTime: d.updateTime };
  } else if (got.status !== 404) throw new Error(`${got.status}`);
  const s = Math.max(0, Math.min(99999, Math.round(score)));
  await post(':commit', {
    writes: [{
      update: {
        name: `${DOC}/${id}`,
        fields: {
          board: { stringValue: `${room}_${week}_${mode}` }, room: { stringValue: room }, week: { stringValue: week }, mode: { stringValue: mode },
          name: { stringValue: name }, grade: { integerValue: String(grade) }, score: { integerValue: String(s) },
        },
      },
      updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }],
      currentDocument: pre,
    }],
  });
  return { result: best < 0 ? 'new' : 'better', best: s };
}
