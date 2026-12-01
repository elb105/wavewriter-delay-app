/*
 * Tutorial de la calculadora PAS. Se abre solo la primera vez y con el botón «?».
 * Si no hay ninguna pareja calculada, muestra un ejemplo durante el tutorial y al
 * cerrarlo deja los datos como estaban (PASDemo, en pas-app.js; no se guarda nada).
 */
(function () {
  'use strict';
  var es = function () { return document.documentElement.lang !== 'en'; };
  var UI = { skip: ['Saltar tutorial', 'Skip tutorial'], prev: ['Anterior', 'Back'], next: ['Siguiente', 'Next'], start: ['Empezar', 'Start'], finish: ['Terminar', 'Finish'] };
  function ui(k) { return UI[k][es() ? 0 : 1]; }
  var SEEN_KEY = 'ww-pas-tour-seen-v1';

  // Cada paso: elemento a resaltar (null = centrado), textos en español e inglés
  var STEPS = [
    { sel: null,
      es: ['Le damos la bienvenida', 'Esta calculadora dice cómo programar un <b>par de estímulos</b>, uno en la corteza y otro en la médula cervical, para que lleguen a la motoneurona con el desfase que se busca.<br><br>Dura un par de minutos. Puede saltarlo y volver a verlo con el botón <b>?</b>. Si no hay datos, verá un <b>ejemplo inventado</b> que desaparece al terminar.'],
      en: ['Welcome', 'This calculator tells you how to program a <b>pair of stimuli</b>, one in the cortex and one in the cervical cord, so that they reach the motoneuron with the offset you want.<br><br>It takes a couple of minutes. You can skip it and see it again with the <b>?</b> button. If there are no data, you will see a <b>made-up example</b> that disappears at the end.'] },
    { sel: '#muscle', box: 'label',
      es: ['1. Músculo', 'Elija el músculo en el que se midieron las latencias. Cada músculo guarda sus propios umbrales y latencias. Las de corteza y cervical tienen que ser <b>del mismo músculo</b>.'],
      en: ['1. Muscle', 'Choose the muscle where latencies were measured. Each muscle keeps its own thresholds and latencies. Those from cortex and cervical cord must belong to the <b>same muscle</b>.'] },
    { sel: '#goal', box: 'label',
      es: ['2. Objetivo', '<b>Potenciar</b>: la descarga cortical llega antes. <b>Converger</b>: llegan a la vez. <b>Deprimir</b>: la cortical llega después. Al cambiarlo se ponen valores iniciales de D*.'],
      en: ['2. Goal', '<b>Potentiate</b>: the cortical volley arrives first. <b>Converge</b>: they arrive together. <b>Depress</b>: the cortical one arrives later. Changing it sets initial D* values.'] },
    { sel: '#dPref', box: '.grid',
      es: ['3. D*', 'D* es cuántos ms llega antes la descarga cortical que la cervical. Ponga el valor <b>buscado</b> y el margen que se <b>acepta</b>. Los valores iniciales son provisionales.'],
      en: ['3. D*', 'D* is how many ms the cortical volley arrives before the cervical one. Enter the value <b>sought</b> and the range <b>accepted</b>. The initial values are provisional.'] },
    { sel: '#freq', box: 'label',
      es: ['4. Frecuencia', 'Si es alta, el pulso cervical queda cerca del cortical <b>siguiente</b>, en orden contrario (par inverso). La app calcula cuánto pesa y la frecuencia máxima. Al lado, la duración da el número de pares.'],
      en: ['4. Frequency', 'If it is high, the cervical pulse gets close to the <b>next</b> cortical one, in reverse order (reverse pair). The app computes its weight and the maximum frequency. The duration next to it gives the number of pairs.'] },
    { sel: '#sites input[data-s="cortex"][data-f="thr"]', box: '.grid',
      es: ['5. Contactos, umbrales y ancho', 'En <b>Corteza</b> y en <b>Cervical</b>: contactos, umbral del MEP, umbral de contracción visible y ancho de pulso. El umbral de contracción es importante: si la amplitud lo alcanza, la app <b>no deja programar</b>.'],
      en: ['5. Contacts, thresholds and width', 'For <b>Cortex</b> and <b>Cervical</b>: contacts, MEP threshold, visible contraction threshold and pulse width. The contraction threshold matters: if the amplitude reaches it, the app <b>blocks programming</b>.'] },
    { sel: '#sites .pcts',
      es: ['6. Porcentaje del umbral', 'Elija 100, 103, 105, 110 % u otro valor. El porcentaje es sobre el umbral del <b>MEP</b>.'],
      en: ['6. Percentage of threshold', 'Choose 100, 103, 105, 110 % or another value. The percentage refers to the <b>MEP</b> threshold.'] },
    { sel: '#out-cortex', alt: '#sites .pcts',
      es: ['7. Amplitud real', 'La amplitud que hay que poner, en pasos de 0,1 mA, y el <b>% real</b> que resulta. También la carga, el momento del pulso en que se dispara el potencial y la latencia que se usará.'],
      en: ['7. Real amplitude', 'The amplitude to set, in 0.1 mA steps, and the resulting <b>real %</b>. Also the charge, the moment within the pulse when the potential fires, and the latency that will be used.'] },
    { sel: '#sites .pts',
      es: ['8. Latencias', 'Latencia media, desviación típica (DE) y número de barridos, desde el <b>inicio</b> del pulso. Basta una fila medida a la amplitud de trabajo. Si se midió con otra amplitud o ancho, indíquelo en su columna; con varias filas se interpola.'],
      en: ['8. Latencies', 'Mean latency, standard deviation (SD) and number of sweeps, from pulse <b>onset</b>. One row measured at the working amplitude is enough. If it was measured at another amplitude or width, enter it in its column; several rows are interpolated.'] },
    { sel: '#via', box: 'details', open: true, alt: '#source',
      es: ['9. Conducción central (ΔT)', 'ΔT es la latencia cortical menos la cervical. Indique si el pulso cervical activa la raíz <b>dorsal</b> o la <b>ventral</b>: cambia el resultado y puede cambiar su signo. También se puede escribir ΔT directamente.'],
      en: ['9. Central conduction (ΔT)', 'ΔT is the cortical latency minus the cervical one. State whether the cervical pulse activates the <b>dorsal</b> or <b>ventral</b> root: it changes the result and may change its sign. ΔT can also be typed in directly.'] },
    { sel: '#hop', box: 'details', open: true,
      es: ['10. Ajustes avanzados', 'Tiempo fijo entre áreas, modelo de plasticidad y numeración de los contactos. Compruebe que la <b>numeración</b> coincide con la conexión real. Emparejar con el ciclo siguiente no está medido en banco.'],
      en: ['10. Advanced settings', 'Fixed time between areas, plasticity model and contact numbering. Check that the <b>numbering</b> matches the real connection. Pairing with the next cycle has not been bench-tested.'] },
    { sel: '#verdict',
      es: ['11. Resultado', '<b>Verde</b>: programable. <b>Ámbar</b>: programable, con avisos que hay que leer. <b>Rojo</b>: no se puede o no se debe programar; explica por qué y, si las hay, propone alternativas.'],
      en: ['11. Result', '<b>Green</b>: programmable. <b>Amber</b>: programmable, with warnings to read. <b>Red</b>: it cannot or should not be programmed; it explains why and offers alternatives if any.'] },
    { sel: '#tiles', alt: '#verdict',
      es: ['12. Números y esquema', 'El <b>ISI</b> es el tiempo del pulso cortical al cervical: positivo, primero la corteza; negativo, primero la cervical. Se ve el buscado, el que da el equipo y el D* conseguido. Debajo hay un esquema temporal.'],
      en: ['12. Numbers and diagram', 'The <b>ISI</b> is the time from the cortical to the cervical pulse: positive, cortex first; negative, cervical first. You see the one sought, the one the device gives and the D* achieved. A time diagram is below.'] },
    { sel: '#areas', alt: '#verdict',
      es: ['13. Programación', 'Esto es lo que se copia al programador: áreas, anchos, amplitudes y contactos. Los <b>separadores</b> van a 0,1 mA y solo añaden retardo: elija un contacto libre. Compruébelo siempre con osciloscopio.'],
      en: ['13. Programming', 'This is what goes into the programmer: areas, widths, amplitudes and contacts. <b>Separators</b> use 0.1 mA and only add delay: choose a free contact. Always check with an oscilloscope.'] },
    { sel: '#saveBtn', box: '.actions',
      es: ['14. Guardar', 'Guarde la pareja en el registro (en este dispositivo) o copie un resumen. No escriba <b>datos que identifiquen</b> al paciente. En «Registro» puede exportar a CSV o hacer una copia de seguridad.'],
      en: ['14. Save', 'Save the pair to the log (on this device) or copy a summary. Do not enter <b>identifying patient data</b>. In “Log” you can export to CSV or make a backup.'] },
    { sel: '#matrix',
      es: ['15. Matriz 16 × 16', 'Compara todas las parejas de contactos del músculo. Los datos se escriben o se importan en «Datos de los contactos», debajo. Pulse una celda para <b>cargar esa pareja</b> arriba.'],
      en: ['15. 16 × 16 matrix', 'Compares every contact pair for the muscle. Data are typed or imported in “Contact data”, below. Click a cell to <b>load that pair</b> above.'] },
    { sel: '.top-actions',
      es: ['16. Idioma y ayuda', '<b>ES / EN</b> cambia el idioma, <b>?</b> repite este tutorial y el enlace abre la app de retardos. El método y las fuentes están al final de la página.'],
      en: ['16. Language and help', '<b>ES / EN</b> changes the language, <b>?</b> repeats this tutorial and the link opens the delay app. The method and sources are at the end of the page.'] },
    { sel: null,
      es: ['Listo', 'Recuerde: mismo músculo, latencias a la amplitud de trabajo, leer los avisos y comprobar con osciloscopio. La app <b>no autoriza</b> ninguna estimulación.'],
      en: ['All set', 'Remember: same muscle, latencies at the working amplitude, read the warnings and check with an oscilloscope. The app does <b>not authorise</b> any stimulation.'] }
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
