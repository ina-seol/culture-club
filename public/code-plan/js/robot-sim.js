/* ROBOT LAB — 자체 시뮬레이터 (실제 SPIKE Prime 제어 아님)
   · 포트 개념도 · 거리 센서 조건문 시뮬레이터(R4) · 미션 매트 격자 시뮬레이터 · 보정값 기록
   매트 좌표: (x,y), 좌상단 (0,0), 칸 30cm. 로봇 중심의 격자 이동만 표현하며 실제 회전 반경은 검증하지 못함. */
(function () {
  'use strict';
  var T = (globalThis.TCP = globalThis.TCP || {});
  var DIRS = ['N', 'E', 'S', 'W'], DV = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
  var DNAME = { N: '북쪽', E: '동쪽', S: '남쪽', W: '서쪽' };
  var CELL = 30;

  T.MATS = {
    matA: { id: 'matA', name: '미션 매트 A (4×5)', w: 4, h: 5, start: { x: 1, y: 4, d: 'N' }, goal: { x: 1, y: 0 }, obstacles: [[1, 2]], maxActions: 9,
      note: '출발 (1,4) 북쪽 · 장애물 (1,2) · 목표 (1,0) · 칸 30cm → 실제 크기 120×150cm' },
    matB: { id: 'matB', name: '미션 B 직선 매트 (1×4)', w: 1, h: 4, start: { x: 0, y: 3, d: 'N' }, via: [0, 1], goal: { x: 0, y: 3 }, obstacles: [],
      note: '출발 (0,3) 북쪽 · 60cm 앞 (0,1)이 물자 구역 · 다시 출발점으로 복귀' },
    matF: { id: 'matF', name: '미션 F 빈 매트 (4×4)', w: 4, h: 4, start: { x: 0, y: 3, d: 'E' }, goal: null, obstacles: [],
      note: '출발 (0,3) 동쪽 · 암호 숫자를 동→북→서 칸 수로 해석' },
    blank: { id: 'blank', name: '빈 매트 (5×5 편집용)', w: 5, h: 5, start: { x: 0, y: 4, d: 'N' }, goal: { x: 4, y: 0 }, obstacles: [] }
  };

  /* ---------- 매트 엔진 ---------- */
  // cmd: {t:'FWD'|'BACK', cm} | {t:'L'} | {t:'R'} | {t:'WAIT', s}
  function cmdText(c) {
    if (c.t === 'FWD') return '앞으로 ' + c.cm + 'cm';
    if (c.t === 'BACK') return '뒤로 ' + c.cm + 'cm';
    if (c.t === 'L') return '왼쪽 직각 회전';
    if (c.t === 'R') return '오른쪽 직각 회전';
    if (c.t === 'WAIT') return c.s + '초 기다리기';
    return '?';
  }
  T.cmdText = cmdText;
  function blocked(mat, x, y) {
    if (x < 0 || y < 0 || x >= mat.w || y >= mat.h) return 'out';
    return mat.obstacles.some(function (o) { return o[0] === x && o[1] === y; }) ? 'obstacle' : null;
  }
  T.runMat = function (mat, cmds) {
    var st = { x: mat.start.x, y: mat.start.y, d: mat.start.d }, path = [[st.x, st.y]], log = [], fwd = 0, crashed = null, offGrid = null, viaHit = false;
    for (var i = 0; i < cmds.length && !crashed; i++) {
      var c = cmds[i];
      if (c.t === 'L' || c.t === 'R') { st.d = DIRS[(DIRS.indexOf(st.d) + (c.t === 'R' ? 1 : 3)) % 4]; log.push({ i: i, x: st.x, y: st.y, d: st.d }); continue; }
      if (c.t === 'WAIT') { log.push({ i: i, x: st.x, y: st.y, d: st.d }); continue; }
      if (c.cm % CELL !== 0 && !offGrid) offGrid = i;
      var n = Math.round(c.cm / CELL), sign = c.t === 'BACK' ? -1 : 1, v = DV[st.d];
      if (c.t === 'FWD') fwd += c.cm;
      for (var k = 0; k < n; k++) {
        var nx = st.x + v[0] * sign, ny = st.y + v[1] * sign, b = blocked(mat, nx, ny);
        if (b) { crashed = { i: i, at: [nx, ny], kind: b }; break; }
        st.x = nx; st.y = ny; path.push([nx, ny]);
        if (mat.via && nx === mat.via[0] && ny === mat.via[1]) viaHit = true;
      }
      log.push({ i: i, x: st.x, y: st.y, d: st.d });
    }
    var atGoal = !crashed && mat.goal && st.x === mat.goal.x && st.y === mat.goal.y && (!mat.via || viaHit);
    var actions = cmds.length;
    var over = mat.maxActions && actions > mat.maxActions;
    return { final: st, path: path, log: log, crashed: crashed, offGrid: offGrid, fwd: fwd, actions: actions, ok: !!atGoal && !over, atGoal: !!atGoal, over: !!over, viaHit: viaHit };
  };

  /* ---------- 거리 센서 R4 엔진 ---------- */
  // obstacle: 출발 때 센서 앞 거리(cm), null=장애물 없음. 반환: 정지 위치와 정지 때 거리
  T.simulateR4 = function (obstacle, threshold, stepCm, maxIter) {
    threshold = threshold == null ? 20 : threshold; stepCm = stepCm || 5; maxIter = maxIter || 24;
    var pos = 0, trace = [];
    for (var i = 1; i <= maxIter; i++) {
      var dist = obstacle == null ? null : obstacle - pos;
      if (dist != null && dist <= threshold) { trace.push({ i: i, pos: pos, dist: dist, act: 'STOP' }); return { pos: pos, gap: dist, iter: i, reason: '거리 ' + dist + 'cm ≤ ' + threshold + 'cm → 정지', trace: trace, crashed: false }; }
      trace.push({ i: i, pos: pos, dist: dist, act: 'GO 5cm' });
      pos += stepCm;
      if (obstacle != null && pos >= obstacle) return { pos: pos, gap: 0, iter: i, reason: '충돌', trace: trace, crashed: true };
    }
    return { pos: pos, gap: obstacle == null ? null : obstacle - pos, iter: maxIter, reason: '반복 ' + maxIter + '회 끝 → 정지 (최대 ' + pos + 'cm)', trace: trace, crashed: false };
  };

  /* ---------- 포트 개념도 ---------- */
  T.portDiagramSVG = function () {
    return '<svg viewBox="0 0 520 330" class="port-svg" role="img" aria-label="캠프 기준 포트 연결 개념도: 허브 C 왼쪽 바퀴 모터, D 오른쪽 바퀴 모터, E 앞쪽 거리 센서, F 바닥 컬러 센서">' +
      '<rect x="185" y="95" width="150" height="150" rx="18" class="hub"/><text x="260" y="165" class="lbl-big">허브</text><text x="260" y="190" class="lbl">(위에서 본 모습)</text>' +
      '<g class="port"><rect x="165" y="115" width="22" height="22"/><text x="150" y="132">A</text></g>' +
      '<g class="port"><rect x="165" y="160" width="22" height="22"/><text x="150" y="177">C</text></g>' +
      '<g class="port"><rect x="165" y="205" width="22" height="22"/><text x="150" y="222">E</text></g>' +
      '<g class="port"><rect x="333" y="115" width="22" height="22"/><text x="370" y="132">B</text></g>' +
      '<g class="port"><rect x="333" y="160" width="22" height="22"/><text x="370" y="177">D</text></g>' +
      '<g class="port"><rect x="333" y="205" width="22" height="22"/><text x="370" y="222">F</text></g>' +
      '<rect x="20" y="150" width="90" height="44" rx="8" class="dev motor"/><text x="65" y="170" class="lbl">C 왼쪽</text><text x="65" y="186" class="lbl">바퀴 모터</text><path d="M110 172 H165" class="wire"/>' +
      '<rect x="410" y="150" width="90" height="44" rx="8" class="dev motor"/><text x="455" y="170" class="lbl">D 오른쪽</text><text x="455" y="186" class="lbl">바퀴 모터</text><path d="M355 171 H410" class="wire"/>' +
      '<rect x="200" y="12" width="120" height="44" rx="8" class="dev sensor"/><text x="260" y="32" class="lbl">E 거리 센서</text><text x="260" y="48" class="lbl">(앞을 봄 ▲)</text><path d="M165 216 H130 V34 H200" class="wire"/>' +
      '<rect x="200" y="272" width="120" height="44" rx="8" class="dev sensor"/><text x="260" y="292" class="lbl">F 컬러 센서</text><text x="260" y="308" class="lbl">(바닥을 봄 ▼)</text><path d="M355 216 H390 V294 H320" class="wire"/>' +
      '<text x="260" y="82" class="lbl front">▲ 로봇 앞쪽</text></svg>';
  };

  /* ---------- 거리 센서 화면 ---------- */
  T.mountSensorSim = function (host) {
    var E = T.el;
    var dist = E('input', { type: 'range', min: '0', max: '200', value: '80', 'aria-label': '거리 센서 값(cm)' });
    var thr = E('input', { type: 'number', min: '5', max: '100', value: '20', 'aria-label': '정지 기준(cm)', style: { width: '5em' } });
    var fault = E('input', { type: 'checkbox' });
    var big = E('div.gostop', { 'aria-live': 'polite' });
    var flow = E('ol.flow');
    function upd() {
      var d = +dist.value, t = +thr.value || 20, f = fault.checked;
      var state = f ? 'FAULT' : d <= t ? 'STOP' : 'GO';
      big.className = 'gostop ' + state.toLowerCase();
      big.textContent = state === 'GO' ? '▶ GO · 앞으로 5cm' : state === 'STOP' ? '■ STOP · 정지 후 반복 끝내기' : '⚠ 센서 확인 · 즉시 정지';
      flow.innerHTML = '';
      [['센서 값 읽기', f ? '값 없음/비정상' : d + 'cm', true],
       ['만약 센서 값이 없거나 비정상이면 → 정지, 반복 끝내기', f ? '예 → 실행' : '아니오', f],
       ['만약 거리 ≤ ' + t + 'cm 이면 → 정지, 반복 끝내기', f ? '건너뜀' : (d <= t ? '예 → 실행' : '아니오'), !f && d <= t],
       ['아니면 → 앞으로 5cm', f || d <= t ? '건너뜀' : '실행', !f && d > t]].forEach(function (s) {
        flow.appendChild(E('li' + (s[2] ? '.on' : ''), E('span', s[0]), E('b', s[1])));
      });
    }
    [dist, thr, fault].forEach(function (n) { n.addEventListener('input', upd); });
    var dv = E('output', '80cm');
    dist.addEventListener('input', function () { dv.textContent = dist.value + 'cm'; });

    // R4 주행 시뮬레이션
    var obsSel = E('select', { 'aria-label': '장애물 위치' }, E('option', { value: '60' }, '장애물 60cm'), E('option', { value: '90' }, '장애물 90cm'), E('option', { value: '' }, '장애물 없음'));
    var track = E('div.track');
    var out = E('div.result', { 'aria-live': 'polite' });
    var runB = E('button.btn.primary', { type: 'button' }, '▶ R4 시뮬레이션');
    var anim = null;
    function drawTrack(pos, obs) {
      var W = 150; // cm 표시 범위
      track.innerHTML = '';
      var svgT = '<svg viewBox="0 0 640 90" role="img" aria-label="직선 주행 트랙"><line x1="20" y1="60" x2="620" y2="60" class="rail"/>';
      for (var c = 0; c <= W; c += 30) svgT += '<line x1="' + (20 + c * 4) + '" y1="55" x2="' + (20 + c * 4) + '" y2="65" class="tick"/><text x="' + (20 + c * 4) + '" y="82" class="tick-t">' + c + '</text>';
      if (obs != null) svgT += '<rect x="' + (20 + obs * 4) + '" y="22" width="16" height="38" class="obs"/><text x="' + (28 + obs * 4) + '" y="16" class="tick-t">장애물</text>';
      svgT += '<rect x="' + (20 + pos * 4 - 44) + '" y="34" width="44" height="22" rx="5" class="car"/><circle cx="' + (20 + pos * 4) + '" cy="45" r="4" class="eye"/></svg>';
      track.innerHTML = svgT;
    }
    runB.onclick = function () {
      clearInterval(anim);
      var obs = obsSel.value === '' ? null : +obsSel.value, t = +thr.value || 20;
      var r = T.simulateR4(obs, t, 5, 24), k = 0;
      out.textContent = '실행 중…'; out.className = 'result';
      anim = setInterval(function () {
        var s = r.trace[k];
        if (!s) {
          clearInterval(anim);
          drawTrack(r.pos, obs);
          out.textContent = (r.crashed ? '✘ ' : '✔ ') + r.reason + ' · 이동 ' + r.pos + 'cm' + (r.gap != null ? ' · 정지 때 센서~장애물 ' + r.gap + 'cm' : '') +
            (r.gap != null && !r.crashed ? (r.gap >= 10 && r.gap <= 25 ? ' (목표 10~25cm 안)' : ' (목표 10~25cm 밖)') : '');
          out.className = 'result ' + (r.crashed ? 'bad' : 'ok');
          return;
        }
        drawTrack(s.pos, obs);
        dist.value = s.dist == null ? 200 : Math.max(0, s.dist); dv.textContent = (s.dist == null ? '감지 없음' : s.dist + 'cm'); fault.checked = false; upd();
        k++;
      }, (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ? 60 : 160);
    };
    host.appendChild(E('div.sensor-sim',
      E('div.sensor-ctrl',
        E('label.block', '거리 센서 E 값 ', dv, dist),
        E('label', '정지 기준 거리 ', thr, ' cm'),
        E('label.check', fault, ' 센서 값 없음/비정상 상황 만들기'),
        big),
      E('div', E('h4', '조건문 흐름 (지금 실행되는 줄이 강조돼요)'), flow)));
    host.appendChild(E('div.r4', E('h4', 'R4 자동 정지 주행 (5cm씩, 최대 24회)'), E('div.row.wrap', obsSel, runB), track, out,
      E('p.small', '가상 시뮬레이션이에요. 실제 센서는 물체 크기·반사·각도·배터리·바닥 미끄러짐에 따라 값이 달라지므로 꼭 실제로 두 번 측정하세요.')));
    upd(); drawTrack(0, 60);
    return { destroy: function () { clearInterval(anim); } };
  };

  /* ---------- 매트 시뮬레이터 화면 ---------- */
  T.mountMatSim = function (host, presetId, opts) {
    opts = opts || {};
    var E = T.el, key = 'mat.' + (opts.key || presetId);
    var mat = JSON.parse(JSON.stringify(T.MATS[presetId]));
    var saved = T.rec(key);
    var cmds = saved && saved.cmds ? saved.cmds : [];
    if (saved && saved.mat && opts.editable) mat = saved.mat;
    var history = [], editMode = 'obstacle', result = null, showAns = false, anim = null, animStep = null;
    var ans = T.ANSWERS && T.ANSWERS.mats && T.ANSWERS.mats[presetId];
    function persist() { T.rec(key, { cmds: cmds, mat: opts.editable ? mat : undefined }); }
    function edit(fn) { history.push(JSON.stringify({ c: cmds, m: mat })); fn(); result = null; animStep = null; persist(); draw(); }
    var board = E('div.mat-board'), list = E('ol.cmds'), stats = E('div.maze-stats'), out = E('div.result', { 'aria-live': 'polite' });
    var cmIn = E('input', { type: 'number', value: '30', step: '30', min: '0', max: '300', style: { width: '5em' }, 'aria-label': '거리(cm)' });
    var b = function (label, fn, cls) { return E('button.btn' + (cls ? '.' + cls : ''), { type: 'button', onclick: fn }, label); };
    var pal = E('div.palette',
      b('앞으로 30cm', function () { add({ t: 'FWD', cm: 30 }); }), b('앞으로 60cm', function () { add({ t: 'FWD', cm: 60 }); }),
      b('앞으로 90cm', function () { add({ t: 'FWD', cm: 90 }); }), b('뒤로 30cm', function () { add({ t: 'BACK', cm: 30 }); }),
      b('뒤로 60cm', function () { add({ t: 'BACK', cm: 60 }); }),
      b('↺ 왼쪽 직각', function () { add({ t: 'L' }); }), b('↻ 오른쪽 직각', function () { add({ t: 'R' }); }),
      b('2초 기다리기', function () { add({ t: 'WAIT', s: 2 }); }),
      E('span.inline', cmIn, b('앞 직접', function () { add({ t: 'FWD', cm: +cmIn.value || 0 }); }), b('뒤 직접', function () { add({ t: 'BACK', cm: +cmIn.value || 0 }); })));
    function add(c) { edit(function () { cmds.push(c); }); }
    var editBar = null;
    if (opts.editable) {
      var modeSel = E('select', { 'aria-label': '매트 편집 도구' }, E('option', { value: 'obstacle' }, '칸 클릭: 장애물 놓기/빼기'), E('option', { value: 'start' }, '칸 클릭: 출발 위치'), E('option', { value: 'goal' }, '칸 클릭: 목표 위치'));
      modeSel.onchange = function () { editMode = modeSel.value; };
      var dirSel = E('select', { 'aria-label': '출발 방향' }, DIRS.map(function (d) { return E('option', { value: d, selected: mat.start.d === d }, '출발 방향 ' + DNAME[d]); }));
      dirSel.onchange = function () { edit(function () { mat.start.d = dirSel.value; }); };
      var wIn = E('input', { type: 'number', min: '2', max: '8', value: String(mat.w), style: { width: '4em' }, 'aria-label': '열 수' });
      var hIn = E('input', { type: 'number', min: '2', max: '8', value: String(mat.h), style: { width: '4em' }, 'aria-label': '행 수' });
      var sizeB = b('크기 바꾸기', function () { edit(function () { mat.w = Math.min(8, Math.max(2, +wIn.value)); mat.h = Math.min(8, Math.max(2, +hIn.value)); mat.obstacles = mat.obstacles.filter(function (o) { return o[0] < mat.w && o[1] < mat.h; }); }); });
      editBar = E('div.row.wrap', modeSel, dirSel, E('span.inline', '열 ', wIn, ' 행 ', hIn), sizeB,
        b('매트 A로 되돌리기', function () { if (confirm('매트를 미션 매트 A 배치로 되돌릴까요?')) edit(function () { mat = JSON.parse(JSON.stringify(T.MATS.matA)); }); }));
    }
    function cellClick(x, y) {
      if (!opts.editable) return;
      edit(function () {
        if (editMode === 'obstacle') {
          var i = mat.obstacles.findIndex(function (o) { return o[0] === x && o[1] === y; });
          if (i >= 0) mat.obstacles.splice(i, 1); else if (!(mat.start.x === x && mat.start.y === y)) mat.obstacles.push([x, y]);
        } else if (editMode === 'start') { mat.start.x = x; mat.start.y = y; }
        else { mat.goal = { x: x, y: y }; }
      });
    }
    function drawBoard() {
      var cs = 70, S = T.svg, W = mat.w * cs, H = mat.h * cs;
      var r = result || T.runMat(mat, animStep == null ? [] : cmds.slice(0, animStep));
      var g = S('svg', { viewBox: '-30 -30 ' + (W + 40) + ' ' + (H + 40), class: 'maze-svg', role: 'img', 'aria-label': mat.name });
      for (var x = 0; x < mat.w; x++) g.appendChild(S('text', { x: x * cs + cs / 2, y: -10, class: 'axis' }, [String(x)]));
      for (var y = 0; y < mat.h; y++) g.appendChild(S('text', { x: -14, y: y * cs + cs / 2 + 5, class: 'axis' }, [String(y)]));
      for (y = 0; y < mat.h; y++) for (x = 0; x < mat.w; x++) (function (x, y) {
        var ob = blocked(mat, x, y) === 'obstacle';
        var c = S('rect', { x: x * cs + 1, y: y * cs + 1, width: cs - 2, height: cs - 2, rx: 6, class: ob ? 'cell wall' : 'cell' + (opts.editable ? ' editable' : '') });
        if (opts.editable) c.addEventListener('click', function () { cellClick(x, y); });
        g.appendChild(c);
        if (ob) g.appendChild(S('text', { x: x * cs + cs / 2, y: y * cs + cs / 2 + 5, class: 'wall-t' }, ['장애물']));
      })(x, y);
      if (mat.via) g.appendChild(S('text', { x: mat.via[0] * cs + cs / 2, y: mat.via[1] * cs + cs / 2 + 5, class: 'via-t' }, ['물자 구역']));
      if (mat.goal) g.appendChild(S('text', { x: mat.goal.x * cs + cs / 2, y: mat.goal.y * cs + cs - 8, class: 'goal-t' }, ['★ 목표']));
      if (showAns && ans && ans.path) g.appendChild(S('polyline', { points: [[mat.start.x, mat.start.y]].concat(ans.path).map(function (p) { return (p[0] * cs + cs / 2) + ',' + (p[1] * cs + cs / 2); }).join(' '), class: 'ans-path' }));
      if (r.path.length > 1) g.appendChild(S('polyline', { points: r.path.map(function (p) { return (p[0] * cs + cs / 2) + ',' + (p[1] * cs + cs / 2); }).join(' '), class: 'trail' }));
      var st = r.final, rot = { N: 0, E: 90, S: 180, W: 270 }[st.d];
      g.appendChild(S('g', { transform: 'translate(' + (st.x * cs + cs / 2) + ',' + (st.y * cs + cs / 2) + ') rotate(' + rot + ')', class: 'bot' + (r.crashed ? ' crashed' : '') }, [
        S('rect', { x: -18, y: -16, width: 36, height: 34, rx: 6, class: 'bot-body' }), S('path', { d: 'M0 -26 L11 -10 L-11 -10 Z', class: 'bot-nose' }),
        S('rect', { x: -22, y: -12, width: 5, height: 24, class: 'bot-wheel' }), S('rect', { x: 17, y: -12, width: 5, height: 24, class: 'bot-wheel' })]));
      if (r.crashed) g.appendChild(S('text', { x: r.crashed.at[0] * cs + cs / 2, y: r.crashed.at[1] * cs + cs / 2 + 8, class: 'crash-t' }, ['✕ 충돌']));
      board.innerHTML = ''; board.appendChild(g);
      board.appendChild(E('p.maze-legend', mat.note || ''));
      stats.innerHTML = '';
      stats.appendChild(E('span.stat' + (mat.maxActions && cmds.length > mat.maxActions ? '.over' : ''), '동작 블록 ' + cmds.length + (mat.maxActions ? ' / 최대 ' + mat.maxActions : '')));
      stats.appendChild(E('span.stat', '전진 합계 ' + T.runMat(mat, cmds).fwd + 'cm'));
      stats.appendChild(E('span.stat', '로봇: (' + st.x + ',' + st.y + ') ' + DNAME[st.d]));
    }
    function drawList() {
      list.innerHTML = '';
      if (!cmds.length) list.appendChild(E('li.empty', '아래 버튼으로 명령을 추가하세요.'));
      cmds.forEach(function (c, i) {
        list.appendChild(E('li' + (animStep === i + 1 ? '.running' : ''), E('span', (i + 1) + '. ' + cmdText(c)),
          E('button.mini.del', { type: 'button', 'aria-label': cmdText(c) + ' 지우기', onclick: function () { edit(function () { cmds.splice(i, 1); }); } }, '×')));
      });
    }
    function draw() { drawBoard(); drawList(); }
    function run() {
      clearInterval(anim);
      var full = T.runMat(mat, cmds);
      result = null; animStep = 0; out.textContent = ''; out.className = 'result';
      anim = setInterval(function () {
        animStep++;
        draw();
        var part = T.runMat(mat, cmds.slice(0, animStep));
        if (part.crashed || animStep >= cmds.length) {
          clearInterval(anim); result = full; animStep = null; draw();
          var msg;
          if (full.crashed) msg = '✘ ' + (full.crashed.i + 1) + '번째 명령에서 ' + (full.crashed.kind === 'out' ? '매트 밖으로 나가려 함' : '장애물 (' + full.crashed.at.join(',') + ')에 충돌');
          else if (!mat.goal) msg = '도착: (' + full.final.x + ',' + full.final.y + ') ' + DNAME[full.final.d] + ' · 동작 ' + full.actions + '개 · 전진 ' + full.fwd + 'cm';
          else if (full.ok) msg = '✔ 목표 도착! 동작 ' + full.actions + '개 · 전진 합계 ' + full.fwd + 'cm';
          else if (full.atGoal && full.over) msg = '✘ 목표에 도착했지만 동작 블록이 ' + full.actions + '개로 제한(' + mat.maxActions + ')을 넘었어요.';
          else if (mat.via && !full.viaHit) msg = '✘ 물자 구역을 거치지 않았어요.';
          else msg = '✘ 목표에 도착하지 못했어요. 현재 (' + full.final.x + ',' + full.final.y + ') ' + DNAME[full.final.d];
          if (full.offGrid != null) msg += ' · 주의: ' + (full.offGrid + 1) + '번째 명령 거리가 30cm 단위가 아니어서 칸에 맞춰 반올림했어요.';
          out.textContent = msg; out.className = 'result ' + (msg[0] === '✔' ? 'ok' : msg[0] === '✘' ? 'bad' : '');
        }
      }, (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ? 120 : 450);
    }
    var teacherRow = E('div.row.wrap.teacher-only');
    if (ans) {
      var ansBox = E('div.answer-box', { hidden: true }, E('p', E('strong', '정답 명령: '), ans.cmds.map(cmdText).join(' → ')), E('p', ans.why));
      teacherRow.appendChild(b('교사: 정답 경로 표시/숨김', function () { showAns = !showAns; ansBox.hidden = !showAns; draw(); }));
      teacherRow.appendChild(b('교사: 정답 명령 불러오기', function () { edit(function () { cmds = JSON.parse(JSON.stringify(ans.cmds)); }); }));
      teacherRow.appendChild(ansBox);
    }
    host.appendChild(E('div.mat-sim',
      editBar,
      E('div.maze-grid',
        E('div.maze-left', board, E('div.row.wrap', b('▶ 실행', run, 'primary'), b('↺ 처음 위치', function () { clearInterval(anim); result = null; animStep = null; draw(); }))),
        E('div.maze-right', E('h4', '명령 순서 (Word Blocks 레시피)'), list,
          E('div.row.wrap', b('↶ 되돌리기', function () { if (history.length) { var h = JSON.parse(history.pop()); cmds = h.c; mat = h.m; result = null; persist(); draw(); } }),
            b('모두 지우기', function () { if (cmds.length && confirm('명령을 모두 지울까요?')) edit(function () { cmds = []; }); })),
          E('h4', '명령 추가'), pal, stats)),
      out,
      E('p.small', '로봇 중심이 칸 중앙에서 칸 중앙으로 움직이는 것만 보여 줘요. 실제 로봇의 폭, 회전 반경, 바퀴 미끄러짐은 검증하지 못해요. 실제 주행으로 꼭 확인하세요.'),
      teacherRow));
    draw();
    return { destroy: function () { clearInterval(anim); } };
  };

  /* ---------- 보정값 기록 ---------- */
  T.mountCalibration = function (host) {
    var E = T.el, key = 'robot.calib', d = T.rec(key) || {};
    var rows = [
      ['fwd30', '"앞으로 30cm" 블록 실행 → 실제 이동 거리', 'cm'],
      ['fwd30b', '두 번째 측정', 'cm'],
      ['turnSet', '로봇 몸체가 90° 돌게 한 회전 설정값 (블록에 넣은 값)', '설정값'],
      ['turnReal', '그 설정값으로 실제 돈 각도 (각도기/매트 선으로 확인)', '°'],
      ['motorDir', '앞으로 갈 때 C·D 모터 방향이 맞는가? (반대면 어떻게 고쳤나)', ''],
      ['battery', '허브 배터리 상태', '']
    ];
    var tbl = E('table.sheet', E('caption', '모둠 ' + T.team() + ' 로봇 보정 기록 (모터의 각도와 로봇 몸체의 회전 각도는 달라요)'), E('tbody', rows.map(function (r) {
      var inp = E('input', { type: 'text', value: d[r[0]] || '', 'aria-label': r[1] });
      inp.addEventListener('input', function () { d[r[0]] = inp.value; T.rec(key, d); });
      return E('tr', E('th', r[1]), E('td', inp, ' ', r[2]));
    })));
    host.appendChild(E('div.table-wrap', tbl));
  };

  /* ---------- 매트 인쇄 가이드 ---------- */
  T.printMatGuide = function () {
    T.print('미션 매트 A 제작 가이드', function (root) {
      var E = T.el, m = T.MATS.matA;
      var page = E('section.print-page');
      page.appendChild(E('h1', '미션 매트 A 제작 가이드 (4열 × 5행, 칸 30cm)'));
      page.appendChild(E('p', '완성 크기: 가로 120cm × 세로 150cm. 아래 그림은 축척 1:20 (그림 1cm = 실제 20cm, 칸 한 변 1.5cm).'));
      var cs = 30, svg = '<svg viewBox="-25 -22 155 182" style="width:7.75cm;height:9.1cm"><g font-size="6" text-anchor="middle">';
      for (var y = 0; y < m.h; y++) for (var x = 0; x < m.w; x++) {
        var ob = m.obstacles.some(function (o) { return o[0] === x && o[1] === y; });
        svg += '<rect x="' + x * cs + '" y="' + y * cs + '" width="' + cs + '" height="' + cs + '" fill="' + (ob ? '#999' : '#fff') + '" stroke="#000" stroke-width="0.6"/>';
        svg += '<text x="' + (x * cs + 15) + '" y="' + (y * cs + 17) + '">(' + x + ',' + y + ')</text>';
      }
      svg += '<text x="' + (m.start.x * cs + 15) + '" y="' + (m.start.y * cs + 26) + '" font-weight="bold">출발 ▲</text>';
      svg += '<text x="' + (m.goal.x * cs + 15) + '" y="' + (m.goal.y * cs + 26) + '" font-weight="bold">★ 목표</text>';
      svg += '<text x="' + (m.obstacles[0][0] * cs + 15) + '" y="' + (m.obstacles[0][1] * cs + 26) + '">장애물</text>';
      svg += '<text x="60" y="-12">← 120cm →</text><text x="-22" y="75" transform="rotate(-90 -22 75)">← 150cm →</text></g></svg>';
      page.appendChild(E('div', { html: svg }));
      page.appendChild(E('h2', '현장 제작 방법 (추천: 마스킹 테이프)'));
      page.appendChild(E('ol', ['바닥에 120×150cm 직사각형을 줄자로 재고 네 모서리를 테이프로 표시합니다.', '가로 30cm 간격으로 세로선 3개, 세로 30cm 간격으로 가로선 4개를 붙입니다.', '각 칸에 아래 "칸 표지 카드"를 놓아 좌표를 표시합니다.', '(1,2) 칸에 장애물(폼보드 상자 등, 높이 10cm 이상 권장)을 둡니다.', '로봇 폭과 회전 반경을 재 보고, 회전할 때 칸을 많이 벗어나면 칸을 35~40cm로 키우고 그 값을 기록합니다.', 'A4 분할 인쇄를 쓰려면 칸 하나(30cm)가 A4보다 크므로, 칸 표지 카드를 칸 중앙에 붙이는 방식으로 대신합니다.'].map(function (t) { return E('li', t); })));
      root.appendChild(page);
      var cards = E('section.print-page.cell-cards');
      for (var yy = 0; yy < m.h; yy++) for (var xx = 0; xx < m.w; xx++) {
        var label = '(' + xx + ',' + yy + ')';
        var extra = (xx === m.start.x && yy === m.start.y) ? '출발 ▲북쪽' : (xx === m.goal.x && yy === m.goal.y) ? '★ 목표' : m.obstacles.some(function (o) { return o[0] === xx && o[1] === yy; }) ? '장애물' : '';
        cards.appendChild(E('div.cell-card', E('b', label), extra ? E('span', extra) : null));
      }
      root.appendChild(E('h2.print-only-h', '칸 표지 카드 (잘라서 칸 중앙에 붙이기)'));
      root.appendChild(cards);
    });
  };
})();
