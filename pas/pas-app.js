(function () {
  'use strict';
  var P = window.PASCalc, SPEC = P.SPEC, num = P.num;
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'ww-pas-state-v2', LOG = 'ww-pas-log-v2', LANGKEY = 'ww-delay-lang';
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var lang = 'es';
  try { lang = localStorage.getItem(LANGKEY) || (/^es\b/i.test(navigator.language || 'es') ? 'es' : 'en'); } catch (e) { /* */ }
  if (lang !== 'en') lang = 'es';
  function L(es, en) { return lang === 'es' ? es : en; }
  function fmt(x, d) { return x == null || !isFinite(x) ? '—' : Number(x).toLocaleString(lang === 'es' ? 'es-ES' : 'en-GB', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function sgn(x, d) { var f = Math.pow(10, d), r = Math.round(x * f) / f; return (r > 0 ? '+' : '') + fmt(r === 0 ? 0 : r, d); }

  var GOALS = { pot: [2, 1, 5], conv: [0, -1, 1], dep: [-3, -5, -1] };
  var MANUAL = 'MANUAL';
  function goalName(g) { return { pot: L('Potenciar', 'Potentiate'), conv: L('Converger', 'Converge'), dep: L('Deprimir', 'Depress') }[g]; }
  function emptyData() { return { contacts: {}, matrices: {} }; }
  function blank() {
    return { data: emptyData(), files: [], problems: [], example: false, goal: 'pot', d: JSON.parse(JSON.stringify(GOALS)), muscle: '', kind: 'CS', src: 'C1', dst: 'S1', freq: '10',
      pwC: '250', pwS: '250', hop: String(SPEC.HOP_MEASURED), map: 'cv', man: { src: 1, dst: 1, dT: '', jit: '', aC: '', aS: '', mC: '', mS: '', cC: '', cS: '' } };
  }
  var st = Object.assign(blank(), load(KEY, {}));
  var demo = null;
  function save() { if (!demo && !store(KEY, st)) $('status').insertAdjacentHTML('beforeend', '<div class="msg warn">' + L('No se ha podido guardar en este dispositivo.', 'Could not save on this device.') + '</div>'); }
  var siteOf = function (id) { return id.charAt(0); }, siteName = function (s) { return s === 'C' ? L('Corteza', 'Cortex') : L('Cervical', 'Cervical'); };
  function device(id) { var n = Number(id.slice(1)), first = st.map === 'cv' ? 'S' : 'C'; return siteOf(id) === first ? n : n + 16; }
  function name(id) { return siteName(siteOf(id)) + ' ' + id; }
  var ends = function (k) { return { CS: ['C', 'S'], CC: ['C', 'C'], SS: ['S', 'S'] }[k]; };

  // ---------- Datos disponibles ----------
  function muscles() {
    var m = {}; Object.keys(st.data.contacts).forEach(function (k) { m[k] = 1; });
    Object.keys(st.data.matrices).forEach(function (k) { if (/^CS:/.test(k)) m[k.slice(3)] = 1; });
    return Object.keys(m).sort();
  }
  function kinds() { return ['CS'].concat(['CC', 'SS'].filter(function (k) { var m = st.data.matrices[k]; return m && Object.keys(m.value).length; })); }
  function normalise() {
    var m = muscles(); if (m.indexOf(st.muscle) < 0) st.muscle = m[0] || '';
    if (kinds().indexOf(st.kind) < 0) st.kind = 'CS';
    var e = ends(st.kind);
    if (siteOf(st.src) !== e[0]) st.src = e[0] + st.src.slice(1);
    if (siteOf(st.dst) !== e[1]) st.dst = e[1] + st.dst.slice(1);
    if (st.src === st.dst) st.dst = e[1] + (st.src.slice(1) === '1' ? 2 : 1);
  }
  function input(src, dst) {
    var p = P.pair(st.data, st.kind, st.muscle, src, dst), d = st.d[st.goal];
    var w = function (c, id) { return c && c.ancho_us > 0 ? c.ancho_us : num(siteOf(id) === 'C' ? st.pwC : st.pwS); };
    return Object.assign(p, { pw: { src: w(p.src, src), dst: w(p.dst, dst) }, dPref: num(d[0]), dMin: num(d[1]), dMax: num(d[2]), goal: st.goal, freq: num(st.freq), hop: num(st.hop) });
  }

  // ---------- Mensajes ----------
  function siteMsg(e, id) {
    var m = {
      pw: L('el ancho debe ser 20–1000 µs en pasos de 10.', 'width must be 20–1000 µs in steps of 10.'), noAmp: L('falta A_trabajo.', 'A_trabajo is missing.'),
      range: L('A_trabajo está fuera de 0,1–25,5 mA.', 'A_trabajo is outside 0.1–25.5 mA.'), charge: L('supera 12,7 µC por pulso.', 'exceeds 12.7 µC per pulse.'),
      contr: L('A_trabajo alcanza A_umbral_contracción (', 'A_trabajo reaches A_umbral_contracción (') + fmt(e.lim, 2) + ' mA).', sel: L('A_trabajo supera A_sel_max (', 'A_trabajo exceeds A_sel_max (') + fmt(e.lim, 2) + ' mA).',
      safety: L('A_trabajo alcanza A_seguridad (', 'A_trabajo reaches A_seguridad (') + fmt(e.lim, 2) + ' mA).', round: L('A_trabajo (' + fmt(e.from, 2) + ') se redondea a pasos de 0,1 mA.', 'A_trabajo (' + fmt(e.from, 2) + ') is rounded to 0.1 mA steps.'),
      pct: L('la amplitud es el ' + fmt(e.pct, 0) + ' % de A_umbral_MEG (se buscaba 100–110 %).', 'amplitude is ' + fmt(e.pct, 0) + ' % of A_umbral_MEG (100–110 % was intended).'),
      noContr: L('sin A_umbral_contracción no se comprueba que no haya contracción.', 'without A_umbral_contracción, absence of contraction is not checked.') };
    return name(id) + ': ' + m[e.code];
  }
  function msgOf(w, r) {
    return {
      dT: L('No hay ΔT para esta pareja.', 'No ΔT for this pair.'), window: L('Los valores de D* no son coherentes (mínimo ≤ buscado ≤ máximo).', 'D* values are inconsistent (minimum ≤ sought ≤ maximum).'), freq: L('Frecuencia no válida.', 'Invalid frequency.'),
      mismatch: L('La matriz dice ΔT = ' + fmt(r.dT, 2) + ' ms, pero las latencias dan ' + fmt(w.lat, 2) + ' ms. Revise el archivo (¿signo o músculo?).', 'The matrix says ΔT = ' + fmt(r.dT, 2) + ' ms, but latencies give ' + fmt(w.lat, 2) + ' ms. Check the file (sign or muscle?).'),
      contam: L('A esta frecuencia cada pulso queda cerca del par siguiente, en orden contrario. Use ' + fmt(Math.floor(r.freqMax * 10) / 10, 1) + ' Hz o menos.', 'At this frequency each pulse is close to the next pair, in reverse order. Use ' + fmt(Math.floor(r.freqMax * 10) / 10, 1) + ' Hz or less.'),
      freqHigh: L('Por encima de 70 Hz no está comprobado el retardo entre áreas.', 'Above 70 Hz the inter-area delay is unverified.'), noJitter: L('Sin jitter no se sabe qué parte de los pares llegará bien.', 'Without jitter, the share of well-timed pairs is unknown.'),
      jitter: L('Con este jitter solo el ' + fmt(100 * r.pOk, 0) + ' % de los pares llegaría como se busca.', 'With this jitter only ' + fmt(100 * r.pOk, 0) + ' % of pairs would arrive as intended.') }[w.code];
  }
  function box(list, cls) { return list.map(function (m) { return '<div class="msg ' + cls + '">' + esc(m) + '</div>'; }).join(''); }

  // ---------- Paso 1 ----------
  var WHY = { muscle: ['falta el músculo en la matriz CS (p. ej. CS:FDI)', 'muscle missing in the CS matrix (e.g. CS:FDI)'], cols: ['nombres de columna no válidos', 'invalid column names'], row: ['nombre de fila no válido', 'invalid row name'],
    value: ['valor no numérico o negativo', 'non-numeric or negative value'], contact: ['sitio, contacto o músculo no válido', 'invalid site, contact or muscle'], dup: ['contacto repetido', 'duplicated contact'], order: ['fila sin cabecera', 'row without header'] };
  function whyText(p) {
    var q = p.why.split(':'), s = WHY[p.why];
    var t = s ? L(s[0], s[1]) : q[0] === 'missing' ? L('falta la columna ', 'missing column ') + q[1] : L('columna desconocida ', 'unknown column ') + q.slice(1).join(':');
    return p.file + ', ' + L('línea ', 'line ') + p.line + ': ' + t;
  }
  function renderStatus() {
    var h = '';
    if (st.example) h += '<div class="example">' + L('Ejemplo inventado. No lo use para programar.', 'Made-up example. Do not use for programming.') + '</div>';
    muscles().forEach(function (m) {
      var ids = Object.keys(st.data.contacts[m] || {}), has = function (s) { return ids.filter(function (i) { return siteOf(i) === s && st.data.contacts[m][i].A_trabajo > 0; }).length; };
      var mx = st.data.matrices['CS:' + m];
      h += '<div class="msg note"><b>' + esc(m) + '</b>: ' + L('A_trabajo en ', 'A_trabajo at ') + has('C') + '/16 ' + L('corticales y ', 'cortical and ') + has('S') + '/16 ' + L('cervicales · ΔT: ', 'cervical · ΔT: ') +
        (mx && Object.keys(mx.value).length ? Object.keys(mx.value).length + '/256 ' + L('de la matriz', 'from the matrix') : ids.some(function (i) { return siteOf(i) === 'C' && st.data.contacts[m][i].latencia_ms > 0; }) && ids.some(function (i) { return siteOf(i) === 'S' && st.data.contacts[m][i].latencia_ms > 0; }) ? L('calculado con las latencias', 'computed from latencies') : L('sin datos', 'no data')) + '</div>';
    });
    kinds().slice(1).forEach(function (k) { h += '<div class="msg note">' + (k === 'CC' ? L('Matriz corteza–corteza cargada', 'Cortex–cortex matrix loaded') : L('Matriz cervical–cervical cargada', 'Cervical–cervical matrix loaded')) + '</div>'; });
    if (!muscles().length) h += '<div class="msg note">' + L('Todavía no hay datos. Cargue los archivos del análisis (puede elegir varios a la vez).', 'No data yet. Load the analysis files (several at once is fine).') + '</div>';
    if (st.problems.length) h += '<div class="msg err"><b>' + L('Revise el archivo: ', 'Check the file: ') + '</b>' + st.problems.slice(0, 5).map(function (p) { return esc(whyText(p)); }).join('; ') + (st.problems.length > 5 ? ' … (' + st.problems.length + ')' : '') + '</div>';
    $('status').innerHTML = h;
  }
  function addText(text, file) {
    var r = P.parse(text);
    if (st.example) { st.data = emptyData(); st.files = []; st.problems = []; st.example = false; }
    Object.keys(r.contacts).forEach(function (m) { st.data.contacts[m] = Object.assign(st.data.contacts[m] || {}, r.contacts[m]); });
    Object.keys(r.matrices).forEach(function (k) { // una matriz nueva sustituye a la anterior, sin mezclar celdas
      var old = st.data.matrices[k] || { value: {}, jitter: {} }, n = r.matrices[k];
      st.data.matrices[k] = { value: Object.keys(n.value).length ? n.value : old.value, jitter: Object.keys(n.jitter).length ? n.jitter : Object.keys(n.value).length ? {} : old.jitter };
    });
    st.problems = st.problems.filter(function (p) { return p.file !== file; }).concat(r.problems.map(function (p) { p.file = file; return p; }));
    if (!r.nContacts && !r.nCells) st.problems.push({ file: file, line: 1, why: 'order' });
  }
  $('files').addEventListener('change', function (ev) {
    var fs = Array.prototype.slice.call(ev.target.files);
    Promise.all(fs.map(function (f) { return f.text(); })).then(function (tx) { tx.forEach(function (t, i) { addText(t, fs[i].name); }); ev.target.value = ''; all(); });
  });
  function template() {
    var out = ['musculo;sitio;contacto;' + P.FIELDS.join(';')];
    ['C', 'S'].forEach(function (s) { for (var i = 1; i <= 16; i++) out.push('FDI;' + s + ';' + i + P.FIELDS.map(function () { return ';'; }).join('')); });
    var mx = function (t, a, b) { var l = [t]; for (var j = 1; j <= 16; j++) l[0] += ';' + b + j; for (var i = 1; i <= 16; i++) l.push(a + i + Array(17).join(';')); out.push('', l.join('\r\n')); };
    mx('CS:FDI', 'C', 'S'); mx('CS:FDI:jitter', 'C', 'S'); mx('CC', 'C', 'C'); mx('CC:jitter', 'C', 'C'); mx('SS', 'S', 'S'); mx('SS:jitter', 'S', 'S');
    return out.join('\r\n');
  }
  function exampleText() {
    var out = ['musculo;sitio;contacto;' + P.FIELDS.join(';')];
    for (var i = 1; i <= 16; i++) { var t = 6 + (i % 5); out.push(['FDI', 'C', i, t, t * 1.25, t * 1.3, t * 1.5, '', Math.round(t * 10.5) / 10, 18.5 + (i % 7) * 0.4, 0.5, 20, 250].join(';')); }
    for (i = 1; i <= 16; i++) { t = 3 + (i % 3); out.push(['FDI', 'S', i, t, i === 4 ? t * 1.02 : t * 1.25, t * 1.3, t * 1.5, '', Math.round(t * 10.5) / 10, 12.2 - (i % 6) * 0.3, 0.3, 20, 250].join(';')); }
    return out.join('\n');
  }
  function loadExample() { var keep = st; st = blank(); st.map = keep.map; addText(exampleText(), 'ejemplo'); st.example = true; st.problems = []; normalise(); st.src = 'C1'; st.dst = 'S1'; }
  $('tplBtn').addEventListener('click', function () { download('plantilla_resultados_pas.csv', '﻿' + template()); });
  $('exBtn').addEventListener('click', function () { if (!st.example && muscles().length && !confirm(L('Se sustituirán los datos cargados. ¿Continuar?', 'Loaded data will be replaced. Continue?'))) return; loadExample(); all(); });
  $('clearBtn').addEventListener('click', function () { if (!confirm(L('¿Vaciar los datos cargados? El registro no se borra.', 'Clear the loaded data? The log is kept.'))) return; var map = st.map; st = blank(); st.map = map; all(); });

  var MAN = [['src', 'Contacto cortical (1–16)', 'Cortical contact (1–16)', ''], ['dst', 'Contacto cervical (1–16)', 'Cervical contact (1–16)', ''], ['dT', 'ΔT (corteza − cervical)', 'ΔT (cortex − cervical)', 'ms'], ['jit', 'Jitter', 'Jitter', 'ms'],
    ['aC', 'A_trabajo corteza', 'A_trabajo cortex', 'mA'], ['aS', 'A_trabajo cervical', 'A_trabajo cervical', 'mA'], ['mC', 'A_umbral_MEG corteza', 'A_umbral_MEG cortex', 'mA'], ['mS', 'A_umbral_MEG cervical', 'A_umbral_MEG cervical', 'mA'], ['cC', 'A_umbral_contracción corteza', 'A_umbral_contracción cortex', 'mA'], ['cS', 'A_umbral_contracción cervical', 'A_umbral_contracción cervical', 'mA']];
  $('manualBtn').addEventListener('click', function () {
    var m = st.man, i = num(m.src), j = num(m.dst), dT = num(m.dT), inR = function (x) { return x >= 1 && x <= 16 && x === Math.round(x); };
    if (!inR(i) || !inR(j) || !isFinite(dT)) { alert(L('Faltan los contactos (1–16) o ΔT.', 'Contacts (1–16) or ΔT are missing.')); return; }
    var rec = function (a, meg, c) { var o = {}; if (num(a) > 0) o.A_trabajo = num(a); if (num(meg) > 0) o.A_umbral_MEG = num(meg); if (num(c) > 0) o.A_umbral_contraccion = num(c); return o; };
    if (st.example) { st.data = emptyData(); st.example = false; }
    st.data.contacts[MANUAL] = {}; st.data.contacts[MANUAL]['C' + i] = rec(m.aC, m.mC, m.cC); st.data.contacts[MANUAL]['S' + j] = rec(m.aS, m.mS, m.cS);
    var mx = { value: {}, jitter: {} }, k = 'C' + i + '-S' + j; mx.value[k] = dT; if (num(m.jit) >= 0) mx.jitter[k] = num(m.jit);
    st.data.matrices['CS:' + MANUAL] = mx; st.muscle = MANUAL; st.kind = 'CS'; st.src = 'C' + i; st.dst = 'S' + j;
    all(); $('verdict').scrollIntoView({ block: 'center' });
  });

  // ---------- Paso 2 ----------
  function opts(list, txt) { return list.map(function (x) { return '<option value="' + esc(x) + '">' + esc(txt ? txt(x) : x) + '</option>'; }).join(''); }
  function seq(s) { var o = []; for (var i = 1; i <= 16; i++) o.push(s + i); return o; }
  function renderChoice() {
    var e = ends(st.kind), k = kinds();
    $('muscle').innerHTML = opts(muscles(), function (m) { return m === MANUAL ? L('Pareja a mano', 'Typed pair') : m; }); $('muscle').value = st.muscle;
    if (!muscles().length) $('muscle').innerHTML = '<option>' + L('Sin datos: cargue archivos', 'No data: load files') + '</option>';
    $('muscle').disabled = !muscles().length;
    $('kind').innerHTML = opts(k, function (x) { return { CS: L('Corteza → cervical', 'Cortex → cervical'), CC: L('Corteza → corteza', 'Cortex → cortex'), SS: L('Cervical → cervical', 'Cervical → cervical') }[x]; }); $('kind').value = st.kind; $('kindWrap').hidden = k.length < 2;
    var ct = function (id) { return id + ' (' + L('contacto', 'contact') + ' ' + device(id) + ')'; };
    $('src').innerHTML = opts(seq(e[0]), ct); $('dst').innerHTML = opts(seq(e[1]), ct); $('src').value = st.src; $('dst').value = st.dst;
    $('src').previousElementSibling.textContent = st.kind === 'CS' ? L('Contacto cortical', 'Cortical contact') : L('Contacto de origen', 'Source contact');
    $('dst').previousElementSibling.textContent = st.kind === 'CS' ? L('Contacto cervical', 'Cervical contact') : L('Contacto de destino', 'Target contact');
    $('goals').innerHTML = ['pot', 'conv', 'dep'].map(function (g) { return '<button type="button" data-goal="' + g + '" aria-pressed="' + (g === st.goal) + '">' + goalName(g) + '</button>'; }).join('');
    var d = st.d[st.goal], a = siteName(e[0]).toLowerCase();
    var who = st.kind === 'CS' ? L('La ' + a, siteName(e[0])) : L('El origen', 'The source');
    $('goalHint').textContent = { pot: L(who + ' llega antes', who + ' arrives first'), conv: L('Llegan a la vez', 'They arrive together'), dep: L(who + ' llega después', who + ' arrives later') }[st.goal] +
      ' · D* ' + sgn(num(d[0]), 1) + ' ms (' + L('se acepta ', 'accepted ') + sgn(num(d[1]), 1) + ' … ' + sgn(num(d[2]), 1) + '). ' + L('Valor provisional, se cambia en Ajustes.', 'Provisional value, change it in Settings.');
    $('dPref').value = d[0]; $('dMin').value = d[1]; $('dMax').value = d[2];
  }
  function renderMatrix() {
    var e = ends(st.kind), h = '<table class="mx"><thead><tr><th></th>' + seq(e[1]).map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>';
    seq(e[0]).forEach(function (s) {
      h += '<tr><th>' + s + '</th>' + seq(e[1]).map(function (t) {
        var r = s === t ? { ok: false } : P.compute(input(s, t)), cls = '', txt = '·';
        if (r.ok) { var w = r.warnings.length + r.src.warnings.length + r.dst.warnings.length; cls = !r.best || r.blocked ? 'no' : w ? 'warn' : 'ok'; txt = !r.best ? '✕' : r.blocked ? 'mA' : sgn(r.best.isi, 1); }
        return '<td><button type="button" class="' + cls + (s === st.src && t === st.dst ? ' sel' : '') + '"' + (r.ok ? '' : ' disabled') + ' data-s="' + s + '" data-t="' + t + '" aria-label="' + s + ' ' + t + ' ' + txt + '">' + txt + '</button></td>';
      }).join('') + '</tr>';
    });
    $('matrix').innerHTML = h + '</tbody></table>'; $('matrix').hidden = !muscles().length;
  }

  // ---------- Paso 3 ----------
  var current = null;
  function contactsOf(id) { var n = Number(id.slice(1)), q = siteOf(id) + (n < 16 ? n + 1 : 15); return '−' + id + ' (' + device(id) + ') / +' + q + ' (' + device(q) + ')'; }
  function tile(a, b, c) { return '<div class="tile"><span>' + a + '</span><b>' + b + '</b><small>' + (c || '') + '</small></div>'; }
  function renderResult() {
    var inp = input(st.src, st.dst), r = P.compute(inp), v = $('verdict'), id = { src: st.src, dst: st.dst };
    current = null; ['areas', 'tiles', 'msgs', 'verdict'].forEach(function (x) { $(x).innerHTML = ''; });
    $('saveBtn').disabled = $('copyBtn').disabled = true;
    if (!muscles().length) { v.innerHTML = '<p class="hint">' + L('Cargue los resultados para ver la programación.', 'Load the results to see the programming.') + '</p>'; return; }
    var errs = r.errors.map(function (x) { return msgOf(x, r); }), warns = [];
    ['src', 'dst'].forEach(function (k) { errs = errs.concat(r[k].errors.map(function (x) { return siteMsg(x, id[k]); })); warns = warns.concat(r[k].warnings.map(function (x) { return siteMsg(x, id[k]); })); });
    if (r.ok) warns = warns.concat(r.warnings.map(function (x) { return msgOf(x, r); }));
    var say = function (cls, b, p) { v.innerHTML = '<div class="verdict ' + cls + '"><b>' + b + '</b>' + (p ? '<p>' + p + '</p>' : '') + '</div>'; };
    $('msgs').innerHTML = box(errs, 'err') + box(warns, 'warn');
    if (!r.ok) { say('warn', L('Faltan datos de esta pareja', 'Data missing for this pair')); return; }
    if (!r.best) { say('no', L('El equipo no puede dar este intervalo', 'The device cannot produce this interval'), L('Se busca un ISI de ', 'ISI sought ') + sgn(r.isiTarget, 2) + ' ms. ' + (r.nearest ? L('Lo más cercano es ', 'The closest is ') + sgn(r.nearest.isi, 2) + ' ms (D* ' + sgn(r.nearest.dStar, 2) + '). ' : '') + L('Elija otra celda verde de la matriz.', 'Choose another green cell in the matrix.')); return; }
    if (r.blocked) { say('no', L('No programar: revise la amplitud', 'Do not program: check the amplitude')); return; }
    var b = r.best, f = id[b.first], s = id[b.first === 'src' ? 'dst' : 'src'];
    say(warns.length ? 'warn' : 'ok', L('Primero ', 'First ') + name(f) + L(', después ', ', then ') + name(s) + ' · ' + fmt(Math.abs(b.isi), 2) + ' ms', (warns.length ? L('Lea los avisos. ', 'Read the warnings. ') : '') + L('Compruébelo con osciloscopio antes de aplicarlo.', 'Check it with an oscilloscope before use.'));
    $('areas').innerHTML = b.areas.map(function (a) {
      var c = id[a.role], kv = function (x, y) { return '<div class="kv"><span>' + x + '</span><b>' + y + '</b></div>'; };
      return '<article class="area' + (a.on ? '' : ' off') + '" style="--col:var(--' + (c ? (siteOf(c) === 'C' ? 'cx' : 'cv') : 'sep') + ')"><div class="area-head"><span class="area-name">' + a.name + '</span><span class="pill ' + (a.on ? 'on' : 'off') + '">' + (a.on ? 'ON' : 'OFF') + '</span></div><div class="role">' +
        (c ? name(c) : a.role === 'sep' ? L('Separador, en un contacto libre', 'Separator, on a free contact') : L('No se usa', 'Not used')) + '</div>' + kv(L('Ancho', 'Width'), a.on ? fmt(a.pw) + ' µs' : '—') + kv(L('Amplitud', 'Amplitude'), a.on ? fmt(a.amp, 1) + ' mA' : '0 mA') +
        (c ? kv(L('Contactos', 'Contacts'), '<small>' + contactsOf(c) + '</small>') : '') + '</article>';
    }).join('');
    var pct = function (x) { return x.pct == null ? '—' : fmt(x.pct, 0) + ' %'; };
    $('tiles').innerHTML = tile('ISI', sgn(b.isi, 2) + ' ms', 'ΔT ' + fmt(r.dT, 2) + ' + D* ' + sgn(b.dStar, 2)) + tile('D*', sgn(b.dStar, 2) + ' ms', L('buscado ', 'sought ') + sgn(inp.dPref, 1)) +
      tile('Jitter', r.jitter >= 0 ? fmt(r.jitter, 2) + ' ms' : '—', r.pOk != null ? L('llegan bien: ', 'well timed: ') + (r.pOk > 0.999 ? '> 99,9'.replace(',', L(',', '.')) : fmt(100 * r.pOk, 1)) + ' %' : '') +
      tile(L('% de A_umbral_MEG', '% of A_umbral_MEG'), pct(r.src) + ' · ' + pct(r.dst), st.src + ' · ' + st.dst);
    $('saveBtn').disabled = $('copyBtn').disabled = false; current = { r: r, inp: inp };
  }
  function entry() {
    var r = current.r, b = r.best, id = { src: st.src, dst: st.dst };
    return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), date: new Date().toISOString(), example: st.example, muscle: st.muscle, kind: st.kind, goal: st.goal, src: st.src, dst: st.dst, freq: current.inp.freq, dT: r.dT, jitter: r.jitter >= 0 ? r.jitter : null, isi: b.isi, dStar: b.dStar,
      areas: b.areas.map(function (a) { return { name: a.name, on: a.on, role: id[a.role] || a.role, pw: a.pw, amp: a.amp, start: a.start, contacts: id[a.role] ? contactsOf(id[a.role]) : '' }; }) };
  }
  function summary(e) {
    return (e.example ? L('EJEMPLO INVENTADO\n', 'MADE-UP EXAMPLE\n') : '') + e.muscle + ' · ' + goalName(e.goal) + ' · ' + e.src + ' → ' + e.dst + ' · ' + e.freq + ' Hz\nISI ' + sgn(e.isi, 2) + ' ms · ΔT ' + fmt(e.dT, 2) + ' ms · D* ' + sgn(e.dStar, 2) + ' ms\n' +
      e.areas.map(function (a) { return a.name + ': ' + (a.on ? (a.role === 'sep' ? L('separador', 'separator') : a.role) + ', ' + fmt(a.pw) + ' µs, ' + fmt(a.amp, 1) + ' mA' + (a.contacts ? ', ' + a.contacts : '') : 'OFF'); }).join('\n');
  }
  var log = load(LOG, []); if (!Array.isArray(log)) log = [];
  function renderLog() {
    $('log').innerHTML = log.length ? '<table><thead><tr><th>' + L('Fecha', 'Date') + '</th><th>' + L('Pareja', 'Pair') + '</th><th>Hz</th><th>ISI</th><th>D*</th><th></th></tr></thead><tbody>' + log.slice().reverse().map(function (e) {
      return '<tr><td>' + esc(new Date(e.date).toLocaleString(lang === 'es' ? 'es-ES' : 'en-GB', { dateStyle: 'short', timeStyle: 'short' })) + '</td><td>' + esc(e.muscle + ' ' + e.src + '→' + e.dst) + ' ' + goalName(e.goal) + (e.example ? ' (' + L('ejemplo', 'example') + ')' : '') + '</td><td>' + fmt(e.freq) + '</td><td>' + sgn(e.isi, 2) + '</td><td>' + sgn(e.dStar, 2) + '</td><td><button class="btn ghost small" data-del="' + esc(e.id) + '">' + L('Borrar', 'Delete') + '</button></td></tr>';
    }).join('') + '</tbody></table>' : '<p class="hint">' + L('Sin entradas.', 'No entries.') + '</p>';
  }
  function flash(b, t) { var o = b.textContent; b.textContent = t; setTimeout(function () { b.textContent = o; }, 1500); }
  $('saveBtn').addEventListener('click', function () { log.push(entry()); if (store(LOG, log)) flash($('saveBtn'), L('Guardado', 'Saved')); else alert(L('No se ha podido guardar.', 'Could not save.')); renderLog(); });
  $('copyBtn').addEventListener('click', function () { var s = summary(entry()); (navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject()).then(function () { flash($('copyBtn'), L('Copiado', 'Copied')); }, function () { prompt('', s); }); });
  $('log').addEventListener('click', function (ev) { var d = ev.target.dataset.del; if (d && confirm(L('¿Borrar esta entrada?', 'Delete this entry?'))) { log = log.filter(function (e) { return e.id !== d; }); store(LOG, log); renderLog(); } });
  function download(n, text) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })); a.download = n; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  $('csvBtn').addEventListener('click', function () {
    var dec = function (x) { return x == null ? '' : String(Math.round(x * 1000) / 1000).replace('.', L(',', '.')); };
    var head = ['fecha', 'ejemplo', 'musculo', 'conexion', 'objetivo', 'origen', 'destino', 'Hz', 'dT_ms', 'jitter_ms', 'ISI_ms', 'Destrella_ms'];
    SPEC.AREAS.forEach(function (a) { head.push(a + '_papel', a + '_us', a + '_mA', a + '_inicio_us', a + '_contactos'); });
    var cell = function (v) { v = String(v == null ? '' : v); if (/^[=+\-@]/.test(v) && !/^[+\-]?[\d.,]+$/.test(v)) v = "'" + v; return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    download('pas_registro_' + new Date().toISOString().slice(0, 10) + '.csv', '﻿' + [head.join(';')].concat(log.map(function (e) {
      var row = [e.date, e.example ? 1 : 0, e.muscle, e.kind, e.goal, e.src, e.dst, e.freq, dec(e.dT), dec(e.jitter), dec(e.isi), dec(e.dStar)];
      e.areas.forEach(function (a) { row.push(a.role, a.on ? a.pw : '', dec(a.amp), a.on ? a.start : '', a.contacts); }); return row.map(cell).join(';');
    })).join('\r\n'));
  });

  // ---------- General ----------
  function update() { normalise(); save(); renderChoice(); renderMatrix(); renderResult(); }
  function all() { normalise(); renderStatus(); ['pwC', 'pwS', 'hop', 'map', 'freq'].forEach(function (i) { $(i).value = st[i]; }); fillManual(); update(); }
  function fillManual() {
    $('manual').innerHTML = MAN.map(function (f) { return '<label><span>' + L(f[1], f[2]) + '</span> <span class="u">' + f[3] + '</span><input type="number" step="any" inputmode="decimal" data-man="' + f[0] + '" value="' + esc(st.man[f[0]]) + '"></label>'; }).join('');
  }
  $('manual').addEventListener('input', function (ev) { st.man[ev.target.dataset.man] = ev.target.value; save(); });
  $('goals').addEventListener('click', function (ev) { var g = ev.target.dataset.goal; if (g) { st.goal = g; update(); } });
  $('matrix').addEventListener('click', function (ev) { var b = ev.target.closest('[data-s]'); if (!b || b.disabled) return; st.src = b.dataset.s; st.dst = b.dataset.t; update(); $('verdict').scrollIntoView({ block: 'center' }); });
  ['muscle', 'kind', 'src', 'dst', 'freq', 'map'].forEach(function (i) { $(i).addEventListener('change', function () { st[i] = $(i).value; update(); }); });
  ['pwC', 'pwS', 'hop'].forEach(function (i) { $(i).addEventListener('input', function () { st[i] = $(i).value; save(); renderMatrix(); renderResult(); }); });
  ['dPref', 'dMin', 'dMax'].forEach(function (i, n) { $(i).addEventListener('change', function () { st.d[st.goal][n] = $(i).value; update(); }); });
  window.PASDemo = {
    on: function () { if (demo || muscles().length) return; demo = JSON.stringify(st); loadExample(); all(); },
    off: function () { if (!demo) return; st = JSON.parse(demo); demo = null; all(); }
  };
  function applyLang() {
    document.documentElement.lang = lang; document.title = L('Calculadora PAS WaveWriter', 'WaveWriter PAS calculator');
    document.querySelectorAll('[data-en]').forEach(function (el) { if (el.dataset.es == null) el.dataset.es = el.textContent; el.textContent = L(el.dataset.es, el.dataset.en); });
    document.querySelectorAll('[data-lang]').forEach(function (b) { b.classList.toggle('active', b.dataset.lang === lang); b.setAttribute('aria-pressed', String(b.dataset.lang === lang)); });
    $('about').innerHTML = window.PASAbout[lang]; all(); renderLog();
  }
  document.querySelectorAll('[data-lang]').forEach(function (b) { b.addEventListener('click', function () { lang = b.dataset.lang; try { localStorage.setItem(LANGKEY, lang); } catch (e) { /* */ } applyLang(); }); });
  $('freq').innerHTML = opts(SPEC.FREQUENCIES.map(String));
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; $('installBtn').hidden = false; });
  $('installBtn').addEventListener('click', function () { if (deferred) { deferred.prompt(); deferred = null; $('installBtn').hidden = true; } });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function (r) { if (r.active) r.active.postMessage('refill'); }).catch(function () {});
  }
  window.PASTemplate = template; window.PASExample = exampleText;
  applyLang();
  window.PASReady = true;
})();
