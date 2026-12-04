# Rendimiento de la celebración — 4 diciembre de 2026

La iluminación de la pirámide y la entrada de los puntos son dos fases del
mismo componente, sin navegación entre ellas. Se reprodujeron los tirones con
las plantillas reales y eventos simulados, sin iniciar el servidor de hardware.

## Diagnóstico

Cada tramo iluminado volvía a aplicar filtros SVG de color, máscara y contorno
al render de 960 × 960. El coste crecía con el progreso acumulado, también al
desplazar la pirámide para presentar los puntos. La comparación temporal sin
filtros mejoró claramente la fluidez. El código de cada fotograma tardaba poco;
el trabajo de pintura y composición era el principal cuello de botella observado.

Además, se seguían actualizando los impulsos de las tuberías ya invisibles,
las propiedades heredadas de toda la escena y el lienzo vacío de partículas.

## Corrección implementada

- Preparar una sola vez las tres superficies de iluminación con los mismos
  filtros y el mismo recurso maestro. Mantenerlas en memoria en la ventana de
  jugadores y reutilizarlas entre puzzles, sin crear nuevos archivos gráficos.
- Conservar el renderizado SVG original como alternativa si no se puede
  preparar la caché. El audio empieza después de preparar las superficies;
  sigue siendo el reloj de toda la celebración.
- Detener las actualizaciones de tuberías y módulos cuando termina su efecto,
  y no modificar la escena si el reloj está pausado. El retroceso las restaura.
- Aplicar opacidad y desplazamiento a sus elementos, evitando recalcular
  propiedades heredadas por toda la escena. Separar las capas que se desplazan.
- Dejar de pintar el tablero que queda detrás de la celebración opaca.

Se mantienen el diseño, los símbolos, los colores, las reglas, los puntos,
el progreso confirmado, la duración de 8,4 segundos y los controles del GM.
Sin cambios de backend, archivos de audio ni recursos originales.

## Comprobación

Chrome sin GPU, CPU limitada a 4×, seis tramos previos y uno recién ganado.
Los intervalos corresponden al reloj de fotogramas de la simulación; no son
una medición del proyector ni una garantía para cualquier equipo.

| Fase de puntos | Antes: mediana / p95 | Después: mediana / p95 |
| --- | --- | --- |
| 1920 × 1080 | 50 / 66,7 ms | 16,7 / 16,8 ms |
| 1280 × 720 | 33,3 / 33,4 ms | 16,7 / 16,8 ms |

La prueba final a 1080p mantiene un pico de entrada de 100 ms bajo esa limitación
de CPU; los tirones sostenidos de la fase de puntos desaparecen en esta medición.
Se compararon capturas con los filtros originales y con las superficies
preparadas, conservando el aspecto y los contornos con pequeñas diferencias
de suavizado. La caché permanece válida al destruir el iframe y abrir otro puzzle.

Pruebas reproducibles, utilizando `tests/victory_runtime_fixture.py`:

- `tests/victory_performance_browser.cjs`: medición a ambas resoluciones,
  caché entre páginas, pausa sin mutaciones y comparación visual.
- `tests/victory_electric_browser.cjs`: 64 casos visuales, tres idiomas,
  movimiento reducido, todos los tramos, progreso parcial, puntos, repetición
  y sincronización con el reloj de audio.
- `tests/level_success_duration.test.cjs`: avance del GM, puntos confirmados,
  carga y bloqueo de audio, preparación inicial y cancelación al salir.

Evidencias locales en `output/victoria-rendimiento/` y
`output/victoria-electrica/`. Implementado localmente; pendiente comprobar
en el ordenador de la sala. No se ha desplegado ni conectado MQTT o hardware.
