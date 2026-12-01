/* Texto «Cómo se calcula» en español e inglés. */
window.PASAbout = {
es: `
<h3>Cuenta</h3><p class="formula">ΔT = L_C→M − L_S→M &nbsp;·&nbsp; jitter = √(J_C² + J_S²)<br>ISI = ΔT + D*</p>
<p>ISI positivo: primero el contacto de la fila (corteza). Negativo: primero el de la columna. D* positivo: la descarga cortical llega antes a la motoneurona. En las matrices corteza–corteza y cervical–cervical, ΔT es la latencia del contacto de la fila al de la columna.</p>
<h3>Qué da por hecho</h3><ul><li>Las latencias están medidas <b>desde el inicio del pulso</b>, con pulso único, a <b>A_trabajo</b> y con el <b>mismo ancho, forma y polaridad</b> que se va a programar. Así ya incluyen el momento en que el pulso dispara el potencial y no hay que corregir nada.</li><li>La respuesta cervical viene de la raíz <b>dorsal</b>. Si fuera ventral, ΔT sería menor (del orden de 2 ms, estimación).</li><li>El ánodo es el contacto siguiente al cátodo (1-2, 2-3…; en el 16, el 15).</li></ul>
<h3>Comprobaciones</h3><ul><li>Bloquea si A_trabajo alcanza A_umbral_contracción o A_seguridad, supera A_sel_max o 12,7 µC por pulso.</li><li>Avisa si la amplitud, ya en pasos de 0,1 mA, queda fuera del 100–110 % de A_umbral_MEG, y si la matriz ΔT no coincide con las latencias.</li><li>A_complementaria no interviene en el cálculo.</li></ul>
<h3>Qué D*</h3><p>Es provisional. El «1–2 ms antes» viene de corteza + nervio periférico; con médula cervical posterior, lo publicado es que el efecto es máximo si llegan a la vez. Fuentes: <a href="https://doi.org/10.1113/JP286183">McIntosh 2024</a>, <a href="https://doi.org/10.1113/JP274663">Mishra 2017</a>, <a href="https://doi.org/10.1523/JNEUROSCI.2217-09.2009">Taylor, Martin 2009</a>, <a href="https://doi.org/10.1152/jn.00129.2025">Gaikwad 2025</a>.</p>
<h3>Estimulador</h3><p>Inicio del área siguiente = inicio de la anterior + ancho + 3010 µs (medido a 20 Hz). Separadores a 0,1 mA. Par inverso: exp(−(T − 2|D*|)/20 ms), con un límite del 5 %; es un modelo.</p>
<h3>Formato del archivo</h3><p>CSV, en uno o varios archivos. Las columnas que no se tengan se dejan vacías. Si no hay matriz CS, la app la calcula con las latencias. También: <code>CC</code>, <code>CC:jitter</code>, <code>SS</code>, <code>SS:jitter</code>.</p><pre class="formula">musculo;sitio;contacto;A_umbral_MEG;A_umbral_contraccion;A_sel_max;A_seguridad;A_complementaria;A_trabajo;latencia_ms;jitter_ms;n;ancho_us
FDI;C;1;8;10;;;;8,4;20,1;0,5;20;250
FDI;S;1;4;5;;;;4,2;12,0;0,3;20;250

CS:FDI;S1;S2;…;S16
C1;8,10;8,35;…
CS:FDI:jitter;S1;S2;…;S16
C1;0,58;0,61;…</pre>`,
en: `
<h3>Arithmetic</h3><p class="formula">ΔT = L_C→M − L_S→M &nbsp;·&nbsp; jitter = √(J_C² + J_S²)<br>ISI = ΔT + D*</p>
<p>Positive ISI: the row contact (cortex) first. Negative: the column one first. Positive D*: the cortical volley reaches the motoneuron first. In the cortex–cortex and cervical–cervical matrices, ΔT is the latency from the row contact to the column contact.</p>
<h3>Assumptions</h3><ul><li>Latencies are measured <b>from pulse onset</b>, with single pulses, at <b>A_trabajo</b> and with the <b>same width, shape and polarity</b> that will be programmed. They then already include the moment when the pulse fires the potential and need no correction.</li><li>The cervical response comes from the <b>dorsal</b> root. If ventral, ΔT would be smaller (around 2 ms, estimate).</li><li>The anode is the contact after the cathode (1-2, 2-3…; for 16, it is 15).</li></ul>
<h3>Checks</h3><ul><li>It blocks if A_trabajo reaches A_umbral_contracción or A_seguridad, or exceeds A_sel_max or 12.7 µC per pulse.</li><li>It warns if the amplitude, in 0.1 mA steps, is outside 100–110 % of A_umbral_MEG, and if the ΔT matrix does not match the latencies.</li><li>A_complementaria is not used in the calculation.</li></ul>
<h3>Which D*</h3><p>Provisional. “1–2 ms before” comes from cortex + peripheral nerve; with posterior cervical cord, published work describes the largest effect when they arrive together. Sources: <a href="https://doi.org/10.1113/JP286183">McIntosh 2024</a>, <a href="https://doi.org/10.1113/JP274663">Mishra 2017</a>, <a href="https://doi.org/10.1523/JNEUROSCI.2217-09.2009">Taylor, Martin 2009</a>, <a href="https://doi.org/10.1152/jn.00129.2025">Gaikwad 2025</a>.</p>
<h3>Stimulator</h3><p>Next area onset = previous onset + width + 3010 µs (measured at 20 Hz). Separators at 0.1 mA. Reverse pair: exp(−(T − 2|D*|)/20 ms), limit 5 %; it is a model.</p>
<h3>File format</h3><p>CSV, in one or several files. Leave unknown columns blank. Without a CS matrix, the app computes it from latencies. Also: <code>CC</code>, <code>CC:jitter</code>, <code>SS</code>, <code>SS:jitter</code>.</p><pre class="formula">musculo;sitio;contacto;A_umbral_MEG;A_umbral_contraccion;A_sel_max;A_seguridad;A_complementaria;A_trabajo;latencia_ms;jitter_ms;n;ancho_us
FDI;C;1;8;10;;;;8,4;20,1;0,5;20;250
FDI;S;1;4;5;;;;4,2;12,0;0,3;20;250

CS:FDI;S1;S2;…;S16
C1;8,10;8,35;…
CS:FDI:jitter;S1;S2;…;S16
C1;0,58;0,61;…</pre>`
};
