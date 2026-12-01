// 잉크 골목 산책 — OpenGame 규칙 모델 (openmotion_game_simulate 용).
// 실제 화면은 index.html 한 파일이 돌리고, 이 파일은 같은 규칙을 결정적으로 흉내 냅니다:
// 만남 N번, 보기 3개 중 정답 1개, 첫 시도 정답 = 밝은 등불(2), 다시 맞히면 작은 등불(1), 틀려도 막히지 않음.
export const meta = { minPlayers: 1, maxPlayers: 1, tickRate: 30, serverTick: true };
export const config = { stops: 10, options: 3, walkTicks: 120, celebrateTicks: 75 };

function rand(state) {
  let t = (state.seed = (state.seed + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function newStop(state) { return { answer: Math.floor(rand(state) * config.options), tried: [] }; }

export function setup(ctx, players) {
  const id = players[0] ?? 'player-1';
  const state = { selfId: id, players: { [id]: { id, x: 0, z: 0, connected: true } }, phase: 'playing', result: null,
    tick: ctx.tick, seed: 2468, cur: 0, mode: 'walk', wait: config.walkTicks, stop: null, lanterns: [] };
  return state;
}

export function validateAction(state, playerId, action) {
  if (!action || typeof action !== 'object' || !state.players[playerId]) return false;
  if (action.type === 'restart') return !!state.result;
  if (state.result || state.mode !== 'ask') return false;
  return action.type === 'choose' && Number.isInteger(action.index) && action.index >= 0 && action.index < config.options && !state.stop.tried.includes(action.index);
}

export function applyAction(state, playerId, action, ctx) {
  if (playerId === null && action.type === 'membership') return state;
  if (playerId !== null) {
    if (!validateAction(state, playerId, action)) return state;
    if (action.type === 'restart') return setup(ctx, [playerId]);
    const s = state.stop;
    if (action.index === s.answer) { state.lanterns.push(s.tried.length ? 1 : 2); state.mode = 'answered'; state.wait = config.celebrateTicks; }
    else s.tried.push(action.index);
    return state;
  }
  if (action.type !== 'tick' || state.result) return state;
  state.tick = ctx.tick;
  const p = state.players[state.selfId];
  if (state.mode === 'walk') {
    p.x += 1; // 걷는 동안 앞으로 나아감
    if (--state.wait <= 0) { state.mode = 'ask'; state.stop = newStop(state); }
  } else if (state.mode === 'answered' && --state.wait <= 0) {
    state.cur++;
    if (state.cur >= config.stops) { state.result = 'win'; state.phase = 'win'; }
    else { state.mode = 'walk'; state.wait = config.walkTicks; state.stop = null; }
  }
  return state;
}

export function isGameOver(state) { return { over: !!state.result, winners: state.result === 'win' ? [state.selfId] : [] }; }
export function viewFor(state) { return { ...state, stop: state.stop && { tried: state.stop.tried }, rules: config, tickRate: meta.tickRate }; }

/** 잘하는 학생: 늘 정답을 고름 */
export function pilot(state) { return state.mode === 'ask' ? { type: 'choose', index: state.stop.answer } : null; }
export function summarize(state) { return { cur: state.cur, mode: state.mode, lanterns: state.lanterns.join(''), result: state.result }; }
