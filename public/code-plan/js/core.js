/* THE CODE PLAN — 공용 도구: 네임스페이스, 저장소, DOM 헬퍼, 다운로드, ZIP, 인쇄
   이 파일은 DOM 없이도 불러올 수 있어야 함(자동 테스트가 node에서 불러옴). */
(function () {
  'use strict';
  var T = (globalThis.TCP = globalThis.TCP || {});
  T.TEAMS = ['A', 'B', 'C', 'D', 'E', 'F'];
  T.PIECES = [
    { id: 'RULE', label: 'RULE', name: '규칙 피스', when: 'DAY1 알고리즘 훈련 완료' },
    { id: 'CODE', label: 'CODE', name: '게임 피스', when: 'DAY2 탈출 게임 필수 테스트 통과' },
    { id: 'ROBOT', label: 'ROBOT', name: '로봇 피스', when: 'DAY3 센서 주행 완료' },
    { id: 'AI', label: 'AI', name: 'AI 피스', when: 'DAY3~4 몬스터 분류 실험 기록 완료' },
    { id: 'MASTER', label: 'MASTER', name: '마스터 피스', when: 'DAY5 미션 교환·발표 완료' }
  ];
  T.IS_STUDENT_BUILD = function () {
    return typeof document !== 'undefined' && document.documentElement.getAttribute('data-build') === 'student';
  };
  T.hasAnswers = function () { return !!T.ANSWERS; };

  /* ---------- 저장소 ---------- */
  // 학생용 빌드는 저장 칸을 따로 써서, 같은 기기에서 교사용 설정(교사 보기 등)을 건드리지 않음
  var KEY = 'the-code-plan.v1' + (typeof document !== 'undefined' && document.documentElement.getAttribute('data-build') === 'student' ? '.student' : '');
  var SCHEMA = 'the-code-plan';
  var VERSION = 1;
  function blankState() {
    var s = {
      schema: SCHEMA, version: VERSION,
      settings: { mode: 'teacher', fontScale: 1, projector: false, inkSave: false, mute: false, team: 'A' },
      route: '', prep: {}, pieces: {}, records: {}, missions: {}, exchange: {}, challenge: {},
      scores: {}, awards: {}, ai: { model1: {}, model2: {}, subset: false, unmeasured: {} },
      calibration: {}, timer: null
    };
    T.TEAMS.forEach(function (t) { s.pieces[t] = {}; s.records[t] = {}; });
    return s;
  }
  T.blankState = blankState;
  T.validateState = function (obj) {
    var errs = [];
    if (!obj || typeof obj !== 'object') return ['JSON 객체가 아닙니다.'];
    if (obj.schema !== SCHEMA) errs.push('이 앱에서 내보낸 파일이 아닙니다(schema 불일치).');
    if (typeof obj.version !== 'number') errs.push('스키마 버전이 없습니다.');
    else if (obj.version > VERSION) errs.push('더 새로운 버전(' + obj.version + ')의 파일입니다. 앱을 업데이트하세요.');
    ['settings', 'records', 'missions', 'scores'].forEach(function (k) {
      if (obj[k] != null && typeof obj[k] !== 'object') errs.push(k + ' 항목 형식이 잘못되었습니다.');
    });
    return errs;
  };
  function merge(base, extra) {
    Object.keys(extra || {}).forEach(function (k) {
      if (extra[k] && typeof extra[k] === 'object' && !Array.isArray(extra[k]) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) merge(base[k], extra[k]);
      else base[k] = extra[k];
    });
    return base;
  }
  T.state = blankState();
  T.load = function () {
    try {
      var raw = globalThis.localStorage && localStorage.getItem(KEY);
      if (raw) {
        var obj = JSON.parse(raw);
        if (T.validateState(obj).length === 0) T.state = merge(blankState(), obj);
      }
    } catch (e) { /* 저장소 사용 불가: 메모리로만 동작 */ }
    return T.state;
  };
  var saveTimer = null;
  T.save = function () {
    if (!globalThis.localStorage) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { localStorage.setItem(KEY, JSON.stringify(T.state)); } catch (e) { T.toast && T.toast('저장 공간이 부족해 저장하지 못했습니다.'); }
    }, 150);
  };
  T.saveNow = function () { try { localStorage.setItem(KEY, JSON.stringify(T.state)); } catch (e) {} };
  T.clearAll = function () { try { localStorage.removeItem(KEY); } catch (e) {} T.state = blankState(); };
  T.importState = function (obj) { T.state = merge(blankState(), obj); T.saveNow(); };
  T.team = function () { return T.state.settings.team || 'A'; };
  T.rec = function (key, val) {
    var r = T.state.records[T.team()] || (T.state.records[T.team()] = {});
    if (arguments.length > 1) { r[key] = val; T.save(); }
    return r[key];
  };

  /* ---------- DOM 헬퍼 ---------- */
  // el('div.cls#id', {attrs}, children...) — 문자열 자식은 textContent로 들어감(안전)
  T.el = function (sel, attrs) {
    var m = sel.match(/^([a-z0-9]+)?((?:[.#][\w-]+)*)$/i) || [];
    var node = document.createElement(m[1] || 'div');
    (m[2] || '').replace(/([.#])([\w-]+)/g, function (_, p, n) { if (p === '.') node.classList.add(n); else node.id = n; });
    var kids = Array.prototype.slice.call(arguments, 2);
    if (attrs && (typeof attrs !== 'object' || attrs.nodeType || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k.slice(0, 2) === 'on' && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else if (k === 'text') node.textContent = v;
      else if (k === 'html') node.innerHTML = v; // 작성자가 쓴 고정 교재 내용에만 사용
      else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
      else if (v === true) node.setAttribute(k, '');
      else node.setAttribute(k, v);
    });
    T.append(node, kids);
    return node;
  };
  T.append = function (node, kids) {
    (kids || []).forEach(function (c) {
      if (c == null || c === false) return;
      if (Array.isArray(c)) T.append(node, c);
      else if (c.nodeType) node.appendChild(c);
      else node.appendChild(document.createTextNode(String(c)));
    });
    return node;
  };
  T.svg = function (tag, attrs, kids) {
    var n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach(function (k) { if (attrs[k] != null) n.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  };
  T.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  };
  T.toast = function (msg) {
    var box = document.getElementById('toast');
    if (!box) return;
    box.textContent = msg;
    box.classList.add('show');
    clearTimeout(T._toastT);
    T._toastT = setTimeout(function () { box.classList.remove('show'); }, 2600);
  };
  T.isTeacherView = function () { return !T.IS_STUDENT_BUILD() && T.state.settings.mode === 'teacher'; };

  /* ---------- 다운로드 ---------- */
  T.download = function (name, data, type) {
    var blob = data instanceof Blob ? data : new Blob([data], { type: type || 'application/octet-stream' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  };
  T.downloadJSON = function (name, obj) { T.download(name, JSON.stringify(obj, null, 2), 'application/json'); };
  T.csv = function (rows) {
    return '﻿' + rows.map(function (r) {
      return r.map(function (c) { c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(',');
    }).join('\r\n');
  };
  T.readJSONFile = function (file) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { try { res(JSON.parse(fr.result)); } catch (e) { rej(new Error('JSON 형식이 아닙니다.')); } };
      fr.onerror = function () { rej(new Error('파일을 읽지 못했습니다.')); };
      fr.readAsText(file);
    });
  };
  T.pickFile = function (accept) {
    return new Promise(function (res) {
      var inp = document.createElement('input');
      inp.type = 'file'; inp.accept = accept || '.json,application/json';
      inp.onchange = function () { res(inp.files[0] || null); };
      inp.click();
    });
  };

  /* ---------- ZIP (무압축 저장 방식, 외부 라이브러리 없음) ---------- */
  var CRC = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  T.crc32 = function (u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  // files: [{name:'A/M001.png', data: Uint8Array|string}] → Uint8Array
  T.zip = function (files) {
    var enc = new TextEncoder();
    var parts = [], central = [], offset = 0;
    files.forEach(function (f) {
      var name = enc.encode(f.name);
      var data = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
      var crc = T.crc32(data);
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint16(8, 0, true); lh.setUint16(10, 0, true); lh.setUint16(12, 0x5A21, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true);
      lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, data);
      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint16(10, 0, true); ch.setUint16(12, 0, true); ch.setUint16(14, 0x5A21, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true);
      ch.setUint16(28, name.length, true); ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), name);
      offset += 30 + name.length + data.length;
    });
    var cdSize = central.reduce(function (s, p) { return s + p.length; }, 0);
    var end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    var all = parts.concat(central, [new Uint8Array(end.buffer)]);
    var out = new Uint8Array(offset + cdSize + 22), p = 0;
    all.forEach(function (a) { out.set(a, p); p += a.length; });
    return out;
  };

  /* ---------- SVG → PNG ---------- */
  T.svgToPng = function (svgText, w, h) {
    return new Promise(function (res, rej) {
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas'); c.width = w; c.height = h || w;
        var g = c.getContext('2d');
        g.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (b) {
          if (!b) return rej(new Error('PNG 변환 실패'));
          b.arrayBuffer().then(function (ab) { res(new Uint8Array(ab)); });
        }, 'image/png');
      };
      img.onerror = function () { rej(new Error('SVG 이미지를 불러오지 못했습니다.')); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
    });
  };

  /* ---------- 인쇄 ---------- */
  // build(root) 가 #print-root 안에 인쇄 내용을 채우면 인쇄 대화상자를 띄움
  T.print = function (title, build) {
    var root = document.getElementById('print-root');
    root.innerHTML = '';
    build(root);
    document.body.classList.add('printing');
    var old = document.title;
    document.title = title;
    var done = function () {
      document.body.classList.remove('printing');
      root.innerHTML = '';
      document.title = old;
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    setTimeout(function () { window.print(); }, 60);
  };

  /* ---------- 소리(종료 알림) ---------- */
  T.beep = function (times) {
    if (T.state.settings.mute) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      var ctx = T._ac || (T._ac = new AC());
      for (var i = 0; i < (times || 3); i++) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
        var t0 = ctx.currentTime + i * 0.35;
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25);
        o.start(t0); o.stop(t0 + 0.3);
      }
    } catch (e) {}
  };
})();
