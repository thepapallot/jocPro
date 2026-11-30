# Integración de la identidad del token 3D

28 noviembre 2026. Solicitada por Agustí después de la revisión de las tres
maquetas. Implementada en el frontend; sin despliegue ni validación física.

El render del modelo impreso sustituye al token de caras lisas en la bienvenida,
la apertura y el reparto, las explicaciones, Sumas, Memoria, Música, Carga Final,
Arquitectos del Orden y las ayudas del GM. La bienvenida coloca el título a la
izquierda y el token a la derecha. Los textos se conservan en cada idioma.
Las tarjetas comparten grafito, aristas azul/lila y verbos destacados, manteniendo
el orden, Atención y la navegación del GM. El QUIZ conserva su magenta.

## Recursos y representación del progreso

Maestro: `static/images/shared/piramide/simbol-progres.svg`.
Componente: `static/js/pyramid-logo.js`. La ruta anterior
`static/branding/piramide-vector.svg` es un enlace simbólico al maestro nuevo.
El SVG anterior se ha archivado en la reserva ignorada
`static/images/no_usadas/shared/branding/piramide-vector-before-token.svg` tras
revisar los consumidores. No se conservan dos copias del maestro nuevo.

El símbolo del kit simplifica el objeto físico. Sus 18 caras visibles se iluminan
según la proporción confirmada de retos superados, en vez de los 42 bloques del
dibujo anterior. Se usa el total real configurado. Los segmentos no corresponden
a jugadores, terminales ni puntos. La práctica y los puzzles fuera del recorrido
conservan su comportamiento. No se cambian sesiones ni almacenamiento de progreso.

Se conservan las clases, API de pintado y estados del componente. Los prefijos
siguen evitando colisiones de IDs al mostrar varios SVG en una pantalla.
Los efectos dejan de recortar el centro de los bloques contra el triángulo antiguo:
usan el centro interior de cada polígono, y el cierre toma el contorno del maestro
para la onda final. Sus relojes, audios, pausa y repetición siguen siendo los mismos.

Los recursos seleccionados del kit están en `static/images/shared/piramide/`.
El antiguo `redesign-v2/objects/token_card.png` permanece exclusivamente como
comparación en la galería de materiales. El resto del kit sigue como referencia;
no se incorpora el vídeo de siete segundos ni se sustituye la narración por él.
Los inventarios JSON de imágenes anteriores son instantáneas históricas.

## Verificación

Todo mediante `tests/victory_runtime_fixture.py`: plantillas y funciones de rutas
reales, streams simulados, sin importar el arranque de `app.py`, sin broker ni
hardware. Ningún archivo de backend se ha modificado.

- `tests/architecture_system_browser.cjs`: **466 comprobaciones correctas**,
  nueve presentaciones y tableros, tres idiomas y 1920 × 1080 / 1280 × 720;
  revelados y retroceso, Atención, textos, recursos y estados funcionales.
- `tests/pyramid_token_browser.cjs`: **58 comprobaciones correctas**, bienvenida
  y celebración localizadas,
  equivalencia entre maestro y componente, IDs únicos, centros dentro de la
  silueta, pintado sin escribir progreso, límites y proporciones con 3, 8 y 11
  retos; onda, subtítulos y foto del cierre catalán y castellano; cinco etapas
  de luz de la apertura y recursos del reparto. Capturas en `output/token-integrado/`.
- `tests/victory_runtime_browser.cjs`: los doce puzzles, práctica y pruebas fuera
  del recorrido; una sola celebración, bloqueo de avance temprano, cambio de
  idioma, duplicación de resultados, repetición sin premios nuevos, carga final
  y foto. El fixture se actualiza al ID de sesión exigido por el shell actual.
  La música de fondo continúa entre puzzles y solo se pausa durante el cierre
  con su música de victoria, sin saltos de posición. Evidencias en
  `output/victoria-integrada/verification.json`.
- Suites de flujo de presentación, iluminación, grabaciones y copia catalana:
  correctas. Los tiempos y las palabras de las grabaciones no cambian.

La suite antigua `tests/game_language.test.cjs` conserva un fallo ajeno al cambio:
su último caso intenta extraer `openNativePlayer`, ausente del lanzador actual.
Ese caso solo lee `presentation-gm.js`, sin cambios en esta tarea. Los otros cinco
casos pasan. La integración de los tres idiomas se verifica en navegador.

La lectura desde la sala, el aspecto de la impresión real y la escucha con los
altavoces quedan pendientes de ensayo. Las comprobaciones anteriores son
simulación; no indican despliegue ni prueba con hardware.

## Reproducción local

```sh
venv/bin/python tests/victory_runtime_fixture.py
node tests/architecture_system_browser.cjs
node tests/pyramid_token_browser.cjs
node tests/victory_runtime_browser.cjs
```

El fixture se sirve en `http://127.0.0.1:8766`. La bienvenida y las rutas reales
se pueden revisar desde ahí. El visor de propuesta permanece en
`/static/previews/piramide-token.html`; el visor de tarjetas utiliza los mismos
recursos y estilos que la presentación integrada.
