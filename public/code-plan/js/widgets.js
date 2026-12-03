/* 수업 위젯 등록부와 부록 화면(자료실·점수판·저장)·인쇄 도우미. app.js(슬라이드 셸)가 사용함. */
(function () {
  'use strict';
  var T = globalThis.TCP, E = T.el;
  var live = T._live = [];
  function render() { T.render && T.render(); }
  function applySettings() { T.applySettings && T.applySettings(); }
  function buildHeader() { T.buildBar && T.buildBar(); }
  function go(r) { T.go(r); }
  /* 교사 화면(전자칠판 발표)에서는 입력 양식 대신 '기록할 것' 안내를 크게 보여 주고,
     필요할 때만 이 화면에서 직접 입력할 수 있게 펼침. 학생 화면에서는 바로 양식. */
  function promptOrForm(h, items, formFn, note) {
    if (!T.isTeacherView()) { var r0 = formFn(h); if (r0 && r0.destroy) T._live.push(r0); return; }
    var box = E('div.prompt-form', { hidden: true });
    var b = E('button.btn', { type: 'button' }, '이 화면에서 직접 입력하기');
    b.onclick = function () {
      box.hidden = !box.hidden;
      if (!box.dataset.made) { box.dataset.made = '1'; var r = formFn(box); if (r && r.destroy) T._live.push(r); }
      b.textContent = box.hidden ? '이 화면에서 직접 입력하기' : '입력 칸 닫기';
      var fitBody = h.closest('.s-body');
      if (fitBody) { fitBody.style.zoom = ''; fitBody.classList.toggle('fit', box.hidden); }
      if (T.autofit) setTimeout(T.autofit, 30);
    };
    h.appendChild(E('div.prompt',
      E('ol.prompt-list', items.map(function (t) { return E('li', t); })),
      E('p.prompt-note', note || '모둠 기기(학생용 화면)에서 기록해요. 이름 대신 모둠·번호를 써요.'),
      E('div.row.wrap.prompt-act', b), box));
  }
  T.promptOrForm = promptOrForm;
  /* ---------- 위젯 ---------- */
  T.WIDGETS = {
    pieceLegend: function (h) {
      h.appendChild(E('div.piece-legend', T.PIECES.map(function (p) { return E('div.pl', E('span', { html: T.pieceSVG(p.id, true) }), E('b', p.label), E('small', p.when)); })));
    },
    pieceAward: function (h, d) {
      var p = T.PIECES.filter(function (x) { return x.id === d.piece; })[0];
      var box = E('div.award-box', E('div.award-head', E('span', { html: T.pieceSVG(p.id, true) }), E('div', E('b', p.label + ' 피스'), E('p.small', '받는 기준: ' + p.when))));
      if (T.isTeacherView()) {
        box.appendChild(E('div.row.wrap', T.TEAMS.map(function (t) {
          var ps = T.state.pieces[t] || (T.state.pieces[t] = {});
          var cb = E('input', { type: 'checkbox', checked: !!ps[p.id] });
          cb.onchange = function () { ps[p.id] = cb.checked; T.save(); };
          return E('label.check.team-chip', cb, ' ' + t + '팀');
        })));
      } else {
        var got = (T.state.pieces[T.team()] || {})[p.id];
        box.appendChild(E('p', got ? '✔ 모둠 ' + T.team() + ' 획득!' : '선생님이 완료를 확인하면 받아요.'));
      }
      h.appendChild(box);
    },
    record: function (h, d) {
      var fields = d.fields.split('|');
      promptOrForm(h, fields, function (host) {
        var key = 'rec.' + d.key, data = T.rec(key) || {};
        var box = E('div.record', E('h4', '📝 모둠 ' + T.team() + ' 기록'));
        fields.forEach(function (f, i) {
          var id = 'r-' + d.key.replace(/\W/g, '') + i;
          var ta = E('textarea', { id: id, rows: '2' });
          ta.value = data[f] || '';
          ta.oninput = function () { data[f] = ta.value; T.rec(key, data); };
          box.appendChild(E('div.field', E('label', { for: id }, f), ta));
        });
        box.appendChild(E('p.small', '이 기기에 자동 저장돼요. 이름 대신 모둠·번호를 써요.'));
        host.appendChild(box);
      });
    },
    maze: function (h, d) { return T.mountMaze(h, d.p); },
    entryDemo: function (h) { return T.mountEntryDemo(h); },
    entryLayout: function (h) {
      var C = T.ENTRY_CFG, S = T.svg;
      var g = S('svg', { viewBox: '-250 -145 500 290', class: 'stage-svg', role: 'img', 'aria-label': '엔트리 무대 배치 미리보기' });
      g.appendChild(S('rect', { x: -240, y: -135, width: 480, height: 270, class: 'stage-bg' }));
      g.appendChild(S('line', { x1: -240, y1: 0, x2: 240, y2: 0, class: 'stage-axis' })); g.appendChild(S('line', { x1: 0, y1: -135, x2: 0, y2: 135, class: 'stage-axis' }));
      function box(o, cls, label) {
        g.appendChild(S('rect', { x: o.x - o.w / 2, y: -o.y - o.h / 2, width: o.w, height: o.h, class: cls }));
        g.appendChild(S('text', { x: o.x, y: -o.y - o.h / 2 - 4, class: 'stage-t' }, [label]));
      }
      C.walls.forEach(function (w) { box(w, 'st-wall', w.name); });
      C.pieces.forEach(function (p) { box({ x: p.x, y: p.y, w: 16, h: 16 }, 'st-piece', p.name); });
      box(C.exit, 'st-exit', 'Exit');
      box({ x: C.start.x, y: C.start.y, w: 20, h: 20 }, 'st-player', 'Player');
      var rows = T.entryAssetList();
      h.appendChild(E('div.two', E('div', g, E('p.small', '무대 중심 (0,0), 위쪽이 +y. 이동 범위 x −225~225, y −120~120.')),
        E('div.table-wrap', E('table.sheet', E('caption', '배치표 (예시 — 교사가 직접 플레이해 검증)'), E('thead', E('tr', E('th', '오브젝트'), E('th', 'x'), E('th', 'y'), E('th', '크기'))),
          E('tbody', rows.map(function (r) { return E('tr', E('th', r.obj), E('td', String(r.x)), E('td', String(r.y)), E('td', r.w + '×' + r.h)); }))))));
      var dlB = E('button.btn', { type: 'button' }, '⬇ 시작 템플릿 에셋 ZIP (PNG·SVG·배치표)');
      dlB.onclick = function () { dlB.disabled = true; dlB.textContent = '만드는 중…'; T.downloadEntryAssets().catch(function (e) { alert(e.message); }).then(function () { dlB.disabled = false; dlB.textContent = '⬇ 시작 템플릿 에셋 ZIP (PNG·SVG·배치표)'; }); };
      h.appendChild(E('div.row.wrap', dlB, E('span.small', '엔트리 프로젝트(.ent) 파일이 아니라 그림과 배치표예요. 교사가 엔트리에서 오브젝트를 추가해 시작 템플릿을 만들어요.')));
    },
    recipe: function (h, d) { T.mountRecipe(h, d.steps ? d.steps.split(',').map(Number) : null); },
    testSheet: function (h) { promptOrForm(h, (T.ENTRY_REQ_TESTS || []).map(function (r) { return r[0] + ' → ' + r[1]; }), function (host) { T.mountTestSheet(host); }, '내 엔트리 작품으로 하나씩 해 보고, 모둠 기기의 테스트 기록지에 기대값·실제값·수정 내용을 써요.'); },
    presentTimer: function (h) { return T.mountPresentTimer(h); },
    portMap: function (h) { h.appendChild(E('div', { html: T.portDiagramSVG() })); h.appendChild(E('p.small', '자체 개념도예요(공식 조립 그림 아님). 캠프 기준 예시 — 실제 조립에 맞춰 바꿀 수 있어요.')); },
    calib: function (h) { promptOrForm(h, ['“앞으로 30cm” 실행 → 실제 이동 거리 (2번 재기)', '로봇 몸체가 90° 도는 회전 설정값', '그 값으로 실제 돈 각도', '앞으로 갈 때 C·D 모터 방향이 맞는지', '허브 배터리 상태'], function (host) { T.mountCalibration(host); }, '기록 담당이 모둠 기기에 적어요. 모터가 도는 각도와 로봇 몸체가 도는 각도는 달라요!'); },
    matSim: function (h, d) { return T.mountMatSim(h, d.preset, { editable: !!d.editable, key: d.key }); },
    sensorSim: function (h) { return T.mountSensorSim(h); },
    monsterRound1: function (h) { T.mountMonsterRound1(h); },
    monsterTMGuide: function (h, d) { T.mountMonsterTMGuide(h, d.model); },
    aiRecord: function (h, d) { T.mountAIRecord(h, d.model); },
    aiCompare: function (h) { T.mountAICompare(h); },
    monsterGallery: function (h) { T.mountMonsterGallery(h); },
    monsterRules: function (h) { T.mountMonsterRules(h); },
    monsterSorter: function (h, d) { T.mountMonsterSorter(h, { key: d.key }); },
    missionGallery: function (h) { T.mountMissionGallery(h); },
    missionForm: function (h) { promptOrForm(h, (T.MISSION_FIELDS || []).filter(function (f) { return f[0] !== 'alias'; }).map(function (f) { return f[1]; }).concat(['정답 코드 / 정답표 (도전자용 파일에서 빠짐)', '자체 테스트 1 · 2']), function (host) { T.mountMissionForm(host); }, '모둠 기기에서 미션 설계서를 써요. 다 쓰면 도전자용 파일(정답 제외)로 내보내요.'); },
    exchange: function (h) { T.mountExchange(h); },
    challenge: function (h) { promptOrForm(h, ['이해한 규칙 / 문제 분석', '작성한 코드 (블록 순서)', '시도 횟수', '실패 원인', '개선한 점', '최종 성공 여부'], function (host) { T.mountChallenge(host); }, '도전팀 기록은 모둠 기기에서 써요. 발표 때 이 기록을 보며 설명해요.'); },
    scoreboard: function (h) { T.mountScoreboard(h); },
    pieces: function (h) { T.mountPieces(h); },
    submit: function (h, d) {
      var day = +d.day || null, team = T.team(), fname = T.submissionFileName(day, team);
      var out = E('div.result', { 'aria-live': 'polite' });
      var steps = E('ol.prompt-list',
        E('li', T.isTeacherView() ? '모둠 노트북에서 「📤 기록 파일 저장」 버튼 누르기' : '아래 「📤 기록 파일 저장」 버튼 누르기'),
        E('li', '내려받은 파일(예: ' + T.submissionFileName(day, T.isTeacherView() ? 'A' : team) + ')을 클래스룸 「DAY ' + day + ' 모둠 기록 제출」 과제에 첨부'),
        E('li', '「제출」 누르기 — 모둠에서 한 명만'));
      var row = E('div.row.wrap');
      if (!T.isTeacherView()) row.appendChild(E('button.btn.primary.big', { type: 'button', onclick: function () { T.downloadSubmission(day); out.textContent = '✔ ' + fname + ' 파일을 저장했어요. 클래스룸 과제에 첨부해 제출하세요.'; out.className = 'result ok'; } }, '📤 모둠 ' + team + ' 기록 파일 저장'));
      else row.appendChild(E('button.btn.primary.big', { type: 'button', onclick: function () { T.importSubmissions().then(function (lines) { if (!lines.length) return; out.innerHTML = ''; lines.forEach(function (l) { out.appendChild(E('div', l)); }); out.className = 'result ok'; T.toast('제출 파일을 합쳤어요'); }); } }, '📥 클래스룸에서 받은 제출 파일 모으기 (여러 개 선택)'));
      h.appendChild(E('div.prompt', steps, row, out));
      if (T.isTeacherView()) h.appendChild(E('p.small', '학생 화면에서는 이 자리에 「📤 기록 파일 저장」 버튼이 보여요. 모은 기록은 부록 「점수판 · 피스 · 교환표」의 「모둠 기록 모아 보기」에서 봐요.'));
    },

    importMission: function (h) {
      h.appendChild(E('div.row.wrap', E('button.btn', { type: 'button', onclick: function () { T.importMissionFile().then(function (ok) { if (ok) render(); }); } }, '📂 받은 미션 파일 열기 (도전자용 JSON)'),
        E('span.small', '파일이 없으면 인쇄된 문제지로 해요.')));
      var ex = T.state.exchange && Object.keys(T.state.exchange).length ? T.state.exchange : T.defaultExchange();
      var m = T.state.missions[ex[T.team()]];
      if (m && m.title) {
        var dl = E('dl.mission-view');
        T.MISSION_FIELDS.forEach(function (f) { if (m[f[0]]) { dl.appendChild(E('dt', f[1])); dl.appendChild(E('dd', String(m[f[0]]))); } });
        h.appendChild(E('div.callout', E('h4', '모둠 ' + T.team() + '이(가) 풀 문제: ' + ex[T.team()] + '팀 「' + m.title + '」'), dl));
      }
    }
  };
  T.mountWidgets = function (root) {
    [].forEach.call(root.querySelectorAll('[data-w]'), function (n) {
      if (n.dataset.mounted) return;
      n.dataset.mounted = '1';
      var fn = T.WIDGETS[n.dataset.w];
      if (!fn) { n.appendChild(E('p.badge.warn', '알 수 없는 위젯: ' + n.dataset.w)); return; }
      try { var inst = fn(n, n.dataset); if (inst && inst.destroy) T._live.push(inst); }
      catch (e) { console.error(e); n.appendChild(E('p.badge.warn', '이 부분을 불러오지 못했어요: ' + e.message)); }
    });
  };


  /* ---------- 부록 화면 ---------- */
  function pagePrep(h) {
    if (T.isTeacherView()) {
      var prep = [
        'SPIKE Prime 6세트: 기본 차체 일부 사전 조립, 허브 충전·펌웨어·이름(모둠명) 설정',
        '크롬북 블루투스·SPIKE 앱 권한, 카메라 권한(학생은 카메라 미사용) 확인',
        '거리 센서(E)·컬러 센서(F)·좌우 모터(C·D) 연결 확인, 실제 90° 회전 설정값 측정',
        '미션 구역 6개(또는 공용 3개) 확보, 미션 매트 A 제작 (자료실 가이드)',
        '엔트리 시작 템플릿(에셋 ZIP)과 완성 예제 제작 후 직접 플레이 검증',
        '외부 사이트 접속 확인: Blockly Games, Code.org, 엔트리, SPIKE 앱, 티처블 머신',
        '몬스터 학습·테스트 ZIP 준비, 교사 시범 모델을 티처블 머신에서 실제로 미리 학습',
        '학생용(student-build)과 교사용(index.html) 구분 — 학생 기기에는 학생용만',
        '출력: 몬스터 카드 4쪽, 미션 설계서, 디버깅 기록지, 발표 체크리스트, 수료증',
        '재료비: 행정실 기준 확인 후 예산 가안 조정'
      ];
      var ul = E('ul.prep.teacher-only');
      prep.forEach(function (t, i) {
        var cb = E('input', { type: 'checkbox', checked: !!T.state.prep[i] });
        cb.onchange = function () { T.state.prep[i] = cb.checked; T.save(); count(); };
        ul.appendChild(E('li', E('label.check', cb, ' ' + t)));
      });
      var cnt = E('p.small.teacher-only', { 'aria-live': 'polite' });
      function count() { var n = prep.filter(function (_, i) { return T.state.prep[i]; }).length; cnt.textContent = '준비 ' + n + ' / ' + prep.length; }
      count();
      h.appendChild(ul); h.appendChild(cnt);
      h.appendChild(E('details.teacher-only', { open: true }, E('summary', '예산 30만원 가안 (실제 판매가 미확인 — 행정실 기준 확인 후 조정)'),
        E('div.table-wrap', E('table.sheet', E('tbody', [['미션 매트 6개', '60,000'], ['폼보드·장애물', '36,000'], ['색 카드·테이프', '24,000'], ['몬스터 카드 인쇄', '30,000'], ['상자·자물쇠 (선택, 없으면 소모품으로)', '30,000'], ['명찰', '30,000'], ['코드 피스·개인 제작 재료', '60,000'], ['미션북·수료증', '18,000'], ['예비비', '12,000'], ['합계', '300,000']].map(function (r) { return E('tr', E('th', r[0]), E('td', r[1] + '원')); }))))));
    }
    h.appendChild(E('h2', '코드 피스'));
    var pc = E('div'); T.mountPieces(pc); h.appendChild(pc);
    h.appendChild(E('p.small', '브라우저 게임·가상 로봇·몬스터 분류 검사는 이 앱의 자체 시뮬레이션이에요. 실제 레고 제어, 엔트리 프로젝트 연동, 기계학습은 각 공식 도구에서 해요.'));
  }
  function section(title, kids) { return E('section.lib', E('h2', title), kids); }
  function pageLibrary(h) {
    var ink = E('input', { type: 'checkbox', checked: !!T.state.settings.inkSave });
    ink.onchange = function () { T.state.settings.inkSave = ink.checked; T.save(); applySettings(); };
    h.appendChild(E('label.check', ink, ' 잉크 절약 인쇄 (배경색 없이 선만)'));
    var b = function (l, fn, cls) { return E('button.btn' + (cls ? '.' + cls : ''), { type: 'button', onclick: fn }, l); };
    var entryDl = b('⬇ 엔트리 시작 템플릿 에셋 ZIP', function () { T.downloadEntryAssets().catch(function (e) { alert(e.message); }); });
    h.appendChild(section('ESCAPE FROM SECTOR X (엔트리)', [E('div.row.wrap', entryDl,
      b('🖨 블록 레시피 (빈칸 문제)', function () { T.print('블록 레시피', function (r) { var keep = T.state.settings.mode; T.state.settings.mode = 'student'; T.mountRecipe(r); T.state.settings.mode = keep; }); }),
      T.hasAnswers() ? b('🖨 블록 레시피 완성본 (교사)', function () { T.print('블록 레시피 완성본', function (r) { T._recipeFull = true; T.mountRecipe(r); T._recipeFull = false; }); }, 'teacher-only') : null,
      b('🖨 테스트 기록지', function () { T.print('테스트 기록지', function (r) { T.mountTestSheet(r); }); })),
      E('p.small', '공식 도움말: ', E('a', { href: T.LINKS.entryDoc, target: '_blank', rel: 'noopener noreferrer' }, '엔트리 블록 도움말 ↗'), ' · 실제 블록 이름·범주는 학교 엔트리 편집기에서 확인하세요.')]));
    h.appendChild(section('ROBOT LAB (SPIKE Prime)', [E('div.row.wrap',
      b('🖨 포트 연결 개념도', function () { T.print('포트 연결 개념도', function (r) { r.appendChild(E('section.print-page', E('h1', '로봇 포트 연결 개념도 (캠프 기준)'), E('div', { html: T.portDiagramSVG() }), E('p', 'C 왼쪽 바퀴 모터 · D 오른쪽 바퀴 모터 · E 앞쪽 거리 센서 · F 바닥 컬러 센서. 실제 조립에 맞게 바꿀 수 있어요.'))); }); }),
      b('🖨 미션 매트 A 제작 가이드', T.printMatGuide),
      b('🖨 로봇 미션 레시피 R1~R6', function () { printScreens(['d3s3', 'd3s5', 'd3s6']); })),
      E('p.small', '공식 조립 설명서와 수업은 ', E('a', { href: T.LINKS.legoBuild, target: '_blank', rel: 'noopener noreferrer' }, 'LEGO Education ↗'), '에서 보세요. 이 자료는 공식 그림을 복제하지 않아요.')]));
    var mon = E('div');
    T.mountMonsterDownloads(mon);
    mon.appendChild(E('div.row.wrap', b('🖨 몬스터 카드 48장 (A4 12장 × 4쪽, 카드 50.8×66mm)', T.printMonsterCards),
      T.MONSTER_ATTRS ? b('🖨 교사용 정답표', T.printMonsterKey, 'teacher-only') : null));
    if (T.MONSTER_ATTRS && T.isTeacherView()) { var tt = E('details.teacher-only', E('summary', '교사용 정답표 화면 (속성·legacy_id)')); T.mountMonsterTeacherTable(tt); mon.appendChild(tt); }
    var gal = E('details', E('summary', '카드 갤러리 (확대 · 교사는 속성 필터)')); T.mountMonsterGallery(gal); mon.appendChild(gal);
    h.appendChild(section('MONSTER LAB', mon));
    h.appendChild(section('MISSION FACTORY · EXCHANGE', [E('div.row.wrap',
      b('🖨 미션 설계서 빈 양식', printBlankDesign),
      b('🖨 우리 모둠 문제지', function () { T.printMission(T.team(), false); }),
      T.hasAnswers() ? b('🖨 우리 모둠 정답지 (교사)', function () { T.printMission(T.team(), true); }, 'teacher-only') : null,
      b('🖨 디버깅 기록지', printDebugSheet), b('🖨 발표 체크리스트', printChecklist)),
      E('div.row.wrap', E('label', '수료증 장수 ', certN = E('input', { type: 'number', min: '1', max: '40', value: '30', style: { width: '5em' } })), b('🖨 수료증', function () { printCertificate(+certN.value || 1); }))]));
  }
  var certN;
  function printScreens(ids) {
    T.print('로봇 미션 레시피', function (r) {
      ids.forEach(function (id) {
        var s; T.DAYS.forEach(function (d) { d.screens.forEach(function (x) { if (x.id === id) s = x; }); });
        var body = E('div', { html: s.body });
        [].forEach.call(body.querySelectorAll('[data-w], a.btn'), function (n) { n.remove(); });
        r.appendChild(E('section.print-page', E('h1', s.title), E('p', '목표: ' + s.goal + ' · 완료 기준: ' + s.done), body));
      });
    });
  }
  function printBlankDesign() {
    T.print('미션 설계서', function (r) {
      var page = E('section.print-page', E('h1', 'CODE MISSION 설계서 (팀: ______ / 별칭: ________)'));
      T.MISSION_FIELDS.slice(1).concat([['', '테스트 1 결과'], ['', '테스트 2 결과'], ['', '오류 수정']]).forEach(function (f) { page.appendChild(E('div.write-line.tall', E('span', f[1]), E('i'))); });
      page.appendChild(E('p.small', '정답 코드와 정답표는 따로 쓰고 선생님께 제출해요. 도전팀에게 주는 문제지에는 정답을 쓰지 않아요.'));
      r.appendChild(page);
    });
  }
  function printDebugSheet() {
    T.print('디버깅 기록지', function (r) {
      var page = E('section.print-page', E('h1', '디버깅 기록지 (팀: ______)'));
      var t = E('table.print-table', E('thead', E('tr', ['시도', '기대한 결과', '실제 결과', '의심한 원인', '고친 내용', '성공?'].map(function (x) { return E('th', x); }))), E('tbody'));
      for (var i = 1; i <= 8; i++) t.lastChild.appendChild(E('tr.tall', E('td', String(i)), E('td'), E('td'), E('td'), E('td'), E('td')));
      page.appendChild(t);
      r.appendChild(page);
    });
  }
  function printChecklist() {
    T.print('발표 체크리스트', function (r) {
      r.appendChild(E('section.print-page', E('h1', 'CODE MISSION 발표 체크리스트 (팀당 4분, PPT 없음)'),
        E('ol.big', ['출제 미션과 의도 (1분): 성공 조건과 제한 조건을 말했나요?', '상대 미션 해결 방법 (1분): 어떻게 분석했나요?', '디버깅 과정 / 시연 (1분 30초): 오류 하나와 고친 방법', '피드백 (30초): 다른 팀에게 한 가지 칭찬과 제안'].map(function (x) { return E('li', '☐ ' + x); })),
        E('h2', '평가 기준 (각 20점)'), E('ul', T.SCORE_CRITERIA.map(function (c) { return E('li', c[1]); }))));
    });
  }
  function printCertificate(n) {
    T.print('수료증', function (r) {
      for (var i = 0; i < n; i++) r.appendChild(E('section.print-page.cert',
        E('p.cert-k', 'THE CODE PLAN · CODE MISSION'), E('h1', '수 료 증'),
        E('p.cert-line', '이름 ____________________   모둠 ______'),
        E('p', '위 연구원은 5일 동안 규칙(RULE)을 익히고, 게임(CODE)을 만들고, 로봇(ROBOT)을 움직이고, AI를 훈련시키며, 친구들과 코드 미션을 교환해 사라진 마스터 코드(MASTER)를 복원하였기에 이 증서를 드립니다.'),
        E('div.cert-pieces', { html: T.PIECES.map(function (p) { return T.pieceSVG(p.id, true); }).join('') }),
        E('p.cert-line', '20____년 ____월 ____일'), E('p.cert-line', '지도교사 ____________________')));
    });
  }
  function pageScores(h) {
    var a = E('div'); T.mountPieces(a); h.appendChild(section('코드 피스', a));
    var b = E('div'); T.mountScoreboard(b); h.appendChild(section('평가와 시상', b));
    var c = E('div'); T.mountExchange(c); h.appendChild(section('미션 교환표', c));
    if (T.isTeacherView()) { var r = E('div'); mountTeamRecords(r); h.appendChild(section('모둠 기록 모아 보기 (클래스룸 제출 파일)', r)); }
  }
  // 기록 키 → 수업 단계 이름
  function recordLabels() {
    var map = {};
    T.DAYS.forEach(function (d) { d.screens.forEach(function (s) { (s.body.match(/data-key="([^"]+)"/g) || []).forEach(function (m) { map['rec.' + m.slice(10, -1)] = 'DAY ' + d.no + ' · ' + s.title; }); }); });
    return map;
  }
  function mountTeamRecords(h) {
    var labels = recordLabels();
    h.appendChild(E('div.row.wrap', E('button.btn.primary', { type: 'button', onclick: function () {
      T.importSubmissions().then(function (lines) { if (!lines.length) return; T.toast(lines.length + '개 파일을 합쳤어요'); h.innerHTML = ''; mountTeamRecords(h); var o = E('div.result.ok'); lines.forEach(function (l) { o.appendChild(E('div', l)); }); h.insertBefore(o, h.children[1]); });
    } }, '📥 제출 파일 모으기 (여러 개 선택)'), E('span.small', '같은 모둠 파일을 다시 넣으면 그 모둠 기록만 새로 바뀌어요.')));
    T.TEAMS.forEach(function (t) {
      var rec = T.state.records[t] || {}, got = (T.state.received || {})[t], m = T.state.missions[t], ch = T.state.challenge[t];
      var det = E('details', E('summary', t + '모둠 · ' + (got ? '받음 (DAY ' + (got.day || '-') + ', ' + String(got.savedAt || '').slice(0, 16).replace('T', ' ') + ')' : '아직 제출 파일 없음')));
      var body = E('div');
      Object.keys(rec).filter(function (k) { return /^rec\./.test(k); }).forEach(function (k) {
        var v = rec[k] || {}, keys = Object.keys(v).filter(function (f) { return String(v[f]).trim(); });
        if (!keys.length) return;
        body.appendChild(E('h4', labels[k] || k));
        body.appendChild(E('dl.mission-view', keys.map(function (f) { return [E('dt', f), E('dd', String(v[f]))]; })));
      });
      var solved = ['p1', 'p2', 'p3', 'p4'].filter(function (p) { return rec['maze.' + p + '.solved']; });
      if (solved.length) body.appendChild(E('p', E('b', 'CODE OPTIMIZER 해결: '), solved.map(function (p) { return '문제 ' + p.slice(1) + '(블록 ' + rec['maze.' + p + '.solved'].blocks + ')'; }).join(', ')));
      var tests = rec['entry.tests'];
      if (tests) body.appendChild(E('p', E('b', '엔트리 테스트 기록: '), Object.keys(tests).map(function (i) { return (+i + 1) + '번 ' + (tests[i].result || '-'); }).join(', ')));
      if (m && (m.title || m.success)) body.appendChild(E('p', E('b', '미션: '), (m.title || '(제목 없음)') + (m.studentOnly ? ' (도전자용, 정답 없음)' : ' (정답 포함)')));
      if (ch && Object.keys(ch).length) body.appendChild(E('p', E('b', '도전 기록: '), ['rule', 'code', 'attempts', 'fail', 'improve', 'success'].filter(function (k) { return ch[k]; }).map(function (k) { return ch[k]; }).join(' / ')));
      if (!body.children.length) body.appendChild(E('p.small', '기록이 아직 없어요.'));
      det.appendChild(body);
      h.appendChild(det);
    });
  }
  function pageData(h) {
    var b = function (l, fn, cls) { return E('button.btn' + (cls ? '.' + cls : ''), { type: 'button', onclick: fn }, l); };
    h.appendChild(section('백업', E('div.row.wrap',
      b('⬇ 전체 기록 내보내기 (JSON)', function () { T.saveNow(); var d = new Date(); T.downloadJSON('the-code-plan-backup-' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '.json', T.state); }, 'primary'),
      b('📂 기록 가져오기', function () {
        T.pickFile().then(function (f) {
          if (!f) return;
          T.readJSONFile(f).then(function (obj) {
            var errs = T.validateState(obj);
            if (errs.length) { alert('가져오기 실패: ' + errs.join(' ')); return; }
            if (!confirm('지금 이 기기의 기록을 파일 내용으로 덮어쓸까요? 되돌릴 수 없어요.')) return;
            T.importState(obj); if (T.IS_STUDENT_BUILD()) T.state.settings.mode = 'student';
            applySettings(); buildHeader(); render(); T.toast('기록을 가져왔어요.');
          }).catch(function (e) { alert(e.message); });
        });
      }))));
    h.appendChild(section('클래스룸 제출', T.isTeacherView()
      ? E('div.row.wrap', b('📥 학생 제출 파일 모으기 (여러 개 선택)', function () { T.importSubmissions().then(function (lines) { if (lines.length) alert(lines.join('\n')); }); }, 'primary'), E('span.small', '모둠별 기록·미션·AI 예측만 합쳐요. 교사 점수·피스는 그대로예요.'))
      : E('div.row.wrap', b('📤 모둠 ' + T.team() + ' 기록 파일 저장', function () { T.downloadSubmission(null); }, 'primary'), E('span.small', '내려받은 파일을 클래스룸 과제에 첨부해 제출해요.'))));
    h.appendChild(section('삭제', [E('p', '공용 기기를 반납하기 전에 기록을 지워요.'), b('🗑 이 기기의 기록 모두 지우기', function () {
      if (!confirm('이 기기에 저장된 모든 기록(미션, 점수, 피스, 학생 기록)을 지울까요? 되돌릴 수 없어요.')) return;
      if (!confirm('정말 지울까요? 필요하면 먼저 “전체 기록 내보내기”로 백업하세요.')) return;
      T.clearAll(); applySettings(); buildHeader(); go('home'); T.toast('모두 지웠어요.');
    })]));
    h.appendChild(section('교사용 · 학생용', [
      E('p', T.IS_STUDENT_BUILD() ? '지금은 학생용 빌드예요. 정답 파일이 들어 있지 않아요.' : '지금은 교사용(index.html)이에요. 정답 파일이 들어 있어요. “학생 보기”는 정답을 화면에서 숨기는 편의 기능일 뿐 보안 기능이 아니에요.'),
      E('p', '학생 노트북은 클래스룸에 올린 학생용 링크로 열어요(정답 파일이 없는 사본). 만드는 방법은 README를 보세요.')]));
  }

  T.PAGES = { prep: pagePrep, library: pageLibrary, scores: pageScores, data: pageData };
})();
