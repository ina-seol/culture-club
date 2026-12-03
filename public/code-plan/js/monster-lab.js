/* MONSTER LAB — 숨겨진 분류 기준 추리 (제공된 Monster_Lab_48_Assets 사용)
   공개 데이터: js/data-monster-cards.js (카드 ID, 묶음, 학습 카드의 집단 = ai/ 폴더 구조와 같음)
   교사 데이터: js/answers-monsters.js (teacher_only/monsters.json 의 속성·정답) — 학생용 빌드에는 없음
   이 화면의 분류 검사는 "규칙 엔진"(정답 검사)이에요. 실제 기계학습은 티처블 머신에서 해요. */
(function () {
  'use strict';
  var T = (globalThis.TCP = globalThis.TCP || {});
  var BASE = 'assets/monsters/';

  T.MONSTER_RULES = [
    { id: 'horn', stars: 1, label: '뿔이 있으면 A', concept: '단일 조건', fn: function (a) { return a.horns >= 1; }, hints: ['색깔이 같은데 다른 집단에 있는 몬스터가 있는지 찾아보세요.', '몸 색깔 말고 몸에 붙어 있는 부분을 하나씩 비교해 보세요.', '머리 위를 자세히 보세요.'] },
    { id: 'eyes3', stars: 1, label: '눈이 3개이면 A', concept: '비교연산', fn: function (a) { return a.eyes === 3; }, hints: ['얼굴을 자세히 보세요.', '개수를 세어 보세요.'] },
    { id: 'wings', stars: 1, label: '날개가 있으면 A', concept: '특징 분류', fn: function (a) { return a.wings === 1; }, hints: ['몸통 옆을 보세요.', '날 수 있을까요?'] },
    { id: 'hornAndWings', stars: 2, label: '뿔과 날개가 모두 있으면 A', concept: 'AND', fn: function (a) { return a.horns >= 1 && a.wings === 1; }, hints: ['특징 하나만으로는 설명이 안 돼요.', 'B에도 뿔 있는 몬스터가 있어요. 그 몬스터에게 없는 것은?', '두 특징이 “모두” 있어야 해요.'] },
    { id: 'hornOrTail', stars: 2, label: '뿔 또는 꼬리가 있으면 A', concept: 'OR', fn: function (a) { return a.horns >= 1 || a.tail === 1; }, hints: ['A에 뿔 없는 몬스터도 있어요. 대신 무엇이 있나요?', '둘 중 “하나라도” 있으면 A예요.'] },
    { id: 'hornXorWings', stars: 3, label: '뿔과 날개 중 하나만 있으면 A', concept: 'XOR', fn: function (a) { return (a.horns >= 1) !== (a.wings === 1); }, hints: ['둘 다 있는 몬스터는 어느 쪽인가요?', '둘 중 “딱 하나만” 있어야 해요.'] },
    { id: 'sumGe3', stars: 3, label: '뿔 개수 + 눈 개수가 3 이상이면 A', concept: '복합 연산', fn: function (a) { return a.horns + a.eyes >= 3; }, hints: ['개수를 세어 보세요.', '두 가지 개수를 더해 보세요.'] },
    { id: 'noHornAndWings', stars: 3, label: '뿔이 없고 날개가 있으면 A', concept: 'NOT, AND', fn: function (a) { return a.horns === 0 && a.wings === 1; }, hints: ['A에는 뿔이 있나요, 없나요?', '없는 것도 특징이 될 수 있어요.'] }
  ];
  T.SPLIT_NAME = { initial: '초기 학습', additional: '추가 학습', test: '최종 테스트' };
  var COLOR_KO = { red: '빨강', blue: '파랑', green: '초록', purple: '보라' }, SHAPE_KO = { round: '둥근형', square: '사각형', drop: '물방울형' };

  /* ---------- 데이터 접근 ---------- */
  T.cardSrc = function (id) { return BASE + 'cards/' + id + '.png'; };
  T.aiSrc = function (id) {
    var c = T.monsterCard(id);
    if (!c) return '';
    return c.split === 'test' ? BASE + 'ai/test/' + id + '.png' : BASE + 'ai/' + c.split + '/Class_' + c.label + '/' + id + '.png';
  };
  T.monsterCard = function (id) { return (T.MONSTER_CARDS || []).filter(function (c) { return c.id === id; })[0]; };
  T.monsterAttrs = function (id) { return T.MONSTER_ATTRS ? T.MONSTER_ATTRS[id] : null; };
  T.ruleById = function (id) { return T.MONSTER_RULES.filter(function (r) { return r.id === id; })[0]; };
  // 정답 집단: 교사 데이터가 있으면 규칙으로 계산, 없으면(학생용) 공개된 학습 카드 라벨만(기본 규칙일 때)
  T.monsterLabel = function (id, ruleId) {
    var a = T.monsterAttrs(id);
    if (a) return T.ruleById(ruleId || 'horn').fn(a) ? 'A' : 'B';
    if ((ruleId || 'horn') === 'horn') { var c = T.monsterCard(id); return c && c.label ? c.label : null; }
    return null;
  };
  T.ruleCounts = function (ruleId, ids) {
    var r = { A: 0, B: 0, unknown: 0 };
    (ids || (T.MONSTER_CARDS || []).map(function (c) { return c.id; })).forEach(function (id) { var l = T.monsterLabel(id, ruleId); if (l) r[l]++; else r.unknown++; });
    return r;
  };
  T.ruleUsable = function (ruleId) { var c = T.ruleCounts(ruleId); return c.unknown === 0 && c.A >= 6 && c.B >= 6; };
  T.cardsIn = function (split) { return (T.MONSTER_CARDS || []).filter(function (c) { return split === 'all' || c.split === split; }).map(function (c) { return c.id; }); };
  T.describeMonster = function (a) {
    if (!a) return '';
    return COLOR_KO[a.color] + ' · ' + SHAPE_KO[a.shape] + ' · 뿔 ' + a.horns + ' · 눈 ' + a.eyes + ' · 날개 ' + (a.wings ? '있음' : '없음') + ' · 꼬리 ' + (a.tail ? '있음' : '없음');
  };

  /* ---------- 카드 확대 ---------- */
  T.openCardZoom = function (id) {
    var E = T.el, prev = document.activeElement;
    var close = function () { dlg.remove(); document.removeEventListener('keydown', onKey, true); if (prev && prev.focus) prev.focus(); };
    var onKey = function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
    var info = T.isTeacherView() && T.monsterAttrs(id) ? E('p.zoom-info.teacher-only', '교사용: ' + T.describeMonster(T.monsterAttrs(id)) + ' · ' + T.SPLIT_NAME[T.monsterAttrs(id).split] + ' · 정답 ' + T.monsterAttrs(id).label + ' · legacy ' + T.monsterAttrs(id).legacy_id) : null;
    var closeB = E('button.btn', { type: 'button', onclick: close }, '닫기 (Esc)');
    var dlg = E('div.zoom', { role: 'dialog', 'aria-modal': 'true', 'aria-label': id + ' 카드 확대', onclick: function (e) { if (e.target === dlg) close(); } },
      E('div.zoom-box', E('img', { src: T.cardSrc(id), alt: '몬스터 카드 ' + id }), info, closeB));
    document.body.appendChild(dlg);
    document.addEventListener('keydown', onKey, true);
    closeB.focus();
  };
  function cardThumb(id, opts) {
    opts = opts || {};
    var E = T.el;
    return E('figure.mcard' + (opts.small ? '.small' : ''),
      E('img', { src: T.cardSrc(id), alt: '몬스터 카드 ' + id, loading: 'lazy', draggable: 'false' }),
      opts.caption ? E('figcaption', opts.caption) : null,
      opts.noZoom ? null : E('button.zoom-b', { type: 'button', 'aria-label': id + ' 확대', onclick: function (e) { e.stopPropagation(); T.openCardZoom(id); } }, '🔍'));
  }
  T.cardThumb = cardThumb;

  /* ---------- ROUND 1 ---------- */
  T.mountMonsterRound1 = function (host) {
    var E = T.el, R = T.MONSTER_ROUND1, st = T.rec('monster.r1') || { stage: 0, vote: '' };
    var wrap = E('div.round1');
    function save() { T.rec('monster.r1', st); }
    function draw() {
      wrap.innerHTML = '';
      wrap.appendChild(E('p.lead', '비밀 연구소의 중앙 시스템이 몬스터를 두 집단으로 나눴어요. 분류 기준은 공개하지 않았어요.'));
      var bins = E('div.r1-bins',
        E('section.bin.bin-a', E('h4', 'CLASS A'), E('div.cards', R.examplesA.map(function (id) { return cardThumb(id, { caption: id }); }), st.stage >= 2 ? cardThumb(R.counterA, { caption: R.counterA + ' 새 몬스터' }) : null)),
        E('section.bin.bin-b', E('h4', 'CLASS B'), E('div.cards', R.examplesB.map(function (id) { return cardThumb(id, { caption: id }); }), st.stage >= 2 ? cardThumb(R.counterB, { caption: R.counterB + ' 새 몬스터' }) : null)));
      wrap.appendChild(bins);
      var q = E('div.vote', E('h4', '어떤 특징으로 몬스터를 분류했을까?'));
      [['color', '몸 색깔'], ['horn', '뿔이 있는지 여부'], ['eyes', '눈의 개수'], ['unknown', '아직 확실하게 알 수 없다']].forEach(function (o) {
        q.appendChild(E('button.vote-b', { type: 'button', 'aria-pressed': String(st.vote === o[0]), onclick: function () { st.vote = o[0]; if (st.stage < 1) st.stage = 1; save(); draw(); } }, o[1]));
      });
      wrap.appendChild(q);
      if (st.stage >= 1 && st.stage < 2) {
        wrap.appendChild(E('p', st.vote === 'unknown' ? '좋은 판단이에요. 여섯 장만으로는 색과 뿔 중 무엇이 기준인지 가릴 수 없어요.' : '지금 카드만 보면 그 생각도 맞을 수 있어요. 그런데 색과 뿔이 늘 함께 바뀌고 있어요. 어느 쪽인지 가릴 수 있을까요?'));
        wrap.appendChild(E('button.btn.primary', { type: 'button', onclick: function () { st.stage = 2; save(); draw(); } }, '새로운 몬스터 확인하기'));
      }
      if (st.stage >= 2) {
        wrap.appendChild(E('div.callout', E('h4', '새 몬스터 두 마리가 도착했어요'),
          E('p', 'A에 들어간 새 몬스터(' + R.counterA + ')와 B에 들어간 새 몬스터(' + R.counterB + ')의 색깔을 보세요. 처음 세운 가설이 여전히 맞나요?'),
          E('p.small', '예시를 몇 장 더 본다고 모든 가능한 규칙을 확정할 수는 없어요. 반례가 나오면 가설을 고치고, 아직 반례가 없으면 “지금까지는 맞다”고 말해요.')));
        var ex = T.ANSWERS && T.ANSWERS.monsterRound1;
        if (ex) wrap.appendChild(E('details.teacher-only', E('summary', '교사: 정답과 설명'), E('p', ex)));
        wrap.appendChild(E('button.btn', { type: 'button', onclick: function () { if (confirm('ROUND 1을 처음부터 다시 할까요?')) { st = { stage: 0, vote: '' }; save(); draw(); } } }, '처음부터'));
      }
      wrap.appendChild(E('div', { 'data-w': 'record', 'data-key': 'd3.r1', 'data-fields': '처음 세운 가설과 근거|새 몬스터를 보고 바뀐 생각' }));
      if (T.mountWidgets) T.mountWidgets(wrap);
    }
    host.appendChild(wrap); draw();
  };

  /* ---------- 분류 게임 (드래그·터치·키보드) ---------- */
  T.mountMonsterSorter = function (host, opts) {
    opts = opts || {};
    var E = T.el, key = 'monster.sort.' + (opts.key || 'main');
    var st = T.rec(key) || {};
    st.rule = st.rule || 'horn'; st.set = st.set || 'additional'; st.place = st.place || {}; st.order = st.order || null; st.hints = st.hints || 0;
    var teacher = T.isTeacherView() && !!T.MONSTER_ATTRS;
    var selected = null, wrap = E('div.sorter'), msg = E('div.result', { 'aria-live': 'polite' });
    function save() { T.rec(key, st); }
    function examples() { return T.MONSTER_ROUND1.examplesA.concat(T.MONSTER_ROUND1.examplesB); }
    function deckIds() {
      var ex = examples(), ids = T.cardsIn(st.set).filter(function (id) { return ex.indexOf(id) < 0; });
      if (st.order && st.order.length === ids.length && st.order.every(function (id) { return ids.indexOf(id) >= 0; })) return st.order;
      return ids;
    }
    function shuffle() {
      var ids = deckIds().slice();
      for (var i = ids.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = ids[i]; ids[i] = ids[j]; ids[j] = t; }
      st.order = ids; save(); draw();
    }
    function place(id, bin) { if (bin) st.place[id] = bin; else delete st.place[id]; selected = null; msg.textContent = ''; save(); draw(); }
    function exampleLabels() {
      // 규칙이 바뀌면 예시 카드의 집단도 규칙대로(교사). 학생용은 기본 규칙의 공개 라벨.
      var a = [], b = [];
      examples().forEach(function (id) { (T.monsterLabel(id, st.rule) === 'A' ? a : b).push(id); });
      return { A: a, B: b };
    }
    var justDragged = false;
    function cardBtn(id) {
      var node = E('div.sort-card' + (selected === id ? '.sel' : ''), { tabindex: '0', role: 'button', 'aria-label': '카드 ' + id + (st.place[id] ? ', ' + st.place[id] + '에 놓음' : ', 아직 분류 안 함') + '. 끌어서 상자에 놓거나 A 또는 B 키로 분류, 0 키로 되돌리기', 'data-id': id },
        cardThumb(id, { small: true, caption: id }));
      node.addEventListener('click', function () {
        if (justDragged) return;
        selected = selected === id ? null : id; draw(); var n = wrap.querySelector('[data-id="' + id + '"]'); if (n) n.focus();
      });
      node.addEventListener('keydown', function (e) {
        var k = e.key.toLowerCase();
        if (k === 'a' || k === 'b') { e.preventDefault(); place(id, k.toUpperCase()); focusNext(); }
        else if (k === '0' || k === 'backspace' || k === 'delete') { e.preventDefault(); place(id, null); }
        else if (k === 'enter' || k === ' ') { e.preventDefault(); node.click(); }
      });
      // 손가락·펜·마우스 공통 끌어 놓기 (전자칠판에서도 동작하도록 포인터 이벤트로 직접 구현)
      node.addEventListener('pointerdown', function (e) {
        if (e.button > 0 || e.target.closest('.zoom-b')) return;
        var sx = e.clientX, sy = e.clientY, ghost = null, over = null, moved = false;
        try { node.setPointerCapture(e.pointerId); } catch (err) {}
        function move(ev) {
          if (!moved && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 10) return;
          if (!moved) { moved = true; ghost = E('div.drag-ghost', E('img', { src: T.cardSrc(id), alt: '' })); document.body.appendChild(ghost); node.classList.add('dragging'); }
          ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px';
          var el = document.elementFromPoint(ev.clientX, ev.clientY), z = el && el.closest('[data-drop]');
          if (z && !wrap.contains(z)) z = null;
          if (z !== over) { if (over) over.classList.remove('over'); over = z; if (over) over.classList.add('over'); }
        }
        function up(ev) {
          node.removeEventListener('pointermove', move); node.removeEventListener('pointerup', up); node.removeEventListener('pointercancel', up);
          if (ghost) ghost.remove();
          node.classList.remove('dragging');
          if (over) over.classList.remove('over');
          if (!moved) return;
          justDragged = true; setTimeout(function () { justDragged = false; }, 0);
          if (over && ev.type === 'pointerup') { var bin = over.getAttribute('data-drop'); place(id, bin === 'deck' ? null : bin); }
        }
        node.addEventListener('pointermove', move); node.addEventListener('pointerup', up); node.addEventListener('pointercancel', up);
      });
      if (st.checked && st.place[id]) {
        var want = T.monsterLabel(id, st.rule);
        if (want) node.appendChild(E('span.mark.' + (want === st.place[id] ? 'ok' : 'bad'), want === st.place[id] ? '✔ 맞음' : '✘ 다시'));
      }
      return node;
    }
    function focusNext() { var n = wrap.querySelector('.deck .sort-card'); if (n) n.focus(); }
    function dropZone(node, bin) {
      node.setAttribute('data-drop', bin || 'deck');
      node.addEventListener('click', function (e) { if (selected && !e.target.closest('.sort-card')) place(selected, bin); });
    }
    function draw() {
      wrap.innerHTML = '';
      var rule = T.ruleById(st.rule);
      var ruleSel = E('select', { 'aria-label': '숨은 규칙 선택(교사)' }, T.MONSTER_RULES.map(function (r) {
        var ok = !teacher || T.ruleUsable(r.id), c = teacher ? T.ruleCounts(r.id) : null;
        return E('option', { value: r.id, selected: r.id === st.rule, disabled: !ok }, '★'.repeat(r.stars) + ' ' + r.label + (c ? ' (A ' + c.A + ' / B ' + c.B + (ok ? '' : ', 카드 부족') + ')' : ''));
      }));
      ruleSel.onchange = function () { st.rule = ruleSel.value; st.place = {}; st.checked = false; st.hints = 0; save(); draw(); };
      var setSel = E('select', { 'aria-label': '분류할 카드 묶음' }, [['initial', '초기 학습 카드'], ['additional', '추가 학습 카드'], ['test', '최종 테스트 카드'], ['all', '전체 48장']].map(function (o) { return E('option', { value: o[0], selected: st.set === o[0] }, o[1]); }));
      setSel.onchange = function () { st.set = setSel.value; st.order = null; st.place = {}; st.checked = false; save(); draw(); };
      var b = function (l, fn, cls) { return E('button.btn' + (cls ? '.' + cls : ''), { type: 'button', onclick: fn }, l); };
      wrap.appendChild(E('div.row.wrap',
        teacher ? E('label.teacher-only', '숨은 규칙 ', ruleSel) : E('span.badge.soft', '숨은 규칙: 비밀'),
        E('label', '카드 묶음 ', setSel),
        b('🔀 무작위 섞기', shuffle), b('↺ 모두 되돌리기', function () { st.place = {}; st.checked = false; save(); draw(); }),
        b('✔ 정답 확인', check, 'primary'),
        b('💡 힌트 공개 (' + Math.min(st.hints, rule.hints.length) + '/' + rule.hints.length + ')', function () { if (st.hints < rule.hints.length) { st.hints++; save(); draw(); } })));
      if (st.hints) wrap.appendChild(E('ol.hints', rule.hints.slice(0, st.hints).map(function (h) { return E('li', h); })));
      var ids = deckIds(), ex = exampleLabels();
      var deck = E('div.deck', { 'aria-label': '아직 분류하지 않은 카드' });
      ids.filter(function (id) { return !st.place[id]; }).forEach(function (id) { deck.appendChild(cardBtn(id)); });
      if (!deck.children.length) deck.appendChild(E('p.empty', '모든 카드를 분류했어요. “정답 확인”을 눌러 보세요.'));
      dropZone(deck, null);
      var bins = E('div.bins');
      ['A', 'B'].forEach(function (bin) {
        var zone = E('section.bin.bin-' + bin.toLowerCase(), { 'aria-label': 'CLASS ' + bin + ' 상자' },
          E('h4', 'CLASS ' + bin + (selected ? ' — 여기를 눌러 놓기' : '')),
          E('div.examples', E('span.small', '예시'), ex[bin].map(function (id) { return cardThumb(id, { small: true, caption: id, noZoom: true }); })),
          E('div.cards', ids.filter(function (id) { return st.place[id] === bin; }).map(cardBtn)));
        dropZone(zone, bin);
        bins.appendChild(zone);
      });
      wrap.appendChild(E('h4', '분류할 카드 (' + ids.filter(function (id) { return !st.place[id]; }).length + '장 남음)'));
      wrap.appendChild(deck);
      wrap.appendChild(bins);
      wrap.appendChild(msg);
      wrap.appendChild(E('p.small', '카드를 손가락이나 마우스로 끌어서 상자에 놓거나, 카드를 누른 뒤 상자를 눌러요. 키보드: 카드에서 A·B 키로 분류, 0 키로 되돌리기. 🔍로 카드 확대. 이 검사는 규칙 엔진이에요(기계학습 아님).'));
    }
    function check() {
      var ids = deckIds(), placed = ids.filter(function (id) { return st.place[id]; });
      if (!placed.length) { msg.textContent = '먼저 카드를 A나 B에 놓아 보세요.'; msg.className = 'result'; return; }
      var known = placed.filter(function (id) { return T.monsterLabel(id, st.rule); });
      if (!known.length) { msg.textContent = '이 카드 묶음의 정답은 선생님 화면에서 확인해요.'; msg.className = 'result'; return; }
      var right = known.filter(function (id) { return T.monsterLabel(id, st.rule) === st.place[id]; }).length;
      st.checked = true; save(); draw();
      msg.textContent = right + ' / ' + known.length + '장 맞음' + (ids.length - placed.length ? ' · 아직 분류 안 한 카드 ' + (ids.length - placed.length) + '장' : '') + (known.length < placed.length ? ' · 정답을 모르는 카드 ' + (placed.length - known.length) + '장(교사 화면에서 확인)' : '') + (right === known.length && placed.length === ids.length ? ' — 숨은 규칙을 찾았나요? 말로 설명해 보세요!' : '');
      msg.className = 'result ' + (right === known.length ? 'ok' : 'bad');
    }
    host.appendChild(wrap); draw();
  };

  /* ---------- 카드 갤러리 ---------- */
  T.mountMonsterGallery = function (host) {
    var E = T.el, teacher = T.isTeacherView() && !!T.MONSTER_ATTRS;
    var f = { split: 'all', color: '', horns: '', eyes: '', wings: '', tail: '', shape: '', label: '' };
    var grid = E('div.gallery'), count = E('span.small', { 'aria-live': 'polite' });
    function sel(name, label, opts) {
      var s = E('select', { 'aria-label': label }, E('option', { value: '' }, label + ' 전체'), opts.map(function (o) { return E('option', { value: o[0] }, o[1]); }));
      s.onchange = function () { f[name] = s.value; draw(); };
      return s;
    }
    var splitSel = E('select', { 'aria-label': '카드 묶음' }, [['all', '전체 48장'], ['initial', '초기 학습'], ['additional', '추가 학습'], ['test', '최종 테스트']].map(function (o) { return E('option', { value: o[0] }, o[1]); }));
    splitSel.onchange = function () { f.split = splitSel.value; draw(); };
    var bar = E('div.row.wrap', splitSel, count);
    if (teacher) bar.appendChild(E('span.row.wrap.teacher-only', E('b', '교사 필터'),
      sel('label', '정답', [['A', 'A'], ['B', 'B']]), sel('color', '색', [['red', '빨강'], ['blue', '파랑'], ['green', '초록'], ['purple', '보라']]),
      sel('horns', '뿔', [['0', '0개'], ['1', '1개'], ['2', '2개']]), sel('eyes', '눈', [['1', '1개'], ['2', '2개'], ['3', '3개']]),
      sel('wings', '날개', [['1', '있음'], ['0', '없음']]), sel('tail', '꼬리', [['1', '있음'], ['0', '없음']]),
      sel('shape', '형태', [['round', '둥근형'], ['square', '사각형'], ['drop', '물방울형']])));
    function draw() {
      grid.innerHTML = '';
      var ids = T.cardsIn(f.split).filter(function (id) {
        if (!teacher) return true;
        var a = T.monsterAttrs(id);
        return ['color', 'horns', 'eyes', 'wings', 'tail', 'shape', 'label'].every(function (k) { return f[k] === '' || String(a[k]) === f[k]; });
      });
      ids.forEach(function (id) { grid.appendChild(cardThumb(id, { caption: id })); });
      count.textContent = ids.length + '장';
    }
    host.appendChild(bar); host.appendChild(grid); draw();
  };

  /* ---------- ROUND 3 규칙표 ---------- */
  T.mountMonsterRules = function (host) {
    var E = T.el, teacher = T.isTeacherView() && !!T.MONSTER_ATTRS;
    var tbl = E('table.sheet', E('caption', 'ROUND 3 비밀 분류 기준 예시' + (teacher ? ' (교사: 48장 기준 A/B 장수, 한쪽이 6장 미만이면 사용 안 함)' : '')),
      E('thead', E('tr', E('th', '난이도'), E('th', '비밀 규칙'), E('th', '정보교육 개념'), teacher ? E('th.teacher-only', 'A / B 장수') : null)),
      E('tbody', T.MONSTER_RULES.map(function (r) {
        var c = teacher ? T.ruleCounts(r.id) : null;
        return E('tr', E('td', '★'.repeat(r.stars)), E('th', r.label), E('td', r.concept), teacher ? E('td.teacher-only', c.A + ' / ' + c.B + (T.ruleUsable(r.id) ? '' : ' ⚠ 카드 부족')) : null);
      })));
    host.appendChild(E('div.table-wrap', tbl));
    host.appendChild(E('p.small', '복합 논리 규칙은 사람이 직접 분류할 때 좋은 문제예요. 이미지 분류 AI가 이런 규칙을 꼭 배운다는 보장은 없어요. AI가 어디까지 맞히는지 실험해 보는 도전으로 써요.'));
  };

  /* ---------- 티처블 머신 안내 + 다운로드 ---------- */
  var DL = { initial: BASE + 'downloads/monster-initial-train.zip', additional: BASE + 'downloads/monster-additional-train.zip', test: BASE + 'downloads/monster-test.zip' };
  T.MONSTER_DOWNLOADS = DL;
  function dlLink(href, label, note) { return T.el('a.btn', { href: href, download: '' }, '⬇ ' + label, note ? T.el('small', ' ' + note) : null); }
  T.mountMonsterTMGuide = function (host, model) {
    var E = T.el, isM2 = model === 'model2';
    host.appendChild(E('div.tm-guide',
      E('ol.steps', [
        E('li', E('a.btn.ext', { href: T.LINKS.tm, target: '_blank', rel: 'noopener noreferrer' }, '티처블 머신 열기 ↗'), ' → Image Project → Standard Image Model'),
        E('li', '클래스 이름을 Class 1 → ', E('b', 'A'), ', Class 2 → ', E('b', 'B'), '로 바꾸기'),
        E('li', isM2 ? '초기 학습 + 추가 학습 ZIP을 풀어 A 폴더 그림은 A 클래스에, B 폴더 그림은 B 클래스에 모두 올리기 (클래스마다 16장)' : '초기 학습 ZIP을 풀어 Class_A 그림 8장은 A에, Class_B 그림 8장은 B에 “업로드”로 올리기 (카메라 사용 안 함)'),
        E('li', 'Train Model → 학습이 끝날 때까지 탭을 닫지 않기'),
        E('li', '테스트 ZIP의 그림을 Preview에 하나씩 올려 예측 집단과 신뢰도(%)를 아래 표에 기록 (테스트 그림은 학습에 절대 넣지 않기)')
      ]),
      E('div.row.wrap', dlLink(DL.initial, '초기 학습 이미지 ZIP', '(A 8장 + B 8장)'), isM2 ? dlLink(DL.additional, '추가 학습 이미지 ZIP', '(A 8장 + B 8장)') : null, dlLink(DL.test, '테스트 이미지 ZIP', '(16장, 집단 표시 없음)')),
      E('p.small', '로딩이 늦거나 학교에서 접속이 안 되면: 선생님이 미리 학습해 둔 실제 모델로 시연하거나, 사람이 직접 분류하는 실습으로 바꾸고 아래 표에 “미실측”을 체크해요. 결과를 지어내서 적지 않아요.')));
  };
  T.mountMonsterDownloads = function (host) {
    var E = T.el;
    host.appendChild(E('div.row.wrap', dlLink(DL.initial, '초기 학습 (initial) ZIP'), dlLink(DL.additional, '추가 학습 (additional) ZIP'), dlLink(DL.test, '테스트 (test) ZIP')));
    host.appendChild(E('p.small', 'AI용 그림은 600×600 PNG, 같은 배경, 카드 테두리·글자·집단 표시가 없어요. 학습 ZIP은 Class_A / Class_B 폴더로 나뉘어 있고, 테스트 ZIP은 집단을 알 수 없게 파일 이름이 카드 ID뿐이에요.'));
    if (!T.IS_STUDENT_BUILD()) host.appendChild(E('div.row.wrap.teacher-only', E('a.btn', { href: 'teacher_only/teacher_key.csv', download: '' }, '⬇ 교사용 정답 CSV'), E('a.btn', { href: 'teacher_only/monsters.json', download: '' }, '⬇ 교사용 monsters.json')));
  };

  /* ---------- AI 실측 기록 ---------- */
  function aiIds() { return T.state.ai.subset ? T.MONSTER_SUBSET8.slice() : T.cardsIn('test'); }
  T.aiAccuracy = function (model, ids) {
    var rec = T.state.ai[model] || {}, tested = 0, right = 0, missing = [];
    ids.forEach(function (id) {
      var r = rec[id];
      if (!r || !r.pred) { missing.push(id); return; }
      var want = T.monsterLabel(id, 'horn');
      if (!want) return;
      tested++; if (r.pred === want) right++;
    });
    return { tested: tested, right: right, missing: missing, acc: tested && !missing.length ? right / tested : null };
  };
  T.mountAIRecord = function (host, model) {
    var E = T.el, teacher = T.isTeacherView() && !!T.MONSTER_ATTRS, wrap = E('div.ai-record');
    var name = model === 'model1' ? '모델 1 (초기 학습만)' : '모델 2 (초기 + 추가 학습)';
    T.state.ai[model] = T.state.ai[model] || {};
    function draw() {
      wrap.innerHTML = '';
      var rec = T.state.ai[model], ids = aiIds();
      var subset = E('input', { type: 'checkbox', checked: !!T.state.ai.subset });
      subset.onchange = function () { T.state.ai.subset = subset.checked; T.save(); draw(); };
      var unm = E('input', { type: 'checkbox', checked: !!T.state.ai.unmeasured[model] });
      unm.onchange = function () { T.state.ai.unmeasured[model] = unm.checked; T.save(); draw(); };
      wrap.appendChild(E('div.row.wrap', E('strong', name + ' 예측 기록'),
        E('label.check', subset, ' 시간 부족: 미리 정한 8장만 (두 모델 모두 같은 8장)'),
        E('label.check', unm, ' 미실측 (모델을 실제로 학습·예측하지 못함)')));
      if (T.state.ai.unmeasured[model]) { wrap.appendChild(E('p.badge.warn', name + ': 미실측으로 기록했어요. 정확도를 계산하지 않아요.')); return; }
      var grid = E('div.ai-grid', { role: 'list', 'aria-label': name + ' 테스트 카드별 예측' });
      ids.forEach(function (id) {
        var r = rec[id] || {};
        var pred = E('select', { 'aria-label': id + ' 예측 집단' }, ['', 'A', 'B'].map(function (v) { return E('option', { value: v, selected: r.pred === v }, v ? '예측 ' + v : '예측 —'); }));
        var conf = E('input', { type: 'number', min: '0', max: '100', value: r.conf == null ? '' : r.conf, 'aria-label': id + ' 신뢰도(%)', placeholder: '%' });
        var mark = E('span.ai-mark.teacher-only');
        function showMark() { if (!teacher) return; var w = T.monsterLabel(id, 'horn'), p = (rec[id] || {}).pred; mark.textContent = p ? (p === w ? '✔ 정답 ' + w : '✘ 정답 ' + w) : '정답 ' + w; }
        function upd() {
          rec[id] = { pred: pred.value, conf: conf.value === '' ? null : Math.max(0, Math.min(100, +conf.value)) }; T.save();
          summary(); showMark();
        }
        pred.onchange = upd; conf.oninput = upd;
        showMark();
        grid.appendChild(E('div.ai-cell', { role: 'listitem' }, cardThumb(id, { small: true, caption: id }), pred, E('label.small', conf, ' 신뢰도'), teacher ? mark : null));
      });
      wrap.appendChild(grid);
      var sum = E('div.result', { 'aria-live': 'polite' });
      wrap.appendChild(sum);
      function summary() {
        var a = T.aiAccuracy(model, ids);
        var s = '기록 ' + (ids.length - a.missing.length) + ' / ' + ids.length + '장';
        if (a.missing.length) s += ' · 아직 기록 안 한 카드: ' + a.missing.join(', ');
        if (teacher) s += a.acc == null ? ' · 정확도는 모두 기록한 뒤 계산해요' : ' · 정확도 = 정답 수 / 테스트 수 = ' + a.right + ' / ' + a.tested + ' = ' + Math.round(a.acc * 100) + '%';
        else s += ' · 채점(정확도)은 선생님 화면에서 해요';
        sum.textContent = s;
        sum.className = 'result' + (a.missing.length ? '' : ' ok');
      }
      summary();
      wrap.appendChild(E('p.small', '신뢰도는 모델이 “얼마나 자신 있는지”이고, 정확도는 “실제로 몇 개를 맞혔는지”예요. 신뢰도가 높아도 틀릴 수 있어요.'));
    }
    host.appendChild(wrap); draw();
  };
  T.mountAICompare = function (host) {
    var E = T.el, teacher = T.isTeacherView() && !!T.MONSTER_ATTRS, wrap = E('div.ai-compare');
    function draw() {
      wrap.innerHTML = '';
      wrap.appendChild(E('h4', '재학습 전후 비교 (같은 테스트 카드)'));
      if (!teacher) { wrap.appendChild(E('p.small', '비교 그래프는 선생님 화면에서 실측 기록으로 그려요.')); return; }
      var ids = aiIds(), rows = [['model1', '모델 1 (초기)'], ['model2', '모델 2 (초기+추가)']].map(function (m) {
        var un = T.state.ai.unmeasured[m[0]], a = T.aiAccuracy(m[0], ids);
        return { name: m[1], un: un, a: a };
      });
      if (rows.every(function (r) { return r.un || r.a.acc == null; })) { wrap.appendChild(E('p.small', '두 모델 중 하나라도 예측을 모두 기록하면 그래프가 나타나요. (가짜 수치를 만들지 않아요)')); return; }
      var svg = '<svg viewBox="0 0 420 150" class="bars" role="img" aria-label="모델별 정확도 막대그래프">';
      rows.forEach(function (r, i) {
        var y = 20 + i * 60;
        svg += '<text x="0" y="' + (y + 22) + '" class="bar-l">' + T.esc(r.name) + '</text>';
        if (r.un || r.a.acc == null) svg += '<text x="150" y="' + (y + 22) + '" class="bar-v">' + (r.un ? '미실측' : '기록 중') + '</text>';
        else {
          var w = Math.max(2, r.a.acc * 230);
          svg += '<rect x="150" y="' + y + '" width="' + w + '" height="32" rx="4" class="bar b' + i + '"/><text x="' + (156 + w) + '" y="' + (y + 22) + '" class="bar-v">' + Math.round(r.a.acc * 100) + '% (' + r.a.right + '/' + r.a.tested + ')</text>';
        }
      });
      wrap.appendChild(E('div', { html: svg + '</svg>' }));
      wrap.appendChild(E('p.small', '추가 학습이 항상 정확도를 올린다는 보장은 없어요. 실제로 측정한 값만 비교해요.'));
    }
    host.appendChild(wrap); draw();
  };

  /* ---------- 몬스터 미션 카드 고르기 (DAY4) ---------- */
  T.mountMonsterMissionPicker = function (host, m, save) {
    var E = T.el, auto = !!T.MONSTER_ATTRS;
    m.publicCards = m.publicCards || []; m.testCards = m.testCards || []; m.testAnswers = m.testAnswers || {}; m.publicLabels = m.publicLabels || {};
    var wrap = E('div.picker');
    function recompute() {
      if (auto && m.rule) {
        m.publicCards.forEach(function (id) { m.publicLabels[id] = T.monsterLabel(id, m.rule); });
        m.testCards.forEach(function (id) { m.testAnswers[id] = T.monsterLabel(id, m.rule); });
      }
      Object.keys(m.testAnswers).forEach(function (id) { if (m.testCards.indexOf(id) < 0) delete m.testAnswers[id]; });
      Object.keys(m.publicLabels).forEach(function (id) { if (m.publicCards.indexOf(id) < 0) delete m.publicLabels[id]; });
    }
    function draw() {
      wrap.innerHTML = '';
      var ruleSel = E('select', { 'aria-label': '우리 팀 숨은 규칙' }, E('option', { value: '' }, '규칙 고르기…'), T.MONSTER_RULES.map(function (r) { return E('option', { value: r.id, selected: m.rule === r.id }, '★'.repeat(r.stars) + ' ' + r.label); }));
      ruleSel.onchange = function () { m.rule = ruleSel.value; recompute(); save(); draw(); };
      wrap.appendChild(E('div.row.wrap', E('label', '숨은 규칙 (정답 · 도전자용 파일에서 빠짐) ', ruleSel),
        E('span.small', auto ? '교사 화면: 카드 속성으로 정답을 자동 계산해요.' : '학생 화면: 카드를 보고 A/B를 직접 정해요.')));
      wrap.appendChild(E('p.small', '카드를 누를 때마다 → 공개 예시 → 비공개 테스트 → 선택 안 함 순서로 바뀌어요. 공개 ' + m.publicCards.length + '장 (6장 이상) · 테스트 ' + m.testCards.length + '장 (4~8장)'));
      var grid = E('div.gallery.pick');
      T.cardsIn('all').forEach(function (id) {
        var state = m.publicCards.indexOf(id) >= 0 ? 'pub' : m.testCards.indexOf(id) >= 0 ? 'test' : '';
        var node = E('button.pick-card' + (state ? '.' + state : ''), { type: 'button', 'aria-label': id + (state === 'pub' ? ' 공개 예시' : state === 'test' ? ' 비공개 테스트' : ' 선택 안 함') },
          E('img', { src: T.cardSrc(id), alt: '' }), E('span.pick-tag', state === 'pub' ? '공개' + (m.publicLabels[id] ? ' ' + m.publicLabels[id] : '') : state === 'test' ? '테스트' : id));
        node.onclick = function () {
          if (state === '') m.publicCards.push(id);
          else if (state === 'pub') { m.publicCards.splice(m.publicCards.indexOf(id), 1); m.testCards.push(id); }
          else m.testCards.splice(m.testCards.indexOf(id), 1);
          recompute(); save(); draw();
        };
        grid.appendChild(node);
      });
      wrap.appendChild(grid);
      if (!auto && (m.publicCards.length || m.testCards.length)) {
        var tb = E('tbody');
        m.publicCards.concat(m.testCards).forEach(function (id) {
          var isPub = m.publicCards.indexOf(id) >= 0, obj = isPub ? m.publicLabels : m.testAnswers;
          var s = E('select', { 'aria-label': id + ' 집단' }, ['', 'A', 'B'].map(function (v) { return E('option', { value: v, selected: obj[id] === v }, v || '—'); }));
          s.onchange = function () { obj[id] = s.value; save(); };
          tb.appendChild(E('tr', E('th', id), E('td', isPub ? '공개 예시' : '비공개 테스트(정답)'), E('td', s)));
        });
        wrap.appendChild(E('div.table-wrap', E('table.sheet', E('caption', '카드별 집단 정하기'), tb)));
      }
    }
    recompute(); host.appendChild(wrap); draw();
  };

  /* ---------- 인쇄 ---------- */
  T.printMonsterCards = function () {
    var ids = T.cardsIn('all').slice().sort();
    T.print('몬스터 카드 48장 (A4 12장씩 4쪽)', function (root) {
      for (var p = 0; p < 4; p++) {
        var page = T.el('section.print-page.card-sheet');
        ids.slice(p * 12, p * 12 + 12).forEach(function (id) { page.appendChild(T.el('img.print-card', { src: T.cardSrc(id), alt: id })); });
        root.appendChild(page);
      }
    });
  };
  T.printMonsterKey = function () {
    if (!T.MONSTER_ATTRS) return alert('교사용 데이터가 없는 화면이에요.');
    T.print('몬스터 정답표 (교사용)', function (root) {
      var E = T.el, page = E('section.print-page');
      page.appendChild(E('h1', 'MONSTER LAB 정답표 — 교사 보관 (숨은 규칙: 뿔 1개 이상이면 A)'));
      var tb = E('tbody');
      Object.keys(T.MONSTER_ATTRS).sort().forEach(function (id) {
        var a = T.MONSTER_ATTRS[id];
        tb.appendChild(E('tr', E('td', id), E('td', a.legacy_id), E('td', T.SPLIT_NAME[a.split]), E('td', a.label), E('td', COLOR_KO[a.color]), E('td', String(a.horns)), E('td', String(a.eyes)), E('td', a.wings ? 'O' : '-'), E('td', a.tail ? 'O' : '-'), E('td', SHAPE_KO[a.shape])));
      });
      page.appendChild(E('table.print-table', E('thead', E('tr', ['카드 ID', 'legacy', '묶음', '정답', '색', '뿔', '눈', '날개', '꼬리', '형태'].map(function (h) { return E('th', h); }))), tb));
      root.appendChild(page);
    });
  };
  /* ---------- 교사용 정답표 화면 ---------- */
  T.mountMonsterTeacherTable = function (host) {
    var E = T.el;
    if (!T.MONSTER_ATTRS) { host.appendChild(E('p.small', '학생용 화면에는 정답표가 없어요.')); return; }
    var sortKey = 'id';
    var wrap = E('div');
    function draw() {
      wrap.innerHTML = '';
      var rows = Object.keys(T.MONSTER_ATTRS).map(function (id) { return T.MONSTER_ATTRS[id]; }).sort(function (a, b) { return String(a[sortKey]).localeCompare(String(b[sortKey])) || a.id.localeCompare(b.id); });
      var head = [['id', '카드 ID'], ['legacy_id', 'legacy'], ['split', '묶음'], ['label', '정답'], ['color', '색'], ['horns', '뿔'], ['eyes', '눈'], ['wings', '날개'], ['tail', '꼬리'], ['shape', '형태']];
      wrap.appendChild(E('div.table-wrap', E('table.sheet.key', E('caption', '교사용 정답표 (제목을 누르면 정렬)'),
        E('thead', E('tr', E('th', '카드'), head.map(function (h) { return E('th', E('button.th-sort', { type: 'button', 'aria-pressed': String(sortKey === h[0]), onclick: function () { sortKey = h[0]; draw(); } }, h[1])); }))),
        E('tbody', rows.map(function (a) {
          return E('tr', E('td', cardThumb(a.id, { small: true })), E('td', a.id), E('td', a.legacy_id), E('td', T.SPLIT_NAME[a.split]), E('td', E('b', a.label)), E('td', COLOR_KO[a.color]), E('td', String(a.horns)), E('td', String(a.eyes)), E('td', a.wings ? '있음' : '없음'), E('td', a.tail ? '있음' : '없음'), E('td', SHAPE_KO[a.shape]));
        })))));
    }
    host.appendChild(wrap); draw();
  };
})();
