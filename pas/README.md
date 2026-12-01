# Calculadora PAS · WaveWriter Alpha

Aplicación: https://elb105.github.io/wavewriter-delay-app/pas/ · [App de retardos](../README.md)

Calcula cómo programar un par de estímulos (corteza y médula cervical, 16 + 16
contactos) para que sus descargas lleguen a la motoneurona con un desfase D*.

    ΔT  = L(corteza→músculo) − L(cervical→músculo)
    ISI = ΔT + D*        ISI > 0: primero la corteza · D* > 0: la corteza llega antes

1. **Pareja y objetivo**: músculo, potenciar / converger / deprimir, ventana de D*, frecuencia.
2. **Sitios**: umbral MEP, umbral de contracción, ancho, % del umbral (100–110 %) y latencias.
   La app da la amplitud en pasos de 0,1 mA, el % real, la carga y el momento del disparo.
3. **Resultado**: ISI, áreas A–D, D* conseguido, jitter, par inverso y avisos.
4. **Matriz 16 × 16** por músculo, con importación y exportación CSV.
5. **Registro** local, con CSV y copia de seguridad.

El método, sus supuestos y las fuentes están en «Cómo se calcula», al final de la app.
Los datos se guardan solo en el navegador; no introduzca datos que identifiquen a pacientes.
Herramienta de investigación: no autoriza ninguna estimulación.

* `pas-calc.js`: modelo (usa `../calc.js` para el retardo entre áreas).
* `pas-app.js`, `pas-about.js`, `index.html`, `pas.css`: interfaz (español e inglés).
* `pas-tour.js`: tutorial guiado de la primera visita (botón **?**).
* `tests.html`: pruebas del modelo; se abre en el navegador.
* `sw.js`: al publicar cambios, suba el número de `CACHE`.

Al cambiar `../calc.js`, vuelva a abrir `tests.html`.
