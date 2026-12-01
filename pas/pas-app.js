(function () {
  'use strict';
  var P = window.PASCalc, SPEC = P.SPEC, DEF = P.DEF;
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'ww-pas-state-v1', LOG = 'ww-pas-log-v1', LANGKEY = 'ww-delay-lang';
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ---------- Idioma ----------
  var lang = 'es';
  try { lang = localStorage.getItem(LANGKEY) || (/^es\b/i.test(navigator.language || 'es') ? 'es' : 'en'); } catch (e) { /* */ }
  if (lang !== 'en') lang = 'es';
  function L(es, en) { return lang === 'es' ? es : en; }
  function fmt(x, d) { return x == null || !isFinite(x) ? '—' : Number(x).toLocaleString(lang === 'es' ? 'es-ES' : 'en-GB', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function sgn(x, d) { var r = P.round(x, d); return (r > 0 ? '+' : '') + fmt(r === 0 ? 0 : r, d); }

  var MUSCLES = [['APB', 'Abductor corto del pulgar', 'Abductor pollicis brevis'], ['FDI', 'Primer interóseo dorsal', 'First dorsal interosseous'], ['ADM', 'Abductor del meñique', 'Abductor digiti minimi'],
    ['ECRL', 'Extensor radial largo del carpo', 'Extensor carpi radialis longus'], ['EDC', 'Extensor común de los dedos', 'Extensor digitorum communis'], ['FCR', 'Flexor radial del carpo', 'Flexor carpi radialis'],
    ['FCU', 'Flexor cubital del carpo', 'Flexor carpi ulnaris'], ['PT', 'Pronador redondo', 'Pronator teres'], ['BB', 'Bíceps braquial', 'Biceps brachii'], ['TB', 'Tríceps braquial', 'Triceps brachii'], ['DA', 'Deltoides anterior', 'Anterior deltoid']];
  var GOALS = { pot: { dPref: 2, dMin: 1, dMax: 5 }, conv: { dPref: 0, dMin: -1, dMax: 1 }, dep: { dPref: -3, dMin: -5, dMax: -1 } };
  var SITES = ['cortex', 'cerv'];
  var siteName = function (k) { return k === 'cortex' ? L('Corteza', 'Cortex') : L('Cervical', 'Cervical'); };
  var letter = { cortex: 'C', cerv: 'S' };

  function blankSite(k) {
    return { neg: 1, pos: 2, thr: '', thrPw: '', pw: '250', pct: '105', contr: '', selMax: '', safety: '', chron: String(k === 'cortex' ? DEF.CHRON_CORTEX : DEF.CHRON_CERV), offset: '0',
      points: [0, 1, 2, 3].map(function () { return { amp: '', lat: '', sd: '', n: '20', pw: '' }; }) };
  }
  function blank() {
    return { muscle: 'FDI', goal: 'pot', freq: '10', minutes: '20', dPref: '2', dMin: '1', dMax: '5', source: 'mep', via: 'unknown', syn: String(DEF.SYN), root: String(DEF.ROOT),
      directDt: '', directSd: '', directN: '20', hop: String(SPEC.HOP_MEASURED), tau: String(DEF.TAU), contam: String(DEF.CONTAM * 100), map: 'cv', wrap: '', pairId: '', notes: '', example: false,
      sepContacts: { B: '', C: '' }, cortex: blankSite('cortex'), cerv: blankSite('cerv'), table: {}, pairs: {} };
  }
  var st = Object.assign(blank(), load(KEY, {}));
  SITES.forEach(function (k) { st[k] = Object.assign(blankSite(k), st[k]); });
  var demo = null; // datos apartados mientras el tutorial muestra el ejemplo
  function save() { if (!demo) store(KEY, st); }
  function num(v) { v = String(v == null ? '' : v).trim().replace(',', '.'); return v === '' ? NaN : Number(v); }
  var GLOBAL = ['muscle', 'goal', 'freq', 'minutes', 'dPref', 'dMin', 'dMax', 'source', 'via', 'syn', 'root', 'directDt', 'directSd', 'directN', 'hop', 'tau', 'contam', 'map', 'wrap', 'pairId', 'notes'];

  function device(k, c) { // contacto del estimulador para el contacto 1–16 del sitio
    var first = st.map === 'cv' ? 'cerv' : 'cortex';
    return k === first ? Number(c) : Number(c) + 16;
  }

  // ---------- Tarjetas de sitio ----------
  function contactOpts(k, withCase) {
    var h = '';
    for (var i = 1; i <= 16; i++) h += '<option value="' + i + '">' + letter[k] + i + ' (' + L('contacto', 'contact') + ' ' + device(k, i) + ')</option>';
    return h + (withCase ? '<option value="case">' + L('Carcasa', 'Case') + '</option>' : '');
  }
  function inp(k, f, es, en, u, step) { return '<label><span>' + L(es, en) + '</span> <span class="u">' + u + '</span><input data-s="' + k + '" data-f="' + f + '" type="number" inputmode="decimal" min="0" step="' + (step || 'any') + '"></label>'; }
  function buildSites() {
    $('sites').innerHTML = SITES.map(function (k) {
      return '<div class="site" style="--col:var(--' + (k === 'cortex' ? 'cx' : 'cv') + ')"><h3>' + siteName(k) + '</h3><div class="grid">' +
        '<label><span>' + L('Cátodo (−)', 'Cathode (−)') + '</span><select data-s="' + k + '" data-f="neg">' + contactOpts(k) + '</select></label>' +
        '<label><span>' + L('Ánodo (+)', 'Anode (+)') + '</span><select data-s="' + k + '" data-f="pos">' + contactOpts(k, true) + '</select></label>' +
        inp(k, 'thr', 'Umbral MEP (EMG)', 'MEP (EMG) threshold', 'mA', 0.1) + inp(k, 'contr', 'Umbral de contracción', 'Contraction threshold', 'mA', 0.1) +
        inp(k, 'pw', 'Ancho de pulso de trabajo', 'Working pulse width', 'µs', 10) + inp(k, 'thrPw', 'Ancho al medir umbrales (vacío = igual)', 'Width when thresholds were measured (blank = same)', 'µs', 10) +
        '</div><label><span>' + L('Amplitud de trabajo, % del umbral MEP', 'Working amplitude, % of MEP threshold') + '</span></label><div class="pcts">' +
        [100, 103, 105, 110].map(function (p) { return '<button type="button" data-pct="' + p + '" data-s="' + k + '">' + p + ' %</button>'; }).join('') +
        '<input data-s="' + k + '" data-f="pct" type="number" inputmode="decimal" step="1" aria-label="%"></div>' +
        '<div class="siteout" id="out-' + k + '"></div>' +
        '<div class="pts"><label><span>' + L('Latencia al músculo, desde el inicio del pulso (pulso único)', 'Latency to the muscle, from pulse onset (single pulse)') + '</span></label><div class="tablewrap" style="margin-top:2px"><table><thead><tr><th>mA*</th><th>' + L('Latencia', 'Latency') + ' ms</th><th>' + L('DE', 'SD') + ' ms</th><th>n</th><th>' + L('Ancho', 'Width') + ' µs*</th></tr></thead><tbody>' +
        [0, 1, 2, 3].map(function (i) { return '<tr' + (i > 1 ? ' class="more" ' : '') + '>' + ['amp', 'lat', 'sd', 'n', 'pw'].map(function (f) { return '<td><input data-s="' + k + '" data-p="' + i + '" data-f="' + f + '" type="number" inputmode="decimal" step="any" min="0" aria-label="' + f + ' ' + (i + 1) + '"></td>'; }).join('') + '</tr>'; }).join('') +
        '</tbody></table></div><p class="hint">' + L('* Vacío = medida con la amplitud y el ancho de trabajo. Una fila basta; con varias amplitudes se interpola.', '* Blank = measured at the working amplitude and width. One row is enough; with several amplitudes it interpolates.') + '</p></div>' +
        '<details><summary>' + L('Otros límites y modelo', 'Other limits and model') + '</summary><div class="grid">' +
        inp(k, 'selMax', 'A_sel_max', 'A_sel_max', 'mA', 0.1) + inp(k, 'safety', 'A_seguridad', 'A_safety', 'mA', 0.1) + inp(k, 'chron', 'Cronaxia', 'Chronaxie', 'µs', 10) + inp(k, 'offset', 'Retraso extra de activación', 'Extra activation delay', 'µs', 10) +
        '</div><p class="hint">' + L('Retraso extra: solo si se estimula con otra polaridad o forma que al medir la latencia y se sabe cuánto cambia.', 'Extra delay: only if stimulation uses a different polarity or shape than the latency measurement and the change is known.') + '</p></details></div>';
    }).join('');
    document.querySelectorAll('[data-s][data-f]').forEach(function (el) {
      el.addEventListener('input', function () {
        var s = st[el.dataset.s]; st.example = false;
        if (el.dataset.p != null) s.points[el.dataset.p][el.dataset.f] = el.value; else s[el.dataset.f] = el.value;
        if (el.dataset.f === 'neg' && Number(s.pos) === Number(s.neg)) { s.pos = Number(s.neg) < 16 ? Number(s.neg) + 1 : 15; fill(); }
        update();
      });
    });
    document.querySelectorAll('[data-pct]').forEach(function (b) { b.addEventListener('click', function () { st[b.dataset.s].pct = b.dataset.pct; fill(); update(); }); });
  }
  function fill() {
    GLOBAL.forEach(function (id) { if ($(id).value !== st[id]) $(id).value = st[id]; });
    document.querySelectorAll('[data-s][data-f]').forEach(function (el) {
      var s = st[el.dataset.s], v = el.dataset.p != null ? s.points[el.dataset.p][el.dataset.f] : s[el.dataset.f];
      if (el.value !== String(v)) el.value = v;
    });
  }

  // ---------- Entrada del modelo ----------
  function readSite(s) {
    var o = {}; ['thr', 'thrPw', 'pw', 'pct', 'contr', 'selMax', 'safety', 'chron', 'offset'].forEach(function (f) { o[f] = num(s[f]); });
    if (!(o.thrPw > 0)) o.thrPw = o.pw;
    var work = P.site(Object.assign({}, o, { points: [] }));
    o.points = s.points.filter(function (p) { return isFinite(num(p.lat)) && num(p.lat) > 0; }).map(function (p) {
      var pw = num(p.pw) > 0 ? num(p.pw) : o.pw, amp = num(p.amp);
      var pct = amp > 0 ? 100 * amp / P.thresholdAt(o.thr, o.thrPw, pw, o.chron) : work.pctReal;
      return { pct: pct, lat: num(p.lat), sd: num(p.sd), n: num(p.n), pw: pw };
    });
    return o;
  }
  function readInput(cx, cv) {
    return { cortex: readSite(cx || st.cortex), cerv: readSite(cv || st.cerv), source: st.source, direct: { dt: num(st.directDt), sd: num(st.directSd), n: num(st.directN) },
      via: st.via, syn: num(st.syn), root: num(st.root), dPref: num(st.dPref), dMin: num(st.dMin), dMax: num(st.dMax), goal: st.goal, freq: num(st.freq), hop: num(st.hop),
      wrap: !!st.wrap, tau: num(st.tau), contam: num(st.contam) / 100, minutes: num(st.minutes) };
  }

  // ---------- Textos de avisos ----------
  function siteErr(e, k) {
    var n = siteName(k) + ': ', m = {
      thr: L('falta el umbral MEP.', 'the MEP threshold is missing.'), pw: L('el ancho debe ser 20–1000 µs en pasos de 10.', 'width must be 20–1000 µs in steps of 10.'),
      pct: L('falta el % del umbral.', 'the % of threshold is missing.'), chron: L('la cronaxia no es válida.', 'invalid chronaxie.'),
      ampRange: L('la amplitud está fuera de 0,1–25,5 mA.', 'amplitude is outside 0.1–25.5 mA.'), charge: L('la carga supera ', 'charge exceeds ') + fmt(DEF.CHARGE_MAX, 1) + ' µC.',
      contr: L('la amplitud alcanza el umbral de contracción (', 'amplitude reaches the contraction threshold (') + fmt(e.lim, 2) + ' mA).',
      sel: L('la amplitud supera A_sel_max (', 'amplitude exceeds A_sel_max (') + fmt(e.lim, 2) + ' mA).', safety: L('la amplitud alcanza A_seguridad (', 'amplitude reaches A_safety (') + fmt(e.lim, 2) + ' mA).' };
    return n + m[e.code];
  }
  function siteWarn(w, k, r) {
    var m = {
      thrConv: L('el umbral se ha convertido desde ' + fmt(w.from) + ' µs con la cronaxia (≈ ' + fmt(w.thr, 2) + ' mA). Conviene medirlo con el ancho de trabajo.', 'threshold converted from ' + fmt(w.from) + ' µs using the chronaxie (≈ ' + fmt(w.thr, 2) + ' mA). Better measure it at the working width.'),
      band: L('ninguna amplitud en pasos de 0,1 mA cae entre el 100 y el 110 % del umbral.', 'no amplitude in 0.1 mA steps falls within 100–110 % of threshold.'),
      quant: L('el % pedido no existe en pasos de 0,1 mA; el real es ' + fmt(r.pctReal, 1) + ' %.', 'the requested % does not exist in 0.1 mA steps; the real one is ' + fmt(r.pctReal, 1) + ' %.'),
      below: L('por debajo del umbral: puede no generar descarga.', 'below threshold: it may not produce a volley.'), above: L('por encima del 110 % del umbral.', 'above 110 % of threshold.'),
      contr90: L('queda a menos de un 10 % del umbral de contracción.', 'within 10 % of the contraction threshold.'),
      noContr: L('sin umbral de contracción no se comprueba que no haya respuesta muscular visible.', 'without a contraction threshold, absence of visible contraction is not checked.'),
      latNear: L('la latencia está medida al ' + fmt(w.pct, 1) + ' % y solo se corrige el momento del disparo. Mídala a la amplitud de trabajo.', 'latency was measured at ' + fmt(w.pct, 1) + ' % and only firing time is corrected. Measure it at the working amplitude.'),
      noSd: L('sin desviación típica no se puede valorar el jitter.', 'without SD, jitter cannot be assessed.'), jit: L('el jitter supera 1 ms.', 'jitter exceeds 1 ms.') };
    return siteName(k) + ': ' + m[w.code];
  }
  function globErr(e) {
    return { freq: L('La frecuencia no es válida.', 'Invalid frequency.'), window: L('La ventana de D* no es válida (mínimo mayor que máximo o vacía).', 'Invalid D* window (minimum above maximum or blank).'),
      pref: L('El D* buscado está fuera de la ventana aceptada.', 'The D* sought is outside the accepted window.'), direct: L('Falta el valor de ΔT.', 'ΔT is missing.'),
      latC: L('Falta la latencia desde la corteza.', 'Cortical latency is missing.'), latS: L('Falta la latencia desde la médula cervical.', 'Cervical latency is missing.') }[e.code];
  }
  function globWarn(w, r) {
    return {
      direct: L('ΔT directo: si es el tiempo corteza → contacto cervical registrado, no incluye el tramo desde ese contacto hasta la motoneurona.', 'Direct ΔT: if it is the recorded cortex → cervical contact time, it excludes the path from that contact to the motoneuron.'),
      ventral: L('Respuesta ventral: se ha restado ' + fmt(-r.viaCorr, 1) + ' ms a ΔT (estimación). Con raíz ventral el pulso llega a la motoneurona en sentido antidrómico.', 'Ventral response: ' + fmt(-r.viaCorr, 1) + ' ms subtracted from ΔT (estimate). With ventral root the pulse reaches the motoneuron antidromically.'),
      via: L('No se sabe si la respuesta cervical es dorsal o ventral. Si fuera ventral, ΔT sería unos ' + fmt(w.ms, 1) + ' ms menor: puede cambiar el signo de D*.', 'It is not known whether the cervical response is dorsal or ventral. If ventral, ΔT would be about ' + fmt(w.ms, 1) + ' ms smaller: the sign of D* may change.'),
      signInv: L('Con esta frecuencia el par inverso queda más cerca que el deseado: el efecto puede invertirse.', 'At this frequency the reverse pair is closer than the intended one: the effect may invert.'),
      contam: L('El par inverso pesa un ' + fmt(100 * r.contam, 0) + ' %. Para no pasar del límite, frecuencia ≤ ' + fmt(r.freqMaxContam, 1) + ' Hz.', 'The reverse pair weighs ' + fmt(100 * r.contam, 0) + ' %. To stay within the limit, frequency ≤ ' + fmt(r.freqMaxContam, 1) + ' Hz.'),
      freqHigh: L('Por encima de 70 Hz no está comprobado el retardo entre áreas (a 150 Hz no se cumplió).', 'Above 70 Hz the inter-area delay is unverified (it failed at 150 Hz).'),
      wrap: L('Empareja con el ciclo siguiente: depende del periodo real entre ciclos. Es obligatorio medirlo con osciloscopio.', 'Pairs with the next cycle: it depends on the real cycle period. Oscilloscope measurement is mandatory.'),
      robust: L('Con este jitter, solo el ' + fmt(100 * (r.robust || {}).sign, 0) + ' % de los pares llegaría en el orden buscado.', 'With this jitter, only ' + fmt(100 * (r.robust || {}).sign, 0) + ' % of pairs would arrive in the intended order.'),
      robustW: L('Con este jitter, solo el ' + fmt(100 * (r.robust || {}).window, 0) + ' % de los pares caería en la ventana.', 'With this jitter, only ' + fmt(100 * (r.robust || {}).window, 0) + ' % of pairs would fall in the window.'),
      sem: L('D* es menor que dos veces el error de la media de ΔT: hacen falta más barridos.', 'D* is below twice the standard error of ΔT: more sweeps are needed.') }[w.code];
  }
  function msg(list, cls) { return list.map(function (m) { return '<div class="msg ' + cls + '">' + m + '</div>'; }).join(''); }

  // ---------- Pintado ----------
  function renderSite(k, r) {
    document.querySelectorAll('[data-pct][data-s="' + k + '"]').forEach(function (b) { b.setAttribute('aria-pressed', String(num(st[k].pct) === Number(b.dataset.pct))); });
    var o = $('out-' + k);
    if (r.amp == null) { o.innerHTML = ''; return; }
    var kv = function (a, b) { return '<div class="kv"><span>' + a + '</span><b>' + b + '</b></div>'; };
    o.innerHTML = kv(L('Amplitud a programar', 'Amplitude to program'), fmt(r.amp, 1) + ' mA') + kv(L('% real del umbral', 'Real % of threshold'), fmt(r.pctReal, 1) + ' %') +
      kv(L('Posibles 100–110 %', 'Available 100–110 %'), r.steps.length ? r.steps.map(function (a) { return fmt(a, 1) + ' (' + fmt(100 * a / r.thr, 0) + ' %)'; }).slice(0, 6).join(' · ') + (r.steps.length > 6 ? ' …' : '') : '—') +
      kv(L('Carga (umbral)', 'Charge (threshold)'), fmt(r.charge, 2) + ' µC (' + fmt(r.chargeThr, 2) + ')') +
      kv(L('Disparo tras el inicio del pulso', 'Firing after pulse onset'), fmt(r.tInit) + ' µs' + (r.subthreshold ? ' *' : '')) +
      (r.lat != null ? kv(L('Latencia de trabajo', 'Working latency'), fmt(r.lat, 2) + ' ms') : '');
  }
  function pctTxt(p) { return p > 0.999 ? '> 99,9'.replace(',', L(',', '.')) : fmt(100 * p, 1); }
  function tile(a, b, c) { return '<div class="tile"><span>' + a + '</span><b>' + b + '</b><small>' + (c || '') + '</small></div>'; }

  function timeline(r, s) {
    var inpt = readInput(), hasLat = st.source === 'mep';
    var lC = hasLat ? r.cortex.lat + r.cortex.offset / 1000 : r.dT + 8, lS = hasLat ? r.cerv.lat + r.cerv.offset / 1000 - (r.viaCorr || 0) : 8;
    var t = { cortex: s.isi >= 0 ? 0 : -s.isi, cerv: s.isi >= 0 ? s.isi : 0 }, len = { cortex: lC, cerv: lS };
    var arr = { cortex: t.cortex + lC, cerv: t.cerv + lS }, total = Math.max(arr.cortex, arr.cerv) * 1.08;
    var W = 720, pl = 70, pr = 14, H = 170, x = function (v) { return pl + v / total * (W - pl - pr); };
    var col = { cortex: 'var(--cx)', cerv: 'var(--cv)' }, y = { cortex: 40, cerv: 92 }, out = '';
    var step = total > 24 ? 5 : total > 10 ? 2 : 1;
    for (var k = 0; k <= total; k += step) out += '<line x1="' + x(k) + '" x2="' + x(k) + '" y1="20" y2="128" stroke="var(--line)"/><text x="' + x(k) + '" y="142" font-size="11" text-anchor="middle" fill="var(--muted)">' + k + ' ms</text>';
    SITES.forEach(function (q) {
      var init = (r[q].tInit || 0) / 1000;
      out += '<text x="4" y="' + (y[q] + 5) + '" font-size="13" font-weight="700" fill="' + col[q] + '">' + siteName(q) + '</text>';
      out += '<line x1="' + x(t[q] + init) + '" x2="' + x(arr[q]) + '" y1="' + y[q] + '" y2="' + y[q] + '" stroke="' + col[q] + '" stroke-width="3" stroke-dasharray="2 4"/>';
      out += '<rect x="' + x(t[q]) + '" y="' + (y[q] - 14) + '" width="' + Math.max(4, x(inpt[q].pw / 1000) - x(0)) + '" height="28" rx="2" fill="' + col[q] + '"/>';
      out += '<circle cx="' + x(arr[q]) + '" cy="' + y[q] + '" r="6" fill="' + col[q] + '"/>';
    });
    var a = Math.min(t.cortex, t.cerv), b = Math.max(t.cortex, t.cerv);
    out += '<line x1="' + x(a) + '" x2="' + x(b) + '" y1="66" y2="66" stroke="var(--text)"/><text x="' + (x(a) + x(b)) / 2 + '" y="62" font-size="12" font-weight="700" text-anchor="middle" fill="var(--text)">ISI ' + sgn(s.isi, 2) + ' ms</text>';
    out += '<line x1="' + x(arr.cortex) + '" x2="' + x(arr.cortex) + '" y1="46" y2="116" stroke="var(--cx)"/><line x1="' + x(arr.cerv) + '" x2="' + x(arr.cerv) + '" y1="98" y2="116" stroke="var(--cv)"/>';
    out += '<text x="' + Math.min(W - 70, (x(arr.cortex) + x(arr.cerv)) / 2) + '" y="128" font-size="12" font-weight="700" text-anchor="middle" fill="var(--text)">D* ' + sgn(s.dStar, 2) + ' ms</text>';
    out += '<text x="' + pl + '" y="164" font-size="11" fill="var(--muted)">' + (hasLat ? L('■ pulso · línea: conducción · ● llegada (referida al músculo)', '■ pulse · line: conduction · ● arrival (referred to the muscle)') : L('Conducción cervical esquemática (ΔT introducido directamente)', 'Schematic cervical conduction (ΔT entered directly)')) + '</text>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="ISI ' + sgn(s.isi, 2) + ' ms, D* ' + sgn(s.dStar, 2) + ' ms">' + out + '</svg>';
  }
  function contactText(k) { var s = st[k]; return '−' + letter[k] + s.neg + ' (' + device(k, s.neg) + ') / +' + (s.pos === 'case' ? L('carcasa', 'case') : letter[k] + s.pos + ' (' + device(k, s.pos) + ')'); }
  function renderAreas(s) {
    $('areas').innerHTML = s.areas.map(function (a) {
      var role = a.role === 'sep' ? L('Separador (solo retardo)', 'Separator (delay only)') : a.role === 'off' ? L('No se usa', 'Not used') : siteName(a.role);
      var col = a.role === 'cortex' ? 'var(--cx)' : a.role === 'cerv' ? 'var(--cv)' : 'var(--sep)';
      var kv = function (n, v) { return '<div class="kv"><span>' + n + '</span><b>' + v + '</b></div>'; };
      var foot = a.role === 'cortex' || a.role === 'cerv' ? kv(L('Contactos', 'Contacts'), '<small>' + contactText(a.role) + '</small>') :
        a.role === 'sep' ? '<label><span>' + L('Contacto libre', 'Free contact') + '</span><select data-sep="' + a.name + '">' + sepOpts(a.name) + '</select></label>' : '';
      return '<article class="area' + (a.on ? '' : ' off') + '" style="--col:' + col + '"><div class="area-head"><span class="area-name">' + a.name + '</span><span class="pill ' + (a.on ? 'on' : 'off') + '">' + (a.on ? 'ON' : 'OFF') + '</span></div><div class="role">' + role + '</div>' +
        kv(L('Ancho', 'Width'), a.on ? fmt(a.pw) + ' µs' : '—') + kv(L('Amplitud', 'Amplitude'), a.on ? fmt(a.amp, 1) + ' mA' : '0 mA') + kv(L('Inicio', 'Onset'), a.on ? fmt(a.start) + ' µs' : '—') + foot + '</article>';
    }).join('');
    document.querySelectorAll('[data-sep]').forEach(function (el) { el.value = st.sepContacts[el.dataset.sep] || ''; el.addEventListener('change', function () { st.sepContacts[el.dataset.sep] = el.value; save(); }); });
  }
  function sepOpts() {
    var used = {}; SITES.forEach(function (k) { used[device(k, st[k].neg)] = 1; if (st[k].pos !== 'case') used[device(k, st[k].pos)] = 1; });
    var h = '<option value="">—</option>'; for (var i = 1; i <= 32; i++) if (!used[i]) h += '<option>' + i + '</option>';
    return h;
  }

  var current = null;
  function update() {
    save();
    $('exNote').hidden = !st.example;
    document.querySelectorAll('.onlyMep').forEach(function (e) { e.hidden = st.source !== 'mep'; });
    document.querySelectorAll('.onlyDir').forEach(function (e) { e.hidden = st.source === 'mep'; });
    $('goalHint').textContent = st.goal === 'conv' ? L('Con médula cervical posterior, lo publicado describe el efecto máximo con llegada simultánea.', 'With posterior cervical cord, published work describes the largest effect with simultaneous arrival.')
      : st.goal === 'dep' ? L('La depresión publicada usa intervalos mucho más largos (−15 ms en ratas); no hay datos que avalen −1 a −5 ms en este montaje.', 'Published depression uses much longer intervals (−15 ms in rats); no data support −1 to −5 ms in this setup.')
      : L('El «1–2 ms antes» viene de corteza + nervio periférico; en corteza + médula posterior lo publicado es llegada simultánea.', 'The “1–2 ms before” comes from cortex + peripheral nerve; in cortex + posterior cord, published work uses simultaneous arrival.');
    var input = readInput(), r = P.compute(input);
    current = { input: input, r: r };
    SITES.forEach(function (k) { renderSite(k, r[k]); });
    var errs = [], warns = [];
    SITES.forEach(function (k) { errs = errs.concat(r[k].errors.map(function (e) { return siteErr(e, k); })); if (r[k].amp != null) warns = warns.concat(r[k].warnings.map(function (w) { return siteWarn(w, k, r[k]); })); });
    errs = errs.concat(r.errors.map(globErr)); warns = warns.concat(r.warnings.map(function (w) { return globWarn(w, r); }));
    var v = $('verdict'), best = r.best, show = r.ok && best && !r.ampErrors;
    ['tiles', 'timeline', 'areas', 'alts'].forEach(function (i) { $(i).innerHTML = ''; });
    $('saveBtn').disabled = $('copyBtn').disabled = !show;
    $('msgs').innerHTML = msg(errs, 'err') + msg(warns, 'warn');
    if (!r.ok) { v.innerHTML = '<div class="verdict warn"><b>' + L('Faltan datos', 'Missing data') + '</b><p>' + L('Complete lo que se indica abajo, o cargue el ejemplo.', 'Fill in what is listed below, or load the example.') + '</p></div>'; renderMatrix(); return; }
    var ci = r.sem != null ? '± ' + fmt(1.96 * r.sem, 2) + L(' (IC 95 %)', ' (95 % CI)') : '';
    $('tiles').innerHTML = tile('ΔT', fmt(r.dT, 2) + ' ms', ci + (r.sigma != null ? ' · jitter ' + fmt(r.sigma, 2) : '')) +
      tile(L('ISI buscado', 'ISI sought'), sgn(r.isiTarget, 2) + ' ms', L('aceptado ', 'accepted ') + sgn(r.isiMin, 2) + ' … ' + sgn(r.isiMax, 2)) +
      (show ? tile(L('ISI programado', 'ISI programmed'), sgn(best.isi, 2) + ' ms', best.wrapped ? L('con el ciclo siguiente', 'with the next cycle') : L('retardo ', 'delay ') + 'A→' + SPEC.AREAS[best.hops] + ' ' + fmt(best.delay) + ' µs') +
        tile(L('D* conseguido', 'D* achieved'), sgn(best.dStar, 2) + ' ms', r.robust ? (st.goal === 'conv' ? L('en ventana: ', 'in window: ') + pctTxt(r.robust.window) : L('orden correcto: ', 'correct order: ') + pctTxt(r.robust.sign)) + L(' % de los pares', ' % of pairs') : '') +
        tile(L('Par inverso', 'Reverse pair'), fmt(100 * r.contam, 1) + ' %', L('máx. ', 'max ') + fmt(r.freqMaxContam, 1) + ' Hz') + (r.pairs != null ? tile(L('Pares', 'Pairs'), fmt(r.pairs), fmt(input.freq) + ' Hz · ' + fmt(input.minutes) + ' min') : '') : '');
    if (!best) { renderNo(r, input); renderMatrix(); return; }
    if (r.ampErrors) { v.innerHTML = '<div class="verdict no"><b>' + L('No programar: amplitud fuera de límites', 'Do not program: amplitude out of limits') + '</b><p>' + L('El retardo es posible, pero hay que bajar la amplitud o elegir otro contacto.', 'The delay is possible, but the amplitude must be lowered or another contact chosen.') + '</p></div>'; renderMatrix(); return; }
    var firstTxt = siteName(best.first), second = best.first === 'cortex' ? 'cerv' : 'cortex';
    var order = best.wrapped ? L('Área A: ', 'Area A: ') + firstTxt.toLowerCase() + L('. El par útil es ', '. The useful pair is ') + siteName(second).toLowerCase() + ' → ' + firstTxt.toLowerCase() + L(' del ciclo siguiente.', ' of the next cycle.')
      : L('Primero ', 'First ') + firstTxt.toLowerCase() + ' (A), ' + L('después ', 'then ') + siteName(second).toLowerCase() + ' (' + SPEC.AREAS[best.hops] + ').';
    v.innerHTML = '<div class="verdict ' + (warns.length ? 'warn' : 'ok') + '"><b>' + (warns.length ? L('Programable, con avisos', 'Programmable, with warnings') : L('Programable sobre el papel', 'Programmable on paper')) + '</b><p>' + order + ' ISI ' + sgn(best.isi, 2) + ' ms. ' + L('Compruébelo con osciloscopio antes de aplicarlo.', 'Check it with an oscilloscope before use.') + '</p></div>';
    $('timeline').innerHTML = timeline(r, best);
    renderAreas(best);
    var cand = r.solutions.filter(function (s) { return s.fits && (s.inWindow || Math.abs(s.err) < 8); }).slice(0, 6);
    $('alts').innerHTML = '<details><summary>' + L('Otras formas de programarlo', 'Other ways to program it') + '</summary><div class="tablewrap"><table><thead><tr><th>' + L('Orden', 'Order') + '</th><th>ISI</th><th>D*</th><th>' + L('En ventana', 'In window') + '</th></tr></thead><tbody>' + cand.map(function (s) {
      var sec = s.first === 'cortex' ? 'cerv' : 'cortex';
      return '<tr' + (s === best ? ' class="chosen"' : '') + '><td>A ' + siteName(s.first) + ' → ' + SPEC.AREAS[s.hops] + ' ' + siteName(sec) + (s.wrapped ? L(' (ciclo siguiente)', ' (next cycle)') : '') + '</td><td>' + sgn(s.isi, 2) + ' ms</td><td>' + sgn(s.dStar, 2) + ' ms</td><td>' + (s.inWindow ? L('sí', 'yes') : 'no') + '</td></tr>';
    }).join('') + '</tbody></table></div></details>';
    renderMatrix();
  }
  function renderNo(r, input) {
    var h = '<div class="verdict no"><b>' + L('No programable con estos datos', 'Not programmable with these data') + '</b><p>' + L('Ningún retardo del equipo deja D* entre ', 'No device delay leaves D* between ') + sgn(input.dMin, 1) + L(' y ', ' and ') + sgn(input.dMax, 1) + ' ms.</p><ul>';
    if (r.nearest) h += '<li>' + L('Lo más cercano: ISI ', 'Closest: ISI ') + sgn(r.nearest.isi, 2) + ' ms → D* ' + sgn(r.nearest.dStar, 2) + ' ms.</li>';
    var p = P.suggestPW(input);
    if (p) h += '<li>' + L('Con ancho ', 'With a width of ') + p.pw + ' µs ' + L('en ', 'in ') + siteName(p.site).toLowerCase() + ' (≈ ' + fmt(p.amp, 1) + ' mA): ISI ' + sgn(p.isi, 2) + ' ms, D* ' + sgn(p.dStar, 2) + ' ms. ' + L('Hay que volver a medir el umbral.', 'Threshold must be measured again.') + '</li>';
    if (r.wrapHelps.length) h += '<li>' + L('Emparejando con el ciclo siguiente (ajustes avanzados, sin medir en banco): a ', 'Pairing with the next cycle (advanced settings, not bench-tested): at ') + r.wrapHelps.join(', ') + ' Hz.</li>';
    if (r.isiMin <= 0 && r.isiMax >= 0) h += '<li>' + L('La ventana incluye ISI = 0: estimular los dos sitios a la vez desde una misma área (mismo ancho, corriente repartida) está sin comprobar.', 'The window includes ISI = 0: stimulating both sites at once from one area (same width, shared current) is unverified.') + '</li>';
    h += '<li>' + L('O elegir otra pareja de contactos en la matriz.', 'Or choose another contact pair in the matrix.') + '</li></ul></div>';
    $('verdict').innerHTML = h;
  }

  // ---------- Matriz y tabla de contactos ----------
  var TF = ['thr', 'contr', 'selMax', 'safety', 'lat', 'sd', 'n'];
  function rows(k, create) {
    var t = st.table[st.muscle];
    if (!t) { t = { cortex: [], cerv: [] }; if (create) st.table[st.muscle] = t; }
    return t[k];
  }
  function buildTables() {
    $('ctables').innerHTML = SITES.map(function (k) {
      return '<div class="tablewrap"><table class="ctable"><thead><tr><th>' + siteName(k) + '</th><th>' + L('Umbral', 'Threshold') + '<br>mA</th><th>' + L('Contracc.', 'Contract.') + '<br>mA</th><th>A_sel_max<br>mA</th><th>' + L('A_seguridad', 'A_safety') + '<br>mA</th><th>' + L('Latencia', 'Latency') + '<br>ms</th><th>' + L('DE', 'SD') + '<br>ms</th><th>n</th></tr></thead><tbody>' +
        Array.apply(null, Array(16)).map(function (_, i) { var d = (rows(k) || [])[i] || {}; return '<tr><td><b>' + letter[k] + (i + 1) + '</b></td>' + TF.map(function (f) { return '<td><input type="number" step="any" min="0" data-ct="' + k + '" data-i="' + i + '" data-f="' + f + '" value="' + esc(d[f]) + '" aria-label="' + letter[k] + (i + 1) + ' ' + f + '"></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    }).join('');
  }
  $('ctables').addEventListener('input', function (ev) {
    var e = ev.target; if (!e.dataset.ct) return;
    var r = rows(e.dataset.ct, true), i = Number(e.dataset.i); r[i] = r[i] || {}; r[i][e.dataset.f] = e.value; save(); renderMatrix();
  });
  function siteFrom(k, i) {
    var d = (rows(k) || [])[i]; if (!d || !(num(d.thr) > 0) || !(num(d.lat) > 0)) return null;
    var p = blankSite(k).points; p[0] = { amp: '', lat: String(d.lat), sd: String(d.sd || ''), n: String(d.n || '20'), pw: '' };
    return Object.assign({}, st[k], { neg: i + 1, pos: i < 15 ? i + 2 : 15, thr: String(d.thr), contr: String(d.contr || ''), selMax: String(d.selMax || ''), safety: String(d.safety || ''), thrPw: '', points: p });
  }
  function renderMatrix() {
    var h = '<table class="mx"><thead><tr><th></th>'; for (var j = 1; j <= 16; j++) h += '<th>S' + j + '</th>'; h += '</tr></thead><tbody>';
    for (var i = 0; i < 16; i++) {
      h += '<tr><th>C' + (i + 1) + '</th>'; var a = siteFrom('cortex', i);
      for (j = 0; j < 16; j++) {
        var b = a && siteFrom('cerv', j), cls = '', txt = '·', tip = '';
        if (a && b) {
          var r = P.compute(Object.assign(readInput(a, b), { source: 'mep' }));
          if (r.ok) {
            var good = r.best && !r.ampErrors;
            cls = good ? (r.warnings.length || r.cortex.warnings.length || r.cerv.warnings.length ? 'warn' : 'ok') : 'no';
            txt = r.best ? sgn(r.best.dStar, 1) : '✕'; tip = 'ΔT ' + fmt(r.dT, 2) + ' ms' + (r.best ? ' · ISI ' + sgn(r.best.isi, 2) + ' ms' : '') + (r.ampErrors ? ' · ' + L('amplitud fuera de límites', 'amplitude out of limits') : '');
            if (r.ampErrors) txt = 'mA';
          }
        }
        h += '<td><button type="button" class="' + cls + '" ' + (a && b ? '' : 'disabled') + ' data-ci="' + i + '" data-cj="' + j + '" title="C' + (i + 1) + ' – S' + (j + 1) + (tip ? ': ' + tip : '') + '">' + txt + '</button></td>';
      }
      h += '</tr>';
    }
    $('matrix').innerHTML = h + '</tbody></table>';
  }
  $('matrix').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-ci]'); if (!b || b.disabled) return;
    st.cortex = siteFrom('cortex', Number(b.dataset.ci)); st.cerv = siteFrom('cerv', Number(b.dataset.cj)); st.source = 'mep'; st.example = false;
    fill(); update(); $('verdict').scrollIntoView({ block: 'center' });
  });
  function download(name, text, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function cell(v) { v = String(v == null ? '' : v); if (/^[=+\-@]/.test(v) && !/^[+\-]?[\d.,]+$/.test(v)) v = "'" + v; return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function dec(v) { v = String(v == null ? '' : v); return lang === 'es' ? v.replace('.', ',') : v; }
  $('ctCsv').addEventListener('click', function () {
    var out = ['sitio;contacto;umbral_mA;contraccion_mA;A_sel_max_mA;A_seguridad_mA;latencia_ms;de_ms;n'];
    SITES.forEach(function (k) { for (var i = 0; i < 16; i++) { var d = (rows(k) || [])[i] || {}; out.push([letter[k], i + 1].concat(TF.map(function (f) { return dec(d[f]); })).join(';')); } });
    download('pas_contactos_' + st.muscle + '.csv', '\ufeff' + out.join('\r\n'), 'text/csv;charset=utf-8');
  });
  $('ctImport').addEventListener('change', function (ev) {
    var f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
    f.text().then(function (txt) {
      var n = 0, bad = 0;
      txt.split(/\r?\n/).forEach(function (line) {
        var c = line.split(/[;\t]/), k = { C: 'cortex', S: 'cerv' }[(c[0] || '').replace('\ufeff', '').trim().toUpperCase()], i = Number(c[1]);
        if (!k) return; if (!(i >= 1 && i <= 16)) { bad++; return; }
        var d = {}; TF.forEach(function (key, q) { var v = num(c[q + 2]); if (c[q + 2] && c[q + 2].trim() && !(v >= 0)) bad++; d[key] = v >= 0 ? String(v) : ''; });
        rows(k, true)[i - 1] = d; n++;
      });
      buildTables(); save(); renderMatrix();
      alert(L(n + ' contactos importados para ' + st.muscle + (bad ? '; ' + bad + ' valores no válidos ignorados' : ''), n + ' contacts imported for ' + st.muscle + (bad ? '; ' + bad + ' invalid values ignored' : '')));
    });
  });

  // ---------- Registro ----------
  var log = load(LOG, []); if (!Array.isArray(log)) log = [];
  function summaryText(e) {
    return [e.muscle + ' · ' + e.goal + ' · ' + e.freq + ' Hz' + (e.pairId ? ' · ' + e.pairId : ''), 'ΔT ' + sgn(e.dT, 2) + ' ms · ISI ' + sgn(e.isi, 2) + ' ms · D* ' + sgn(e.dStar, 2) + ' ms' + (e.wrapped ? L(' (ciclo siguiente)', ' (next cycle)') : '')]
      .concat(e.areas.map(function (a) { return a.name + ': ' + (a.on ? (a.role === 'sep' ? L('separador', 'separator') : siteName(a.role)) + ', ' + fmt(a.pw) + ' µs, ' + fmt(a.amp, 1) + ' mA' + (a.contacts ? ', ' + a.contacts : '') : 'OFF'); })).join('\n');
  }
  function entry() {
    var r = current.r, b = r.best;
    return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), date: new Date().toISOString(), pairId: st.pairId, notes: st.notes, example: st.example, muscle: st.muscle, goal: st.goal, freq: current.input.freq, minutes: current.input.minutes,
      dT: r.dT, sigma: r.sigma, isi: b.isi, dStar: b.dStar, wrapped: b.wrapped, via: st.via, source: st.source, hop: r.hop, contam: r.contam, pctCortex: r.cortex.pctReal, pctCerv: r.cerv.pctReal, latCortex: r.cortex.lat, latCerv: r.cerv.lat,
      areas: b.areas.map(function (a) { return { name: a.name, on: a.on, role: a.role, pw: a.pw, amp: a.amp, start: a.start, contacts: a.role === 'sep' ? (st.sepContacts[a.name] || '') : a.on ? contactText(a.role) : '' }; }),
      state: JSON.parse(JSON.stringify(Object.assign({}, st, { table: undefined, pairs: undefined }))) };
  }
  function renderLog() {
    $('log').innerHTML = log.length ? '<table><thead><tr><th>' + L('Fecha', 'Date') + '</th><th>ID</th><th>' + L('Músculo', 'Muscle') + '</th><th>Hz</th><th>ISI</th><th>D*</th><th>%</th><th></th></tr></thead><tbody>' + log.slice().reverse().map(function (e) {
      return '<tr><td>' + esc(new Date(e.date).toLocaleString(lang === 'es' ? 'es-ES' : 'en-GB', { dateStyle: 'short', timeStyle: 'short' })) + '</td><td>' + esc(e.pairId) + (e.example ? ' <span class="mut">(' + L('ejemplo', 'example') + ')</span>' : '') + '</td><td>' + esc(e.muscle) + ' ' + esc(e.goal) + '</td><td>' + fmt(e.freq) + '</td><td>' + sgn(e.isi, 2) + '</td><td>' + sgn(e.dStar, 2) + '</td><td>C ' + fmt(e.pctCortex, 0) + ' · S ' + fmt(e.pctCerv, 0) + '</td><td><button class="btn ghost small" data-load="' + esc(e.id) + '">' + L('Cargar', 'Load') + '</button><button class="btn ghost small" data-del="' + esc(e.id) + '">' + L('Borrar', 'Delete') + '</button></td></tr>';
    }).join('') + '</tbody></table>' : '<p class="hint">' + L('Sin entradas.', 'No entries.') + '</p>';
  }
  $('saveBtn').addEventListener('click', function () { log.push(entry()); if (!store(LOG, log)) alert(L('No se ha podido guardar en este dispositivo.', 'Could not save on this device.')); renderLog(); });
  $('copyBtn').addEventListener('click', function () { var b = $('copyBtn'), old = b.textContent, s = (st.example ? L('EJEMPLO INVENTADO\n', 'MADE-UP EXAMPLE\n') : '') + summaryText(entry()); (navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject()).then(function () { b.textContent = L('Copiado', 'Copied'); setTimeout(function () { b.textContent = old; }, 1500); }, function () { prompt('', s); }); });
  $('log').addEventListener('click', function (ev) {
    var d = ev.target.dataset;
    if (d.del && confirm(L('¿Borrar esta entrada?', 'Delete this entry?'))) { log = log.filter(function (e) { return e.id !== d.del; }); store(LOG, log); renderLog(); }
    if (d.load) { var e = log.filter(function (x) { return x.id === d.load; })[0]; if (e && e.state) { var t = st.table, pr = st.pairs; st = Object.assign(blank(), e.state); st.table = t; st.pairs = pr; fill(); buildTables(); update(); window.scrollTo(0, 0); } }
  });
  $('csvBtn').addEventListener('click', function () {
    var head = ['fecha', 'id', 'ejemplo', 'musculo', 'objetivo', 'Hz', 'min', 'dT_ms', 'jitter_ms', 'ISI_ms', 'Destrella_ms', 'ciclo_siguiente', 'par_inverso', 'pct_corteza', 'pct_cervical', 'lat_corteza_ms', 'lat_cervical_ms'];
    SPEC.AREAS.forEach(function (a) { head.push(a + '_papel', a + '_us', a + '_mA', a + '_inicio_us', a + '_contactos'); }); head.push('notas');
    var r3 = function (x) { return x == null ? '' : dec(P.round(x, 3)); };
    var out = [head.join(';')].concat(log.map(function (e) {
      var row = [e.date, e.pairId, e.example ? 1 : 0, e.muscle, e.goal, e.freq, e.minutes, r3(e.dT), r3(e.sigma), r3(e.isi), r3(e.dStar), e.wrapped ? 1 : 0, r3(e.contam), r3(e.pctCortex), r3(e.pctCerv), r3(e.latCortex), r3(e.latCerv)];
      e.areas.forEach(function (a) { row.push(a.role, a.on ? a.pw : '', a.on ? dec(a.amp) : 0, a.on ? a.start : '', a.contacts); }); row.push(e.notes); return row.map(cell).join(';');
    }));
    download('pas_registro_' + new Date().toISOString().slice(0, 10) + '.csv', '\ufeff' + out.join('\r\n'), 'text/csv;charset=utf-8');
  });
  $('jsonBtn').addEventListener('click', function () { download('pas_copia_' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({ app: 'ww-pas', version: 1, log: log, table: st.table }, null, 1), 'application/json'); });
  $('importFile').addEventListener('change', function (ev) {
    var f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
    f.text().then(function (t) {
      var d = JSON.parse(t); if (d.app !== 'ww-pas' || !Array.isArray(d.log)) throw 0;
      var known = {}; log.forEach(function (e) { known[e.id] = 1; });
      var add = d.log.filter(function (e) { return e && e.id && Array.isArray(e.areas) && !known[e.id]; }); log = log.concat(add);
      var kept = 0; Object.keys(d.table || {}).forEach(function (m) { if (!st.table[m]) st.table[m] = d.table[m]; else kept++; });
      store(LOG, log); save(); renderLog(); buildTables(); renderMatrix();
      alert(L(add.length + ' entradas añadidas.' + (kept ? ' Las tablas de contactos que ya existían no se han cambiado.' : ''), add.length + ' entries added.' + (kept ? ' Existing contact tables were left unchanged.' : '')));
    }).catch(function () { alert(L('El archivo no es una copia de esta app.', 'The file is not a backup of this app.')); });
  });

  // ---------- Botones generales ----------
  $('exBtn').addEventListener('click', function () {
    if (!st.example && (st.cortex.thr || st.cerv.thr) && !confirm(L('Se sustituirán los datos de la pareja actual. ¿Continuar?', 'The current pair data will be replaced. Continue?'))) return;
    loadExample();
    fill(); buildTables(); update();
  });
  function loadExample() {
    var t = st.table, pr = st.pairs; st = blank(); st.table = t; st.pairs = pr; st.example = true; st.via = 'dorsal';
    Object.assign(st.cortex, { neg: 5, pos: 6, thr: '8', contr: '10' }); Object.assign(st.cerv, { neg: 9, pos: 10, thr: '4', contr: '5' });
    Object.assign(st.cortex.points[0], { lat: '20', sd: '0.5' }); Object.assign(st.cerv.points[0], { lat: '12', sd: '0.3' });
  }
  window.PASDemo = {
    on: function () { if (demo || (current.r.ok && current.r.best && !current.r.ampErrors)) return; demo = JSON.stringify(st); loadExample(); fill(); buildTables(); update(); },
    off: function () { if (!demo) return; st = JSON.parse(demo); demo = null; fill(); buildTables(); update(); }
  };
  $('clearBtn').addEventListener('click', function () { if (!confirm(L('¿Vaciar los datos de la pareja? La tabla de contactos y el registro no se borran.', 'Clear the pair data? The contact table and the log are kept.'))) return; var t = st.table, pr = st.pairs; st = blank(); st.table = t; st.pairs = pr; fill(); buildTables(); update(); });
  GLOBAL.forEach(function (id) {
    $(id).addEventListener('input', function () {
      if (id === 'muscle') { // umbrales y latencias son de un músculo: cada uno guarda su pareja
        st.pairs[st.muscle] = { cortex: st.cortex, cerv: st.cerv, example: st.example };
        var saved = st.pairs[$(id).value] || {};
        SITES.forEach(function (k) { st[k] = saved[k] || Object.assign(blankSite(k), { neg: st[k].neg, pos: st[k].pos, pw: st[k].pw, pct: st[k].pct, chron: st[k].chron }); });
        st.example = !!saved.example;
      }
      st[id] = $(id).value;
      if (id === 'muscle') fill();
      if (id === 'goal') { var g = GOALS[st.goal]; ['dPref', 'dMin', 'dMax'].forEach(function (f) { st[f] = String(g[f]); }); fill(); }
      if (id === 'muscle') buildTables();
      if (id === 'map') { buildSites(); fill(); }
      update();
    });
  });
  function applyLang() {
    document.documentElement.lang = lang;
    document.title = L('Calculadora PAS WaveWriter', 'WaveWriter PAS calculator');
    document.querySelectorAll('[data-en]').forEach(function (el) { if (el.dataset.es == null) el.dataset.es = el.textContent; el.textContent = L(el.dataset.es, el.dataset.en); });
    document.querySelectorAll('[data-lang]').forEach(function (b) { b.classList.toggle('active', b.dataset.lang === lang); b.setAttribute('aria-pressed', String(b.dataset.lang === lang)); });
    $('muscle').innerHTML = MUSCLES.map(function (m) { return '<option value="' + m[0] + '">' + m[0] + ' · ' + L(m[1], m[2]) + '</option>'; }).join('');
    $('about').innerHTML = window.PASAbout[lang];
    buildSites(); fill(); buildTables(); update(); renderLog();
  }
  document.querySelectorAll('[data-lang]').forEach(function (b) { b.addEventListener('click', function () { lang = b.dataset.lang; try { localStorage.setItem(LANGKEY, lang); } catch (e) { /* */ } applyLang(); }); });
  $('freq').innerHTML = SPEC.FREQUENCIES.map(function (f) { return '<option value="' + f + '">' + f + '</option>'; }).join('');

  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; $('installBtn').hidden = false; });
  $('installBtn').addEventListener('click', function () { if (deferred) { deferred.prompt(); deferred = null; $('installBtn').hidden = true; } });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function (r) { if (r.active) r.active.postMessage('refill'); }).catch(function () {});
  }
  applyLang();
})();
