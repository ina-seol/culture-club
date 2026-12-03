/* MISSION FACTORY(DAY4) · MISSION EXCHANGE(DAY5) · 점수판 · 피스 */
(function () {
  'use strict';
  var T = (globalThis.TCP = globalThis.TCP || {});

  /* ---------- 순수 로직 (자동 테스트 대상) ---------- */
  T.defaultExchange = function () {
    // 도전팀 → 문제 낸 팀. A 문제는 B가, B는 C가 … F 문제는 A가 해결
    var m = {};
    T.TEAMS.forEach(function (t, i) { m[T.TEAMS[(i + 1) % 6]] = t; });
    return m;
  };
  T.validateExchange = function (m) {
    var errs = [], used = {};
    T.TEAMS.forEach(function (solver) {
      var p = m[solver];
      if (!p) errs.push(solver + '팀이 풀 문제가 정해지지 않았어요.');
      else if (p === solver) errs.push(solver + '팀이 자기 팀 문제를 풀게 되어 있어요.');
      else if (used[p]) errs.push(p + '팀 문제가 ' + used[p] + '팀과 ' + solver + '팀에 중복으로 배정됐어요.');
      else used[p] = solver;
    });
    return errs;
  };
  T.scoreTotal = function (s) {
    return T.SCORE_CRITERIA.reduce(function (sum, c) { var v = +((s || {})[c[0]]); return sum + (isFinite(v) ? Math.max(0, Math.min(20, v)) : 0); }, 0);
  };
  T.stripMission = function (m) {
    // 도전자용: 정답·숨은 규칙·정답표 제거
    var c = JSON.parse(JSON.stringify(m || {}));
    delete c.answer; delete c.testAnswers; delete c.rule; delete c.fixLog;
    if (c.tests) c.tests = c.tests.map(function (t) { return { result: t.result }; });
    c.studentOnly = true;
    return c;
  };
  T.missionChecks = function (m) {
    m = m || {};
    var a = m.answer || {}, tests = m.tests || [];
    var isMon = m.kind === 'monster';
    var list = [
      ['목표(성공 조건) 1개', !!(m.success || '').trim()],
      ['제한 조건 1개 이상', !!(m.limit || '').trim()],
      ['정답 코드 또는 정답표', !!(a.code || '').trim() || (isMon && m.testCards && m.testCards.length && m.testCards.every(function (id) { return m.testAnswers && m.testAnswers[id]; }))],
      ['힌트 1개 이상', !!(m.hint || '').trim()],
      ['테스트 2회 성공 또는 AI 실측 기록', (tests[0] && tests[0].result === '성공' && tests[1] && tests[1].result === '성공') || !!(m.aiRecord || '').trim()]
    ];
    if (isMon) {
      var pub = m.publicCards || [], tst = m.testCards || [];
      var overlap = pub.some(function (id) { return tst.indexOf(id) >= 0; });
      list.push(['공개 예시 카드 6장 이상', pub.length >= 6]);
      list.push(['비공개 테스트 카드 4~8장', tst.length >= 4 && tst.length <= 8]);
      list.push(['공개 카드와 테스트 카드가 겹치지 않음', !overlap]);
    }
    if (+m.timeLimit > 15) list.push(['제한 시간 15분 이하', false]);
    return list.map(function (x) { return { label: x[0], ok: !!x[1] }; });
  };
  T.validateMissionFile = function (obj) {
    if (!obj || obj.schema !== 'the-code-plan.mission') return ['미션 파일이 아니에요(schema 불일치).'];
    if (obj.version !== 1) return ['지원하지 않는 버전이에요.'];
    if (T.TEAMS.indexOf(obj.team) < 0) return ['팀 정보(A~F)가 없어요.'];
    if (!obj.mission || typeof obj.mission !== 'object') return ['미션 내용이 없어요.'];
    return [];
  };

  function mission(team) {
    var ms = T.state.missions;
    if (!ms[team]) ms[team] = { kind: 'robot', tests: [{}, {}], answer: {}, publicCards: [], testCards: [], testAnswers: {} };
    return ms[team];
  }
  T.mission = mission;

  /* ---------- 예시 미션 갤러리 ---------- */
  T.mountMissionGallery = function (host) {
    var E = T.el, grid = E('div.mission-grid');
    T.TEAMS.forEach(function (t) {
      var x = T.MISSION_EXAMPLES[t], ans = T.ANSWERS && T.ANSWERS.missions && T.ANSWERS.missions[t];
      var card = E('article.mission-card', E('div.mc-head', E('span.mc-letter', t), E('div', E('h4', 'MISSION ' + t + '. ' + x.code), E('p.mc-tech', x.tech))),
        E('p', x.story),
        E('dl', E('dt', '시작'), E('dd', x.start), E('dt', '성공 조건'), E('dd', x.success), E('dt', '제한 조건'), E('dd', x.limit)));
      if (ans) card.appendChild(E('details.teacher-only', E('summary', '교사: 정답과 검증'), E('p', E('strong', '정답: '), ans.code), E('p', E('strong', '검증: '), ans.check)));
      grid.appendChild(card);
    });
    host.appendChild(grid);
  };

  /* ---------- 미션 설계서 ---------- */
  T.mountMissionForm = function (host) {
    var E = T.el, team = T.team(), m = mission(team);
    var wrap = E('div.mission-form');
    function save() { m.updated = Date.now(); T.save(); drawChecks(); }
    var checks = E('ul.checks', { 'aria-live': 'polite' });
    function drawChecks() {
      checks.innerHTML = '';
      T.missionChecks(m).forEach(function (c) { checks.appendChild(E('li.' + (c.ok ? 'ok' : 'todo'), (c.ok ? '✔ ' : '○ ') + c.label)); });
    }
    var kindSel = E('select', { 'aria-label': '미션 종류' }, E('option', { value: 'robot', selected: m.kind === 'robot' }, '로봇 미션'), E('option', { value: 'monster', selected: m.kind === 'monster' }, '몬스터 분류 미션'), E('option', { value: 'game', selected: m.kind === 'game' }, '엔트리 게임 미션'));
    kindSel.onchange = function () { m.kind = kindSel.value; save(); draw(); };
    var exSel = E('select', { 'aria-label': '예시 불러오기' }, E('option', { value: '' }, '예시 미션 불러오기…'), T.TEAMS.map(function (t) { return E('option', { value: t }, t + '. ' + T.MISSION_EXAMPLES[t].code); }));
    exSel.onchange = function () {
      var t = exSel.value; exSel.value = '';
      if (!t) return;
      if (m.title && !confirm('지금 쓴 내용 위에 예시 ' + t + '를 덮어쓸까요?')) return;
      var x = T.MISSION_EXAMPLES[t];
      T.MISSION_FIELDS.forEach(function (f) { if (x[f[0]] != null) m[f[0]] = x[f[0]]; });
      m.title = x.title; m.kind = x.kind; m.alias = m.alias || '';
      var ans = T.ANSWERS && T.ANSWERS.missions && T.ANSWERS.missions[t];
      if (ans && T.isTeacherView()) { m.answer = m.answer || {}; m.answer.code = ans.code; m.answer.expected = ans.check; }
      if (x.kind === 'monster' && T.ANSWERS && T.ANSWERS.monsterMissionExample) {
        var ex = T.ANSWERS.monsterMissionExample;
        m.publicCards = ex.publicCards.slice(); m.testCards = ex.testCards.slice(); m.rule = ex.rule;
      }
      save(); draw();
    };
    var body = E('div');
    function field(f, obj) {
      var id = 'mf-' + f[0], val = obj[f[0]] == null ? '' : obj[f[0]];
      var inp = f[2] === 'textarea' ? E('textarea', { id: id, rows: '2' }) : E('input', { id: id, type: f[2] === 'number' ? 'number' : 'text', min: f[2] === 'number' ? '1' : null, max: f[2] === 'number' ? '15' : null });
      inp.value = val;
      inp.addEventListener('input', function () { obj[f[0]] = f[2] === 'number' ? Math.min(15, +inp.value || '') : inp.value; save(); });
      return E('div.field', E('label', { for: id }, f[1]), inp);
    }
    function draw() {
      body.innerHTML = '';
      if (m.studentOnly) body.appendChild(E('p.badge.warn', '도전자용 파일에서 불러온 미션이라 정답 칸이 비어 있어요.'));
      var g = E('div.form-grid');
      T.MISSION_FIELDS.forEach(function (f) { g.appendChild(field(f, m)); });
      body.appendChild(E('fieldset', E('legend', '문제 (도전팀에게 공개)'), g));
      if (m.kind === 'monster' && T.mountMonsterMissionPicker) {
        var mp = E('div');
        T.mountMonsterMissionPicker(mp, m, save);
        body.appendChild(E('fieldset', E('legend', '몬스터 카드 선택'), mp));
      }
      m.answer = m.answer || {};
      var ga = E('div.form-grid');
      T.MISSION_ANSWER_FIELDS.forEach(function (f) { ga.appendChild(field(f, m.answer)); });
      body.appendChild(E('fieldset.secret', E('legend', '정답 (출제팀·교사만 · 도전자용 내보내기에서 빠짐)'), ga));
      var gt = E('div.form-grid');
      [0, 1].forEach(function (i) {
        m.tests = m.tests || [{}, {}]; m.tests[i] = m.tests[i] || {};
        var t = m.tests[i];
        var sel = E('select', { 'aria-label': '테스트 ' + (i + 1) + ' 결과' }, ['', '성공', '실패'].map(function (v) { return E('option', { value: v, selected: t.result === v }, v || '결과 선택'); }));
        sel.onchange = function () { t.result = sel.value; save(); };
        var note = E('input', { type: 'text', value: t.note || '', 'aria-label': '테스트 ' + (i + 1) + ' 메모' });
        note.oninput = function () { t.note = note.value; save(); };
        gt.appendChild(E('div.field', E('label', '자체 테스트 ' + (i + 1)), E('div.row', sel, note)));
      });
      gt.appendChild(field(['aiRecord', 'AI 실험 실측 기록 (몬스터 미션일 때: 모델, 테스트 수, 정답 수)', 'textarea'], m));
      body.appendChild(E('fieldset', E('legend', '자체 검증'), gt));
    }
    var b = function (label, fn, cls) { return E('button.btn' + (cls ? '.' + cls : ''), { type: 'button', onclick: fn }, label); };
    function fileObj(kind) { return { schema: 'the-code-plan.mission', version: 1, kind: kind, team: team, exportedAt: new Date().toISOString(), mission: kind === 'student' ? T.stripMission(m) : m }; }
    var actions = E('div.row.wrap',
      b('도전자용 JSON 내보내기 (정답 제외)', function () { T.downloadJSON('mission-' + team + '-student.json', fileObj('student')); }, 'primary'),
      T.IS_STUDENT_BUILD() ? null : b('교사용 전체 JSON', function () { T.downloadJSON('mission-' + team + '-teacher.json', fileObj('teacher')); }),
      b('문제지 인쇄', function () { printMission(team, false); }),
      T.IS_STUDENT_BUILD() ? null : b('정답지 인쇄 (교사)', function () { printMission(team, true); }, 'teacher-only'),
      b('미션 파일 가져오기', function () { T.importMissionFile().then(function (ok) { if (ok) { m = mission(team); draw(); drawChecks(); } }); }),
      b('이 팀 미션 지우기', function () { if (confirm(team + '팀 미션 설계서를 모두 지울까요? 되돌릴 수 없어요.')) { delete T.state.missions[team]; m = mission(team); T.save(); draw(); drawChecks(); } }));
    wrap.appendChild(E('div.row.wrap', E('strong', '모둠 ' + team + ' 미션 설계서'), kindSel, exSel));
    wrap.appendChild(E('div.split', body, E('aside.check-box', E('h4', '출제 필수 조건'), checks, E('p.small', '어려운 문제보다 "누구나 같은 결과를 확인할 수 있는" 문제가 좋은 문제예요.'))));
    wrap.appendChild(actions);
    host.appendChild(wrap);
    draw(); drawChecks();
  };
  T.importMissionFile = function () {
    return T.pickFile().then(function (f) {
      if (!f) return false;
      return T.readJSONFile(f).then(function (obj) {
        var errs = T.validateMissionFile(obj);
        if (errs.length) { alert('가져오기 실패: ' + errs.join(' ')); return false; }
        var exists = T.state.missions[obj.team] && T.state.missions[obj.team].title;
        if (exists && !confirm(obj.team + '팀 미션이 이미 있어요. 파일 내용으로 덮어쓸까요?')) return false;
        var mm = obj.mission;
        if (obj.kind === 'student') mm = T.stripMission(mm);
        T.state.missions[obj.team] = mm; T.saveNow();
        T.toast(obj.team + '팀 미션을 가져왔어요' + (obj.kind === 'student' ? ' (도전자용, 정답 없음)' : ''));
        return true;
      }).catch(function (e) { alert(e.message); return false; });
    });
  };
  function printMission(team, withAnswer) {
    var m = mission(team);
    T.print('미션 ' + team + (withAnswer ? ' 정답지' : ' 문제지'), function (root) {
      var E = T.el, page = E('section.print-page');
      page.appendChild(E('h1', 'CODE MISSION ' + team + ' · ' + (m.title || '(제목 없음)') + (withAnswer ? ' — 정답지 (교사 보관)' : ' — 문제지')));
      page.appendChild(E('p', '출제: 팀 ' + team + (m.alias ? ' (' + m.alias + ')' : '')));
      var dl = E('dl.print-dl');
      T.MISSION_FIELDS.forEach(function (f) { if (f[0] === 'alias') return; dl.appendChild(E('dt', f[1])); dl.appendChild(E('dd', String(m[f[0]] == null || m[f[0]] === '' ? '—' : m[f[0]]))); });
      if (m.kind === 'monster') {
        dl.appendChild(E('dt', '공개 예시 카드')); dl.appendChild(E('dd', (m.publicCards || []).map(function (id) { return id + (m.publicLabels && m.publicLabels[id] ? '=' + m.publicLabels[id] : ''); }).join(', ') || '—'));
        dl.appendChild(E('dt', '분류할 카드')); dl.appendChild(E('dd', (m.testCards || []).join(', ') || '—'));
      }
      page.appendChild(dl);
      if (withAnswer) {
        var a = m.answer || {};
        page.appendChild(E('h2', '정답'));
        page.appendChild(E('p', E('strong', '정답 코드/정답표: '), a.code || '—'));
        page.appendChild(E('p', E('strong', '예상 결과: '), a.expected || '—'));
        if (m.rule && T.MONSTER_RULES) page.appendChild(E('p', E('strong', '숨은 규칙: '), (T.MONSTER_RULES.filter(function (r) { return r.id === m.rule; })[0] || {}).label || m.rule));
        if (m.testAnswers) page.appendChild(E('p', E('strong', '테스트 정답: '), Object.keys(m.testAnswers).map(function (k) { return k + '=' + m.testAnswers[k]; }).join(', ')));
        page.appendChild(E('p', E('strong', '오류 수정 기록: '), a.fix || '—'));
      } else {
        page.appendChild(E('h2', '도전팀 기록'));
        ['이해한 규칙', '작성한 코드', '시도 횟수', '실패 원인', '개선한 점', '최종 성공 여부'].forEach(function (l) { page.appendChild(E('div.write-line', E('span', l), E('i'))); });
      }
      root.appendChild(page);
    });
  }
  T.printMission = printMission;

  /* ---------- 교환 매핑 ---------- */
  T.mountExchange = function (host) {
    var E = T.el;
    if (!Object.keys(T.state.exchange || {}).length) { T.state.exchange = T.defaultExchange(); T.save(); }
    var ex = T.state.exchange, wrap = E('div'), msg = E('div.result', { 'aria-live': 'polite' });
    function draw() {
      wrap.innerHTML = '';
      var tbl = E('table.sheet.exchange', E('thead', E('tr', E('th', '도전팀'), E('th', '풀 문제 (출제팀)'), E('th', '출제팀 미션 제목'))));
      var tb = E('tbody');
      T.TEAMS.forEach(function (solver) {
        var sel = E('select', { 'aria-label': solver + '팀이 풀 문제', disabled: !T.isTeacherView() }, T.TEAMS.map(function (p) { return E('option', { value: p, selected: ex[solver] === p }, p + '팀 문제'); }));
        sel.onchange = function () { ex[solver] = sel.value; T.save(); check(); draw(); };
        var mm = T.state.missions[ex[solver]];
        tb.appendChild(E('tr', E('th', solver + '팀'), E('td', sel), E('td', (mm && mm.title) || T.MISSION_EXAMPLES[ex[solver]].code + ' (예시)')));
      });
      tbl.appendChild(tb);
      wrap.appendChild(E('div.table-wrap', tbl));
      wrap.appendChild(E('div.row.wrap.teacher-only', E('button.btn', { type: 'button', onclick: function () { if (confirm('기본 순환(A→B→C→D→E→F→A)으로 되돌릴까요?')) { T.state.exchange = ex = T.defaultExchange(); T.save(); check(); draw(); } } }, '기본 순환으로 되돌리기')));
      wrap.appendChild(E('div.row.wrap.teacher-only', E('button.btn.primary', { type: 'button', onclick: function () {
        var files = T.challengerZipFiles();
        if (!files.length) { alert('아직 받은 미션이 없어요. 「제출 파일 모으기」로 모둠 미션을 먼저 합치세요.'); return; }
        T.download('도전자용-미션-' + files.length + '개.zip', new Blob([T.zip(files)], { type: 'application/zip' }));
      } }, '📦 도전자용 미션 파일 한 번에 받기 (클래스룸 게시용, 정답 제외)'), E('span.small', '정답이 빠진 파일이라 반 전체에 올려도 돼요.')));
    }
    function check() {
      var errs = T.validateExchange(ex);
      msg.textContent = errs.length ? '✘ ' + errs.join(' ') : '✔ 6팀 모두 다른 팀 문제를 하나씩 맡았어요.';
      msg.className = 'result ' + (errs.length ? 'bad' : 'ok');
    }
    host.appendChild(wrap); host.appendChild(msg);
    draw(); check();
  };

  /* ---------- 도전팀 기록 ---------- */
  T.mountChallenge = function (host) {
    var E = T.el, team = T.team(), ex = T.state.exchange && Object.keys(T.state.exchange).length ? T.state.exchange : T.defaultExchange();
    var prob = ex[team], c = T.state.challenge[team] || (T.state.challenge[team] = {});
    var fields = [['rule', '이해한 규칙 / 문제 분석', 'textarea'], ['code', '작성한 코드 (블록 순서)', 'textarea'], ['attempts', '시도 횟수', 'number'], ['fail', '실패 원인', 'textarea'], ['improve', '개선한 점', 'textarea']];
    var g = E('div.form-grid');
    fields.forEach(function (f) {
      var inp = f[2] === 'textarea' ? E('textarea', { rows: '2' }) : E('input', { type: 'number', min: '0' });
      inp.value = c[f[0]] || '';
      inp.oninput = function () { c[f[0]] = inp.value; T.save(); };
      g.appendChild(E('div.field', E('label', f[1]), inp));
    });
    var ok = E('select', { 'aria-label': '최종 성공 여부' }, ['', '성공', '부분 성공', '도전 중'].map(function (v) { return E('option', { value: v, selected: c.success === v }, v || '선택'); }));
    ok.onchange = function () { c.success = ok.value; T.save(); };
    g.appendChild(E('div.field', E('label', '최종 성공 여부'), ok));
    host.appendChild(E('div', E('p', E('strong', '모둠 ' + team + '의 도전 문제: ' + prob + '팀 미션'), ' (모둠은 위쪽 "모둠" 메뉴에서 바꿔요)'), g));
  };

  /* ---------- 발표 타이머 (4분) ---------- */
  T.mountPresentTimer = function (host) {
    var E = T.el, SEG = [['출제 미션과 의도', 60], ['상대 미션 해결 방법', 60], ['디버깅 과정 / 시연', 90], ['피드백', 30]];
    var teamSel = E('select', { 'aria-label': '발표 팀' }, T.TEAMS.map(function (t) { return E('option', { value: t }, t + '팀 발표'); }));
    var left = 240, timer = null, display = E('div.present-time', { 'aria-live': 'off' }), segBox = E('ol.present-segs'), status = E('p.small', { 'aria-live': 'polite' });
    function segAt(rem) { var used = 240 - rem, acc = 0; for (var i = 0; i < SEG.length; i++) { acc += SEG[i][1]; if (used < acc) return i; } return SEG.length - 1; }
    function draw() {
      var m = Math.floor(left / 60), s = left % 60;
      display.textContent = m + ':' + String(s).padStart(2, '0');
      var cur = segAt(left);
      segBox.innerHTML = '';
      SEG.forEach(function (sg, i) { segBox.appendChild(E('li' + (i === cur && left > 0 ? '.on' : i < cur || left === 0 ? '.done' : ''), sg[0] + ' · ' + (sg[1] >= 60 ? sg[1] / 60 + '분' : sg[1] + '초'))); });
    }
    var prevSeg = 0;
    var b = function (l, fn, c) { return E('button.btn' + (c ? '.' + c : ''), { type: 'button', onclick: fn }, l); };
    host.appendChild(E('div.present', E('div.row.wrap', teamSel,
      b('▶ 시작', function () { if (timer) return; timer = setInterval(function () { left = Math.max(0, left - 1); var sg = segAt(left); if (sg !== prevSeg) { prevSeg = sg; T.beep(1); status.textContent = '다음: ' + SEG[sg][0]; } if (left === 0) { clearInterval(timer); timer = null; T.beep(3); status.textContent = teamSel.value + '팀 발표 시간 끝'; } draw(); }, 1000); }, 'primary'),
      b('⏸ 멈춤', function () { clearInterval(timer); timer = null; }),
      b('↺ 다시', function () { clearInterval(timer); timer = null; left = 240; prevSeg = 0; status.textContent = ''; draw(); })), display, segBox, status));
    draw();
    return { destroy: function () { clearInterval(timer); } };
  };

  /* ---------- 점수판 ---------- */
  T.mountScoreboard = function (host) {
    var E = T.el, sc = T.state.scores, teacher = T.isTeacherView();
    var wrap = E('div');
    function draw() {
      wrap.innerHTML = '';
      var tbl = E('table.sheet.score', E('caption', '평가 100점 (항목당 20점) · 시간이나 승패만으로 점수를 정하지 않아요'),
        E('thead', E('tr', E('th', '팀'), T.SCORE_CRITERIA.map(function (c) { return E('th', c[1]); }), E('th', '합계'))));
      var tb = E('tbody');
      T.TEAMS.forEach(function (t) {
        var s = sc[t] || (sc[t] = {});
        var total = E('td.total', String(T.scoreTotal(s)));
        tb.appendChild(E('tr', E('th', t + '팀'), T.SCORE_CRITERIA.map(function (c) {
          var inp = E('input', { type: 'number', min: '0', max: '20', step: '1', value: s[c[0]] == null ? '' : s[c[0]], disabled: !teacher, 'aria-label': t + '팀 ' + c[1] });
          inp.oninput = function () { var v = inp.value === '' ? null : Math.max(0, Math.min(20, Math.round(+inp.value))); s[c[0]] = v; total.textContent = String(T.scoreTotal(s)); T.save(); };
          inp.onblur = function () { if (s[c[0]] != null) inp.value = s[c[0]]; };
          return E('td', inp);
        }), total));
      });
      tbl.appendChild(tb);
      wrap.appendChild(E('div.table-wrap', tbl));
      if (teacher) wrap.appendChild(E('div.row.wrap', E('button.btn', { type: 'button', onclick: function () { if (confirm('6팀 점수를 모두 지울까요? 되돌릴 수 없어요.')) { T.state.scores = sc = {}; T.saveNow(); draw(); } } }, '점수 초기화')));
      var aw = E('div.award-grid');
      T.AWARDS.forEach(function (a) {
        var sel = E('select', { disabled: !teacher, 'aria-label': a + ' 수상 팀' }, E('option', { value: '' }, '팀 선택'), T.TEAMS.map(function (t) { return E('option', { value: t, selected: T.state.awards[a] === t }, t + '팀'); }));
        sel.onchange = function () { T.state.awards[a] = sel.value; T.save(); };
        aw.appendChild(E('div.award', E('span.award-medal', '★'), E('b', a), sel));
      });
      wrap.appendChild(E('h4', '시상'));
      wrap.appendChild(aw);
    }
    host.appendChild(wrap); draw();
  };

  /* ---------- 피스 ---------- */
  T.pieceSVG = function (id, on) {
    var shapes = {
      RULE: '<rect x="8" y="8" width="32" height="32" rx="3"/>', CODE: '<path d="M24 5 L43 24 L24 43 L5 24 Z"/>',
      ROBOT: '<path d="M24 4 L42 14 L42 34 L24 44 L6 34 L6 14 Z"/>', AI: '<circle cx="24" cy="24" r="19"/>',
      MASTER: '<path d="M24 3 L30 18 L46 18 L33 28 L38 44 L24 34 L10 44 L15 28 L2 18 L18 18 Z"/>'
    };
    return '<svg viewBox="0 0 48 48" class="piece ' + (on ? 'on' : 'off') + '" aria-hidden="true">' + shapes[id] + '</svg>';
  };
  T.mountPieces = function (host) {
    var E = T.el, teacher = T.isTeacherView();
    var tbl = E('table.sheet.pieces', E('caption', '코드 피스 현황 · 학습을 마치면 받아요 (경쟁 점수와 별개, 빼앗기지 않아요)'),
      E('thead', E('tr', E('th', '팀'), T.PIECES.map(function (p) { return E('th', { title: p.when }, E('span', { html: T.pieceSVG(p.id, true) }), E('br'), p.label); }))));
    var tb = E('tbody');
    T.TEAMS.forEach(function (t) {
      var ps = T.state.pieces[t] || (T.state.pieces[t] = {});
      tb.appendChild(E('tr', E('th', t + '팀'), T.PIECES.map(function (p) {
        var cb = E('input', { type: 'checkbox', checked: !!ps[p.id], disabled: !teacher, 'aria-label': t + '팀 ' + p.name + ' (' + p.when + ')' });
        var mark = E('span.pmark', ps[p.id] ? '획득' : '—');
        cb.onchange = function () { ps[p.id] = cb.checked; mark.textContent = cb.checked ? '획득' : '—'; T.save(); };
        return E('td', E('label.piece-cell', cb, mark));
      })));
    });
    tbl.appendChild(tb);
    host.appendChild(E('div.table-wrap', tbl));
    host.appendChild(E('ul.small', T.PIECES.map(function (p) { return E('li', p.label + ' — ' + p.when); })));
  };
})();

/* ---------- 클래스룸 제출 · 모으기 (모둠 기기 → 파일 → 클래스룸 과제 → 교사 기기) ---------- */
(function () {
  'use strict';
  var T = globalThis.TCP;
  T.makeSubmission = function (dayNo) {
    var t = T.team(), st = T.state;
    return {
      schema: 'the-code-plan.submission', version: 1, team: t, day: dayNo || null, savedAt: new Date().toISOString(),
      records: st.records[t] || {}, mission: st.missions[t] || null, challenge: st.challenge[t] || null,
      ai: { model1: st.ai.model1 || {}, model2: st.ai.model2 || {}, subset: !!st.ai.subset, unmeasured: st.ai.unmeasured || {} }
    };
  };
  T.submissionFileName = function (dayNo, team) { return 'CODEPLAN_' + (dayNo ? 'DAY' + dayNo + '_' : '') + '모둠' + (team || T.team()) + '.json'; };
  T.downloadSubmission = function (dayNo) { T.downloadJSON(T.submissionFileName(dayNo), T.makeSubmission(dayNo)); };
  T.validateSubmission = function (o) {
    if (!o || o.schema !== 'the-code-plan.submission') return ['모둠 제출 파일이 아니에요(schema 불일치).'];
    if (o.version !== 1) return ['지원하지 않는 버전이에요.'];
    if (T.TEAMS.indexOf(o.team) < 0) return ['모둠 정보(A~F)가 없어요.'];
    if (o.records && typeof o.records !== 'object') return ['기록 형식이 잘못되었어요.'];
    return [];
  };
  // 교사 기기에 합치기: 그 모둠의 기록만 바꾸고 다른 모둠·교사 자료는 건드리지 않음
  T.mergeSubmission = function (o) {
    var t = o.team, st = T.state, done = [];
    var rec = st.records[t] || (st.records[t] = {});
    Object.keys(o.records || {}).forEach(function (k) { rec[k] = o.records[k]; });
    done.push('기록 ' + Object.keys(o.records || {}).length + '개');
    if (o.mission && (o.mission.title || o.mission.success)) {
      var cur = st.missions[t];
      if (cur && cur.title && o.mission.studentOnly && !cur.studentOnly) done.push('미션은 교사 기기의 정답 포함본을 유지');
      else { st.missions[t] = o.mission; done.push('미션 「' + (o.mission.title || '제목 없음') + '」'); }
    }
    if (o.challenge && Object.keys(o.challenge).length) { st.challenge[t] = o.challenge; done.push('도전 기록'); }
    if (o.ai) { st.aiByTeam = st.aiByTeam || {}; st.aiByTeam[t] = o.ai; done.push('AI 예측'); }
    st.received = st.received || {};
    st.received[t] = { day: o.day, savedAt: o.savedAt, mergedAt: new Date().toISOString() };
    return t + '모둠: ' + done.join(', ');
  };
  // 도전자용 미션 파일 여러 개를 ZIP 하나로 (클래스룸 자료로 게시)
  T.challengerZipFiles = function () {
    return T.TEAMS.filter(function (t) { var m = T.state.missions[t]; return m && (m.title || m.success); }).map(function (t) {
      return { name: 'mission-' + t + '-student.json', data: JSON.stringify({ schema: 'the-code-plan.mission', version: 1, kind: 'student', team: t, exportedAt: new Date().toISOString(), mission: T.stripMission(T.state.missions[t]) }, null, 2) };
    });
  };
  T.importSubmissions = function () {
    return new Promise(function (res) {
      var inp = document.createElement('input');
      inp.type = 'file'; inp.accept = '.json,application/json'; inp.multiple = true;
      inp.onchange = function () {
        var files = [].slice.call(inp.files || []), out = [];
        if (!files.length) return res([]);
        var left = files.length;
        files.forEach(function (f) {
          T.readJSONFile(f).then(function (o) {
            var errs = T.validateSubmission(o);
            if (!errs.length) out.push('✔ ' + T.mergeSubmission(o));
            else if (o && o.schema === 'the-code-plan.mission' && !T.validateMissionFile(o).length) {
              T.state.missions[o.team] = o.kind === 'student' ? T.stripMission(o.mission) : o.mission;
              out.push('✔ ' + o.team + '모둠 미션 파일 (' + (o.kind === 'student' ? '도전자용' : '정답 포함') + ')');
            } else out.push('✘ ' + f.name + ': ' + errs.join(' '));
          }).catch(function (e) { out.push('✘ ' + f.name + ': ' + e.message); }).then(function () {
            if (--left === 0) { T.saveNow(); res(out); }
          });
        });
      };
      inp.click();
    });
  };
})();
