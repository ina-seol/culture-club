/* CODE OPTIMIZER — 방향 있는 로봇 격자 퍼즐 (자체 문제 4개)
   좌표: (x,y), 좌상단 (0,0), y가 커지면 아래(남쪽). 엔진 부분은 DOM 없이 동작. */
(function () {
  'use strict';
  var T = (globalThis.TCP = globalThis.TCP || {});
  var DIRS = ['N', 'E', 'S', 'W'];
  var DV = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
  var DNAME = { N: '북쪽', E: '동쪽', S: '남쪽', W: '서쪽' };

  var PUZZLES = {
    p1: {
      id: 'p1', title: '문제 1 · 최단 탈출 경로', kind: 'goal',
      maps: [{ name: '기본', w: 5, h: 5, walls: [[1, 1], [2, 1], [3, 1], [1, 3], [2, 3], [3, 3]] }],
      start: { x: 0, y: 4, d: 'N' }, goal: { x: 4, y: 0 }, maxBlocks: 5,
      palette: ['F', 'F2', 'F4', 'L', 'R', 'REP'],
      goalText: '목표 깃발 (4,0)에 도착하기 · 블록 5개 이하',
      hints: ['벽은 가운데 줄에 몰려 있어요. 가장자리 길이 비어 있는지 확인해 보세요.', '앞으로 4칸을 한 번에 가는 F4 블록을 쓰면 블록 수가 줄어요.', '북쪽 끝까지 간 뒤 오른쪽으로 돌면 깃발까지 한 줄로 이어져요.']
    },
    p2: {
      id: 'p2', title: '문제 2 · 순찰 경로 (경유점 순서)', kind: 'tour',
      maps: [{ name: '빈 맵', w: 5, h: 5, walls: [] }],
      start: { x: 0, y: 4, d: 'N' }, waypoints: [[0, 0], [4, 0], [4, 4]], returnHome: true, maxBlocks: 3,
      palette: ['F', 'F2', 'F4', 'L', 'R', 'REP'],
      goalText: '①(0,0) → ②(4,0) → ③(4,4) 순서로 방문하고 출발 칸에 북쪽을 보며 돌아오기 · 블록 3개 이하 (반복 블록도 1개로 셈)',
      hints: ['한 바퀴를 돌 때 똑같은 동작이 몇 번 되풀이되나요?', '"앞으로 4칸, 오른쪽으로 돌기"가 한 세트예요.', '세트를 4번 반복하면 처음 방향(북쪽)으로 돌아와요.']
    },
    p3: {
      id: 'p3', title: '문제 3 · 버그 찾기 (디버깅)', kind: 'goal',
      maps: [{ name: '기본', w: 5, h: 5, walls: [[1, 1], [2, 1], [3, 1], [1, 3], [2, 3], [3, 3]] }],
      start: { x: 0, y: 4, d: 'N' }, goal: { x: 4, y: 0 }, maxBlocks: 5,
      palette: ['F', 'F2', 'F4', 'L', 'R', 'REP'],
      preset: [{ t: 'F', n: 1 }, { t: 'R' }, { t: 'F', n: 4 }, { t: 'L' }, { t: 'F', n: 4 }],
      goalText: '오류 코드 F, R, F4, L, F4를 한 단계씩 실행해 첫 오류가 나는 위치와 이유를 찾고 고치기',
      hints: ['"한 단계" 버튼으로 블록 하나씩 실행해 보세요.', '로봇이 오른쪽으로 돈 다음 어디를 보고 있나요? 바로 앞 칸에 무엇이 있나요?', '오른쪽으로 돌기 전에 더 멀리 올라가야 해요.']
    },
    p4: {
      id: 'p4', title: '문제 4 · 두 맵에서 똑같이 작동하는 코드', kind: 'stopBeforeWall',
      maps: [{ name: '맵 A', w: 6, h: 1, walls: [[3, 0]], expect: 2 }, { name: '맵 B', w: 6, h: 1, walls: [[5, 0]], expect: 4 }],
      start: { x: 0, y: 0, d: 'E' }, maxBlocks: 3,
      palette: ['F', 'REP', 'BRK'],
      goalText: '벽 위치가 다른 두 맵에서 코드 하나로, 벽 바로 앞 칸에 멈추기 (맵 A: x=2, 맵 B: x=4)',
      hints: ['칸 수를 정해 두면 한 맵에서만 맞아요. 매번 앞을 확인해야 해요.', '"앞이 막혔으면 반복 끝내기" 블록을 반복 안에 넣어 보세요.', '반복 안의 순서: 먼저 앞을 확인하고, 막히지 않았으면 1칸 전진.']
    }
  };
  T.MAZE_PUZZLES = PUZZLES;

  /* ---------- 엔진 ---------- */
  function countBlocks(list) {
    return list.reduce(function (s, b) { return s + 1 + (b.t === 'REP' ? countBlocks(b.body || []) : 0); }, 0);
  }
  function isWall(map, x, y) {
    if (x < 0 || y < 0 || x >= map.w || y >= map.h) return true;
    return map.walls.some(function (w) { return w[0] === x && w[1] === y; });
  }
  function ahead(st) { var v = DV[st.d]; return [st.x + v[0], st.y + v[1]]; }
  function* execList(list, path, st, map, pz) {
    for (var i = 0; i < list.length; i++) {
      if (st.done) return;
      var b = list[i], p = path.concat(i);
      if (b.t === 'REP') {
        for (var k = 0; k < b.n; k++) {
          yield { type: 'loop', path: p, iter: k + 1 };
          var r = yield* execList(b.body || [], p, st, map, pz);
          if (st.done) return;
          if (r === 'break') break;
        }
      } else if (b.t === 'BRK') {
        var a = ahead(st), blocked = isWall(map, a[0], a[1]);
        yield { type: 'check', path: p, blocked: blocked };
        if (blocked) { if (path.length === 0) st.done = true; return 'break'; }
      } else if (b.t === 'F') {
        for (var s = 0; s < b.n; s++) {
          var nx = ahead(st);
          if (isWall(map, nx[0], nx[1])) {
            st.crashed = true; st.crashAt = nx; st.done = true;
            st.crashMsg = (nx[0] < 0 || nx[1] < 0 || nx[0] >= map.w || nx[1] >= map.h)
              ? '(' + st.x + ',' + st.y + ')에서 ' + DNAME[st.d] + '으로 가다 맵 바깥으로 나가려 함'
              : '(' + st.x + ',' + st.y + ')에서 ' + DNAME[st.d] + ' 칸 (' + nx[0] + ',' + nx[1] + ')의 벽에 충돌';
            yield { type: 'crash', path: p };
            return;
          }
          st.x = nx[0]; st.y = nx[1]; st.moves++;
          st.trail.push([st.x, st.y]);
          if (pz.waypoints && st.nextWp < pz.waypoints.length) {
            var w = pz.waypoints[st.nextWp];
            if (w[0] === st.x && w[1] === st.y) st.nextWp++;
          }
          yield { type: 'move', path: p };
        }
      } else if (b.t === 'L' || b.t === 'R') {
        st.d = DIRS[(DIRS.indexOf(st.d) + (b.t === 'R' ? 1 : 3)) % 4];
        yield { type: 'turn', path: p };
      }
    }
  }
  function newState(pz) {
    return { x: pz.start.x, y: pz.start.y, d: pz.start.d, moves: 0, trail: [[pz.start.x, pz.start.y]], nextWp: 0, crashed: false, done: false, events: 0 };
  }
  var MAX_EVENTS = 400;
  function makeRunner(pz, mapIdx, program) {
    var st = newState(pz), map = pz.maps[mapIdx || 0];
    var gen = execList(program, [], st, map, pz);
    return {
      st: st, map: map,
      step: function () {
        if (st.finished) return null;
        if (st.events >= MAX_EVENTS) { st.finished = true; st.tooLong = true; return null; }
        var r = gen.next();
        if (r.done) { st.finished = true; return null; }
        st.events++;
        if (st.done && r.value.type === 'crash') st.finished = true;
        return r.value;
      }
    };
  }
  function evaluate(pz, mapIdx, st, program) {
    var map = pz.maps[mapIdx || 0], blocks = countBlocks(program), over = pz.maxBlocks && blocks > pz.maxBlocks;
    var res = { ok: false, msg: '', blocks: blocks, moves: st.moves };
    if (st.tooLong) { res.msg = '실행이 너무 길어서 멈췄어요(400단계). 반복 횟수를 확인하세요.'; return res; }
    if (st.crashed) { res.msg = '충돌! ' + st.crashMsg + '. 바로 멈췄어요.'; return res; }
    if (pz.kind === 'goal') {
      if (st.x === pz.goal.x && st.y === pz.goal.y) res.ok = true;
      else res.msg = '목표에 도착하지 못했어요. 현재 위치 (' + st.x + ',' + st.y + '), ' + DNAME[st.d] + '을 보고 있어요.';
    } else if (pz.kind === 'tour') {
      var allWp = st.nextWp === pz.waypoints.length;
      var home = st.x === pz.start.x && st.y === pz.start.y && st.d === pz.start.d;
      if (allWp && home) res.ok = true;
      else if (!allWp) res.msg = '경유점 ' + (st.nextWp + 1) + '번 (' + pz.waypoints[st.nextWp].join(',') + ')을 순서대로 지나지 못했어요.';
      else res.msg = '경유점은 모두 지났지만 출발 칸에 북쪽을 보며 돌아오지 못했어요. 현재 (' + st.x + ',' + st.y + ') ' + DNAME[st.d] + '.';
    } else if (pz.kind === 'stopBeforeWall') {
      var a = ahead(st);
      if (isWall(map, a[0], a[1]) && st.x === map.expect) res.ok = true;
      else res.msg = map.name + ': x=' + st.x + '에서 멈췄어요. 벽 바로 앞(x=' + map.expect + ')이 아니에요.';
    }
    if (res.ok && over) { res.ok = false; res.msg = '도착은 했지만 블록 ' + blocks + '개로 제한(' + pz.maxBlocks + '개)을 넘었어요. 더 줄여 보세요.'; }
    if (res.ok) res.msg = (pz.kind === 'stopBeforeWall' ? map.name + ' 성공: 벽 바로 앞 x=' + st.x + '에서 멈춤. ' : '성공! ') + '블록 ' + blocks + '개, 이동 ' + st.moves + '칸.';
    return res;
  }
  function runAll(pz, program, mapIdx) {
    var r = makeRunner(pz, mapIdx, program);
    while (r.step()) { /* 끝까지 */ }
    return evaluate(pz, mapIdx, r.st, program);
  }
  T.maze = { countBlocks: countBlocks, makeRunner: makeRunner, evaluate: evaluate, runAll: runAll, isWall: isWall };

  /* ---------- 화면 ---------- */
  var LABEL = { F: '앞으로 1칸', F2: '앞으로 2칸', F4: '앞으로 4칸', L: '왼쪽으로 90°', R: '오른쪽으로 90°', REP: '반복하기', BRK: '앞이 막혔으면 반복 끝내기' };
  var KEYS = { F: 'F', F2: '2', F4: '4', L: 'Q', R: 'E', REP: 'R', BRK: 'B' };
  function mk(code) {
    if (code === 'F') return { t: 'F', n: 1 };
    if (code === 'F2') return { t: 'F', n: 2 };
    if (code === 'F4') return { t: 'F', n: 4 };
    if (code === 'REP') return { t: 'REP', n: 4, body: [] };
    return { t: code };
  }
  function blockText(b) {
    if (b.t === 'F') return b.n === 1 ? 'F · 앞으로 1칸' : 'F' + b.n + ' · 앞으로 ' + b.n + '칸';
    if (b.t === 'L') return 'L · 왼쪽 90°';
    if (b.t === 'R') return 'R · 오른쪽 90°';
    if (b.t === 'BRK') return '만약 앞이 막혔다면 → 반복 끝내기';
    return '';
  }
  T.programText = function (list) {
    return list.map(function (b) {
      if (b.t === 'REP') return '반복 ' + b.n + '회 [' + T.programText(b.body) + ']';
      if (b.t === 'F') return b.n === 1 ? 'F' : 'F' + b.n;
      if (b.t === 'BRK') return '앞이 막혔으면 끝내기';
      return b.t;
    }).join(', ');
  };

  T.mountMaze = function (host, pid) {
    var E = T.el, pz = PUZZLES[pid];
    var saved = T.rec('maze.' + pid);
    var program = saved ? JSON.parse(saved) : JSON.parse(JSON.stringify(pz.preset || []));
    var history = [], target = [], mapIdx = 0, runner = null, timer = null, hintN = 0, lastRes = null;

    function getList(path) { var l = program; path.forEach(function (i) { l = l[i].body; }); return l; }
    function persist() { T.rec('maze.' + pid, JSON.stringify(program)); }
    function edit(fn) { history.push(JSON.stringify(program)); if (history.length > 60) history.shift(); fn(); stop(true); persist(); draw(); }

    var root = E('div.maze', { tabindex: '0', 'aria-label': pz.title + ' 퍼즐. 단축키 안내는 아래에 있어요.' });
    var head = E('div.maze-goal', E('strong', pz.title), E('span', pz.goalText));
    var board = E('div.maze-board');
    var mapTabs = pz.maps.length > 1 ? E('div.seg', { role: 'group', 'aria-label': '맵 선택' }) : null;
    var progBox = E('div.prog', { role: 'list', 'aria-label': '내 코드' });
    var palette = E('div.palette', { role: 'group', 'aria-label': '블록 추가' });
    var stats = E('div.maze-stats');
    var result = E('div.result', { 'aria-live': 'polite' });
    var speed = E('input', { type: 'range', min: '1', max: '5', value: '3', 'aria-label': '실행 속도' });
    var btn = function (label, fn, cls) { return E('button.btn' + (cls ? '.' + cls : ''), { type: 'button', onclick: fn }, label); };
    var runB = btn('▶ 실행', play, 'primary'), pauseB = btn('⏸ 일시정지', pause), stepB = btn('⏭ 한 단계', stepOnce);
    var controls = E('div.row.wrap', runB, pauseB, stepB, btn('↺ 초기화', function () { stop(true); draw(); }),
      E('label.speed', '속도 ', speed));
    var editRow = E('div.row.wrap',
      btn('↶ 되돌리기', function () { if (history.length) { program = JSON.parse(history.pop()); stop(true); persist(); draw(); } }),
      btn('모두 지우기', function () { if (program.length && confirm('코드를 모두 지울까요?')) edit(function () { program.length = 0; target = []; }); }),
      pz.preset ? btn('오류 코드 다시 불러오기', function () { edit(function () { program = JSON.parse(JSON.stringify(pz.preset)); target = []; }); }) : null);
    var hintBox = E('div.hints', { 'aria-live': 'polite' });
    var hintB = btn('💡 힌트 보기 (' + pz.hints.length + '단계)', function () {
      if (hintN < pz.hints.length) { hintBox.appendChild(E('p', '힌트 ' + (hintN + 1) + ': ' + pz.hints[hintN])); hintN++; }
      if (hintN >= pz.hints.length) hintB.disabled = true;
    });
    var teacherRow = E('div.row.wrap.teacher-only');
    var ans = T.ANSWERS && T.ANSWERS.maze && T.ANSWERS.maze[pid];
    if (ans) {
      var ansBox = E('div.answer-box', { hidden: true });
      ansBox.appendChild(E('p', E('strong', '정답 예시: '), T.programText(ans.program)));
      ansBox.appendChild(E('p', ans.why));
      teacherRow.appendChild(btn('교사: 정답 보기/숨기기', function () { ansBox.hidden = !ansBox.hidden; }));
      teacherRow.appendChild(btn('교사: 정답 코드 불러오기', function () { edit(function () { program = JSON.parse(JSON.stringify(ans.program)); target = []; }); }));
      teacherRow.appendChild(ansBox);
    }
    pz.palette.forEach(function (code) {
      palette.appendChild(E('button.blk.blk-' + code, { type: 'button', onclick: function () { addBlock(code); }, title: '단축키 ' + KEYS[code] },
        E('span', LABEL[code]), E('kbd', KEYS[code])));
    });
    if (mapTabs) pz.maps.forEach(function (m, i) {
      mapTabs.appendChild(E('button', { type: 'button', 'aria-pressed': String(i === 0), onclick: function () { mapIdx = i; [].forEach.call(mapTabs.children, function (c, j) { c.setAttribute('aria-pressed', String(j === i)); }); stop(true); draw(); } }, m.name));
    });
    var bothB = pz.maps.length > 1 ? btn('두 맵 모두 검사', function () {
      var out = pz.maps.map(function (m, i) { var r = runAll(pz, program, i); return (r.ok ? '✔ ' : '✘ ') + r.msg; });
      result.textContent = out.join('  /  ');
      result.className = 'result ' + (out.every(function (s) { return s[0] === '✔'; }) ? 'ok' : 'bad');
    }) : null;

    function addBlock(code) {
      edit(function () {
        var list = getList(target);
        if (code === 'BRK' && target.length === 0 && pz.id === 'p4') { /* 바깥에 두면 프로그램 종료로 동작 */ }
        list.push(mk(code));
        if (code === 'REP') target = target.concat(list.length - 1);
      });
    }
    function renderList(list, path, box) {
      list.forEach(function (b, i) {
        var p = path.concat(i), pid2 = p.join('.');
        if (b.t === 'REP') {
          var isT = target.join('.') === pid2;
          var inner = E('div.rep-body', { role: 'list' });
          var rep = E('div.pblk.rep' + (isT ? '.target' : ''), { role: 'listitem', 'data-path': pid2 },
            E('div.rep-head',
              E('button.rep-sel', { type: 'button', 'aria-pressed': String(isT), onclick: function () { target = isT ? path : p; draw(); } }, isT ? '▼ 블록이 여기 안으로 들어가요' : '반복 안에 넣기'),
              E('span.rep-label', '반복 ' + b.n + '회'),
              E('button.mini', { type: 'button', 'aria-label': '반복 횟수 줄이기', onclick: function () { edit(function () { b.n = Math.max(1, b.n - 1); }); } }, '−'),
              E('button.mini', { type: 'button', 'aria-label': '반복 횟수 늘리기', onclick: function () { edit(function () { b.n = Math.min(12, b.n + 1); }); } }, '+'),
              E('button.mini.del', { type: 'button', 'aria-label': '반복 블록 지우기', onclick: function () { edit(function () { list.splice(i, 1); target = []; }); } }, '×')),
            inner);
          if (!b.body.length) inner.appendChild(E('div.empty', '비어 있음'));
          renderList(b.body, p, inner);
          box.appendChild(rep);
        } else {
          box.appendChild(E('div.pblk.b-' + b.t, { role: 'listitem', 'data-path': pid2 },
            E('span', blockText(b)),
            E('button.mini.del', { type: 'button', 'aria-label': blockText(b) + ' 지우기', onclick: function () { edit(function () { list.splice(i, 1); }); } }, '×')));
        }
      });
    }
    function drawProgram() {
      progBox.innerHTML = '';
      var rootT = target.length === 0;
      progBox.appendChild(E('button.root-sel', { type: 'button', 'aria-pressed': String(rootT), onclick: function () { target = []; draw(); } }, rootT ? '▼ 새 블록은 맨 아래에 붙어요' : '맨 바깥에 붙이기'));
      if (!program.length) progBox.appendChild(E('div.empty', '아래 블록 버튼을 눌러 코드를 만드세요.'));
      renderList(program, [], progBox);
    }
    function drawMap() {
      var map = pz.maps[mapIdx], st = runner ? runner.st : newState(pz);
      var cs = map.h === 1 ? 70 : 64, W = map.w * cs, H = map.h * cs, S = T.svg;
      var g = S('svg', { viewBox: '-26 -26 ' + (W + 30) + ' ' + (H + 30), class: 'maze-svg', role: 'img', 'aria-label': map.name + ' 맵, 로봇 위치 (' + st.x + ',' + st.y + ') ' + DNAME[st.d] });
      for (var x = 0; x < map.w; x++) g.appendChild(S('text', { x: x * cs + cs / 2, y: -8, class: 'axis' }, [String(x)]));
      for (var y = 0; y < map.h; y++) g.appendChild(S('text', { x: -12, y: y * cs + cs / 2 + 5, class: 'axis' }, [String(y)]));
      for (y = 0; y < map.h; y++) for (x = 0; x < map.w; x++) {
        var wall = isWall(map, x, y);
        g.appendChild(S('rect', { x: x * cs + 1, y: y * cs + 1, width: cs - 2, height: cs - 2, rx: 6, class: wall ? 'cell wall' : 'cell' }));
        if (wall) g.appendChild(S('text', { x: x * cs + cs / 2, y: y * cs + cs / 2 + 5, class: 'wall-t' }, ['벽']));
      }
      if (pz.goal) g.appendChild(S('g', { transform: 'translate(' + (pz.goal.x * cs + cs / 2) + ',' + (pz.goal.y * cs + cs / 2) + ')' }, [
        S('line', { x1: -8, y1: 18, x2: -8, y2: -18, class: 'flag-pole' }), S('path', { d: 'M-8 -18 L16 -10 L-8 -2 Z', class: 'flag' }), S('text', { y: 30, class: 'tiny' }, ['목표'])]));
      (pz.waypoints || []).forEach(function (w, i) {
        var done = runner && st.nextWp > i;
        g.appendChild(S('circle', { cx: w[0] * cs + cs / 2, cy: w[1] * cs + cs / 2, r: 15, class: done ? 'wp done' : 'wp' }));
        g.appendChild(S('text', { x: w[0] * cs + cs / 2, y: w[1] * cs + cs / 2 + 6, class: 'wp-t' }, [(done ? '✓' : String(i + 1))]));
      });
      if (st.trail.length > 1) g.appendChild(S('polyline', { points: st.trail.map(function (p) { return (p[0] * cs + cs / 2) + ',' + (p[1] * cs + cs / 2); }).join(' '), class: 'trail' }));
      var rot = { N: 0, E: 90, S: 180, W: 270 }[st.d];
      g.appendChild(S('g', { transform: 'translate(' + (st.x * cs + cs / 2) + ',' + (st.y * cs + cs / 2) + ') rotate(' + rot + ')', class: 'bot' + (st.crashed ? ' crashed' : '') }, [
        S('rect', { x: -17, y: -15, width: 34, height: 32, rx: 8, class: 'bot-body' }), S('path', { d: 'M0 -24 L11 -9 L-11 -9 Z', class: 'bot-nose' }),
        S('circle', { cx: -7, cy: 1, r: 3.5, class: 'bot-eye' }), S('circle', { cx: 7, cy: 1, r: 3.5, class: 'bot-eye' })]));
      if (st.crashed && st.crashAt) {
        var cx = st.crashAt[0] * cs + cs / 2, cy = st.crashAt[1] * cs + cs / 2;
        g.appendChild(S('text', { x: cx, y: cy + 8, class: 'crash-t' }, ['✕ 충돌']));
      }
      board.innerHTML = ''; board.appendChild(g);
      board.appendChild(E('p.maze-legend', '로봇: (' + st.x + ',' + st.y + ') ' + DNAME[st.d] + ' · 출발 (' + pz.start.x + ',' + pz.start.y + ') ' + DNAME[pz.start.d]));
    }
    function drawStats() {
      var n = countBlocks(program), st = runner ? runner.st : null;
      stats.innerHTML = '';
      stats.appendChild(E('span.stat' + (pz.maxBlocks && n > pz.maxBlocks ? '.over' : ''), '블록 ' + n + (pz.maxBlocks ? ' / 최대 ' + pz.maxBlocks : '')));
      stats.appendChild(E('span.stat', '이동 ' + (st ? st.moves : 0) + '칸'));
      stats.appendChild(E('span.stat', '코드: ' + (T.programText(program) || '없음')));
    }
    function highlight(path) {
      [].forEach.call(progBox.querySelectorAll('.running'), function (n) { n.classList.remove('running'); });
      if (!path) return;
      var n = progBox.querySelector('[data-path="' + path.join('.') + '"]');
      if (n) n.classList.add('running');
    }
    function draw() { drawProgram(); drawMap(); drawStats(); }
    function ensureRunner() { if (!runner) { runner = makeRunner(pz, mapIdx, program); result.textContent = ''; result.className = 'result'; } }
    function finish() {
      clearInterval(timer); timer = null;
      lastRes = evaluate(pz, mapIdx, runner.st, program);
      result.textContent = (lastRes.ok ? '✔ ' : '✘ ') + lastRes.msg;
      result.className = 'result ' + (lastRes.ok ? 'ok' : 'bad');
      highlight(null);
      if (lastRes.ok) T.rec('maze.' + pid + '.solved', { blocks: lastRes.blocks, moves: lastRes.moves, at: Date.now() });
    }
    function tick() {
      ensureRunner();
      var ev = runner.step();
      if (ev) highlight(ev.path);
      drawMap(); drawStats();
      if (!ev || runner.st.finished) finish();
      return ev;
    }
    function play() {
      if (!program.length) { result.textContent = '먼저 블록을 넣어 코드를 만드세요.'; return; }
      if (runner && runner.st.finished) stop(true);
      ensureRunner();
      clearInterval(timer);
      var ms = [0, 750, 480, 300, 160, 70][+speed.value];
      if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ms = Math.max(ms, 300);
      timer = setInterval(tick, ms);
    }
    function pause() { clearInterval(timer); timer = null; }
    function stepOnce() { pause(); if (runner && runner.st.finished) stop(true); if (!program.length) return; tick(); }
    function stop(resetRobot) { clearInterval(timer); timer = null; if (resetRobot) { runner = null; highlight(null); } }

    root.addEventListener('keydown', function (e) {
      if (e.target !== root) return;
      var k = e.key.toLowerCase(), map = { f: 'F', w: 'F', '2': 'F2', '4': 'F4', q: 'L', e: 'R', r: 'REP', b: 'BRK' };
      if (map[k] && pz.palette.indexOf(map[k]) >= 0) { addBlock(map[k]); e.preventDefault(); }
      else if (k === 'enter') { play(); e.preventDefault(); }
      else if (k === ' ') { stepOnce(); e.preventDefault(); }
      else if (k === 'backspace') { var l = getList(target); if (l.length) edit(function () { l.pop(); }); e.preventDefault(); }
      else if (k === 'z') { if (history.length) { program = JSON.parse(history.pop()); stop(true); persist(); draw(); } e.preventDefault(); }
    });

    T.append(root, [head, E('div.maze-grid',
      E('div.maze-left', mapTabs, board, controls, bothB),
      E('div.maze-right', E('h4', '내 코드'), progBox, editRow, E('h4', '블록 추가'), palette, stats))]);
    root.appendChild(result);
    root.appendChild(E('p.kbd-help', '키보드: 이 상자를 클릭한 뒤 ' + pz.palette.map(function (c) { return KEYS[c] + '=' + LABEL[c]; }).join(', ') + ', Enter=실행, Space=한 단계, Backspace=마지막 블록 지우기, Z=되돌리기'));
    root.appendChild(E('div.row.wrap', hintB));
    root.appendChild(hintBox);
    root.appendChild(teacherRow);
    host.appendChild(root);
    draw();
    return { destroy: function () { clearInterval(timer); } };
  };
})();
