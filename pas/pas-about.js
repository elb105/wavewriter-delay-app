/* Texto «Cómo se calcula» en español e inglés. */
window.PASAbout = {
es: `
<h2>Cómo se calcula</h2>
<h3>Qué llega a la motoneurona</h3>
<p>Lo que viaja no es un potencial evocado, sino una <b>descarga de potenciales de acción</b> por los axones. Al llegar a la sinapsis produce en la motoneurona un <b>potencial postsináptico excitador (EPSP)</b>; si la suma de EPSP alcanza el umbral, la motoneurona dispara. El <b>potencial evocado</b> es lo que se registra: el del músculo es el <b>MEP</b> (potencial evocado motor). «PEV» suele designar el potencial evocado <i>visual</i>, por eso aquí no se usa.</p>
<h3>Cuentas</h3>
<p class="formula">ΔT = L(corteza→músculo) − L(cervical→músculo)<br>ISI a programar = ΔT + D*<br>D* = llegada cervical − llegada cortical a la motoneurona</p>
<p>ISI positivo: el primer pulso es el cortical. ISI negativo: el primero es el cervical. El tramo motoneurona → músculo es común y se cancela al restar. Las latencias tienen que ser del mismo músculo y estar contadas desde el <b>inicio</b> del pulso. Con trenes de pulsos hay que indicar respecto a qué pulso se mide: esta app supone <b>pulso único</b>.</p>
<h3>Ancho, carga y momento del disparo</h3>
<p>El axón no dispara al empezar el pulso, sino cuando la membrana llega al umbral. Con un modelo de membrana RC (Lapicque), al 100 % del umbral ocurre justo al final del pulso y, con más amplitud, antes:</p>
<p class="formula">t = −τ · ln(1 − (1 − e^(−PW/τ)) / r) &nbsp; r = amplitud / umbral &nbsp; τ = cronaxia / ln 2</p>
<p>La app descuenta este tiempo de la latencia medida y suma el de la estimulación prevista. Es una corrección de décimas de milisegundo. <b>No incluye</b> el cambio de latencia por reclutar otras fibras u otras ondas (D, I), que puede ser mayor: para eso hay que medir la latencia a varias amplitudes; si se introducen, la app interpola.</p>
<p>Las cronaxias iniciales son 200 µs en corteza (Abalkhail 2017, estimulación cortical directa con trenes) y 295 µs en cervical (Yearwood 2010, umbrales sensitivos de estimulación medular). Son orientativas: se pueden sustituir midiendo el umbral con dos anchos.</p>
<h3>El 100–110 % del umbral</h3>
<ul><li>Es el % del umbral de aparición del MEP (EMG), no del de contracción visible. Al 100 % ya hay respuesta EMG, por definición; lo que se evita es la contracción. Por eso se pide también el umbral de contracción y se bloquea la programación que lo alcance.</li>
<li>El estimulador va en pasos de 0,1 mA: con un umbral de 1 mA solo existen el 100 % y el 110 %. La app muestra el % <b>real</b>.</li></ul>
<h3>Qué valor de D*</h3>
<ul><li>Pareja corteza + <b>nervio periférico</b> (la motoneurona recibe un disparo antidrómico): la cortical se programa para llegar 1–2 ms antes. En ratas, +2,5 ms potenció y −15 ms deprimió (Gaikwad 2025). En el bíceps humano, de siete intervalos programados entre estímulos solo +3 ms potenció y −13 y +22 ms deprimieron (Taylor y Martin 2009).</li>
<li>Pareja corteza + <b>médula cervical posterior</b> (este montaje): las dos entradas son ortodrómicas y lo descrito es que el efecto es máximo cuando <b>llegan a la vez</b> (D* ≈ 0), incluso con estímulo medular por debajo del umbral (Mishra 2017 en rata; McIntosh 2024 en personas, efecto agudo). Con estimulación anterior no se vio.</li></ul>
<p>Por tanto, la regla «1–5 ms antes o después» viene de otro montaje y habría que confirmarla con un barrido de intervalos en el propio paciente.</p>
<h3>Monosináptico o polisináptico</h3>
<p>ΔT se mide de extremo a extremo, así que ya incluye las sinapsis y el rodeo que haga la vía cortical, sin necesidad de saber cuántas son. Supone que las dos entradas confluyen en la motoneurona: si lo hacen antes, en una interneurona, el D* real en esa sinapsis es otro.</p>
<h3>Estimulador</h3>
<p>Áreas en orden A → B → C → D; inicio del área siguiente = inicio de la anterior + ancho + 3010 µs, medido a 20 Hz con Power 1401. Las áreas separadoras van a 0,1 mA. A 150 Hz la regla no se cumplió. Frecuencia mínima, 2 Hz; los estudios de plasticidad usan frecuencias mucho más bajas (0,1 Hz en Gaikwad 2025).</p>
<h3>Par inverso</h3>
<p>Al repetir, cada pulso cervical también queda cerca del cortical siguiente, en orden contrario. Su peso relativo es exp(−(T − 2|D*|)/τ), con T el periodo y la misma τ en los dos sentidos: es un modelo, no un dato medido.</p>
<h3>Fuentes</h3>
<ul><li><a href="https://doi.org/10.1113/JP274663">Mishra 2017</a>, <a href="https://doi.org/10.1113/JP286183">McIntosh 2024</a>, <a href="https://doi.org/10.1523/JNEUROSCI.2217-09.2009">Taylor y Martin 2009</a>, <a href="https://doi.org/10.1152/jn.00129.2025">Gaikwad 2025</a>, <a href="https://doi.org/10.1038/s41467-020-20703-1">Greiner 2021</a> (reclutamiento cervical por aferentes), <a href="https://doi.org/10.1016/j.clinph.2017.09.005">Abalkhail 2017</a>, <a href="https://pubmed.ncbi.nlm.nih.gov/20648201/">Yearwood 2010</a>.</li></ul>`,
en: `
<h2>How it is calculated</h2>
<h3>What reaches the motoneuron</h3>
<p>What travels is not an evoked potential but a <b>volley of action potentials</b> along the axons. At the synapse it produces an <b>excitatory postsynaptic potential (EPSP)</b> in the motoneuron; if the summed EPSPs reach threshold, the motoneuron fires. The <b>evoked potential</b> is what is recorded: in the muscle it is the <b>MEP</b> (motor evoked potential).</p>
<h3>Arithmetic</h3>
<p class="formula">ΔT = L(cortex→muscle) − L(cervical→muscle)<br>ISI to program = ΔT + D*<br>D* = cervical arrival − cortical arrival at the motoneuron</p>
<p>Positive ISI: the cortical pulse comes first. Negative ISI: the cervical pulse comes first. The motoneuron → muscle path is common and cancels out. Latencies must belong to the same muscle and be counted from the pulse <b>onset</b>. With trains, the reference pulse must be defined: this app assumes a <b>single pulse</b>.</p>
<h3>Width, charge and firing time</h3>
<p>The axon does not fire at pulse onset but when its membrane reaches threshold. With an RC membrane (Lapicque), at 100 % of threshold this happens at the very end of the pulse and, with more amplitude, earlier:</p>
<p class="formula">t = −τ · ln(1 − (1 − e^(−PW/τ)) / r) &nbsp; r = amplitude / threshold &nbsp; τ = chronaxie / ln 2</p>
<p>The app removes this time from the measured latency and adds that of the planned stimulation: a correction of tenths of a millisecond. It does <b>not</b> include the latency change from recruiting other fibres or waves (D, I), which can be larger: for that, measure latency at several amplitudes; if entered, the app interpolates.</p>
<p>Initial chronaxies are 200 µs for cortex (Abalkhail 2017, direct cortical stimulation with trains) and 295 µs for cervical (Yearwood 2010, sensory thresholds in spinal stimulation). They are only indicative and can be replaced by measuring threshold at two widths.</p>
<h3>100–110 % of threshold</h3>
<ul><li>It is the % of the MEP (EMG) threshold, not of visible contraction. At 100 % there is an EMG response by definition; what is avoided is contraction. The contraction threshold is therefore also requested, and programming that reaches it is blocked.</li>
<li>The stimulator has 0.1 mA steps: with a 1 mA threshold only 100 % and 110 % exist. The app shows the <b>real</b> %.</li></ul>
<h3>Which D*</h3>
<ul><li>Cortex + <b>peripheral nerve</b> (antidromic motoneuron firing): the cortical volley is timed to arrive 1–2 ms earlier. In rats, +2.5 ms potentiated and −15 ms depressed (Gaikwad 2025). In human biceps, of seven inter-stimulus intervals only +3 ms potentiated, and −13 and +22 ms depressed (Taylor and Martin 2009).</li>
<li>Cortex + <b>posterior cervical cord</b> (this setup): both inputs are orthodromic and the effect is described as largest when they <b>arrive together</b> (D* ≈ 0), even with subthreshold spinal stimulation (Mishra 2017 in rats; McIntosh 2024 in people, acute effect). It was not seen with anterior stimulation.</li></ul>
<p>The “1–5 ms before or after” rule therefore comes from a different setup and should be confirmed with an interval sweep in the patient.</p>
<h3>Monosynaptic or polysynaptic</h3>
<p>ΔT is measured end to end, so it already includes the synapses and detour of the cortical path. It assumes both inputs converge on the motoneuron: if they do so earlier, on an interneuron, the real D* at that synapse differs.</p>
<h3>Stimulator</h3>
<p>Areas fire in order A → B → C → D; next onset = previous onset + width + 3010 µs, measured at 20 Hz with a Power 1401. Separator areas use 0.1 mA. At 150 Hz the rule did not hold. Minimum frequency 2 Hz; the plasticity studies cited use far lower rates (0.1 Hz in Gaikwad 2025).</p>
<h3>Reverse pair</h3>
<p>When repeated, each cervical pulse is also close to the next cortical one, in reverse order. Its relative weight is exp(−(T − 2|D*|)/τ), T being the period and τ equal both ways: a model, not measured data.</p>
<h3>Sources</h3>
<ul><li><a href="https://doi.org/10.1113/JP274663">Mishra 2017</a>, <a href="https://doi.org/10.1113/JP286183">McIntosh 2024</a>, <a href="https://doi.org/10.1523/JNEUROSCI.2217-09.2009">Taylor and Martin 2009</a>, <a href="https://doi.org/10.1152/jn.00129.2025">Gaikwad 2025</a>, <a href="https://doi.org/10.1038/s41467-020-20703-1">Greiner 2021</a> (cervical recruitment through afferents), <a href="https://doi.org/10.1016/j.clinph.2017.09.005">Abalkhail 2017</a>, <a href="https://pubmed.ncbi.nlm.nih.gov/20648201/">Yearwood 2010</a>.</li></ul>`
};
