// 픽셀 그림: 글자 지도 → 한 번만 그려 둔 작은 캔버스. 그릴 때는 확대만 합니다.
export const PX = 4;

/** 오락실 화면 색 (밤하늘 남색 바탕 위 크레용 같은 원색) */
export const C = {
  sky0: '#0b1030', sky1: '#141a46', star: '#c9d3ff',
  ink: '#0b1030', white: '#f4f1e6', cream: '#ffe9b0',
  yellow: '#ffcf3a', orange: '#ff8a2a', red: '#ff4f5e', pink: '#ff8fc8',
  mint: '#4fe0b0', teal: '#22b3c8', blue: '#5b8cff', violet: '#a77bff', grey: '#8a90b8',
};

type Pal = Record<string, string>;

const SHIP = [
  '......w......',
  '.....wyw.....',
  '.....yyy.....',
  '....yybyy....',
  '....ybbby....',
  '..o.yyyyy.o..',
  '..o.yyyyy.o..',
  '.ooyyrrryyoo.',
  'ooyyyrrryyyoo',
  'o..yy...yy..o',
  '....f...f....',
];
const SHIP2 = SHIP.slice(0, 10).concat(['...f.....f...']);

// 적 세 종류 (각 두 장면: 날개/다리가 움직임)
const BUG = [
  ['..a.......a..', '...a.....a...', '...bbbbbbb...', '..bwkbbbwkb..', '.bbbbbbbbbbb.', 'bbcbbbbbbbcbb', 'b.bbcbbbcbb.b', 'b..b.....b..b', '...b.....b...'],
  ['..a.......a..', '...a.....a...', '...bbbbbbb...', '..bwkbbbwkb..', '.bbbbbbbbbbb.', 'bbcbbbbbbbcbb', '.bbbcbbbcbbb.', '.b..b...b..b.', 'b...b...b...b'],
];
const SQUID = [
  ['....bbbbb....', '..bbbbbbbbb..', '.bbwwbbbwwbb.', '.bbwkbbbwkbb.', 'bbbbbbbbbbbbb', 'bbbcbbbbbcbbb', '.bbbccccbbbb.', '.b.b.b.b.b.b.', 'b..b..b..b..b'],
  ['....bbbbb....', '..bbbbbbbbb..', '.bbwwbbbwwbb.', '.bbkwbbbkwbb.', 'bbbbbbbbbbbbb', 'bbbcbbbbbcbbb', '.bbbccccbbbb.', '..b.b.b.b.b..', '.b..b...b..b.'],
];
const SAUCER = [
  ['.....aaa.....', '....awwwa....', '...awkwkwa...', '.bbbbbbbbbbb.', 'bbcbbcbbcbbcb', '.bbbbbbbbbbb.', '...bb...bb...', '..b.......b..', '.............'],
  ['.....aaa.....', '....awwwa....', '...awwkwka...', '.bbbbbbbbbbb.', 'bcbbcbbcbbcbb', '.bbbbbbbbbbb.', '...bb...bb...', '...b.....b...', '.............'],
];
const DRONE = [['..cc..', '.cwwc.', 'cwkkwc', '.cccc.', 'c....c'], ['..cc..', '.cwwc.', 'cwkkwc', '.cccc.', '.c..c.']];
const HEART = ['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'];

function paint(map: string[], pal: Pal): HTMLCanvasElement {
  const w = Math.max(...map.map((r) => r.length)), h = map.length;
  const cv = document.createElement('canvas'); cv.width = w * PX; cv.height = h * PX;
  const g = cv.getContext('2d')!;
  map.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.' && pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x * PX, y * PX, PX, PX); } }));
  return cv;
}

export const KINDS: { maps: string[][]; pal: Pal }[] = [
  { maps: BUG, pal: { a: C.cream, b: C.red, c: C.orange, w: C.white, k: C.ink } },
  { maps: SQUID, pal: { b: C.violet, c: C.pink, w: C.white, k: C.ink } },
  { maps: SAUCER, pal: { a: C.mint, b: C.teal, c: C.yellow, w: C.white, k: C.ink } },
  { maps: BUG, pal: { a: C.cream, b: C.blue, c: C.mint, w: C.white, k: C.ink } },
];

export interface Sprites { ship: HTMLCanvasElement[]; enemy: HTMLCanvasElement[][]; flash: HTMLCanvasElement[]; drone: HTMLCanvasElement[]; heart: HTMLCanvasElement; heartOff: HTMLCanvasElement }
export function makeSprites(): Sprites {
  const shipPal = { w: C.white, y: C.cream, b: C.blue, o: C.orange, r: C.red, f: C.yellow };
  const white = (m: string[]) => paint(m, Object.fromEntries([...'abcwkr'].map((k) => [k, C.white])));
  return {
    ship: [paint(SHIP, shipPal), paint(SHIP2, shipPal)],
    enemy: KINDS.map((k) => k.maps.map((m) => paint(m, k.pal))),
    flash: [white(BUG[0]), white(SQUID[0]), white(SAUCER[0]), white(BUG[0])],
    drone: DRONE.map((m) => paint(m, { c: C.yellow, w: C.white, k: C.ink })),
    heart: paint(HEART, { r: C.red }),
    heartOff: paint(HEART, { r: '#3a4170' }),
  };
}
