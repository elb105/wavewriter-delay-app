/*
 * Modelo de la calculadora PAS (corteza + médula cervical) para el WaveWriter Alpha.
 *
 * Convenio de signos (único en toda la app):
 *   ISI = inicio del pulso cervical − inicio del pulso cortical   (ISI > 0: corteza primero)
 *   D*  = llegada cervical − llegada cortical a la motoneurona    (D* > 0: la corteza llega antes)
 *   ΔT  = L_corteza − L_cervical  (latencias al mismo músculo, desde el INICIO del pulso)
 *   D*  = ISI − ΔT      →     ISI que hay que programar = ΔT + D*
 *
 * El tramo común motoneurona → músculo se cancela al restar las dos latencias.
 *
 * Tiempos en ms, anchos de pulso en µs, amplitudes en mA, carga en µC.
 * El retardo entre áreas usa el mismo modelo medido que la app de retardos (../calc.js).
 */
(function (root) {
  'use strict';
  var WW = root.WWCalc || (typeof require !== 'undefined' ? require('../calc.js') : null);
  var SPEC = WW.SPEC;

  var DEF = {
    CHRON_CORTEX: 200,   // µs. Estimulación cortical directa: óptimo 100–300, el más frecuente 200 (Abalkhail 2017)
    CHRON_CERV: 295,     // µs. Estimulación medular, mediana 295 (242–326), umbral sensitivo (Yearwood 2010)
    CHARGE_MAX: 12.7,    // µC por pulso, cables estándar (manual del programador)
    PCT_MIN: 100, PCT_MAX: 110,
    TAU: 20, CONTAM: 0.05, JITTER_MAX: 1,
    SYN: 1.0, ROOT: 0.5  // ms. Estimaciones para la respuesta cervical directa (raíz ventral)
  };
  var EPS = 1e-9;

  function isNum(x) { return typeof x === 'number' && isFinite(x); }
  function round(x, n) { var f = Math.pow(10, n); return Math.round(x * f) / f; }

  // ---------- Intensidad–duración (membrana RC, Lapicque) ----------
  function tau(chron) { return chron / Math.LN2; }

  /** Umbral (mA) con un ancho de pulso `pw` a partir del medido con `pwMeas`. */
  function thresholdAt(thr, pwMeas, pw, chron) {
    var k = tau(chron);
    return thr * (1 - Math.exp(-pwMeas / k)) / (1 - Math.exp(-pw / k));
  }

  /**
   * Momento (µs desde el inicio del pulso) en que la membrana alcanza el umbral con una
   * amplitud de `ratio` veces el umbral. Al 100 % coincide con el final del pulso; cuanto
   * mayor es la amplitud, antes ocurre. Por debajo del umbral no hay potencial de acción: null.
   */
  function activation(pw, ratio, chron) {
    if (!(ratio >= 1 - 1e-6)) return null;
    ratio = Math.max(1, ratio);
    var k = tau(chron);
    return Math.min(pw, -k * Math.log(1 - (1 - Math.exp(-pw / k)) / ratio));
  }

  // ---------- Amplitud de trabajo ----------
  /** Amplitudes programables (pasos de 0,1 mA) que quedan entre lo % y hi % del umbral. */
  function ampSteps(thr, lo, hi) {
    var out = [];
    for (var a = Math.ceil(thr * lo / 10 - EPS * 10); a / 10 <= thr * hi / 100 + 1e-7; a++) {
      if (a >= 1 && a / 10 <= SPEC.AMP_MAX) out.push(a / 10);
    }
    return out;
  }

  function pickAmp(thr, pct) {
    var ideal = thr * pct / 100;
    var inBand = ampSteps(thr, DEF.PCT_MIN, DEF.PCT_MAX);
    var amp, bandOk = inBand.length > 0;
    if (pct >= DEF.PCT_MIN && pct <= DEF.PCT_MAX && bandOk) {
      amp = inBand.slice().sort(function (a, b) { return Math.abs(a - ideal) - Math.abs(b - ideal) || a - b; })[0];
    } else {
      amp = Math.round(ideal * 10) / 10;
    }
    return { ideal: ideal, amp: amp, steps: inBand, bandOk: bandOk };
  }

  // ---------- Latencia a la intensidad de trabajo ----------
  /**
   * points: [{pct, lat (ms), sd (ms), n, pw (µs)}] medidas desde el INICIO del pulso.
   * Se descuenta de cada medida su tiempo de inicio del potencial, se interpola en % y se
   * suma el tiempo de inicio con el que se va a estimular.
   */
  function latencyAt(points, pct, pw, chron) {
    var pts = points.filter(function (p) { return isNum(p.lat) && isNum(p.pct); }).map(function (p) {
      var t0 = activation(p.pw || pw, Math.max(1, p.pct / 100), chron);
      return { pct: p.pct, sd: isNum(p.sd) ? p.sd : null, n: isNum(p.n) && p.n > 0 ? p.n : null, cond: p.lat - t0 / 1000 };
    }).sort(function (a, b) { return a.pct - b.pct; });
    if (!pts.length) return null;
    var how = 'exact', c, near;
    near = pts.slice().sort(function (a, b) { return Math.abs(a.pct - pct) - Math.abs(b.pct - pct); })[0];
    var lo = null, hi = null;
    pts.forEach(function (p) { if (p.pct <= pct + EPS) lo = p; });
    for (var i = pts.length - 1; i >= 0; i--) if (pts[i].pct >= pct - EPS) hi = pts[i];
    if (Math.abs(near.pct - pct) <= 1) { c = near.cond; }
    else if (lo && hi && hi.pct > lo.pct) { how = 'interp'; c = lo.cond + (hi.cond - lo.cond) * (pct - lo.pct) / (hi.pct - lo.pct); }
    else { how = 'nearest'; c = near.cond; }
    var t = activation(pw, Math.max(1, pct / 100), chron);
    return { lat: c + t / 1000, cond: c, tInit: t, sd: near.sd, n: near.n, how: how, usedPct: near.pct, spread: pts.length > 1 ? Math.abs(pts[pts.length - 1].cond - pts[0].cond) : null };
  }

  /**
   * Un sitio de estimulación (corteza o cervical).
   * s: {thr, thrPw, pw, pct, contr, selMax, safety, chron, offset (µs), points}
   */
  function site(s) {
    var r = { errors: [], warnings: [] };
    if (!isNum(s.thr) || s.thr <= 0) r.errors.push({ code: 'thr' });
    if (!(isNum(s.pw) && s.pw >= SPEC.PW_MIN && s.pw <= SPEC.PW_MAX && s.pw % SPEC.PW_STEP === 0)) r.errors.push({ code: 'pw' });
    if (!isNum(s.pct) || s.pct <= 0) r.errors.push({ code: 'pct' });
    if (!isNum(s.chron) || s.chron <= 0) r.errors.push({ code: 'chron' });
    if (r.errors.length) return r;
    var thrPw = isNum(s.thrPw) && s.thrPw > 0 ? s.thrPw : s.pw;
    r.thr = thresholdAt(s.thr, thrPw, s.pw, s.chron);
    r.thrConverted = thrPw !== s.pw;
    var conv = r.thr / s.thr;
    var p = pickAmp(r.thr, s.pct);
    r.ideal = p.ideal; r.amp = p.amp; r.steps = p.steps; r.bandOk = p.bandOk;
    r.pctReal = 100 * r.amp / r.thr;
    r.charge = r.amp * s.pw / 1000;
    r.chargeThr = r.thr * s.pw / 1000;
    if (r.thrConverted) r.warnings.push({ code: 'thrConv', from: thrPw, thr: r.thr });
    if (r.amp < SPEC.AMP_MIN_ON - EPS || r.amp > SPEC.AMP_MAX + EPS) r.errors.push({ code: 'ampRange' });
    if (r.charge > DEF.CHARGE_MAX + EPS) r.errors.push({ code: 'charge' });
    if (!p.bandOk) r.warnings.push({ code: 'band' });
    else if (Math.abs(r.pctReal - s.pct) > 1) r.warnings.push({ code: 'quant' });
    if (r.pctReal < DEF.PCT_MIN - 0.05) r.warnings.push({ code: 'below' });
    if (r.pctReal > DEF.PCT_MAX + 0.05) r.warnings.push({ code: 'above' });
    // Límites clínicos, convertidos al mismo ancho de pulso que el umbral
    if (isNum(s.contr) && s.contr > 0) {
      r.contr = s.contr * conv;
      if (r.amp >= r.contr - EPS) r.errors.push({ code: 'contr', lim: r.contr });
      else if (r.amp > 0.9 * r.contr + EPS) r.warnings.push({ code: 'contr90', lim: 0.9 * r.contr });
    } else r.warnings.push({ code: 'noContr' });
    if (isNum(s.selMax) && s.selMax > 0 && r.amp > s.selMax * conv + EPS) r.errors.push({ code: 'sel', lim: s.selMax * conv });
    if (isNum(s.safety) && s.safety > 0 && r.amp >= s.safety * conv - EPS) r.errors.push({ code: 'safety', lim: s.safety * conv });
    r.offset = isNum(s.offset) ? s.offset : 0;
    r.tInit = activation(s.pw, Math.max(1, r.pctReal / 100), s.chron);
    r.subthreshold = r.pctReal < DEF.PCT_MIN - 0.05;
    var lat = latencyAt(s.points || [], r.pctReal, s.pw, s.chron);
    if (lat) {
      r.lat = lat.lat; r.cond = lat.cond; r.sd = lat.sd; r.n = lat.n; r.how = lat.how; r.usedPct = lat.usedPct; r.spread = lat.spread;
      if (lat.how === 'nearest') r.warnings.push({ code: 'latNear', pct: lat.usedPct });
      if (lat.sd == null) r.warnings.push({ code: 'noSd' });
      else if (lat.sd > DEF.JITTER_MAX) r.warnings.push({ code: 'jit' });
    }
    return r;
  }

  // ---------- Soluciones del estimulador ----------
  function hopRange(pwFirst, hops, hop) { return WW.range(pwFirst, hops, hop); }

  /** Retardo posible (µs) más cercano a `target` con `hops` saltos, dentro de [lo, hi] si cabe. */
  function bestDelay(target, pwFirst, hops, hop) {
    var r = hopRange(pwFirst, hops, hop);
    var k = Math.round((target - r.min) / SPEC.PW_STEP), kMax = Math.round((r.max - r.min) / SPEC.PW_STEP);
    k = Math.max(0, Math.min(kMax, k));
    return r.min + k * SPEC.PW_STEP;
  }
  function separators(delay, pwFirst, hops, hop) {
    return WW.split(Math.round(delay - pwFirst - hops * hop), hops - 1, null).pws;
  }

  /** Áreas programables de una solución. first: 'cortex' | 'cerv'. */
  function buildAreas(first, hops, delay, pw, amp, hop) {
    var second = first === 'cortex' ? 'cerv' : 'cortex';
    var sep = separators(delay, pw[first], hops, hop), t = 0, out = [];
    for (var i = 0; i < 4; i++) {
      var a;
      if (i === 0) a = { on: true, role: first, pw: pw[first], amp: amp[first] };
      else if (i < hops) a = { on: true, role: 'sep', pw: sep[i - 1], amp: SPEC.INTERMEDIATE_AMP };
      else if (i === hops) a = { on: true, role: second, pw: pw[second], amp: amp[second] };
      else a = { on: false, role: 'off', pw: null, amp: 0 };
      a.name = SPEC.AREAS[i];
      a.start = a.on ? t : null;
      if (a.on) t += a.pw + hop;
      out.push(a);
    }
    return { areas: out, cycle: t };
  }

  /**
   * Todas las formas de programar un ISI dentro de la ventana de D*.
   * q: {dT (ms), dPref, dMin, dMax (ms, con signo), pw:{cortex,cerv}, amp:{}, hop, freq, wrap}
   */
  function solutions(q) {
    var out = [], period = 1e6 / q.freq;
    var target = (q.dT + q.dPref) * 1000;
    ['cortex', 'cerv'].forEach(function (first) {
      var sign = first === 'cortex' ? 1 : -1;
      [1, 2, 3].forEach(function (h) {
        // Directa: el segundo pulso del mismo ciclo
        var d = bestDelay(sign * target, q.pw[first], h, q.hop);
        push(first, h, d, sign * d, false);
        // Vuelta de ciclo: se empareja el último pulso con el primero del ciclo siguiente
        if (q.wrap) {
          // first = cervical → el par útil es cortical (último) → cervical (siguiente ciclo): ISI = P − d
          var dw = bestDelay(period + sign * target, q.pw[first], h, q.hop);
          push(first, h, dw, -sign * (period - dw), true);
        }
      });
    });
    function push(first, h, d, isi, wrapped) {
      var b = buildAreas(first, h, d, q.pw, q.amp, q.hop);
      var fits = b.cycle <= period + EPS;
      if (wrapped && !fits) return;
      var dStar = isi / 1000 - q.dT;
      out.push({
        first: first, hops: h, delay: d, isi: isi / 1000, dStar: dStar, wrapped: wrapped, fits: fits,
        areas: b.areas, cycle: b.cycle,
        inWindow: dStar >= q.dMin - 1e-6 && dStar <= q.dMax + 1e-6,
        err: Math.abs(dStar - q.dPref)
      });
    }
    out.sort(function (a, b) {
      return (b.inWindow && b.fits) - (a.inWindow && a.fits) || a.wrapped - b.wrapped || a.err - b.err || a.hops - b.hops;
    });
    return out;
  }

  // ---------- Dosis, frecuencia y robustez ----------
  function phi(z) { // función de distribución normal
    var t = 1 / (1 + 0.2316419 * Math.abs(z));
    var d = 0.3989422804 * Math.exp(-z * z / 2);
    var p = d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return z >= 0 ? 1 - p : p;
  }
  /** Peso del par inverso (siguiente ciclo) respecto al par deseado, con la misma ventana en los dos sentidos. */
  function contamination(dStar, freq, t) { return Math.min(1, Math.exp(-(1000 / freq - 2 * Math.abs(dStar)) / t)); }
  function freqCeiling(dStar, t, lim) { return 1000 / (t * Math.log(1 / lim) + 2 * Math.abs(dStar)); }

  function robustness(dStar, sigma, dMin, dMax) {
    if (!isNum(sigma)) return null;
    if (sigma <= 0) return { sign: 1, window: dStar >= dMin && dStar <= dMax ? 1 : 0 };
    return { sign: phi(Math.abs(dStar) / sigma), window: phi((dMax - dStar) / sigma) - phi((dMin - dStar) / sigma) };
  }

  // ---------- Cálculo completo ----------
  /**
   * inp: {cortex, cerv (ver site), source:'mep'|'direct', direct:{dt, sd, n}, via:'dorsal'|'ventral'|'unknown',
   *       syn, root, dPref, dMin, dMax, goal, freq, hop, wrap, tau, contam, minutes}
   */
  function compute(inp) {
    var res = { errors: [], warnings: [] };
    var C = site(inp.cortex), S = site(inp.cerv);
    res.cortex = C; res.cerv = S;
    if (!isNum(inp.freq) || inp.freq <= 0) res.errors.push({ code: 'freq' });
    if (!(isNum(inp.dMin) && isNum(inp.dMax) && isNum(inp.dPref)) || inp.dMin > inp.dMax) res.errors.push({ code: 'window' });
    else if (inp.dPref < inp.dMin - EPS || inp.dPref > inp.dMax + EPS) res.errors.push({ code: 'pref' });
    var hop = isNum(inp.hop) && inp.hop > 0 ? inp.hop : SPEC.HOP_MEASURED;
    var siteBad = function (s) { return s.errors.some(function (e) { return ['thr', 'pw', 'pct', 'chron'].indexOf(e.code) >= 0; }); };
    if (siteBad(C) || siteBad(S)) return Object.assign(res, { ok: false });

    var dT, sigma = null, sem = null;
    if (inp.source === 'direct') {
      if (!inp.direct || !isNum(inp.direct.dt)) { res.errors.push({ code: 'direct' }); return Object.assign(res, { ok: false }); }
      dT = inp.direct.dt; sigma = isNum(inp.direct.sd) ? inp.direct.sd : null;
      if (sigma != null && inp.direct.n > 0) sem = sigma / Math.sqrt(inp.direct.n);
      res.warnings.push({ code: 'direct' });
    } else {
      if (!isNum(C.lat)) res.errors.push({ code: 'latC' });
      if (!isNum(S.lat)) res.errors.push({ code: 'latS' });
      if (!isNum(C.lat) || !isNum(S.lat)) return Object.assign(res, { ok: false });
      dT = (C.lat + C.offset / 1000) - (S.lat + S.offset / 1000);
      if (C.sd != null && S.sd != null) {
        sigma = Math.sqrt(C.sd * C.sd + S.sd * S.sd);
        if (C.n && S.n) sem = Math.sqrt(C.sd * C.sd / C.n + S.sd * S.sd / S.n);
      }
      res.dTraw = dT;
      if (inp.via === 'ventral') { res.viaCorr = -(inp.syn + 2 * inp.root); dT += res.viaCorr; res.warnings.push({ code: 'ventral' }); }
      if (inp.via === 'unknown') res.warnings.push({ code: 'via', ms: inp.syn + 2 * inp.root });
    }
    if (res.errors.length) return Object.assign(res, { ok: false });
    res.dT = dT; res.sigma = sigma; res.sem = sem;
    res.isiTarget = dT + inp.dPref; res.isiMin = dT + inp.dMin; res.isiMax = dT + inp.dMax;

    var q = { dT: dT, dPref: inp.dPref, dMin: inp.dMin, dMax: inp.dMax, hop: hop, freq: inp.freq, wrap: !!inp.wrap,
      pw: { cortex: inp.cortex.pw, cerv: inp.cerv.pw }, amp: { cortex: C.amp, cerv: S.amp } };
    res.hop = hop; res.period = 1e6 / inp.freq;
    res.solutions = solutions(q);
    var good = res.solutions.filter(function (s) { return s.inWindow && s.fits; });
    res.best = good[0] || null;
    res.nearest = res.solutions.filter(function (s) { return s.fits && !s.wrapped; }).sort(function (a, b) { return a.err - b.err; })[0] || null;
    res.ampErrors = C.errors.length + S.errors.length > 0;
    res.wrapHelps = !good.length && !inp.wrap ? wrapFreqs(q) : [];

    if (res.best) {
      var d = res.best.dStar;
      var t = isNum(inp.tau) ? inp.tau : DEF.TAU, lim = isNum(inp.contam) ? inp.contam : DEF.CONTAM;
      res.contam = contamination(d, inp.freq, t);
      res.freqMaxContam = freqCeiling(d, t, lim);
      res.freqMaxSign = d === 0 ? Infinity : 1000 / (2 * Math.abs(d));
      if (inp.freq > res.freqMaxSign) res.warnings.push({ code: 'signInv' });
      else if (res.contam > lim) res.warnings.push({ code: 'contam' });
      if (inp.freq > 70) res.warnings.push({ code: 'freqHigh' });
      if (res.best.wrapped) res.warnings.push({ code: 'wrap' });
      res.robust = robustness(d, sigma, inp.dMin, inp.dMax);
      if (res.robust && inp.goal !== 'conv' && res.robust.sign < 0.95) res.warnings.push({ code: 'robust' });
      if (res.robust && inp.goal === 'conv' && res.robust.window < 0.8) res.warnings.push({ code: 'robustW' });
      if (sem != null && Math.abs(d) < 2 * sem && inp.goal !== 'conv') res.warnings.push({ code: 'sem' });
      if (isNum(inp.minutes)) res.pairs = Math.round(inp.freq * 60 * inp.minutes);
    }
    res.ok = true;
    return res;
  }

  /** Frecuencias (≤ 70 Hz) a las que la vuelta de ciclo permitiría entrar en la ventana. */
  function wrapFreqs(q) {
    return SPEC.FREQUENCIES.filter(function (f) { return f >= 10 && f <= 70; }).filter(function (f) {
      return solutions(Object.assign({}, q, { freq: f, wrap: true })).some(function (s) { return s.wrapped && s.inWindow && s.fits; });
    });
  }

  /**
   * Anchos del pulso que va primero (100–400 µs) con los que sí habría solución directa.
   * Recalcula umbral, amplitud y momento de inicio con cada ancho.
   */
  function suggestPW(inp) {
    var best = null;
    ['cortex', 'cerv'].forEach(function (k) {
      for (var pw = 100; pw <= 400; pw += 10) {
        if (pw === inp[k].pw) continue;
        var alt = Object.assign({}, inp, { wrap: false }), thrPw = isNum(inp[k].thrPw) ? inp[k].thrPw : inp[k].pw;
        alt[k] = Object.assign({}, inp[k], { pw: pw, thrPw: thrPw, points: (inp[k].points || []).map(function (p) { return Object.assign({}, p, { pw: p.pw || inp[k].pw }); }) });
        var r = compute(alt);
        if (r.ok && r.best && r.best.first === k && !r.ampErrors) {
          var dist = Math.abs(pw - inp[k].pw);
          if (!best || dist < best.dist) best = { site: k, pw: pw, dist: dist, amp: r[k].amp, dStar: r.best.dStar, isi: r.best.isi };
        }
      }
    });
    return best;
  }

  var api = { DEF: DEF, SPEC: SPEC, thresholdAt: thresholdAt, activation: activation, ampSteps: ampSteps, latencyAt: latencyAt,
    site: site, solutions: solutions, contamination: contamination, freqCeiling: freqCeiling, compute: compute, suggestPW: suggestPW, phi: phi, round: round };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PASCalc = api;
})(this);
