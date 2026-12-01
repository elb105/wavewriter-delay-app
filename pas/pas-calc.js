/*
 * Modelo de la calculadora PAS. Parte de los resultados del análisis (ΔT, jitter y A_trabajo)
 * y devuelve la programación de las áreas. No recalcula umbrales ni latencias.
 *
 *   ISI = inicio del pulso de destino − inicio del pulso de origen (ISI > 0: primero el origen)
 *   D*  = ISI − ΔT   (D* > 0: la descarga del origen llega antes)   →   ISI = ΔT + D*
 *
 * Origen y destino: corteza y cervical (CS), dos contactos corticales (CC) o dos cervicales (SS).
 * Tiempos en ms, anchos en µs, amplitudes en mA. Retardo entre áreas: el de ../calc.js.
 */
(function (root) {
  'use strict';
  var WW = root.WWCalc, SPEC = WW.SPEC;
  var CHARGE_MAX = 12.7, TAU = 20, CONTAM = 0.05, EPS = 1e-9; // µC por pulso; ms; fracción
  var FIELDS = ['A_umbral_MEG', 'A_umbral_contraccion', 'A_sel_max', 'A_seguridad', 'A_complementaria', 'A_trabajo', 'latencia_ms', 'jitter_ms', 'n', 'ancho_us'];
  function ok(x) { return typeof x === 'number' && isFinite(x); }
  function num(v) { v = String(v == null ? '' : v).trim().replace(',', '.'); return v === '' ? NaN : Number(v); }
  function phi(z) {
    var t = 1 / (1 + 0.2316419 * Math.abs(z)), p = 0.3989422804 * Math.exp(-z * z / 2) * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return z >= 0 ? 1 - p : p;
  }

  // ---------- Amplitud ----------
  /** c: datos del contacto. Redondea A_trabajo a 0,1 mA y comprueba los límites. */
  function amplitude(c, pw) {
    var r = { errors: [], warnings: [], amp: null, pct: null };
    if (!(ok(pw) && pw >= SPEC.PW_MIN && pw <= SPEC.PW_MAX && Math.abs(pw / 10 - Math.round(pw / 10)) < EPS)) r.errors.push({ code: 'pw' });
    if (!c || !(c.A_trabajo > 0)) { r.errors.push({ code: 'noAmp' }); return r; }
    r.amp = Math.round(c.A_trabajo * 10) / 10;
    if (Math.abs(r.amp - c.A_trabajo) > 1e-6) r.warnings.push({ code: 'round', from: c.A_trabajo });
    if (r.amp < SPEC.AMP_MIN_ON - EPS || r.amp > SPEC.AMP_MAX + EPS) r.errors.push({ code: 'range' });
    if (r.amp * pw / 1000 > CHARGE_MAX + EPS) r.errors.push({ code: 'charge' });
    if (c.A_umbral_MEG > 0) {
      r.pct = 100 * r.amp / c.A_umbral_MEG;
      if (r.pct < 99.95 || r.pct > 110.05) r.warnings.push({ code: 'pct', pct: r.pct });
    }
    if (c.A_umbral_contraccion > 0) { if (r.amp >= c.A_umbral_contraccion - EPS) r.errors.push({ code: 'contr', lim: c.A_umbral_contraccion }); }
    else r.warnings.push({ code: 'noContr' });
    if (c.A_sel_max > 0 && r.amp > c.A_sel_max + EPS) r.errors.push({ code: 'sel', lim: c.A_sel_max });
    if (c.A_seguridad > 0 && r.amp >= c.A_seguridad - EPS) r.errors.push({ code: 'safety', lim: c.A_seguridad });
    return r;
  }

  // ---------- Estimulador ----------
  function solutions(q) { // q: {dT, dPref, dMin, dMax, hop, pw:{src,dst}, amp:{src,dst}, freq}
    var out = [], target = (q.dT + q.dPref) * 1000, period = 1e6 / q.freq;
    ['src', 'dst'].forEach(function (first) {
      var sign = first === 'src' ? 1 : -1, second = first === 'src' ? 'dst' : 'src';
      [1, 2, 3].forEach(function (h) {
        var g = WW.range(q.pw[first], h, q.hop);
        var d = g.min + Math.max(0, Math.min(Math.round((g.max - g.min) / 10), Math.round((sign * target - g.min) / 10))) * 10;
        var sep = WW.split(Math.round(d - q.pw[first] - h * q.hop), h - 1, null).pws, t = 0;
        var areas = SPEC.AREAS.map(function (name, i) {
          var a = i === 0 ? { role: first, pw: q.pw[first], amp: q.amp[first] } : i < h ? { role: 'sep', pw: sep[i - 1], amp: SPEC.INTERMEDIATE_AMP }
            : i === h ? { role: second, pw: q.pw[second], amp: q.amp[second] } : { role: 'off', pw: null, amp: 0 };
          a.name = name; a.on = a.role !== 'off'; a.start = a.on ? t : null; if (a.on) t += a.pw + q.hop;
          return a;
        });
        var dStar = sign * d / 1000 - q.dT;
        out.push({ first: first, hops: h, delay: d, isi: sign * d / 1000, dStar: dStar, areas: areas, cycle: t, fits: t <= period + EPS,
          inWindow: dStar >= q.dMin - 1e-6 && dStar <= q.dMax + 1e-6, err: Math.abs(dStar - q.dPref) });
      });
    });
    return out.sort(function (a, b) { return a.err - b.err || a.hops - b.hops; });
  }

  /** inp: {dT, jitter, dTfromLat, src, dst (contactos), pw:{src,dst}, dPref, dMin, dMax, goal, freq, hop} */
  function compute(inp) {
    var r = { errors: [], warnings: [], ok: false };
    if (!ok(inp.dT)) r.errors.push({ code: 'dT' });
    if (!(ok(inp.dPref) && ok(inp.dMin) && ok(inp.dMax) && inp.dMin <= inp.dPref && inp.dPref <= inp.dMax)) r.errors.push({ code: 'window' });
    if (!(inp.freq > 0)) r.errors.push({ code: 'freq' });
    r.src = amplitude(inp.src, inp.pw.src); r.dst = amplitude(inp.dst, inp.pw.dst);
    if (r.src.errors.concat(r.dst.errors).some(function (e) { return e.code === 'pw'; })) r.badPw = true;
    if (r.errors.length || r.badPw) return r;
    r.ok = true;
    r.dT = inp.dT; r.jitter = inp.jitter; r.isiTarget = inp.dT + inp.dPref;
    var hop = inp.hop > 0 ? inp.hop : SPEC.HOP_MEASURED; r.hop = hop;
    var q = { dT: inp.dT, dPref: inp.dPref, dMin: inp.dMin, dMax: inp.dMax, hop: hop, freq: inp.freq, pw: inp.pw, amp: { src: r.src.amp, dst: r.dst.amp } };
    r.solutions = solutions(q);
    r.best = r.solutions.filter(function (s) { return s.inWindow && s.fits; })[0] || null;
    r.nearest = r.solutions.filter(function (s) { return s.fits; })[0] || null;
    r.blocked = r.src.errors.length + r.dst.errors.length > 0;
    if (ok(inp.dTfromLat) && Math.abs(inp.dTfromLat - inp.dT) > 0.2) r.warnings.push({ code: 'mismatch', lat: inp.dTfromLat });
    if (!r.best) return r;
    var d = r.best.dStar;
    r.contam = Math.min(1, Math.exp(-(1000 / inp.freq - 2 * Math.abs(d)) / TAU));
    r.freqMax = 1000 / (TAU * Math.log(1 / CONTAM) + 2 * Math.abs(d));
    if (r.contam > CONTAM) r.warnings.push({ code: 'contam' });
    if (inp.freq > 70) r.warnings.push({ code: 'freqHigh' });
    if (!(inp.jitter >= 0)) r.warnings.push({ code: 'noJitter' });
    else {
      r.pOk = inp.jitter === 0 ? 1 : inp.goal === 'conv' ? phi((inp.dMax - d) / inp.jitter) - phi((inp.dMin - d) / inp.jitter) : phi(Math.abs(d) / inp.jitter);
      if (r.pOk < (inp.goal === 'conv' ? 0.8 : 0.95)) r.warnings.push({ code: 'jitter' });
    }
    return r;
  }

  // ---------- Archivo de resultados ----------
  /**
   * Texto CSV (separador ; tabulador o coma). Admite, en cualquier orden:
   *  - tabla de contactos: cabecera «musculo;sitio;contacto;A_umbral_MEG;…»
   *  - matrices: una fila «CS:FDI» | «CS:FDI:jitter» | «CC» | «CC:jitter» | «SS» | «SS:jitter» seguida
   *    de los nombres de columna (S1…S16 o C1…C16) y una fila por contacto (C1… o S1…).
   *  Las filas son el contacto estimulado (origen) y las columnas el destino.
   */
  function parse(text) {
    var out = { contacts: {}, matrices: {}, nContacts: 0, nCells: 0, problems: [] }, mode = null, head, cols;
    var kinds = { CS: ['C', 'S'], CC: ['C', 'C'], SS: ['S', 'S'] };
    text.replace(/^﻿/, '').split(/\r?\n/).forEach(function (line, ln) {
      if (!line.replace(/[;,\t\s"]/g, '')) return;
      var sep = line.indexOf(';') >= 0 ? ';' : line.indexOf('\t') >= 0 ? '\t' : ',';
      var c = line.split(sep).map(function (x) { return x.trim().replace(/^"|"$/g, ''); });
      var bad = function (why) { out.problems.push({ line: ln + 1, why: why }); };
      var m = /^(CS|CC|SS)(?::([^:]+?))?(?::(jitter))?$/i.exec(c[0]);
      if (m) {
        var kind = m[1].toUpperCase(), mus = m[2] || '', jit = !!m[3];
        if (/^jitter$/i.test(mus)) { mus = ''; jit = true; }
        if (kind === 'CS' && !mus) { mode = null; bad('muscle'); return; }
        if (kind !== 'CS') mus = '';
        var key = kind + (mus ? ':' + mus.toUpperCase() : '');
        mode = { type: 'm', kind: kind, key: key, field: jit ? 'jitter' : 'value' };
        cols = c.slice(1).map(function (x) { return label(x, kinds[kind][1]); });
        if (cols.some(function (x) { return x == null; })) { bad('cols'); mode = null; }
        out.matrices[key] = out.matrices[key] || { value: {}, jitter: {} };
        return;
      }
      if (/^m[uú]sculo$|^muscle$/i.test(c[0])) {
        head = c.map(function (x) { return x.replace(/ó/g, 'o'); }); mode = { type: 'c' };
        ['sitio', 'contacto', 'A_trabajo'].forEach(function (f) { if (head.indexOf(f) < 0) bad('missing:' + f); });
        head.forEach(function (h, i) { if (i > 0 && h && ['sitio', 'contacto'].concat(FIELDS).indexOf(h) < 0) bad('unknown:' + h); });
        return;
      }
      if (!mode) { bad('order'); return; }
      if (mode.type === 'm') {
        var row = label(c[0], kinds[mode.kind][0]);
        if (row == null) { bad('row'); return; }
        cols.forEach(function (col, i) {
          var raw = c[i + 1]; if (raw == null || raw === '' || /^nan$/i.test(raw)) return;
          var v = num(raw); if (!ok(v) || (mode.field === 'jitter' && v < 0)) { bad('value'); return; }
          out.matrices[mode.key][mode.field][row + '-' + col] = v; out.nCells++;
        });
        return;
      }
      var g = {}; head.forEach(function (h, i) { g[h] = c[i]; });
      var site = String(g.sitio || '').toUpperCase(), id = label(g.contacto, site);
      if (!/^[CS]$/.test(site) || id == null || !c[0]) { bad('contact'); return; }
      var rec = {};
      FIELDS.forEach(function (f) { if (g[f] == null || g[f] === '' || /^nan$/i.test(g[f])) return; var v = num(g[f]); if (ok(v) && v >= 0) rec[f] = v; else bad('value'); });
      var M = c[0].toUpperCase(); out.contacts[M] = out.contacts[M] || {};
      if (out.contacts[M][id]) bad('dup');
      out.contacts[M][id] = rec; out.nContacts++;
    });
    return out;
  }
  function label(x, site) { var m = /^([CS]?)(\d{1,2})$/i.exec(String(x == null ? '' : x).trim()); if (!m || (m[1] && m[1].toUpperCase() !== site)) return null; var n = Number(m[2]); return n >= 1 && n <= 16 ? site + n : null; }

  /** ΔT y jitter de una pareja: la matriz importada manda; si no está, se calcula con las latencias. */
  function pair(data, kind, muscle, src, dst) {
    var mx = data.matrices[kind === 'CS' ? 'CS:' + muscle : kind], k = src + '-' + dst, cs = data.contacts[muscle] || {}, a = cs[src], b = cs[dst];
    var r = { dT: NaN, jitter: NaN, dTfromLat: NaN, src: a, dst: b };
    if (kind === 'CS' && a && b && ok(a.latencia_ms) && ok(b.latencia_ms)) {
      r.dTfromLat = a.latencia_ms - b.latencia_ms; r.dT = r.dTfromLat;
      if (ok(a.jitter_ms) && ok(b.jitter_ms)) r.jitter = Math.sqrt(a.jitter_ms * a.jitter_ms + b.jitter_ms * b.jitter_ms);
    }
    if (mx && ok(mx.value[k])) r.dT = mx.value[k];
    if (mx && ok(mx.jitter[k])) r.jitter = mx.jitter[k];
    return r;
  }

  root.PASCalc = { SPEC: SPEC, FIELDS: FIELDS, num: num, amplitude: amplitude, solutions: solutions, compute: compute, parse: parse, pair: pair, phi: phi, CONTAM: CONTAM };
})(this);
