/*
 * Tutorial de la calculadora PAS. Se abre solo la primera vez y con el botón «?».
 * Si no hay datos cargados, muestra un ejemplo durante el tutorial y al
 * cerrarlo deja los datos como estaban (PASDemo, en pas-app.js; no se guarda nada).
 */
(function () {
  'use strict';
  var es = function () { return document.documentElement.lang !== 'en'; };
  var UI = { skip: ['Saltar tutorial', 'Skip tutorial'], prev: ['Anterior', 'Back'], next: ['Siguiente', 'Next'], start: ['Empezar', 'Start'], finish: ['Terminar', 'Finish'] };
  function ui(k) { return UI[k][es() ? 0 : 1]; }
  var SEEN_KEY = 'ww-pas-tour-seen-v2';

  // Cada paso: elemento a resaltar (null = centrado), textos en español e inglés
  var STEPS = [
    { sel: null, es: ['Calculadora PAS', 'Convierte los resultados del análisis en lo que hay que <b>programar en el estimulador</b>. Son tres pasos. Si no hay datos cargados, verá un <b>ejemplo inventado</b> que desaparece al terminar.'],
      en: ['PAS calculator', 'It turns the analysis results into what has to be <b>programmed in the stimulator</b>. Three steps. If no data are loaded, you will see a <b>made-up example</b> that disappears at the end.'] },
    { sel: '#loadBox', es: ['1. Cargar', 'Cargue los archivos del análisis: la tabla de contactos (umbrales, A_trabajo, latencia y jitter) y las matrices. «Descargar plantilla» da el formato.'],
      en: ['1. Load', 'Load the analysis files: the contact table (thresholds, A_trabajo, latency and jitter) and the matrices. “Download template” gives the format.'] },
    { sel: '#goals', es: ['2. Objetivo', 'Potenciar, converger o deprimir. El desfase D* de cada uno es provisional y se cambia en Ajustes.'],
      en: ['2. Goal', 'Potentiate, converge or depress. The D* offset of each one is provisional and can be changed in Settings.'] },
    { sel: '#matrix', es: ['2. Pareja', 'Cada celda es una pareja de contactos, con el ISI que se programaría. Elija una <b>verde</b>. Ámbar: lea los avisos. Roja: no se puede o no se debe.'],
      en: ['2. Pair', 'Each cell is a contact pair, with the ISI that would be programmed. Choose a <b>green</b> one. Amber: read the warnings. Red: it cannot or should not be used.'] },
    { sel: '#areas', alt: '#verdict', es: ['3. Programar', 'Copie estas áreas en el programador: ancho, amplitud y contactos. Los separadores solo añaden retardo. Compruébelo con <b>osciloscopio</b> antes de aplicarlo.'],
      en: ['3. Program', 'Copy these areas into the programmer: width, amplitude and contacts. Separators only add delay. Check with an <b>oscilloscope</b> before use.'] },
    { sel: '#saveBox', es: ['Guardar', 'Guárdelo en el registro o copie el resumen. Con <b>?</b> vuelve a ver este tutorial.'],
      en: ['Save', 'Save it to the log or copy the summary. The <b>?</b> button shows this tutorial again.'] }
  ];

  var overlay, spot, card, idx = 0, open = false, lastFocus = null, opened = null;
  function closeDetails() { if (opened) { opened.open = false; opened = null; } }

  function seen() { try { return localStorage.getItem(SEEN_KEY) === '1'; } catch (e) { return false; } }
  function markSeen() { try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) { /* sin almacenamiento */ } }

  function build() {
    overlay = document.createElement('div');
    overlay.className = 'tour-overlay';
    spot = document.createElement('div');
    spot.className = 'tour-spot';
    card = document.createElement('div');
    card.className = 'tour-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-labelledby', 'tour-title');
    card.innerHTML =
      '<div class="tour-step" id="tour-count"></div>' +
      '<h3 id="tour-title"></h3><p id="tour-text"></p>' +
      '<div class="tour-btns">' +
      '<button type="button" class="btn ghost small tour-skip"></button>' +
      '<span class="tour-nav"><button type="button" class="btn ghost small tour-prev"></button>' +
      '<button type="button" class="btn small tour-next"></button></span></div>';
    overlay.appendChild(spot);
    document.body.appendChild(overlay);
    document.body.appendChild(card);
    card.querySelector('.tour-skip').addEventListener('click', close);
    card.querySelector('.tour-prev').addEventListener('click', function () { go(idx - 1); });
    card.querySelector('.tour-next').addEventListener('click', function () { idx === STEPS.length - 1 ? close() : go(idx + 1); });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) { /* clic fuera: no cierra, evita saltos accidentales */ } });
    document.addEventListener('keydown', function (e) {
      if (!open) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); card.querySelector('.tour-next').click(); }
      else if (e.key === 'ArrowLeft' && idx > 0) { e.preventDefault(); go(idx - 1); }
      else if (e.key === 'Tab') {            // foco atrapado en la tarjeta
        var f = card.querySelectorAll('button:not([hidden])');
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, { passive: true });
  }

  function target(step) {
    if (!step.sel) return null;
    var el = document.querySelector(step.sel);
    if ((!el || el.hidden || !el.offsetParent) && step.alt) el = document.querySelector(step.alt);
    if (!el || !el.offsetParent) return null;
    if (step.box) el = el.closest(step.box) || el;
    return el;
  }

  function place() {
    if (!open) return;
    var el = target(STEPS[idx]);
    var vw = window.innerWidth, vh = window.innerHeight, pad = 8;
    if (!el) {
      spot.style.display = 'none';
      overlay.classList.add('solid');
      card.classList.add('center');
      card.style.top = card.style.left = '';
      return;
    }
    overlay.classList.remove('solid');
    card.classList.remove('center');
    var r = el.getBoundingClientRect();
    spot.style.display = 'block';
    spot.style.top = (r.top - pad) + 'px';
    spot.style.left = (r.left - pad) + 'px';
    spot.style.width = (r.width + pad * 2) + 'px';
    spot.style.height = (r.height + pad * 2) + 'px';
    var sheet = function () { card.classList.add('sheet'); card.style.top = card.style.left = ''; };
    if (vw < 640) { sheet(); return; }
    card.classList.remove('sheet');
    var cw = card.offsetWidth, ch = card.offsetHeight, gap = 14;
    var top = r.bottom + pad + gap;
    if (top + ch > vh - 12) top = r.top - pad - gap - ch;          // encima si no cabe debajo
    if (top < 12) { sheet(); return; }                              // ni encima ni debajo: abajo fija
    var left = Math.min(vw - cw - 12, Math.max(12, r.left));
    card.style.top = top + 'px';
    card.style.left = left + 'px';
  }

  function go(i) {
    idx = Math.max(0, Math.min(STEPS.length - 1, i));
    var s = STEPS[idx];
    closeDetails();
    if (s.open) { var o = document.querySelector(s.sel), d = o && o.closest('details'); if (d && !d.open) { d.open = true; opened = d; } }
    var tx = es() ? s.es : s.en;
    card.querySelector('#tour-count').textContent = es() ? 'Paso ' + (idx + 1) + ' de ' + STEPS.length : 'Step ' + (idx + 1) + ' of ' + STEPS.length;
    card.querySelector('#tour-title').textContent = tx[0];
    card.querySelector('#tour-text').innerHTML = tx[1];
    card.querySelector('.tour-skip').textContent = ui('skip');
    card.querySelector('.tour-skip').hidden = idx === STEPS.length - 1;
    var prev = card.querySelector('.tour-prev');
    prev.textContent = ui('prev'); prev.hidden = idx === 0;
    card.querySelector('.tour-next').textContent = idx === 0 ? ui('start') : idx === STEPS.length - 1 ? ui('finish') : ui('next');
    var el = target(s);
    if (el) {
      // el elemento arriba (con margen) para dejar sitio a la tarjeta debajo
      var y = el.getBoundingClientRect().top + window.scrollY - 24;
      window.scrollTo({ top: Math.max(0, y), behavior: 'auto' });
    }
    place();
    requestAnimationFrame(place);
    card.querySelector('.tour-next').focus({ preventScroll: true });
  }

  function start() {
    if (!overlay) build();
    if (open) return;
    lastFocus = document.activeElement;
    if (window.PASDemo) window.PASDemo.on();
    open = true;
    document.body.classList.add('touring');
    overlay.hidden = false; card.hidden = false;
    go(0);
  }

  function close() {
    markSeen();
    if (!open || !overlay) { open = false; return; }
    open = false;
    overlay.hidden = true; card.hidden = true;
    document.body.classList.remove('touring');
    closeDetails();
    if (window.PASDemo) window.PASDemo.off();
    window.scrollTo({ top: 0, behavior: 'auto' });
    var back = document.getElementById('helpBtn') || lastFocus;
    if (back && back.focus) back.focus({ preventScroll: true });
  }

  // Si cambia el idioma con el tutorial abierto, se retraduce el paso actual
  document.addEventListener('click', function (e) {
    if (open && e.target.closest && e.target.closest('[data-lang]')) setTimeout(function () { go(idx); }, 0);
  });

  window.PASTour = { start: start, close: close };
  var help = document.getElementById('helpBtn');
  if (help) help.addEventListener('click', start);
  if (!seen()) setTimeout(start, 350);
})();
