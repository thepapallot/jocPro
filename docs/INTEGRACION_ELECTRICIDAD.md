# Prueba de campo · Integración del 30 noviembre de 2026

El conjunto visual aprobado está integrado en las pantallas reales del frontend,
en castellano, catalán e inglés. No se ha desplegado ni probado con hardware.

La bienvenida presenta electricidad allí donde hace falta. La apertura utiliza
la bombilla apagada, el laboratorio, diez terminales y el token personal. Explica
la misión, la información repartida, el Simulacro sin puntuación y el marcador
común. Cada persona conserva su token. La apertura termina en el reparto y
mantiene la elección del nombre y el avance manual del GM.

La ampliación industrial incorpora `bobina-industrial.png`,
`conductores-industriales.png` y `conector-industrial.png` en
`static/images/narrativa-electricidad/`. La pantalla fija de colaboración de
23 segundos se divide en tres planos de 7, 8 y 8 segundos, con un verbo por
plano. Se conservan todas las palabras del guion, sus tres idiomas y los 153
segundos totales. El avance y la pausa siguen el reloj común. La maqueta de
Prueba de campo utiliza los mismos archivos. Generados mediante imagegen
integrado; prompts completos en el manifiesto de esa carpeta.

Las entradas de ensayo utilizan los objetos autorizados y una función narrativa
sencilla. Las tarjetas, pistas, avisos, reglas de puntuación y decisiones de
inicio permanecen. El QUIZ conserva magenta, preguntas doradas y sus reglas;
Código Sonoro mantiene el silencio del fondo durante la explicación y la prueba.
Los indicadores pasan a «Puntos disponibles», sin cambiar su cálculo.

El progreso utiliza el render original `token-principal.webp`, con ocho zonas
visuales de luz y conservación del relieve. La proporción se obtiene de las
pruebas realmente superadas respecto al total configurado. No depende de puntos
ni de participantes. El Simulacro no suma. Las cabeceras, explicaciones,
celebraciones y cierre usan el mismo componente. Los recursos originales se
conservan; no se han generado copias iluminadas de la imagen.

Carga Final entra directamente al desenlace en los tres idiomas. El token
conserva el progreso real, incluso si faltan ensayos. Después se enciende la
bombilla de la introducción. Siguen resumen de ensayos → recuento común → foto,
con avance manual del GM tras el resumen y el total. La clasificación histórica
queda fuera de esta versión. `/final-loop` sigue abriendo directamente la foto;
el frontend adapta el índice antiguo sin cambiar la ruta de backend.

El resumen consulta la misma sesión y los mismos registros que el total. Excluye
el Simulacro, agrupa registros de una misma prueba y sigue el orden configurado;
incorpora también pruebas adicionales que tengan registros. Distingue cero de
«Sin resultado registrado» y comunica los errores de lectura sin inventar datos.
Las frases describen acciones de colaboración; no son calificaciones ni métricas
de habilidades. No se infiere éxito a partir de los puntos.

## Locuciones

La apertura tiene 153 segundos provisionales y el cierre 42, incluidos diez de
carga. Funcionan con música, efectos existentes y subtítulos. **Las nuevas
locuciones están pendientes en los tres idiomas.** Las grabaciones anteriores
no se reproducen con los nuevos textos; permanecen intactas en sus carpetas
habituales, sin cambios de distribución por USB.

Guiones actuales: `docs/audio/apertura-electricidad-{es,ca,eng}.txt` y
`docs/audio/cierre-electricidad-{es,ca,eng}.txt`. Las notas del GM contienen el
mismo texto e indican que la grabación está pendiente. Al incorporar las nuevas
voces habrá que ajustar los tiempos a sus archivos reales.

## Verificación

- Fixture aislado con plantillas y rutas reales, sin importar el arranque de la
  aplicación y con MQTT, eventos y escrituras simulados.
- 404 comprobaciones visuales de apertura, presentaciones, tarjetas, atención,
  puntuación, desenlace, resumen y foto; tres idiomas, 1920 × 1080 y 1280 × 720.
  Sin desbordes, errores JavaScript ni recursos ausentes.
- Cabeceras de los nueve tableros del recorrido con el token real. Comprobación
  adicional del rótulo ampliado de puntos en ambos tamaños y tres idiomas.
- Progreso cero, parcial, completo y proporciones de recorridos distintos;
  repetición sin alterar el estado de sesión; cierre parcial y retroceso del
  reloj; movimiento reducido; transición directa de Carga Final en tres idiomas.
- Resumen con resultados ausentes, cero, registros repetidos y rechazo de datos
  de otra sesión. Recuento, pausa y cancelación de lecturas conservados.
- Cinco pruebas de rutas correctas. Las suites unitarias de flujo, locuciones,
  iluminación, música y puntuación pasan. En la ejecución de las 19 suites JS,
  18 pasan; `game_language.test.cjs` conserva un fallo previo del extractor de
  `openNativePlayer`. Sus entradas (`presentation-gm.js`, `game-language.js`,
  `test.js` y la propia prueba) no se han modificado en esta tarea.

Evidencias: `output/electricidad-integrada/verification.json` y capturas en esa
carpeta. Ejecutables: `tests/field_story_browser.cjs`,
`tests/pyramid_token_browser.cjs`, `tests/victory_runtime_fixture.py`.
La revisión del cierre sigue disponible en
[el visor aislado](../static/previews/cierre-final.html), servido por HTTP local.
Sin una sesión identificada, ese visor muestra un aviso en resumen y total.

Los cambios se limitan al frontend, sus pruebas, recursos y documentación.
Pendientes: grabación de voces, escucha y lectura en sala, y despliegue.

Revisión de la ampliación industrial: 96 comprobaciones de bienvenida y apertura
en tres idiomas a 1920 × 1080 y 1280 × 720, sin recursos ausentes, errores
JavaScript ni desbordes. Seis comprobaciones adicionales de la maqueta aislada
en ambos tamaños. Evidencias en `output/industrial-intro/`. Las suites
unitarias de flujo, iluminación y locuciones pasan. Todo mediante simulación;
pendiente de revisión en sala.
