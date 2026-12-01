# Calculadora PAS · WaveWriter Alpha

Aplicación: https://elb105.github.io/wavewriter-delay-app/pas/ · [App de retardos](../README.md)

Convierte los resultados del análisis (A_trabajo, ΔT y jitter) en la programación
de un par de estímulos. Tres pasos: cargar los archivos, elegir pareja y objetivo,
copiar las áreas.

    ISI = ΔT + D*        ISI > 0: primero la corteza · D* > 0: la corteza llega antes

El formato de los archivos, el método y los supuestos están en la app («Cómo se
calcula y formato del archivo»); «Descargar plantilla» da el CSV vacío. Los datos
se guardan solo en el navegador; no cargue datos que identifiquen a pacientes.
Herramienta de investigación: no autoriza ninguna estimulación.

* `pas-calc.js`: modelo y lectura de archivos (usa `../calc.js` para el retardo entre áreas).
* `pas-app.js`, `pas-about.js`, `pas-tour.js`, `index.html`, `pas.css`: interfaz (español e inglés).
* `tests.html`: pruebas; se abre en el navegador. Repítalas al cambiar `../calc.js`.
* `sw.js`: al publicar cambios, suba `V` aquí y todos los `?v=` de `index.html` (el mismo número).
