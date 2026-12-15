# La Piràmide

Juego cooperativo para 10–20 jugadores, diez terminales y una pantalla compartida.

## Dónde está cada parte

| Carpeta o archivo | Contenido |
| --- | --- |
| `templates/puzzle*.html` | Pantallas reales de los puzzles |
| `templates/presentation.html`, `_presentation_screen.html`, `welcome.html` | Presentaciones y bienvenida |
| `static/js/presentation-flow.js` | Recorrido, textos y datos de presentaciones |
| `static/js/presentation-briefing.js` | Esquemas progresivos de cada puzzle |
| `static/js/presentation-pilot.js` | Reproductor vigente de presentaciones; conserva el nombre técnico histórico |
| `templates/test.html`, `static/js/test.js`, `game-director.js`, `presentation-gm.js` | Sesiones y control del Game Master |
| `static/js/game-shell.js` | Ventana persistente de jugadores |
| `static/css/`, `static/js/puzzle*.js` | Diseño y comportamiento del frontend |
| `static/branding/`, `static/fonts/`, `static/images/`, `static/audios/` | Recursos visuales y sonidos |
| `static/images/no_usadas/` | Reserva local de imágenes, ignorada por Git |
| `static/audios/` | Audios organizados por puzzle, efectos, intro y fondo; ignorados y distribuidos por USB |
| `app.py`, `config.py`, `mqtt/` | Rutas, orden y lógica del juego con hardware |
| `scoring_config.py`, `scoring.py` | Reglas de puntuación y cálculo compartido |
| `data/puzzle3/` | Preguntas de Trivial |
| `telemetry/`, `data/db/`, `scriptsDb/` | Sesiones, base de datos y telemetría |
| `tests/` | Pruebas y fixture sin hardware |
| `player/` | Visores de revisión y documentación del recorrido |
| `output/` | Propuesta visual y materiales de marca conservados |
| `docs/`, `scripts/` | Guías, registro de limpieza y auditorías de recursos |

## Entradas principales

- `/test`: sesiones y control del juego.
- `/`: ventana de jugadores, empezando por la bienvenida.
- `/presentacio/ID`: presentación de un puzzle.
- `/puzzle/ID`: pantalla del puzzle real.
- `/player/briefings.html`: revisión de los esquemas sin iniciar los terminales.
- `/player/presentation.html?flow=game&lang=es`: ensayo del recorrido.

Recorrido actual: práctica 11 → 2 → 3 → 8 → 1 → 5 → 12 → 4 → final 6.
El orden se configura en `config.py`.

## Partidas y resultados en Test

1. **Nueva partida real** o **Nueva partida de prueba** abre un formulario
   nuevo. **Comenzar nueva sesión** crea un ID nuevo, lo activa y lo inicia en
   un solo paso; si había otra partida en curso, se archiva automáticamente
   antes. **Guardar para más adelante** solo crea el registro pendiente. Copiar
   datos a una partida nueva nunca copia resultados.
2. **Crear y preparar esta partida** guarda un ID nuevo y lo activa sin iniciar
   el juego. Para una partida pendiente existente, **Preparar la partida #ID**
   utiliza ese registro. Si ya tiene inicio o puzzles registrados, la acción es
   **Retomar la partida #ID** y pide confirmar que se añadirán resultados al
   mismo ID. Cancelar no guarda ni activa nada.
3. **Reabrir la partida #ID** permite volver a una partida finalizada y seguir
   sumando resultados a ese mismo ID, recuperando la puntuación ya registrada.
4. La cabecera fija identifica siempre la **PARTIDA ACTIVA #ID**, nombre y
   modalidad REAL/PRUEBA. El formulario avisa si se está editando otra partida.
   Guardar cambios en una partida existente no crea una nueva ni la activa.
5. **Iniciar partida #ID**, en la cabecera, registra el inicio explícito cuando
   la partida solo está preparada. Una partida en curso bloquea la preparación
   de otra hasta finalizarla.
6. **Finalizar y archivar #ID** conserva resultados y detiene el puzzle activo
   sin conceder puntos por lo incompleto. La cabecera finaliza la partida
   activa; el botón del formulario finaliza la seleccionada. El cierre
   narrativo `/final` utiliza la misma finalización verificada.

El inicio y la reanudación no generan otro ID. Una partida finalizada se puede
reabrir con su confirmación; la puntuación ya guardada se conserva y los nuevos
resultados se suman al mismo ID. Reiniciar un puzzle añade otro registro dentro
de la partida activa, no otra partida.
Al apagar el servidor de forma ordenada, la partida activa se archiva
automáticamente. Si el programa se corta de forma inesperada (corte de luz,
proceso terminado), la partida queda «En curso» en la base de datos y se puede
retomar desde Sesiones recuperando su puntuación.
Recargar Test no convierte la partida anterior en un borrador nuevo ni la
reactiva tras reiniciar el servidor. No hay cierres automáticos por cambio de día.
Los registros anteriores, incluida cualquier mezcla histórica, no se migran
ni se separan automáticamente con este cambio.

La pantalla de jugadores guarda los completados y la última pantalla por ID de
partida en esa ventana del navegador. Preparar un ID nuevo limpia el recorrido,
vuelve a bienvenida y devuelve el selector del GM a la práctica; no reutiliza la
carga final anterior, aunque la ventana siga abierta. Volver a la misma partida
o recargar Test conserva su propio recorrido. Los mensajes de otro ID se descartan.
Al finalizar se puede mantener el cierre en pantalla hasta preparar otra partida.
El caché antiguo sin ID no se asigna a una partida nueva. Este progreso visual
no sustituye los resultados guardados en la base de datos.

## Puntuaciones

`scoring_config.py` centraliza las reglas acordadas en `SCORING_CONFIG`, con
claves como `puzzle5` y `puzzle8`. Las entradas por intentos definen `max_points`,
`penalty_per_error` y, cuando corresponde, `max_attempts`. Los puzzles sin reglas quedan pendientes de
definir; no reciben valores por defecto ni las cifras de ejemplos anteriores.

Los puzzles usan `calculate_points(puzzle_id, errors)` de `scoring.py`.
`errors` es el número de eventos que aplican una penalización: intentos fallidos,
reinicios o timeouts, según la mecánica. El cálculo resta la penalización por
cada evento y nunca devuelve menos de cero. No cuenta fallos individuales de
terminales ni guarda puntos en la base de datos: cada puzzle decide cuándo
finalizar y publica `total_points` por el flujo existente de telemetría.

Memory y Cronómetro permiten actualmente diez intentos: 100 puntos en el
primero, 90 en el segundo y 10 si se acierta en el décimo. Diez intentos
fallidos terminan con cero puntos, sin marcar el puzzle como superado.
El margen del Cronómetro empieza en 10 segundos y aumenta 4 por intento fallido;
es una regla de juego y permanece en su clase, no en el cálculo de puntos.

Tras la Serpiente (puzzle 2) puntúa por tiempo, con los mismos tramos que
Código Sonoro: 100 puntos de salida. El primer descuento de 5 llega en 1:00 y los siguientes cada 20 segundos. Desde 6:40
quedan 10 puntos disponibles hasta que se agote el reloj de ocho minutos. El reloj comienza al iniciar la prueba y cuenta también alarmas,
transiciones y errores. Se congela al aceptar el último símbolo correcto.
A los 8:00 sin resolver, termina con cero puntos y pasa a la presentación
siguiente sin celebración ni progreso de victoria. Los errores siguen
contándose, pero todavía no descuentan puntos. El botón del GM para resolver
la prueba aplica la misma puntuación por tiempo; no permite superar el límite.
Los tramos y el límite están en `SCORING_CONFIG["puzzle2"]`; el cálculo usa
`calculate_time_points` y el cierre publica `total_points` por el flujo habitual.

Carga Final (puzzle 6) empieza con 100 puntos y resta 10 por cada reinicio
provocado por una pérdida de energía, hasta un mínimo de cero. El resultado se
guarda al completar la cuenta atrás; la finalización del GM aplica la misma regla.

## Antes de editar

Leer [AGENTS.md](AGENTS.md), la [guía de marca](docs/MARCA_DISENO_ESTILO.md)
y las [normas de colaboración](NORMAS_COLABORACION.md).
Para verificaciones aisladas, usar `tests/presentation_fixture.py`;
iniciar `app.py` conecta el juego con MQTT.

Las imágenes usadas se versionan directamente en sus rutas reales de
`static/images/`. Una vez añadidas al commit y subidas, los compañeros las reciben
en su sitio con `git pull`. La reserva `static/images/no_usadas/` queda ignorada.

Todos los audios se distribuyen por USB y `static/audios/` está ignorada
íntegramente en Git. Los audios y los subtítulos de apertura y cierre conservan sus
subcarpetas habituales; no se separan en usados y no usados.

Para preparar otro ordenador, copiar la carpeta `audios/` desde el USB dentro de
`static/`, conservando todas las subcarpetas. El juego carga los archivos desde
`static/audios/`. También es necesario copiarla para ejecutar las pruebas
que comprueban los subtítulos de la intro. `git pull` actualiza el código y las
imágenes versionadas; los cambios de audio requieren una nueva copia por USB.
No se necesitan sincronizadores ni Git LFS para este reparto de audios.

El cierre catalán utiliza `static/audios/intro/final-ca.mp3` y sus subtítulos
`final-ca.vtt`. Incluir ambos en la copia por USB. La locución entra después
de la carga final y termina antes de la foto; no sustituye a `intro-ca.mp3`.

Añadir recursos en su carpeta activa o en la reserva según su uso. Antes de
archivarlos, revisar referencias y rutas dinámicas; al reutilizarlos, moverlos a
su carpeta activa y actualizar las referencias. Git distingue las imágenes por
ubicación; no detecta su uso en el código.

Los efectos `effects/remove.wav` y
`effects/piramide_completada.wav` están referenciados pero ausentes.
`P4_F2/correcta.mp3` también está ausente: el backend emite su ruta, pero
el frontend tiene comentada su reproducción.

Los vídeos y la base de datos local siguen ignorados en Git.

Los informes de `scripts/audit_*_assets.py` ayudan a localizar referencias
literales; no demuestran por sí solos que un recurso dinámico sea prescindible.

Consulta el [registro de limpieza](docs/LIMPIEZA_PROYECTO.md)
y la [documentación del reproductor](player/README.md).
