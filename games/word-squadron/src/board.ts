// 학년 순위판: 컬처클럽 Firebase(Firestore)에 REST로 직접 붙습니다(SDK 없이 가볍게).
// 반 코드 · 로그인 없이 이름(별명)만. 문서 하나 = 한 주 · 한 놀이 방법 · 한 학년 · 한 이름의 최고 점수.
// 규칙은 firebase/firestore.rules 의 wordSquadronScores, 정렬 색인은 firebase/firestore.indexes.json.
import cfg from '../../../cloud/firebase.client.json';

const BASE = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents`;
const COL = 'wordSquadronScores';
const DOC = `projects/${cfg.projectId}/databases/(default)/documents/${COL}`;

export interface Row { name: string; score: number }
/** 순위판은 놀이 방법마다 따로: 8라운드 작전(rounds) · 끝없는 비행(fly) */
export type GameMode = 'rounds' | 'fly';

/** 이름: 앞뒤 공백 없이 10자까지, / < > 는 뺍니다 */
export const cleanName = (s: string) => [...s.replace(/[/<>]/g, '').replace(/\s+/g, ' ').trim()].slice(0, 10).join('').trim();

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

const q = (path: string) => `${BASE}${path}?key=${cfg.apiKey}`;
const boardOf = (mode: GameMode, grade: number, week = weekKey()) => `${week}_${mode}_g${grade}`;

async function post(path: string, body: unknown) {
  const r = await fetch(q(path), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${r.status}`);
  return r.json();
}
type Fields = Record<string, { stringValue?: string; integerValue?: string }>;
const rowsOf = (res: { document?: { fields: Fields } }[]) => res.filter((x) => x.document).map((x) => ({
  name: x.document!.fields.name?.stringValue ?? '', score: Number(x.document!.fields.score?.integerValue ?? 0),
})).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'ko'));

/** 이번 주 우리 학년 TOP 10 (점수 높은 순) */
export async function loadBoard(mode: GameMode, grade: number): Promise<Row[]> {
  const where = { fieldFilter: { field: { fieldPath: 'board' }, op: 'EQUAL', value: { stringValue: boardOf(mode, grade) } } };
  try {
    return rowsOf(await post(':runQuery', { structuredQuery: { from: [{ collectionId: COL }], where, orderBy: [{ field: { fieldPath: 'score' }, direction: 'DESCENDING' }], limit: 10 } }));
  } catch {
    // 정렬 색인을 아직 못 만들었을 때: 최대 50개를 받아 여기서 정렬
    return rowsOf(await post(':runQuery', { structuredQuery: { from: [{ collectionId: COL }], where, limit: 50 } })).slice(0, 10);
  }
}

export type Submit = 'new' | 'better' | 'kept';
/** 점수를 올립니다. 같은 이름의 이번 주 기록보다 높을 때만 바뀝니다. */
export async function submitScore(name: string, grade: number, mode: GameMode, score: number): Promise<{ result: Submit; best: number }> {
  const week = weekKey(), board = boardOf(mode, grade, week), id = `${board}_${name}`;
  const got = await fetch(q(`/${COL}/${encodeURIComponent(id)}`));
  let pre: Record<string, unknown> = { exists: false }, best = -1;
  if (got.ok) {
    const d = await got.json() as { updateTime: string; fields: Fields };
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
          board: { stringValue: board }, week: { stringValue: week }, mode: { stringValue: mode },
          grade: { integerValue: String(grade) }, name: { stringValue: name }, score: { integerValue: String(s) },
        },
      },
      updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }],
      currentDocument: pre,
    }],
  });
  return { result: best < 0 ? 'new' : 'better', best: s };
}
