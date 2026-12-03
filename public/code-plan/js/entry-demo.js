/* ESCAPE FROM SECTOR X — 완성 게임 참고 데모(HTML Canvas) + 의사 블록 레시피 + 에셋
   이 데모는 엔트리 프로젝트가 아니며 학생의 엔트리 작업을 대신하지 않음.
   좌표는 엔트리 무대와 같이 중심 (0,0), 가로 480, 세로 270, 위쪽이 +y. */
(function () {
  'use strict';
  var T = (globalThis.TCP = globalThis.TCP || {});

  var CFG = {
    start: { x: -205, y: -105 }, playerSize: 20, step: 4, tickMs: 20,
    range: { x: [-225, 225], y: [-120, 120] },
    exit: { x: 205, y: 105, w: 32, h: 32 },
    pieces: [{ name: 'Piece1', x: -200, y: 95 }, { name: 'Piece2', x: 0, y: 0 }, { name: 'Piece3', x: 195, y: -95 }], pieceSize: 16,
    walls: [{ name: 'Wall1', x: -105, y: 45, w: 24, h: 150 }, { name: 'Wall2', x: 40, y: -55, w: 140, h: 24 }, { name: 'Wall3', x: 125, y: 65, w: 24, h: 85 }],
    enemy: { y: -25, x1: 80, x2: 180, speed: 2, size: 20 },
    hp: 3, time: 60
  };
  T.ENTRY_CFG = CFG;

  function overlap(a, b) {
    return Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h;
  }
  /* ---------- 게임 엔진(엔트리 의사코드와 같은 순서로 동작) ---------- */
  function Game(opts) { this.advanced = !!(opts && opts.advanced); this.reset(); }
  Game.prototype.reset = function () {
    this.count = 0; this.state = 0; this.hp = CFG.hp; this.time = CFG.time; this.events = [];
    this.player = { x: CFG.start.x, y: CFG.start.y, w: CFG.playerSize, h: CFG.playerSize };
    this.pieces = CFG.pieces.map(function (p) { return { name: p.name, x: p.x, y: p.y, w: CFG.pieceSize, h: CFG.pieceSize, got: 0, visible: true }; });
    this.exitOpen = false;
    this.enemy = { x: CFG.enemy.x1, y: CFG.enemy.y, w: CFG.enemy.size, h: CFG.enemy.size, dir: 1 };
    this.invuln = 0; this.timeAcc = 0;
  };
  Game.prototype.hitWall = function () {
    var p = this.player;
    return CFG.walls.some(function (w) { return overlap(p, w); });
  };
  Game.prototype.tick = function (inp) {
    inp = inp || {};
    if (this.state !== 0) return;
    var p = this.player, s = CFG.step, R = CFG.range;
    var prevX = p.x;
    if (inp.right) p.x += s;
    if (inp.left) p.x -= s;
    if (this.hitWall() || p.x < R.x[0] || p.x > R.x[1]) p.x = prevX;
    var prevY = p.y;
    if (inp.up) p.y += s;
    if (inp.down) p.y -= s;
    if (this.hitWall() || p.y < R.y[0] || p.y > R.y[1]) p.y = prevY;
    var self = this;
    this.pieces.forEach(function (pc) {
      if (self.state === 0 && pc.got === 0 && overlap(p, pc)) { pc.got = 1; self.count += 1; pc.visible = false; }
    });
    var ex = { x: CFG.exit.x, y: CFG.exit.y, w: CFG.exit.w, h: CFG.exit.h };
    if (this.count >= 3) this.exitOpen = true;
    if (this.state === 0 && this.count >= 3 && overlap(p, ex)) { this.state = 1; this.events.push('CLEAR'); }
    if (!this.advanced || this.state !== 0) return;
    var en = this.enemy;
    en.x += CFG.enemy.speed * en.dir;
    if (en.x >= CFG.enemy.x2) en.dir = -1;
    if (en.x <= CFG.enemy.x1) en.dir = 1;
    if (this.invuln > 0) this.invuln -= CFG.tickMs;
    if (this.state === 0 && this.invuln <= 0 && overlap(p, en)) {
      this.hp -= 1;
      if (this.hp <= 0) { this.hp = 0; this.state = 2; this.events.push('FAIL'); return; }
      p.x = CFG.start.x; p.y = CFG.start.y; this.invuln = 1000;
    }
    this.timeAcc += CFG.tickMs;
    if (this.timeAcc >= 1000) {
      this.timeAcc -= 1000;
      if (this.state === 0) {
        this.time -= 1;
        if (this.time <= 0) { this.time = 0; this.state = 2; this.events.push('FAIL'); }
      }
    }
  };
  T.EntryGame = Game;

  /* ---------- 자동 테스트(데모 게임 기준) ---------- */
  function ticks(g, n, inp) { for (var i = 0; i < n; i++) g.tick(inp); }
  function collect(g, idx) { var pc = CFG.pieces[idx]; g.player.x = pc.x; g.player.y = pc.y; g.tick({}); }
  T.entryTests = function () {
    var out = [];
    function t(name, expect, fn) { var r; try { r = fn(); } catch (e) { r = { ok: false, actual: '오류: ' + e.message }; } out.push({ name: name, expect: expect, actual: r.actual, ok: r.ok }); }
    t('1. 재시작 초기화', '피스수 0, 상태 0, 출발 위치, 피스 3개 보임', function () {
      var g = new Game(); collect(g, 1); ticks(g, 5, { right: true }); g.reset();
      var ok = g.count === 0 && g.state === 0 && g.player.x === -205 && g.player.y === -105 && g.pieces.every(function (p) { return p.visible && !p.got; });
      return { ok: ok, actual: '피스수 ' + g.count + ', 상태 ' + g.state + ', 위치 (' + g.player.x + ',' + g.player.y + ')' };
    });
    t('2. 4방향 이동', '→ x+4, ← x−4, ↑ y+4, ↓ y−4', function () {
      var g = new Game(), r = [];
      g.tick({ right: true }); r.push(g.player.x === -201);
      g.tick({ left: true }); r.push(g.player.x === -205);
      g.tick({ up: true }); r.push(g.player.y === -101);
      g.tick({ down: true }); r.push(g.player.y === -105);
      return { ok: r.every(Boolean), actual: r.map(function (v) { return v ? '정상' : '틀림'; }).join(' / ') };
    });
    t('3. 벽·모서리·가장자리 충돌', '벽과 겹치지 않음, 범위 밖으로 나가지 않음', function () {
      var g = new Game(); g.player.x = -140; g.player.y = 45;
      ticks(g, 30, { right: true }); var a = !g.hitWall() && g.player.x < -105;
      g.player.x = -140; g.player.y = -50; ticks(g, 30, { right: true, up: true }); var b = !g.hitWall();
      g.reset(); ticks(g, 40, { left: true, down: true }); var c = g.player.x >= -225 && g.player.y >= -120;
      return { ok: a && b && c, actual: '벽1 앞 x=' + (a ? '멈춤' : '통과') + ', 모서리 ' + (b ? '안 겹침' : '겹침') + ', 가장자리 ' + (c ? '멈춤' : '벗어남') };
    });
    t('4. 피스에 2초 닿아 있어도 1점', '피스수 1', function () {
      var g = new Game(); g.player.x = 0; g.player.y = 0; ticks(g, 100, {});
      return { ok: g.count === 1, actual: '피스수 ' + g.count };
    });
    t('5. 2개 모으고 출구 도착', '성공하지 않음(상태 0)', function () {
      var g = new Game(); collect(g, 0); collect(g, 1); g.player.x = 205; g.player.y = 105; ticks(g, 10, {});
      return { ok: g.state === 0 && g.events.indexOf('CLEAR') < 0, actual: '피스수 ' + g.count + ', 상태 ' + g.state };
    });
    t('6. 3개 모으고 출구 도착', '상태 1, CLEAR 한 번', function () {
      var g = new Game(); collect(g, 0); collect(g, 1); collect(g, 2); g.player.x = 205; g.player.y = 105; ticks(g, 10, {});
      var n = g.events.filter(function (e) { return e === 'CLEAR'; }).length;
      return { ok: g.state === 1 && n === 1, actual: '상태 ' + g.state + ', CLEAR ' + n + '번' };
    });
    t('7. 성공 후 점수·이동 정지', '위치와 피스수 그대로', function () {
      var g = new Game(); collect(g, 0); collect(g, 1); collect(g, 2); g.player.x = 205; g.player.y = 105; g.tick({});
      var x = g.player.x, c = g.count; ticks(g, 20, { left: true });
      return { ok: g.player.x === x && g.count === c, actual: 'x ' + x + '→' + g.player.x + ', 피스수 ' + c + '→' + g.count };
    });
    t('심화 8. HP 0이면 실패', '상태 2, FAIL 한 번', function () {
      var g = new Game({ advanced: true });
      for (var i = 0; i < 3; i++) { g.player.x = g.enemy.x; g.player.y = g.enemy.y; g.tick({}); ticks(g, 55, {}); }
      var n = g.events.filter(function (e) { return e === 'FAIL'; }).length;
      return { ok: g.state === 2 && g.hp === 0 && n === 1, actual: 'HP ' + g.hp + ', 상태 ' + g.state + ', FAIL ' + n + '번' };
    });
    t('심화 9. 시간 0이면 실패', '60초 뒤 상태 2', function () {
      var g = new Game({ advanced: true }); g.player.x = -205; g.player.y = 95; ticks(g, 3010, {});
      return { ok: g.state === 2 && g.time === 0, actual: '시간 ' + g.time + ', 상태 ' + g.state };
    });
    t('심화 10. 실패 뒤 재시작 정상', 'HP 3, 시간 60, 상태 0', function () {
      var g = new Game({ advanced: true }); g.state = 2; g.hp = 0; g.reset();
      return { ok: g.hp === 3 && g.time === 60 && g.state === 0, actual: 'HP ' + g.hp + ', 시간 ' + g.time + ', 상태 ' + g.state };
    });
    return out;
  };

  /* ---------- 에셋(SVG) ---------- */
  var C = { navy: '#101827', gold: '#D6B36A', ivory: '#F5F1E8', teal: '#43C5B6', wall: '#3A4A6B', red: '#E0605A' };
  T.ENTRY_ASSETS = {
    player: function () { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><rect x="1" y="2" width="18" height="17" rx="4" fill="' + C.teal + '"/><rect x="4" y="6" width="12" height="7" rx="2" fill="' + C.navy + '"/><circle cx="7.5" cy="9.5" r="1.6" fill="' + C.ivory + '"/><circle cx="12.5" cy="9.5" r="1.6" fill="' + C.ivory + '"/><rect x="9" y="0" width="2" height="3" fill="' + C.gold + '"/></svg>'; },
    piece: function () { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><path d="M8 0 L16 8 L8 16 L0 8 Z" fill="' + C.gold + '"/><path d="M8 4 L12 8 L8 12 L4 8 Z" fill="' + C.ivory + '"/></svg>'; },
    exitLocked: function () { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32"><rect x="0" y="0" width="32" height="32" rx="3" fill="' + C.wall + '"/><rect x="4" y="4" width="24" height="28" fill="' + C.navy + '"/><rect x="11" y="15" width="10" height="9" rx="1.5" fill="' + C.gold + '"/><path d="M13 15 v-3 a3 3 0 0 1 6 0 v3" fill="none" stroke="' + C.gold + '" stroke-width="2"/></svg>'; },
    exitOpen: function () { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32"><rect x="0" y="0" width="32" height="32" rx="3" fill="' + C.wall + '"/><rect x="4" y="4" width="24" height="28" fill="' + C.teal + '"/><path d="M10 18 L16 12 L22 18 M16 12 V26" fill="none" stroke="' + C.navy + '" stroke-width="3"/></svg>'; },
    wall: function (w, h) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '"><rect width="' + w + '" height="' + h + '" fill="' + C.wall + '"/><rect x="2" y="2" width="' + (w - 4) + '" height="' + (h - 4) + '" fill="none" stroke="' + C.gold + '" stroke-width="2"/></svg>'; },
    enemy: function () { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="M2 18 Q2 2 10 2 Q18 2 18 18 L15 15 L12 18 L10 15 L8 18 L5 15 Z" fill="' + C.red + '"/><circle cx="7" cy="9" r="2" fill="' + C.ivory + '"/><circle cx="13" cy="9" r="2" fill="' + C.ivory + '"/></svg>'; },
    background: function () {
      var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 270" width="480" height="270"><rect width="480" height="270" fill="' + C.navy + '"/>';
      for (var x = 0; x <= 480; x += 30) s += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="270" stroke="#1E2A40" stroke-width="1"/>';
      for (var y = 0; y <= 270; y += 30) s += '<line x1="0" y1="' + y + '" x2="480" y2="' + y + '" stroke="#1E2A40" stroke-width="1"/>';
      return s + '</svg>';
    },
    clear: function () { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 120" width="300" height="120"><rect width="300" height="120" rx="12" fill="' + C.ivory + '" stroke="' + C.gold + '" stroke-width="6"/><text x="150" y="58" text-anchor="middle" font-size="30" font-weight="700" fill="' + C.navy + '" font-family="sans-serif">MISSION CLEAR</text><text x="150" y="92" text-anchor="middle" font-size="18" fill="' + C.navy + '" font-family="sans-serif">MASTER CODE RESTORED</text></svg>'; },
    fail: function () { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 120" width="300" height="120"><rect width="300" height="120" rx="12" fill="' + C.navy + '" stroke="' + C.red + '" stroke-width="6"/><text x="150" y="58" text-anchor="middle" font-size="30" font-weight="700" fill="' + C.ivory + '" font-family="sans-serif">TRY AGAIN</text><text x="150" y="92" text-anchor="middle" font-size="18" fill="' + C.ivory + '" font-family="sans-serif">RESET 후 다시 도전</text></svg>'; }
  };
  T.entryAssetList = function () {
    var A = T.ENTRY_ASSETS, list = [
      { file: 'player', obj: 'Player', svg: A.player(), w: 20, h: 20, x: -205, y: -105 },
      { file: 'piece', obj: 'Piece1 / Piece2 / Piece3', svg: A.piece(), w: 16, h: 16, x: '-200 / 0 / 195', y: '95 / 0 / -95' },
      { file: 'exit_locked', obj: 'Exit (모양 1: 잠김)', svg: A.exitLocked(), w: 32, h: 32, x: 205, y: 105 },
      { file: 'exit_open', obj: 'Exit (모양 2: 열림)', svg: A.exitOpen(), w: 32, h: 32, x: 205, y: 105 }
    ];
    CFG.walls.forEach(function (w) { list.push({ file: w.name.toLowerCase(), obj: w.name, svg: A.wall(w.w, w.h), w: w.w, h: w.h, x: w.x, y: w.y }); });
    list.push({ file: 'enemy', obj: 'Enemy (심화)', svg: A.enemy(), w: 20, h: 20, x: '80 ↔ 180', y: -25 });
    list.push({ file: 'background', obj: '배경', svg: A.background(), w: 480, h: 270, x: 0, y: 0 });
    list.push({ file: 'clear_screen', obj: '성공 화면', svg: A.clear(), w: 300, h: 120, x: 0, y: 0 });
    list.push({ file: 'fail_screen', obj: '실패 화면', svg: A.fail(), w: 300, h: 120, x: 0, y: 0 });
    return list;
  };
  T.downloadEntryAssets = function () {
    var list = T.entryAssetList(), files = [], SCALE = 4;
    var rows = [['파일', '오브젝트', '중심 x', '중심 y', '실제 크기(가로x세로)', 'PNG 크기(4배)']];
    var jobs = list.map(function (a) {
      files.push({ name: 'svg/' + a.file + '.svg', data: a.svg });
      rows.push([a.file + '.png', a.obj, a.x, a.y, a.w + 'x' + a.h, a.w * SCALE + 'x' + a.h * SCALE]);
      return T.svgToPng(a.svg, a.w * SCALE, a.h * SCALE).then(function (png) { files.push({ name: 'png/' + a.file + '.png', data: png }); });
    });
    return Promise.all(jobs).then(function () {
      files.push({ name: '배치표.csv', data: T.csv(rows) });
      files.push({ name: '읽어보기.txt', data: [
        'ESCAPE FROM SECTOR X 시작 템플릿 에셋 (THE CODE PLAN)',
        '- 엔트리 프로젝트 파일(.ent)이 아니라 이미지와 배치표입니다. 교사가 엔트리에서 오브젝트를 직접 추가해 시작 템플릿을 만드세요.',
        '- PNG는 선명도를 위해 4배 크기입니다. 엔트리에서 오브젝트 크기를 배치표의 실제 크기에 맞게 조절하세요.',
        '- 벽은 배경 그림이 아닌 실제 오브젝트로 추가하고, 이름을 Wall1, Wall2, Wall3로 고정하세요.',
        '- 위치/크기는 예시입니다. 교사가 직접 플레이해서 통과 가능한지 확인하세요.',
        '- 좌표: 무대 중심 (0,0), 가로 480 세로 270, 플레이어 이동 범위 x -225~225, y -120~120.'
      ].join('\r\n') });
      T.download('sector-x-assets.zip', new Blob([T.zip(files)], { type: 'application/zip' }));
    });
  };

  /* ---------- 의사 블록 레시피 ---------- */
  // cat: start(시작) flow(흐름) move(움직임) look(생김새) judge(판단) data(자료) — 실제 엔트리 색상과 다를 수 있음
  // [[id]] 는 빈칸. 정답은 js/answers.js 의 ENTRY_BLANKS (교사용)
  T.CATS = { start: '시작', flow: '흐름', move: '움직임', look: '생김새', judge: '판단', data: '자료' };
  T.RECIPES = [
    { step: 1, title: '캐릭터 배치', concept: '좌표', need: true, objects: [
      { obj: 'Controller', lines: [
        ['start', 0, '시작하기 버튼을 클릭했을 때'], ['data', 1, '피스수 를 0 로 정하기'], ['data', 1, '게임상태 를 [[s1a]] 로 정하기'],
        ['start', 1, 'RESET 신호 보내고 기다리기'], ['start', 1, 'PLAY 신호 보내기']] },
      { obj: 'Player', lines: [
        ['start', 0, 'RESET 신호를 받았을 때'], ['move', 1, 'x: [[s1b]] y: [[s1c]] 위치로 이동하기'], ['look', 1, '모양 보이기']] }],
      check: '시작 버튼을 누를 때마다 Player가 왼쪽 아래 출발점으로 돌아오나요?' },
    { step: 2, title: '방향키 이동', concept: '이벤트, 반복', need: true, objects: [
      { obj: 'Player', lines: [
        ['start', 0, 'PLAY 신호를 받았을 때'], ['flow', 1, '계속 반복하기'], ['flow', 2, '만일 〈 게임상태 = 0 〉 이라면'],
        ['flow', 3, '만일 〈 오른쪽 화살표 키가 눌러져 있는가? 〉 이라면'], ['move', 4, 'x 좌표를 [[s2a]] 만큼 바꾸기'],
        ['flow', 3, '만일 〈 왼쪽 화살표 키가 눌러져 있는가? 〉 이라면'], ['move', 4, 'x 좌표를 [[s2b]] 만큼 바꾸기'],
        ['flow', 3, '만일 〈 위쪽 화살표 키가 눌러져 있는가? 〉 이라면'], ['move', 4, 'y 좌표를 4 만큼 바꾸기'],
        ['flow', 3, '만일 〈 아래쪽 화살표 키가 눌러져 있는가? 〉 이라면'], ['move', 4, 'y 좌표를 -4 만큼 바꾸기'],
        ['flow', 2, '0.02 초 기다리기']] }],
      check: '키를 누르고 있는 동안 계속 움직이고, 떼면 멈추나요? "눌렀을 때" 이벤트가 아니라 "눌러져 있는가?" 판단을 썼나요?' },
    { step: 3, title: '벽 통과 방지', concept: '이전 좌표 저장 및 복귀', need: true, objects: [
      { obj: 'Player (STEP 2 코드를 이렇게 바꾸기)', lines: [
        ['start', 0, 'PLAY 신호를 받았을 때'], ['flow', 1, '계속 반복하기'], ['flow', 2, '만일 〈 게임상태 = 0 〉 이라면'],
        ['data', 3, '이전X 를 [[s3a]] 로 정하기'], ['move', 3, '(방향키에 따라 x 좌표 ±4 — STEP 2와 같음)'],
        ['flow', 3, '만일 〈 Wall1에 닿았는가? 또는 Wall2에 닿았는가? 또는 Wall3에 닿았는가? 또는 x 범위(-225~225)를 벗어남 〉 이라면'],
        ['move', 4, 'x: [[s3b]] 위치로 이동하기'],
        ['data', 3, '이전Y 를 y 좌표 로 정하기'], ['move', 3, '(방향키에 따라 y 좌표 ±4)'],
        ['flow', 3, '만일 〈 Wall1/2/3에 닿았는가? 또는 y 범위(-120~120)를 벗어남 〉 이라면'], ['move', 4, 'y: [[s3c]] 위치로 이동하기'],
        ['flow', 2, '0.02 초 기다리기']] }],
      check: 'x와 y를 따로 검사하면 모서리에서 미끄러지듯 움직여요. 벽을 복제했다면 판단식에도 추가했나요?' },
    { step: 4, title: '코드 피스 수집', concept: '충돌 감지, 변수', need: true, objects: [
      { obj: 'Piece1 (Piece2, Piece3도 위치만 바꿔 똑같이)', lines: [
        ['start', 0, 'RESET 신호를 받았을 때'], ['move', 1, 'x: -200 y: 95 위치로 이동하기'], ['data', 1, '획득 를 0 로 정하기  (이 오브젝트에서 사용)'], ['look', 1, '모양 보이기'],
        ['start', 0, 'PLAY 신호를 받았을 때'], ['flow', 1, '계속 반복하기'],
        ['flow', 2, '만일 〈 게임상태 = 0 그리고 획득 = 0 그리고 Player에 닿았는가? 〉 이라면'],
        ['data', 3, '획득 를 [[s4a]] 로 정하기   ← 먼저!'], ['data', 3, '피스수 에 [[s4b]] 만큼 더하기'], ['look', 3, '모양 숨기기'],
        ['flow', 2, '0.02 초 기다리기']] }],
      check: '피스 위에 2초 동안 서 있어도 피스수가 1만 오르나요? 획득 변수를 먼저 1로 바꾸는 이유는?' },
    { step: 5, title: '탈출구 활성화', concept: '조건문, 비교연산', need: true, objects: [
      { obj: 'Exit', lines: [
        ['start', 0, 'RESET 신호를 받았을 때'], ['look', 1, '잠김 모양으로 바꾸기'], ['move', 1, 'x: 205 y: 105 위치로 이동하기'], ['look', 1, '모양 보이기'],
        ['start', 0, 'PLAY 신호를 받았을 때'], ['flow', 1, '계속 반복하기'], ['flow', 2, '만일 〈 게임상태 = 0 〉 이라면'],
        ['flow', 3, '만일 〈 피스수 ≥ [[s5a]] 〉 이라면'], ['look', 4, '열림 모양으로 바꾸기'],
        ['flow', 3, '만일 〈 피스수 ≥ 3 그리고 Player에 닿았는가? 〉 이라면'], ['data', 4, '게임상태 를 1 로 정하기'], ['start', 4, '[[s5b]] 신호 보내기'],
        ['flow', 2, '0.05 초 기다리기']] }],
      check: '피스 2개만 모으고 출구에 닿으면 아무 일도 없어야 해요. (필요하면 "피스를 모두 모으세요" 말풍선)' },
    { step: 6, title: '게임 성공 화면', concept: '신호 보내기', need: true, objects: [
      { obj: 'ClearScreen (성공 화면 오브젝트)', lines: [
        ['start', 0, 'RESET 신호를 받았을 때'], ['look', 1, '모양 숨기기'],
        ['start', 0, 'CLEAR 신호를 받았을 때'], ['look', 1, '모양 보이기'], ['look', 1, '"MASTER CODE 조각 복원!" 을(를) 말하기']] },
      { obj: 'FailScreen (실패 화면, 심화)', lines: [
        ['start', 0, 'RESET 신호를 받았을 때'], ['look', 1, '모양 숨기기'], ['start', 0, 'FAIL 신호를 받았을 때'], ['look', 1, '모양 보이기']] }],
      check: '성공 뒤에는 방향키를 눌러도 Player가 움직이지 않나요? (게임상태가 1이므로)' },
    { step: 7, title: '적 캐릭터 추가 (심화)', concept: '자동 왕복 이동', need: false, objects: [
      { obj: 'Enemy', lines: [
        ['start', 0, 'RESET 신호를 받았을 때'], ['move', 1, 'x: 80 y: -25 위치로 이동하기'], ['data', 1, '방향 를 1 로 정하기'],
        ['start', 0, 'PLAY 신호를 받았을 때'], ['flow', 1, '계속 반복하기'], ['flow', 2, '만일 〈 게임상태 = 0 〉 이라면'],
        ['move', 3, 'x 좌표를 (2 × 방향) 만큼 바꾸기'], ['flow', 3, '만일 〈 x 좌표 ≥ 180 〉 이라면'], ['data', 4, '방향 를 [[s7a]] 로 정하기'],
        ['flow', 3, '만일 〈 x 좌표 ≤ 80 〉 이라면'], ['data', 4, '방향 를 1 로 정하기'], ['flow', 2, '0.02 초 기다리기']] }],
      check: '적이 80~180 사이를 왕복하나요? 게임이 끝나면 멈추나요?' },
    { step: 8, title: '체력 시스템 (심화)', concept: '변수, 충돌', need: false, objects: [
      { obj: 'Player (두 번째 PLAY 코드)', lines: [
        ['start', 0, 'PLAY 신호를 받았을 때'], ['flow', 1, '계속 반복하기'],
        ['flow', 2, '만일 〈 게임상태 = 0 그리고 무적 = 0 그리고 Enemy에 닿았는가? 〉 이라면'], ['data', 3, 'HP 에 [[s8a]] 만큼 더하기'],
        ['flow', 3, '만일 〈 HP = 0 〉 이라면'], ['data', 4, '게임상태 를 2 로 정하기'], ['start', 4, 'FAIL 신호 보내기'],
        ['flow', 3, '아니면'], ['move', 4, 'x: -205 y: -105 위치로 이동하기'], ['data', 4, '무적 를 1 로 정하기'], ['flow', 4, '1 초 기다리기'], ['data', 4, '무적 를 0 로 정하기'],
        ['flow', 2, '0.02 초 기다리기']] }],
      check: '적에게 닿을 때 HP가 한 번에 1만 줄어드나요? (무적 1초)' },
    { step: 9, title: '제한 시간 (심화)', concept: '반복, 변수', need: false, objects: [
      { obj: 'Controller (두 번째 PLAY 코드)', lines: [
        ['start', 0, 'PLAY 신호를 받았을 때'], ['data', 1, '시간 를 60 로 정하기'], ['flow', 1, '계속 반복하기'], ['flow', 2, '1 초 기다리기'],
        ['flow', 2, '만일 〈 게임상태 = 0 〉 이라면'], ['data', 3, '시간 에 -1 만큼 더하기'],
        ['flow', 3, '만일 〈 시간 = [[s9a]] 〉 이라면'], ['data', 4, '게임상태 를 2 로 정하기'], ['start', 4, 'FAIL 신호 보내기']] }],
      check: '성공한 뒤에는 시간이 더 줄지 않나요? CLEAR와 FAIL이 동시에 나오지 않나요?' },
    { step: 10, title: '새로운 스테이지 (창작)', concept: '창작 미션', need: false, objects: [],
      ideas: ['벽을 복제해 미로를 더 어렵게 (판단식에 새 벽 추가!)', '피스를 5개로 늘리고 출구 조건 바꾸기', '열쇠를 먼저 얻어야 열리는 두 번째 문', '스테이지 2 배경으로 바꾸는 신호 만들기'],
      check: '친구가 처음 해 봐도 규칙을 알 수 있게 시작 안내 말풍선을 넣었나요?' }
  ];

  T.mountRecipe = function (host, steps) {
    var E = T.el, wrap = E('div.recipes');
    var mode = T._recipeFull ? 'full' : 'blank';   // 칠판에 띄울 때 정답이 먼저 보이지 않게 빈칸으로 시작 (교사는 '완성본' 버튼)
    var hasAns = T.ANSWERS && T.ANSWERS.ENTRY_BLANKS;
    var bar = E('div.row.wrap',
      E('span.badge.warn', '의사 블록: 실제 엔트리 화면이 아니에요. 블록 이름·범주는 학교 엔트리 편집기에서 확인하세요.'));
    var toggle = E('div.seg', { role: 'group', 'aria-label': '보기 방식' });
    var bBlank = E('button', { type: 'button', 'aria-pressed': 'true' }, '빈칸 문제');
    var bFull = E('button.teacher-only', { type: 'button', 'aria-pressed': 'false' }, '완성본 (교사)');
    toggle.appendChild(bBlank); if (hasAns) toggle.appendChild(bFull);
    bar.appendChild(toggle);
    wrap.appendChild(bar);
    var body = E('div');
    wrap.appendChild(body);
    function setMode(m) { mode = m; bBlank.setAttribute('aria-pressed', String(m === 'blank')); bFull.setAttribute('aria-pressed', String(m === 'full')); draw(); }
    bBlank.onclick = function () { setMode('blank'); };
    bFull.onclick = function () { setMode('full'); };
    function line(l, stepNo) {
      var cat = l[0], ind = l[1], text = l[2];
      var node = E('div.pb.cat-' + cat, { style: { marginLeft: (ind * 1.4) + 'em' } }, E('span.cat-tag', T.CATS[cat]));
      var parts = text.split(/(\[\[[a-z0-9]+\]\])/);
      parts.forEach(function (p) {
        var m = p.match(/^\[\[([a-z0-9]+)\]\]$/);
        if (!m) { if (p) node.appendChild(E('span', p)); return; }
        var id = m[1], key = 'blank.' + id;
        if (mode === 'full' && hasAns) { node.appendChild(E('b.fill', T.ANSWERS.ENTRY_BLANKS[id])); return; }
        var inp = E('input.blank', { type: 'text', size: '6', value: T.rec(key) || '', 'aria-label': 'STEP ' + stepNo + ' 빈칸' });
        inp.addEventListener('input', function () { T.rec(key, inp.value); inp.classList.remove('ok', 'bad'); });
        node.appendChild(inp);
      });
      return node;
    }
    function draw() {
      body.innerHTML = '';
      T.RECIPES.filter(function (r) { return !steps || steps.indexOf(r.step) >= 0; }).forEach(function (r) {
        var card = E('section.recipe', E('h4', 'STEP ' + String(r.step).padStart(2, '0') + ' · ' + r.title + ' ', E('span.badge' + (r.need ? '' : '.soft'), r.need ? '필수' : '선택'), ' ', E('span.badge.soft', r.concept)));
        r.objects.forEach(function (o) {
          var stack = E('div.pstack', E('div.pobj', '오브젝트: ' + o.obj));
          o.lines.forEach(function (l) { stack.appendChild(line(l, r.step)); });
          card.appendChild(stack);
        });
        if (r.ideas) card.appendChild(E('ul', r.ideas.map(function (i) { return E('li', i); })));
        card.appendChild(E('p.check', '✔ 확인: ' + r.check));
        if (mode === 'blank' && /\[\[/.test(JSON.stringify(r.objects))) {
          var res = E('span.result-inline', { 'aria-live': 'polite' });
          var chk = E('button.btn', { type: 'button' }, '빈칸 확인');
          chk.onclick = function () {
            if (!hasAns) { res.textContent = '정답 확인은 선생님 화면에서 해요.'; return; }
            var inputs = card.querySelectorAll('input.blank'), right = 0;
            var ids = (JSON.stringify(r.objects).match(/\[\[([a-z0-9]+)\]\]/g) || []).map(function (s) { return s.slice(2, -2); });
            [].forEach.call(inputs, function (inp, i) {
              var norm = function (s) { return String(s).replace(/\s/g, '').toLowerCase(); };
              var got = norm(inp.value);
              var ok = got === norm(T.ANSWERS.ENTRY_BLANKS[ids[i]]) || (T.ANSWERS.ENTRY_ALT[ids[i]] || []).map(norm).indexOf(got) >= 0;
              inp.classList.toggle('ok', ok); inp.classList.toggle('bad', !ok); if (ok) right++;
            });
            res.textContent = right + ' / ' + inputs.length + ' 맞음' + (right === inputs.length ? ' — 잘했어요!' : ' — 빨간 칸을 다시 생각해 보세요.');
          };
          card.appendChild(E('div.row', chk, res));
        }
        body.appendChild(card);
      });
    }
    draw();
    host.appendChild(wrap);
  };

  /* ---------- 테스트 기록지(학생) ---------- */
  var REQ_TESTS = [
    ['재시작 초기화', '피스수 0, 출발 위치, 피스 다시 보임'], ['4방향 이동', '네 방향 모두 4씩 움직임'], ['벽·모서리 충돌', '벽을 통과하지 못함'],
    ['피스에 2초 닿기', '피스수 1만 증가'], ['2개 수집 후 출구', '성공하지 않음'], ['3개 수집 후 출구', '성공 화면'], ['성공 후 정지', '움직임·점수 멈춤'],
    ['(심화) HP/시간 0', '실패 화면'], ['(심화) 실패 후 재시작', '처음 상태로 돌아옴']];
  T.ENTRY_REQ_TESTS = REQ_TESTS;
  T.mountTestSheet = function (host) {
    var E = T.el, key = 'entry.tests', data = T.rec(key) || {};
    var tbl = E('table.sheet', E('caption', '모둠 ' + T.team() + ' · 엔트리 게임 테스트 기록지 (내 엔트리 작품으로 직접 해 보고 적기)'),
      E('thead', E('tr', E('th', '테스트'), E('th', '기대값'), E('th', '실제값'), E('th', '결과'), E('th', '수정 내용'))));
    var tb = E('tbody');
    REQ_TESTS.forEach(function (r, i) {
      var d = data[i] || {};
      function inp(field, label) {
        var n = E('input', { type: 'text', value: d[field] || '', 'aria-label': r[0] + ' ' + label });
        n.addEventListener('input', function () { data[i] = data[i] || {}; data[i][field] = n.value; T.rec(key, data); });
        return n;
      }
      var sel = E('select', { 'aria-label': r[0] + ' 결과' }, ['', '통과', '실패', '못 함'].map(function (v) { return E('option', { value: v, selected: d.result === v }, v || '선택'); }));
      sel.addEventListener('change', function () { data[i] = data[i] || {}; data[i].result = sel.value; T.rec(key, data); });
      tb.appendChild(E('tr', E('th', r[0]), E('td', r[1]), E('td', inp('actual', '실제값')), E('td', sel), E('td', inp('fix', '수정 내용'))));
    });
    tbl.appendChild(tb);
    host.appendChild(E('div.table-wrap', tbl));
  };

  /* ---------- 플레이 화면 ---------- */
  T.mountEntryDemo = function (host) {
    var E = T.el, game = new Game({ advanced: false }), input = {}, timer = null, demoPath = null;
    var canvas = E('canvas', { width: '960', height: '540', 'aria-label': 'ESCAPE FROM SECTOR X 데모 게임 화면' });
    var status = E('p.game-status', { 'aria-live': 'polite' });
    var wrap = E('div.game', { tabindex: '0' }, E('div.game-stage', canvas));
    var adv = E('input', { type: 'checkbox' });
    var startB = E('button.btn.primary', { type: 'button' }, '▶ 시작 / 다시 시작');
    var demoB = E('button.btn.teacher-only', { type: 'button' }, '교사용 자동 시연');
    var pad = E('div.dpad', { 'aria-label': '화면 방향 버튼' });
    [['up', '▲', '위'], ['left', '◀', '왼쪽'], ['down', '▼', '아래'], ['right', '▶', '오른쪽']].forEach(function (d) {
      var b = E('button.dir.d-' + d[0], { type: 'button', 'aria-label': d[2] }, d[1]);
      var on = function (e) { e.preventDefault(); input[d[0]] = true; }, off = function () { input[d[0]] = false; };
      b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
      pad.appendChild(b);
    });
    var keyMap = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down', A: 'left', D: 'right', W: 'up', S: 'down' };
    wrap.addEventListener('keydown', function (e) { var k = keyMap[e.key]; if (k) { input[k] = true; e.preventDefault(); e.stopPropagation(); } });
    wrap.addEventListener('keyup', function (e) { var k = keyMap[e.key]; if (k) { input[k] = false; e.stopPropagation(); } });
    wrap.addEventListener('blur', function () { input = {}; });
    var testOut = E('div');
    var testB = E('button.btn', { type: 'button' }, '데모 게임 자동 테스트 10개 실행');
    testB.onclick = function () {
      var rs = T.entryTests();
      testOut.innerHTML = '';
      testOut.appendChild(E('div.table-wrap', E('table.sheet', E('caption', '데모 게임 자동 테스트 결과 (학생 엔트리 작품이 아니라 이 HTML 데모를 검사)'),
        E('thead', E('tr', E('th', '테스트'), E('th', '기대값'), E('th', '실제값'), E('th', '결과'))),
        E('tbody', rs.map(function (r) { return E('tr', E('th', r.name), E('td', r.expect), E('td', r.actual), E('td', r.ok ? '✔ 통과' : '✘ 실패')); })))));
    };
    host.appendChild(E('div.game-wrap', wrap,
      E('div.game-side',
        E('div.row.wrap', startB, demoB),
        E('label.check', adv, ' 심화 모드 (적·HP·60초 타이머)'),
        pad,
        E('p.small', '조작: 게임 화면을 클릭한 뒤 방향키 또는 W·A·S·D. 터치 기기는 방향 버튼을 누르고 있기.'),
        status,
        E('p.badge.warn', '참고용 HTML 데모예요. 엔트리로 만드는 학생 작품을 대신하지 않아요.'))));
    host.appendChild(E('div.row.wrap', testB));
    host.appendChild(testOut);

    startB.onclick = function () { game.advanced = adv.checked; game.reset(); demoPath = null; run(); wrap.focus(); };
    demoB.onclick = function () {
      game.advanced = adv.checked; game.reset();
      demoPath = [[-205, 95], [-205, -81], [-61, -81], [-61, -1], [203, -1], [203, -97], [203, 103]];
      run();
    };
    function demoInput() {
      var p = game.player, tgt = demoPath[0];
      if (!tgt) return {};
      if (Math.abs(p.x - tgt[0]) < 4 && Math.abs(p.y - tgt[1]) < 4) { demoPath.shift(); return demoInput(); }
      var i = {};
      if (Math.abs(p.x - tgt[0]) >= 4) i[p.x < tgt[0] ? 'right' : 'left'] = true;
      else i[p.y < tgt[1] ? 'up' : 'down'] = true;
      return i;
    }
    function run() {
      clearInterval(timer);
      timer = setInterval(function () {
        game.tick(demoPath ? demoInput() : input);
        draw();
        if (game.state !== 0) { clearInterval(timer); timer = null; }
      }, CFG.tickMs);
      draw();
    }
    var g = canvas.getContext('2d');
    function rect(o, fill, stroke) {
      var x = (o.x - o.w / 2 + 240) * 2, y = (135 - o.y - o.h / 2) * 2;
      g.fillStyle = fill; g.fillRect(x, y, o.w * 2, o.h * 2);
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = 3; g.strokeRect(x + 2, y + 2, o.w * 2 - 4, o.h * 2 - 4); }
    }
    function cx(x) { return (x + 240) * 2; } function cy(y) { return (135 - y) * 2; }
    function draw() {
      g.fillStyle = C.navy; g.fillRect(0, 0, 960, 540);
      g.strokeStyle = '#1E2A40'; g.lineWidth = 1;
      for (var x = 0; x <= 960; x += 60) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 540); g.stroke(); }
      for (var y = 0; y <= 540; y += 60) { g.beginPath(); g.moveTo(0, y); g.lineTo(960, y); g.stroke(); }
      CFG.walls.forEach(function (w) { rect(w, C.wall, C.gold); });
      var ex = CFG.exit;
      rect(ex, game.exitOpen ? C.teal : '#26324A', C.gold);
      g.fillStyle = game.exitOpen ? C.navy : C.gold; g.font = 'bold 22px "S-Core Dream", sans-serif'; g.textAlign = 'center';
      g.fillText(game.exitOpen ? 'OPEN' : '🔒', cx(ex.x), cy(ex.y) + 8);
      game.pieces.forEach(function (p) {
        if (!p.visible) return;
        g.save(); g.translate(cx(p.x), cy(p.y)); g.rotate(Math.PI / 4);
        g.fillStyle = C.gold; g.fillRect(-11, -11, 22, 22); g.fillStyle = C.ivory; g.fillRect(-5, -5, 10, 10); g.restore();
      });
      if (game.advanced) rect(game.enemy, C.red);
      var blink = game.invuln > 0 && Math.floor(game.invuln / 100) % 2;
      if (!blink) {
        rect(game.player, C.teal);
        g.fillStyle = C.navy; g.fillRect(cx(game.player.x) - 12, cy(game.player.y) - 8, 24, 12);
      }
      g.textAlign = 'left'; g.font = 'bold 26px "S-Core Dream", sans-serif'; g.fillStyle = C.ivory;
      var hud = '피스 ' + game.count + '/3';
      if (game.advanced) hud += '   HP ' + game.hp + '   시간 ' + game.time;
      g.fillText(hud, 16, 34);
      if (game.state !== 0) {
        g.fillStyle = 'rgba(16,24,39,0.82)'; g.fillRect(0, 0, 960, 540);
        g.textAlign = 'center'; g.fillStyle = game.state === 1 ? C.gold : C.ivory; g.font = 'bold 64px "S-Core Dream", sans-serif';
        g.fillText(game.state === 1 ? 'MISSION CLEAR' : 'TRY AGAIN', 480, 260);
        g.font = '28px "S-Core Dream", sans-serif'; g.fillStyle = C.ivory;
        g.fillText(game.state === 1 ? '코드 피스 3개로 출구를 열었어요' : '시작 버튼으로 RESET 후 다시 도전', 480, 310);
      }
      var msg = game.state === 1 ? '성공: CLEAR 신호. 게임상태 = 1' : game.state === 2 ? '실패: FAIL 신호. 게임상태 = 2' :
        '진행 중 · 피스수 ' + game.count + (game.count >= 3 ? ' · 출구 열림' : ' · 출구 잠김') + (game.advanced ? ' · HP ' + game.hp + ' · 시간 ' + game.time : '');
      if (status.textContent !== msg) status.textContent = msg;
    }
    draw();
    return { destroy: function () { clearInterval(timer); } };
  };
})();
