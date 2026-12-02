# Prueba de campo · Integración del 30 noviembre de 2026

## Cierre revisado el 2 diciembre de 2026

El cierre vigente incorpora el montaje de recuerdos aprobado: letras griegas,
reloj, números, QUIZ, serpientes, botonera y fragmentos sonoros, siguiendo el
recorrido configurado. La revisión cinematográfica enlaza los recuerdos en movimiento, retira los
titulares intermedios y reúne los objetos alrededor del token. La música baja
antes de «Un único equipo». La duración del recorrido actual es
de 40,35 segundos en castellano: diez de carga y 30,35 de locución final
aportada el 2 diciembre. Sustituye el montaje provisional de 50 segundos.
Catalán e inglés conservan ese montaje provisional, pendientes de sus voces. El resumen, el total registrado y la foto conservan su avance
manual. La voz castellana de ElevenLabs está integrada, con cambios de plano y
subtítulos sobre su reloj. Otros recorridos usan música y subtítulos adaptados. La introducción inicial
conserva su guion, audio y tiempos; se ha retirado únicamente su rótulo «La prueba
de campo», como se indica en la guía de marca.

Implementación y verificación en [Cierre de recuerdos](PROPUESTA_CIERRE_RECUERDOS.md).
Las secciones siguientes documentan la integración anterior.

## Apertura revisada el 1 diciembre de 2026

La revisión vigente retira las pantallas 08, 09 y 14 del resumen anterior:
token personal, equipo y espera de reparto. Quedan trece pantallas, con la
elección del nombre narrada al final y la revelación del nombre guardado como
último paso manual. El GM reparte un token por persona antes del Simulacro;
la explicación del funcionamiento conserva el token personal.

Las antiguas pantallas 10–13 comparten ahora una única cronología horizontal:
Simulacro → primeras pruebas → QUIZ → nuevos retos → empujón final → resultado.
La composición y sus nodos se conservan entre los pasos. Cambia la etapa
señalada siguiendo la voz; retroceder o repetir restaura el estado del relato,
sin otorgar logros. El QUIZ se omite de la línea y de la voz si no está en el
recorrido configurado. No se modifican las reglas ni los nombres de los puzzles.

Revisión visual posterior del mismo día: los círculos se sustituyen por
ilustraciones grandes sobre la línea: terminal, tarjetas de pruebas, paneles
QUIZ, tarjetas de nuevos retos, token y moneda. Los tres SVG nuevos están en
`static/images/narrativa-electricidad/cronologia/`; los otros objetos usan sus
archivos activos originales. Las imágenes permanecen en su sitio al avanzar
y la etapa narrada se destaca por contraste y tamaño. La puntuación y el MP3
no cambian.

El refuerzo posterior destaca la estación actual con marco luminoso, panel,
imagen ampliada y mayor contraste frente al resto. En el empujón final se dibuja
una corona de tres arcos eléctricos sobre la cúspide del token, mediante SVG
superpuesto sin editar la imagen. Se reproduce una vez siguiendo el reloj del
audio y queda estable; pausa y navegación conservan el estado exacto. Movimiento
reducido muestra la corona fija. El efecto se limita a la cronología de la intro.

Locución castellana de 102,426 segundos, conservada intacta como
`static/audios/intro/intro-es.mp3`. Archivo de origen:
`ElevenLabs_2026-12-01T13_07_35_Juanjo Relatos_pvc_s100_v3 (1).mp3`.
SHA-256: `26c09848e2ef61afe3201c816bbf1b5ba31f05c2d0a8e625c6cae3a49422f991`.
Los 26 cues y cortes están en `presentation-recordings.js`; el VTT exportado
vive junto al MP3. Ambos se distribuyen por USB, con el resto de audios.
Las marcas se han ajustado con análisis local de palabras y pausas, conservando
el texto aprobado en lugar de los errores del reconocimiento automático.

El reloj del audio gobierna voz, subtítulos y cronología. La pantalla de elegir
nombre acompaña la frase final y permanece esperando cuando termina la voz;
no avanza sola a la explicación. Pausa, reanudación, navegación y repetición
conservan el control del GM. Un bloqueo o fallo de sonido pausa el relato y
ofrece reintento. Los textos catalanes e ingleses se han actualizado; sus voces
nuevas siguen pendientes y sus tiempos son provisionales. El cierre no cambia.

Prueba reproducible: `tests/opening_spanish_browser.cjs`, con
`tests/victory_runtime_fixture.py` aislado. Capturas y resultados en
`output/intro-es-audio/`. Sin MQTT, hardware ni despliegue.

Verificado: 132 revisiones de pantalla en tres idiomas a 1920 × 1080 y
1280 × 720, con movimiento reducido y comprobaciones adicionales de movimiento
normal. Sin desbordes, errores JavaScript ni recursos ausentes. Reproducción
completa del MP3 con su reloj real, pausa/reanudación/repetición, espera y
guardado del nombre, recuperación de sonido bloqueado y recorrido sin QUIZ
correctos. Pasan 33 pruebas unitarias relacionadas, cinco pruebas de rutas y
la suite de sesiones del GM (once capturas, sin errores). Todo con simulación;
pendientes la escucha y lectura en sala y el despliegue.

## Integración anterior y antecedentes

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
Revisión del 2 de diciembre: cada ensayo muestra su imagen representativa, nombre
y puntos. Se retiran las frases de colaboración y el total del resumen. El GM
revela el total en la pantalla posterior, ahora centrada en la cifra y la moneda.
No se infiere éxito a partir de los puntos.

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
