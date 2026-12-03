/* THE CODE PLAN — 수업 발표 슬라이드 (전자칠판·프로젝터 16:9)
   · 단계마다 [도입 슬라이드] + 내용을 제목·도구 단위로 나눈 [활동 슬라이드 여러 장] (+ 휴식 슬라이드)
   · 슬라이드 내용은 화면에 맞게 자동으로 줄여 스크롤 없이 보이게 함
   · ✏️ 펜(판서) · 형광펜 · 지우개, ⬜ 빈 칠판, 📝 교사 노트, ⏱ 단계 타이머, ☰ 목차
   · 이동: 하단 ‹ ›, ←/→, PageUp/PageDown(프레젠터 리모컨), 손가락 스와이프
   명세 9절: 홈(타이틀·5일 로드맵·교사 준비 체크·학생 시작), 일차 목차, 하단 이전·다음·현재 차시, 전체화면, 프로젝터 모드, 글자 크기 */
(function () {
  'use strict';
  var T = globalThis.TCP, E = T.el;
  T.load();
  if (T.IS_STUDENT_BUILD()) T.state.settings.mode = 'student';

  /* ---------- 활동 내용을 발표 슬라이드 단위로 나누기 ---------- */
  // 혼자 한 장을 차지하는 도구·양식
  var TOOL = { maze: 1, entryDemo: 1, entryLayout: 1, recipe: 1, testSheet: 1, presentTimer: 1, calib: 1, matSim: 1, sensorSim: 1, monsterRound1: 1, monsterTMGuide: 1, aiRecord: 1, aiCompare: 1, monsterGallery: 1, monsterRules: 1, monsterSorter: 1, missionGallery: 1, missionForm: 1, exchange: 1, challenge: 1, scoreboard: 1, pieces: 1, importMission: 1, record: 1, pieceAward: 1, submit: 1 };
  var WTITLE = { entryDemo: '완성 게임 체험 (참고 데모)', entryLayout: '오브젝트 배치표', testSheet: '필수 테스트 기록', presentTimer: '발표 타이머', calib: '보정값 기록', matSim: '미션 매트 시뮬레이터', sensorSim: '거리 센서 시뮬레이터', monsterTMGuide: '티처블 머신으로 학습하기', aiRecord: 'AI 예측 기록', aiCompare: '재학습 전후 비교', monsterGallery: '몬스터 카드', monsterRules: '비밀 분류 기준 고르기', monsterSorter: '분류해 보기', missionGallery: '예시 미션 6가지', missionForm: '미션 설계서', exchange: '미션 교환표', challenge: '도전 기록', scoreboard: '평가와 시상', pieces: '코드 피스 현황', importMission: '받은 미션 열기', record: '📝 기록하기', pieceAward: '피스 획득', submit: '📤 클래스룸에 제출' };
  var chunkCache = {};
  function chunksOf(s) {
    if (chunkCache[s.id]) return chunkCache[s.id];
    var tpl = document.createElement('template');
    tpl.innerHTML = s.body;
    var out = [], cur = null;
    function flush() { if (cur && cur.html.length) out.push(cur); cur = null; }
    function start(title) { flush(); cur = { kind: 'act', title: title || null, html: [], len: 0 }; }
    [].forEach.call(tpl.content.childNodes, function (n) {
      if (n.nodeType === 3) { if (!n.textContent.trim()) return; var p = document.createElement('p'); p.textContent = n.textContent.trim(); n = p; }
      if (n.nodeType !== 1) return;
      var txt = n.textContent.trim();
      if (n.matches('p.badge.soft') && /휴식|쉬는 시간/.test(txt)) { flush(); out.push({ kind: 'break', title: '쉬는 시간', text: txt }); return; }
      if (n.tagName === 'H3') { start(txt); return; }
      var w = n.matches('[data-w]') ? n : n.querySelector('[data-w]');
      var wName = w && w.dataset.w;
      if (wName && TOOL[wName]) {
        var heading = cur && cur.title && !cur.html.length ? cur.title : null;
        if (!heading || cur.html.length) flush(); else cur = null;
        if (wName === 'recipe' && n === w && w.dataset.steps && w.dataset.steps.indexOf(',') > 0) {
          w.dataset.steps.split(',').forEach(function (st) {
            var r = (T.RECIPES || []).filter(function (x) { return String(x.step) === st; })[0];
            out.push({ kind: 'act', tool: true, title: r ? 'STEP ' + String(r.step).padStart(2, '0') + ' · ' + r.title : heading, html: ['<div data-w="recipe" data-steps="' + st + '"></div>'] });
          });
          return;
        }
        if (wName === 'recipe' && n === w && w.dataset.steps) {
          var r1 = (T.RECIPES || []).filter(function (x) { return String(x.step) === w.dataset.steps; })[0];
          if (r1 && !heading) heading = 'STEP ' + String(r1.step).padStart(2, '0') + ' · ' + r1.title;
        }
        out.push({ kind: 'act', tool: true, title: heading || WTITLE[wName] || null, html: [n.outerHTML] });
        return;
      }
      // 도구 바로 뒤의 짧은 안내·링크는 그 도구 슬라이드 아래에 붙임
      var last = out[out.length - 1];
      if (!cur && last && last.tool && txt.length < 220 && (n.matches('p.small, p.row, p.badge') || n.tagName === 'P')) { last.html.push(n.outerHTML); return; }
      if (!cur) start(null);
      if (cur.len + txt.length > 520 && cur.html.length) start(cur.title ? cur.title : null);
      cur.html.push(n.outerHTML); cur.len += txt.length;
    });
    flush();
    if (!out.length) out.push({ kind: 'act', title: null, html: [] });
    chunkCache[s.id] = out;
    return out;
  }

  /* ---------- 슬라이드 목록 ---------- */
  var APPX = [
    { id: 'prep', title: '교사 사전 준비 체크', sub: '준비 체크 · 예산 가안 · 피스 현황', teacher: true },
    { id: 'library', title: '자료실', sub: '다운로드 · 인쇄' },
    { id: 'scores', title: '점수판 · 피스 · 교환표', sub: '' },
    { id: 'data', title: '저장 · 설정', sub: '기록은 이 기기의 브라우저에만 저장돼요' }
  ];
  function appxShown() { return APPX.filter(function (a) { return !a.teacher || T.isTeacherView(); }); }
  function slides() {
    var list = [{ id: 'home', kind: 'cover' }];
    if (T.isTeacherView()) list.push({ id: 'prep', kind: 'appx', appx: APPX[0] });
    T.DAYS.forEach(function (d) {
      list.push({ id: d.id, kind: 'day', day: d });
      d.screens.forEach(function (s, i) {
        var base = { day: d, screen: s, idx: i };
        var ch = chunksOf(s), intro = Object.assign({ id: d.id + '/' + (i + 1), kind: 'intro' }, base);
        // 단계가 휴식으로 시작하면 휴식 슬라이드를 도입 슬라이드 앞에 둠
        var lead = ch[0] && ch[0].kind === 'break' ? 1 : 0;
        if (lead) list.push(Object.assign({ id: d.id + '/' + (i + 1) + '.0', kind: 'break', chunk: ch[0], part: 0, parts: ch.length - 1 }, base));
        list.push(intro);
        ch.slice(lead).forEach(function (c, k) { list.push(Object.assign({ id: d.id + '/' + (i + 1) + '.' + (k + 1), kind: c.kind, chunk: c, part: k + 1, parts: ch.length - lead }, base)); });
      });
    });
    list.push({ id: 'end', kind: 'end' });
    APPX.slice(1).forEach(function (a) { list.push({ id: a.id, kind: 'appx', appx: a }); });
    return list;
  }
  var SL = slides();
  function current() {
    var h = (location.hash || '').replace(/^#\/?/, '') || 'home';
    return /\+$/.test(h) ? h.slice(0, -1) + '.1' : h;   // 예전 주소(day1/4+) 호환
  }
  function indexOf(id) { for (var i = 0; i < SL.length; i++) if (SL[i].id === id) return i; return -1; }
  function go(id) { if (current() === id) render(); else location.hash = '#/' + id; }
  function step(d) { var i = indexOf(current()); if (i < 0) i = 0; var j = Math.max(0, Math.min(SL.length - 1, i + d)); if (j !== i) go(SL[j].id); }
  T.go = go;

  /* ---------- 무대(16:9) ---------- */
  var app = document.getElementById('app');
  var toc = E('nav#toc', { 'aria-label': '일차 목차' });
  var stage = E('div#stage');
  var slideBox = E('main#main.slide', { tabindex: '-1' });
  var board = E('div.board', { hidden: true }, E('span.board-tag', '빈 칠판 · W 또는 Esc로 닫기'));
  var ink = E('canvas.ink', { 'aria-hidden': 'true' });
  var inkBar = E('div.ink-bar', { hidden: true, role: 'toolbar', 'aria-label': '펜 도구' });
  var bar = E('div.deckbar', { role: 'toolbar', 'aria-label': '슬라이드 도구' });
  var progress = E('div.progress', { 'aria-hidden': 'true' }, E('i'));
  var notes = E('aside#notes.notes', { hidden: true, 'aria-label': '교사 노트' });
  var overview = E('div#overview.overview', { hidden: true, role: 'dialog', 'aria-modal': 'true', 'aria-label': '전체 슬라이드' });
  var settings = E('div#settings.popover', { hidden: true, role: 'dialog', 'aria-label': '설정' });
  var scrim = E('div.toc-scrim', { onclick: closeToc });
  var timerBox = E('div.timer', { role: 'group', 'aria-label': '단계 타이머' });
  var more = E('button.more-hint', { type: 'button', hidden: true, onclick: function () { slideBox.scrollBy({ top: slideBox.clientHeight * 0.75, behavior: 'smooth' }); } }, '▼ 아래에 더 있어요');
  T.append(stage, [progress, slideBox, board, ink, more, notes, inkBar, bar]);
  T.append(app, [toc, scrim, stage, overview, settings]);

  function tocPinned() { return !!T.state.settings.tocPin && !T.state.settings.projector; }
  function closeToc() { document.body.classList.remove('toc-open'); }
  function fit() {
    var vw = window.innerWidth, vh = window.innerHeight, st = T.state.settings, s = (st.fontScale || 1) * (st.projector ? 1.08 : 1);
    var flow = vw < 760 || vw / vh < 1.1;
    document.body.classList.toggle('deck-flow', flow);
    document.body.classList.toggle('toc-pinned', !flow && tocPinned());
    if (flow) { stage.style.cssText = ''; toc.style.cssText = ''; document.documentElement.style.fontSize = 16 * s + 'px'; placeInk(); return; }
    var tw = tocPinned() ? Math.round(Math.max(220, Math.min(320, vw * 0.17))) : 0;
    var avail = vw - tw, w = Math.min(avail, vh * 16 / 9), h = w * 9 / 16;
    stage.style.cssText = 'width:' + w + 'px;height:' + h + 'px;left:' + (tw + (avail - w) / 2) + 'px;top:' + (vh - h) / 2 + 'px';
    toc.style.cssText = 'width:' + (tw || Math.round(Math.max(240, Math.min(340, vw * 0.2)))) + 'px;font-size:' + Math.max(14, Math.min(22, vh / 48)) + 'px';
    document.documentElement.style.fontSize = (h / 45) * s + 'px';   // 슬라이드 높이 = 45rem
    placeInk(); autofit();
  }
  window.addEventListener('resize', function () { fit(); setTimeout(autofit, 120); });
  function applySettings() {
    var st = T.state.settings;
    document.body.classList.toggle('student-view', !T.isTeacherView());
    document.body.classList.toggle('ink-save', !!st.inkSave);
    document.body.classList.toggle('projector', !!st.projector);
    fit();
  }
  T.applySettings = applySettings;
  function font(d) { var s = T.state.settings; s.fontScale = Math.round(Math.max(0.7, Math.min(1.6, (s.fontScale || 1) + d)) * 10) / 10; T.save(); fit(); T.toast('글자 크기 ' + Math.round(s.fontScale * 100) + '%'); }
  function toggleToc() {
    if (tocPinned()) { T.state.settings.tocPin = false; T.save(); applySettings(); buildBar(); return; }
    document.body.classList.toggle('toc-open');
  }
  function pinToc() { T.state.settings.tocPin = !T.state.settings.tocPin; if (T.state.settings.tocPin) T.state.settings.projector = false; closeToc(); T.save(); applySettings(); buildBar(); }
  function toggleProjector() { T.state.settings.projector = !T.state.settings.projector; T.save(); applySettings(); buildBar(); T.toast(T.state.settings.projector ? '프로젝터 모드: 글자를 조금 더 키웠어요' : '프로젝터 모드 끔'); }

  /* ---------- 내용 자동 맞춤 (스크롤 없이 한 화면) ---------- */
  function autofit() {
    var body = slideBox.querySelector('.s-body.fit');
    if (!body) { checkMore(); return; }
    body.style.zoom = '';
    if (document.body.classList.contains('deck-flow')) { checkMore(); return; }
    var cs = getComputedStyle(slideBox);
    var avail = slideBox.clientHeight - parseFloat(cs.paddingBottom) - body.offsetTop - 4;   // 내용이 시작하는 위치부터 슬라이드 아래까지
    var need = body.scrollHeight, z = 1;
    if (need > avail && avail > 0) { z = Math.max(0.5, avail / need); body.style.zoom = z.toFixed(3); }
    // 여백·늦게 그려지는 도구 때문에 조금 넘치면 더 줄임
    for (var k = 0; k < 12 && z > 0.5 && slideBox.scrollHeight > slideBox.clientHeight + 1; k++) { z = Math.max(0.5, z - 0.03); body.style.zoom = z.toFixed(3); }
    checkMore();
  }
  function checkMore() {
    if (document.body.classList.contains('deck-flow')) { more.hidden = true; return; }
    more.hidden = !(slideBox.scrollHeight - slideBox.scrollTop - slideBox.clientHeight > 12);
  }
  slideBox.addEventListener('scroll', checkMore, { passive: true });
  setInterval(checkMore, 800);

  /* ---------- 왼쪽 목차 (☰ 로 열기, 설정에서 고정) ---------- */
  function buildToc() {
    var cur = current(), sl = SL[indexOf(cur)] || {};
    toc.innerHTML = '';
    var link = function (id, label, on) { return E('li', E('a' + (on ? '.on' : ''), { href: '#/' + id, 'aria-current': on ? 'page' : null, onclick: closeToc }, label)); };
    var ul = E('ul');
    ul.appendChild(link('home', '홈 · 로드맵', cur === 'home'));
    if (T.isTeacherView()) ul.appendChild(link('prep', '교사 사전 준비 체크', cur === 'prep'));
    T.DAYS.forEach(function (d) {
      var open = sl.day && sl.day.id === d.id;
      var li = E('li.toc-day' + (open ? '.open' : ''), E('a' + (cur === d.id ? '.on' : ''), { href: '#/' + d.id, onclick: closeToc }, E('b', 'DAY ' + d.no), ' ', d.code));
      if (open) li.appendChild(E('ol', d.screens.map(function (s, i) {
        var on = sl.screen === s;
        return E('li', E('a' + (on ? '.on' : ''), { href: '#/' + d.id + '/' + (i + 1), 'aria-current': on ? 'page' : null, onclick: closeToc }, E('span.t', s.time), s.title));
      })));
      ul.appendChild(li);
    });
    ul.appendChild(link('end', '마무리', cur === 'end'));
    appxShown().slice(T.isTeacherView() ? 1 : 0).forEach(function (a) { ul.appendChild(link(a.id, a.title, cur === a.id)); });
    T.append(toc, [E('div.toc-head', E('b', 'THE CODE PLAN'), E('small', 'CODE MISSION')), ul,
      E('button.toc-all', { type: 'button', onclick: openOverview }, '전체 보기 (O)'),
      E('button.toc-all', { type: 'button', onclick: pinToc }, tocPinned() ? '목차 고정 풀기' : '목차를 옆에 고정')]);
  }

  /* ---------- 하단 도구 막대 ---------- */
  function btn(label, title, fn, cls) { return E('button.tb' + (cls ? '.' + cls : ''), { type: 'button', title: title, 'aria-label': title, onclick: fn }, label); }
  function posLabel(sl) {
    if (sl.kind === 'break') return 'DAY ' + sl.day.no + ' · 40~50분 · 쉬는 시간';
    if (sl.screen) return 'DAY ' + sl.day.no + ' · ' + (sl.idx + 1) + '/' + sl.day.screens.length + ' · ' + sl.screen.time + (false ? '' : sl.part ? ' · ' + sl.part + '/' + sl.parts : '');
    return sl.kind === 'day' ? 'DAY ' + sl.day.no + ' ' + sl.day.code : sl.kind === 'appx' ? '부록 · ' + sl.appx.title : sl.kind === 'end' ? '마무리' : '홈';
  }
  function buildBar() {
    bar.innerHTML = '';
    var i = indexOf(current()), sl = SL[i] || SL[0];
    T.append(bar, [
      E('div.bar-l', btn('☰', '목차', toggleToc, tocPinned() ? 'on' : ''), timerBox),
      E('div.bar-m',
        btn('‹', '이전 (←)', function () { step(-1); }, 'nav'),
        E('span.bar-pos', E('b', posLabel(sl)), E('small', (i + 1) + ' / ' + SL.length)),
        btn('›', '다음 (→)', function () { step(1); }, 'nav')),
      E('div.bar-r',
        btn('✏️', '펜으로 쓰기 (P)', togglePen, document.body.classList.contains('inking') ? 'on' : ''),
        btn('⬜', '빈 칠판 (W)', toggleBoard, board.hidden ? '' : 'on'),
        T.isTeacherView() ? btn('📝', '교사 노트 (N)', toggleNotes, notes.hidden ? '' : 'on') : null,
        btn('⚙', '설정', toggleSettings),
        btn('⛶', '전체 화면 (F)', fullscreen))]);
    drawTimer();
  }
  T.buildBar = buildBar;
  function fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {});
  }

  /* ---------- 펜 (판서) ---------- */
  var INK = {}, pen = { color: '#C2413A', size: 4, mode: 'pen' };
  var PENS = [['#C2413A', '빨강'], ['#101827', '남색'], ['#1E6E99', '파랑'], ['#17675F', '초록'], ['#FFFFFF', '흰색']];
  function inkKey() { return board.hidden ? current() : '__board'; }
  function placeInk() {
    var r = slideBox.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    var w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height)), dpr = window.devicePixelRatio || 1;
    ink.style.left = (r.left - sr.left) + 'px'; ink.style.top = (r.top - sr.top) + 'px';
    ink.style.width = w + 'px'; ink.style.height = h + 'px';
    board.style.left = ink.style.left; board.style.top = ink.style.top; board.style.width = ink.style.width; board.style.height = ink.style.height;
    if (ink.width !== Math.round(w * dpr) || ink.height !== Math.round(h * dpr)) { ink.width = Math.round(w * dpr); ink.height = Math.round(h * dpr); }
    redrawInk();
  }
  function strokeStyle(g, s) {
    var dpr = window.devicePixelRatio || 1, base = ink.width / dpr / 1000;
    g.globalCompositeOperation = s.mode === 'erase' ? 'destination-out' : 'source-over';
    g.globalAlpha = s.mode === 'hl' ? 0.35 : 1;
    g.strokeStyle = s.color; g.lineWidth = s.size * base * dpr * (s.mode === 'hl' ? 1 : 1); g.lineCap = 'round'; g.lineJoin = 'round';
  }
  function redrawInk() {
    var g = ink.getContext('2d'); g.clearRect(0, 0, ink.width, ink.height);
    (INK[inkKey()] || []).forEach(function (s) {
      strokeStyle(g, s); g.beginPath();
      s.pts.forEach(function (p, i) { var x = p[0] * ink.width, y = p[1] * ink.height; if (i) g.lineTo(x, y); else g.moveTo(x, y); });
      if (s.pts.length === 1) g.lineTo(s.pts[0][0] * ink.width + 0.1, s.pts[0][1] * ink.height);
      g.stroke();
    });
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  var drawing = null;
  ink.addEventListener('pointerdown', function (e) {
    if (!document.body.classList.contains('inking')) return;
    e.preventDefault();
    try { ink.setPointerCapture(e.pointerId); } catch (err) {}
    var r = ink.getBoundingClientRect();
    drawing = { color: pen.color, size: pen.mode === 'hl' ? 26 : pen.mode === 'erase' ? 34 : pen.size, mode: pen.mode, pts: [[(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]] };
    (INK[inkKey()] = INK[inkKey()] || []).push(drawing);
    redrawInk();
  });
  ink.addEventListener('pointermove', function (e) {
    if (!drawing) return;
    var r = ink.getBoundingClientRect();
    drawing.pts.push([(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]);
    var g = ink.getContext('2d'), n = drawing.pts.length;
    strokeStyle(g, drawing); g.beginPath();
    g.moveTo(drawing.pts[n - 2][0] * ink.width, drawing.pts[n - 2][1] * ink.height);
    g.lineTo(drawing.pts[n - 1][0] * ink.width, drawing.pts[n - 1][1] * ink.height);
    g.stroke(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  });
  function endStroke() { drawing = null; }
  ink.addEventListener('pointerup', endStroke); ink.addEventListener('pointercancel', endStroke);
  function buildInkBar() {
    inkBar.innerHTML = '';
    var set = function (o) { Object.assign(pen, o); buildInkBar(); };
    PENS.forEach(function (c) {
      inkBar.appendChild(E('button.ink-c' + (pen.mode === 'pen' && pen.color === c[0] ? '.on' : ''), { type: 'button', title: c[1] + ' 펜', 'aria-label': c[1] + ' 펜', style: { background: c[0] }, onclick: function () { set({ color: c[0], mode: 'pen' }); } }));
    });
    T.append(inkBar, [
      E('button.ink-t' + (pen.mode === 'pen' && pen.size === 4 ? '.on' : ''), { type: 'button', title: '가는 펜', onclick: function () { set({ size: 4, mode: 'pen' }); } }, '가늘게'),
      E('button.ink-t' + (pen.mode === 'pen' && pen.size === 9 ? '.on' : ''), { type: 'button', title: '굵은 펜', onclick: function () { set({ size: 9, mode: 'pen' }); } }, '굵게'),
      E('button.ink-t' + (pen.mode === 'hl' ? '.on' : ''), { type: 'button', title: '형광펜', onclick: function () { set({ mode: 'hl', color: '#FFD23F' }); } }, '형광펜'),
      E('button.ink-t' + (pen.mode === 'erase' ? '.on' : ''), { type: 'button', title: '지우개', onclick: function () { set({ mode: 'erase' }); } }, '지우개'),
      E('button.ink-t', { type: 'button', title: '이 화면 판서 모두 지우기', onclick: function () { INK[inkKey()] = []; redrawInk(); } }, '모두 지우기'),
      E('button.ink-t.close', { type: 'button', title: '펜 끄기 (Esc)', onclick: togglePen }, '펜 끄기')]);
  }
  function togglePen(force) {
    var on = typeof force === 'boolean' ? force : !document.body.classList.contains('inking');
    document.body.classList.toggle('inking', on);
    inkBar.hidden = !on;
    if (on) { if (!board.hidden && pen.color === '#FFFFFF') pen.color = '#C2413A'; buildInkBar(); placeInk(); }
    buildBar();
  }
  function toggleBoard() {
    board.hidden = !board.hidden;
    if (!board.hidden) togglePen(true); else { redrawInk(); buildBar(); }
    placeInk();
  }

  /* ---------- 설정 ---------- */
  function toggleSettings() {
    if (!settings.hidden) { settings.hidden = true; return; }
    settings.innerHTML = '';
    var teamSel = E('select', { 'aria-label': '이 기기를 쓰는 모둠' }, T.TEAMS.map(function (t) { return E('option', { value: t, selected: T.team() === t }, '모둠 ' + t); }));
    teamSel.onchange = function () { T.state.settings.team = teamSel.value; T.save(); render(); };
    var b = function (l, fn, cls) { return E('button.btn' + (cls ? '.' + cls : ''), { type: 'button', onclick: fn }, l); };
    T.append(settings, [
      E('div.set-head', E('h3', '설정'), b('닫기', function () { settings.hidden = true; })),
      E('label.set-row', E('span', '모둠'), teamSel),
      T.IS_STUDENT_BUILD() ? E('p.small', '학생용 화면이에요. 정답이 들어 있지 않아요.') : E('div.set-row', E('span', '보기'),
        E('div.seg', E('button', { type: 'button', 'aria-pressed': String(T.isTeacherView()), onclick: function () { setMode('teacher'); } }, '교사'),
          E('button', { type: 'button', 'aria-pressed': String(!T.isTeacherView()), onclick: function () { setMode('student'); } }, '학생'))),
      E('div.set-row', E('span', '글자 크기'), b('A−', function () { font(-0.1); }), b('A+', function () { font(0.1); }), b('기본', function () { T.state.settings.fontScale = 1; T.save(); fit(); })),
      E('div.set-row', E('span', '화면'), b(T.state.settings.projector ? '프로젝터 모드 끄기' : '프로젝터 모드', function () { toggleProjector(); settings.hidden = true; }), b(tocPinned() ? '목차 고정 풀기' : '목차 옆에 고정', function () { pinToc(); settings.hidden = true; })),
      E('div.set-links', appxShown().map(function (a) { return b(a.title, function () { settings.hidden = true; go(a.id); }); })),
      E('p.small', '단축키: ←/→ · PageUp/PageDown 이동 · Home 처음 · O 전체 보기 · P 펜 · W 빈 칠판 · N 교사 노트 · F 전체 화면 · Esc 닫기')]);
    settings.hidden = false;
    var first = settings.querySelector('select, button'); if (first) first.focus();
  }
  function setMode(m) { T.state.settings.mode = m; T.save(); SL = slides(); settings.hidden = true; applySettings(); if (indexOf(current()) < 0) go('home'); else render(); }

  /* ---------- 전체 보기 ---------- */
  function openOverview() {
    closeToc();
    overview.innerHTML = '';
    var cur = current(), sl = SL[indexOf(cur)] || {}, close = E('button.btn', { type: 'button', onclick: closeOverview }, '닫기 (Esc)');
    var grid = E('div.ov-grid');
    grid.appendChild(E('div.ov-col', E('h3', '시작 · 부록'), E('ol', [ovItem('home', '홈 · 로드맵', cur === 'home'), ovItem('end', '마무리', cur === 'end')].concat(appxShown().map(function (a) { return ovItem(a.id, a.title, cur === a.id); })))));
    T.DAYS.forEach(function (d) {
      grid.appendChild(E('div.ov-col', E('h3', E('a', { href: '#/' + d.id, onclick: closeOverview }, 'DAY ' + d.no + ' ', E('small', d.code))),
        E('ol', d.screens.map(function (s, i) { return ovItem(d.id + '/' + (i + 1), s.title, sl.screen === s, s.time); }))));
    });
    T.append(overview, [E('div.ov-head', E('h2', '전체 보기'), close), grid]);
    overview.hidden = false;
    (overview.querySelector('a.cur') || close).focus();
  }
  function ovItem(id, title, on, time) { return E('li', E('a' + (on ? '.cur' : ''), { href: '#/' + id, onclick: closeOverview }, time ? E('span.ov-t', time) : null, title)); }
  function closeOverview() { overview.hidden = true; }

  /* ---------- 교사 노트 ---------- */
  function toggleNotes() { notes.hidden = !notes.hidden; drawNotes(); buildBar(); }
  function drawNotes() {
    if (notes.hidden) return;
    notes.innerHTML = '';
    var sl = SL[indexOf(current())] || {};
    notes.appendChild(E('button.tb.notes-x', { type: 'button', 'aria-label': '노트 닫기', onclick: toggleNotes }, '×'));
    if (!sl.screen) { notes.appendChild(E('p', '이 슬라이드에는 교사 노트가 없어요.')); return; }
    var s = sl.screen, ans = T.ANSWERS && T.ANSWERS.SCREENS && T.ANSWERS.SCREENS[s.id];
    T.append(notes, [
      E('p', E('b', '시간 '), s.time + ' (' + s.min + '분) · ', E('b', '단계 '), s.phase + ' · ', E('b', '준비물 '), s.prep),
      E('p', E('b', '교사 발문 '), /^[“"]/.test(s.ask) ? s.ask : '“' + s.ask + '”'),
      ans && ans.solve ? E('p', E('b', '풀이·정답 '), ans.solve) : null,
      ans && ans.trouble ? E('p', E('b', '트러블슈팅 '), ans.trouble) : null,
      !ans ? E('p.small', '이 단계의 별도 풀이는 없어요.') : null]);
  }

  /* ---------- 슬라이드 그리기 ---------- */
  function head(kicker, title, chips) {
    return E('header.s-head', E('p.kicker', kicker), E('h1', title), chips && chips.length ? E('div.chips', chips) : null);
  }
  function drawCover(h) {
    var prepN = 10, done = Object.keys(T.state.prep || {}).filter(function (k) { return T.state.prep[k]; }).length;
    T.append(h, [
      E('div.cover',
        E('div.cover-l',
          E('p.kicker', '5학년 정보 캠프 · 5일 10차시 · 6모둠'),
          E('h1.cover-title', 'THE CODE PLAN'),
          E('p.cover-sub', 'CODE MISSION'),
          E('p.cover-lead', '게임을 만들고, 로봇을 움직이고, AI를 훈련시키고, 서로의 미션에 도전하라!'),
          E('div.row.wrap',
            E('a.btn.primary.big', { href: '#/day1' }, '▶ 학생 시작 (DAY 1)'),
            T.isTeacherView() ? E('a.btn.big.teacher-only', { href: '#/prep' }, '교사 준비 체크 ' + done + ' / ' + prepN) : null)),
        E('div.cover-r', E('h2', '5일 로드맵'),
          E('ol.cover-days', T.DAYS.map(function (d) {
            return E('li', E('a', { href: '#/' + d.id }, E('span.cd-piece', { html: T.pieceSVG(d.piece, true) }), E('b', 'DAY 0' + d.no), E('span.cd-code', d.code), E('small', d.title + ' · ' + d.result)));
          }))))]);
  }
  function drawDay(h, d) {
    var tl = E('div.timeline', { role: 'list', 'aria-label': '90분 진행표' });
    d.schedule.forEach(function (s) {
      var r = s[0].split('~').map(Number);
      tl.appendChild(E('div.seg' + (/휴식|쉬는 시간/.test(s[1]) ? '.rest' : ''), { role: 'listitem', style: { flexGrow: String(r[1] - r[0]) } }, E('b', s[0]), E('span', s[1])));
    });
    T.append(h, [
      E('div.day-cover',
        E('div.day-num', 'DAY', E('b', '0' + d.no)),
        E('div.day-info', E('p.kicker', d.code), E('h1', d.title), E('p', '오늘 만들 것: ' + d.result)),
        E('span.day-piece', { html: T.pieceSVG(d.piece, true) }, E('small', d.piece + ' 피스'))),
      E('h2', '오늘의 90분 (40분 · 쉬는 시간 10분 · 40분)'), tl,
      E('ol.day-steps', d.screens.map(function (s, i) { return E('li', E('a', { href: '#/' + d.id + '/' + (i + 1) }, E('span.st', s.time), s.title)); }))]);
  }
  function drawIntro(h, sl) {
    var s = sl.screen;
    T.append(h, [
      head('DAY 0' + sl.day.no + ' · ' + sl.day.code + ' · ' + s.time, s.title, [E('span.chip', s.phase), T.isTeacherView() ? E('span.chip.prep.teacher-only', '준비물 · ' + s.prep) : null]),
      E('div.intro',
        E('div.intro-main',
          E('section.goal', E('h2', '오늘의 목표'), E('p', s.goal)),
          E('section.ask', E('h2', '생각해 볼 질문'), E('p', s.ask))),
        E('div.intro-side',
          E('section', E('h3', '할 일'), E('p', s.do)),
          E('section', E('h3', '이렇게 되면 성공!'), E('p', s.done))))]);
  }
  function drawAct(h, sl) {
    var c = sl.chunk, s = sl.screen;
    h.appendChild(head('DAY 0' + sl.day.no + ' · ' + s.title + (sl.parts > 1 ? ' · ' + sl.part + '/' + sl.parts : ''), c.title || s.title));
    var body = E('div.s-body.fit.lesson-body' + (c.tool ? '.tool' : '.text'), { html: c.html.join('') });
    h.appendChild(body);
    T.mountWidgets(body);
    [].forEach.call(body.querySelectorAll('img'), function (im) { if (!im.complete) im.addEventListener('load', function () { setTimeout(autofit, 30); }, { once: true }); });
  }
  function drawBreak(h, sl) {
    var nextTitle = sl.screen ? sl.screen.title : '';
    var startB = E('button.btn.primary.big', { type: 'button', onclick: function () { setTimer(10 * 60, true); } }, '⏱ 10분 타이머 시작');
    T.append(h, [E('div.break',
      E('p.kicker', 'DAY 0' + sl.day.no + ' · 1차시 끝 · 40~50분'),
      E('h1.break-title', '쉬는 시간'), E('p.break-min', '10분'),
      E('p.break-tip', '물 마시기 · 화장실 다녀오기 · 로봇 전원 끄기'),
      nextTitle ? E('p.break-next', '다음: ' + nextTitle) : null,
      startB)]);
  }
  function drawEnd(h) {
    var pc = E('div'); T.mountPieces(pc);
    T.append(h, [E('div.end-top',
      E('p.kicker', 'MISSION COMPLETE'), E('h1.cover-title', '마스터 코드 복원'),
      E('p.cover-lead', '규칙을 익히고, 게임을 만들고, 로봇을 움직이고, AI를 훈련시키고, 서로의 미션에 도전했어요.'),
      E('div.end-pieces', { html: T.PIECES.map(function (p) { return T.pieceSVG(p.id, true); }).join('') })),
      E('div.s-body.fit', pc)]);
  }
  function drawAppx(h, a) {
    h.appendChild(head('부록', a.title, a.sub ? [E('span.chip', a.sub)] : null));
    var body = E('div.s-body');
    T.PAGES[a.id](body);
    h.appendChild(body);
    T.mountWidgets(body);
  }

  function render() {
    (T._live || []).forEach(function (w) { try { w.destroy(); } catch (e) {} });
    if (T._live) T._live.length = 0;
    var id = current(), i = indexOf(id);
    if (i < 0) {
      var m = /^(day\d\/\d+)/.exec(id);   // 없어진 하위 번호면 그 단계 도입으로
      location.replace('#/' + (m && indexOf(m[1]) >= 0 ? m[1] : 'home')); return;
    }
    var sl = SL[i];
    slideBox.className = 'slide s-' + sl.kind;
    slideBox.innerHTML = '';
    slideBox.scrollTop = 0;
    if (sl.kind === 'cover') drawCover(slideBox);
    else if (sl.kind === 'day') drawDay(slideBox, sl.day);
    else if (sl.kind === 'intro') drawIntro(slideBox, sl);
    else if (sl.kind === 'act') drawAct(slideBox, sl);
    else if (sl.kind === 'break') drawBreak(slideBox, sl);
    else if (sl.kind === 'end') drawEnd(slideBox);
    else drawAppx(slideBox, sl.appx);
    progress.firstChild.style.width = (100 * (i + 1) / SL.length) + '%';
    document.title = (sl.screen ? sl.screen.title + ' · ' : sl.day ? 'DAY ' + sl.day.no + ' · ' : sl.appx ? sl.appx.title + ' · ' : '') + 'THE CODE PLAN';
    T.state.route = id; T.save();
    if (sl.kind === 'break') { if (!(T.state.timer && T.state.timer.running)) { T._timerFor = 'break'; setTimer(10 * 60, false); } }
    else if (sl.screen && !(T.state.timer && T.state.timer.running) && T._timerFor !== sl.screen.id) { T._timerFor = sl.screen.id; setTimer(sl.screen.min * 60, false); }
    if (!board.hidden) { board.hidden = true; }
    buildToc(); buildBar(); drawNotes();
    placeInk(); autofit(); setTimeout(autofit, 150); setTimeout(autofit, 700);
    if (!window.matchMedia || !matchMedia('(prefers-reduced-motion: reduce)').matches) { slideBox.classList.add('enter'); setTimeout(function () { slideBox.classList.remove('enter'); }, 240); }
  }
  T.render = render;
  T.autofit = autofit;

  /* ---------- 단계 타이머 ---------- */
  function setTimer(sec, run) { T.state.timer = { dur: sec, left: sec, running: !!run, endAt: run ? Date.now() + sec * 1000 : 0, done: false }; T.save(); drawTimer(); }
  function timeLeft() { var t = T.state.timer; if (!t) return 300; return t.running ? Math.max(0, Math.round((t.endAt - Date.now()) / 1000)) : t.left; }
  function fmt(s) { return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function drawTimer() {
    var t = T.state.timer || { dur: 300, left: 300 };
    timerBox.innerHTML = '';
    T.append(timerBox, [
      E('output.t-disp' + (t.done ? '.done' : ''), { 'aria-label': '남은 시간' }, fmt(timeLeft())),
      btn(t.running ? '⏸' : '▶', t.running ? '타이머 멈춤' : '타이머 시작', function () {
        var s = T.state.timer || (T.state.timer = { dur: 300, left: 300 });
        if (s.running) { s.left = timeLeft(); s.running = false; } else { if (s.left <= 0) s.left = s.dur; s.running = true; s.done = false; s.endAt = Date.now() + s.left * 1000; }
        T.save(); drawTimer();
      }),
      btn('↺', '이 단계 시간으로 다시', function () { var sl = SL[indexOf(current())]; setTimer(sl && sl.kind === 'break' ? 600 : sl && sl.screen ? sl.screen.min * 60 : 300, false); }),
      btn('+1', '1분 추가', function () { var s = T.state.timer; if (!s) return; if (s.running) s.endAt += 60000; else s.left += 60; s.dur += 60; s.done = false; T.save(); drawTimer(); }),
      btn(T.state.settings.mute ? '🔕' : '🔔', T.state.settings.mute ? '알림 소리 켜기' : '알림 소리 끄기', function () { T.state.settings.mute = !T.state.settings.mute; T.save(); drawTimer(); })]);
  }
  setInterval(function () {
    var t = T.state.timer;
    if (!t || !t.running) return;
    var left = timeLeft();
    var d = timerBox.querySelector('.t-disp'); if (d) d.textContent = fmt(left);
    var bm = slideBox.querySelector('.break-min'); if (bm) bm.textContent = fmt(left);
    if (left <= 0) {
      t.running = false; t.left = 0; t.done = true; T.save(); T.beep(3); T.toast('⏰ 시간이 끝났어요');
      stage.classList.add('time-up'); setTimeout(function () { stage.classList.remove('time-up'); }, 4000);
      drawTimer();
    }
  }, 500);

  /* ---------- 키보드 · 리모컨 · 스와이프 ---------- */
  function typing(t) { var tag = (t.tagName || '').toLowerCase(); return tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable; }
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') {
      if (!overview.hidden) { closeOverview(); e.preventDefault(); } else if (!settings.hidden) { settings.hidden = true; e.preventDefault(); }
      else if (!board.hidden) { toggleBoard(); e.preventDefault(); }
      else if (document.body.classList.contains('inking')) { togglePen(false); e.preventDefault(); }
      else closeToc();
      return;
    }
    if (typing(e.target) || document.querySelector('.zoom') || !overview.hidden) return;
    var k = e.key, inTool = e.target.closest && e.target.closest('.game, .sorter, .maze');
    if (inTool && k !== 'PageDown' && k !== 'PageUp') return;
    if (k === 'ArrowRight' || k === 'PageDown') { step(1); e.preventDefault(); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { step(-1); e.preventDefault(); }
    else if (k === 'Home') { go('home'); e.preventDefault(); }
    else if (k === 'End') { go(SL[SL.length - 1].id); e.preventDefault(); }
    else if (k === 'o' || k === 'O') { openOverview(); e.preventDefault(); }
    else if ((k === 'n' || k === 'N') && T.isTeacherView()) { toggleNotes(); e.preventDefault(); }
    else if (k === 'p' || k === 'P') { togglePen(); e.preventDefault(); }
    else if (k === 'w' || k === 'W' || k === 'b' || k === 'B') { toggleBoard(); e.preventDefault(); }
    else if (k === 'f' || k === 'F') { fullscreen(); e.preventDefault(); }
  });
  // 전자칠판: 손가락으로 좌우로 밀어 넘기기 (펜 모드·도구·표·입력칸 위에서는 넘기지 않음)
  var sw = null;
  slideBox.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' || document.body.classList.contains('inking') || e.target.closest('input, textarea, select, button, a, canvas, .maze, .sorter, .game, .mat-sim, .sensor-sim, .picker, .gallery, .table-wrap, .round1')) { sw = null; return; }
    sw = { x: e.clientX, y: e.clientY, t: Date.now() };
  });
  slideBox.addEventListener('pointerup', function (e) {
    if (!sw) return;
    var dx = e.clientX - sw.x, dy = e.clientY - sw.y, dt = Date.now() - sw.t;
    sw = null;
    if (Math.abs(dx) > 90 && Math.abs(dy) < 70 && dt < 800) step(dx < 0 ? 1 : -1);
  });
  document.addEventListener('click', function (e) {
    if (!settings.hidden && !settings.contains(e.target) && !e.target.closest('.tb')) settings.hidden = true;
  });

  /* ---------- 시작 ---------- */
  applySettings();
  window.addEventListener('hashchange', render);
  if (!location.hash && T.state.route && indexOf(T.state.route) >= 0) location.replace('#/' + T.state.route);
  render();
})();
