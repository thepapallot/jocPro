> **Actualización del 1 diciembre de 2026:** la apertura vigente incorpora la
> locución castellana aportada por el equipo y una cronología horizontal desde
> el Simulacro hasta el resultado. Se retiran token, equipo y reparto del montaje
> anterior. La elección del nombre acompaña el final de la voz y espera al GM.
> La narrativa y las pantallas
> vigentes corresponden a la prueba de campo de electricidad. Véase
> [integración y estado de las locuciones](INTEGRACION_ELECTRICIDAD.md).
> Las descripciones anteriores del montaje se conservan como referencia histórica.

# Apertura narrativa · Guion y montaje

Guion aprobado por el usuario. Implementados el soporte visual, los subtítulos
y la locución catalana aportada por el equipo (`intro_CAT.mp3`, conservada sin
modificar). El montaje catalán dura 115,5 segundos de locución, un cierre musical de 2,6
segundos, la espera de reparto y la elección manual del nombre del equipo.
Castellano e inglés mantienen el montaje provisional de 169 segundos, sin voz.

La fuente de datos compartida por el montaje y las notas del GM es
`static/js/presentation-story.js` (castellano, catalán e inglés). Los tiempos
reales del catalán están en `static/js/presentation-recordings.js`, el audio en
`static/audios/intro/intro-ca.mp3` y los subtítulos exportables en `intro-ca.vtt`.
Los segundos provisionales que se indican a continuación corresponden al ensayo
en castellano e inglés; el reproductor catalán utiliza los tiempos de la grabación.

## Guion de voz y soporte visual

### 1. La Pirámide

5 s provisionales. La silueta aparece en la oscuridad.

Ante vosotros está la Pirámide.

### 2. La energía

10 s provisionales. Diez terminales rodean la Pirámide apagada.

Ahora permanece en silencio. Su energía está repartida entre diez terminales, esperando a que alguien consiga reunirla.

### 3. La misión

4 s provisionales. Un pulso anticipa la misión. Titular: DESPERTARLA.

Esa es vuestra misión.

### 4. Las pistas

13 s provisionales. Primer paso: las totxanas de la base se encienden despacio
hasta el 20 %. Se utiliza el mismo relleno que el progreso del juego. En catalán
se utilizan los tiempos reales de la locución.

Para lograrlo, tendréis que superar una serie de retos. Y pronto descubriréis que una pista puede estar delante de una persona… y cobrar sentido gracias a otra.

### 5. Cada mirada cuenta

15 s provisionales. Segundo paso: conserva el 20 % anterior y avanza lentamente
hasta el 40 %. Al llegar a escuchar al compañero aparece CADA MIRADA CUENTA.

Alguien recordará un detalle. Alguien reconocerá un patrón. Una idea que parecía no llevar a ninguna parte encontrará su lugar al escuchar a un compañero.

### 6. El primer pulso

10 s provisionales. Tercer paso: conserva el 40 % y avanza despacio hasta el 60 %.
Un pulso suave del conjunto acompaña la voz. No se destaca una totxana aislada.

Así empieza a despertar la Pirámide. Con lo que cada uno aporta. Y con lo que sois capaces de hacer juntos.

### 7. Vuestras habilidades

17 s provisionales. Ingenio, memoria, observación y precisión se suceden.

A lo largo del recorrido necesitaréis ingenio, memoria, observación y precisión. Habrá momentos para detenerse y pensar, y otros en los que tendréis que actuar al mismo tiempo.

### 8. Hacer sitio

17 s provisionales. Cuarto paso: conserva el 60 % y avanza hasta el 80 %.
Al hacer sitio a otras ideas la Pirámide se atenúa y aparece
TODAS LAS VOCES CUENTAN. La composición se mantiene durante la última frase.

Repartíos las tareas. Haced sitio a otras ideas. Cuando un camino se cierre, probad otro. La siguiente solución puede venir de quien todavía no ha hablado.

### 9. La búsqueda

8 s provisionales. La búsqueda recorre terminales y llega a la pantalla compartida.

Vuestra búsqueda os llevará de un terminal a otro. La pantalla compartida os mostrará cada reto.

### 10. Las herramientas

9 s provisionales. Token y terminal con un tamaño visual equilibrado; foco
sobre botones, luces y símbolos. Ambas cajas miden 720 × 720 px en el lienzo base.

Los tokens, los botones, las luces y los símbolos serán vuestras herramientas.

### 11. El recorrido

16 s provisionales. Se revela práctica y primer bloque.

Primero aprenderéis a utilizarlas en el Simulacro Inicial. Después comenzará la misión. Con cada reto superado, una parte de la Pirámide recuperará su energía.

### 12. QUIZ

10 s provisionales. QUIZ entra en magenta.

En mitad del recorrido llegará QUIZ: un cambio de ritmo para poner en común lo que sabéis y decidir juntos.

### 13. Carga Final

11 s provisionales. Aparecen segundo bloque y Carga Final.

Más adelante os esperan nuevos desafíos. Hasta llegar a Carga Final, donde todo el equipo tendrá que dar el último impulso.

### 14. Volvemos al inicio

4 s provisionales. El mapa vuelve a destacar el inicio.

Pero ese momento aún está por llegar.

### 15. Vuestros tokens

13 s provisionales. Token en primer plano. VUESTRO TOKEN.

Ahora recibiréis vuestros tokens. Conservad el vuestro durante toda la partida y seguid a vuestro Game Master en la primera práctica.

### 16. Despertar la Pirámide

7 s provisionales. Quinto paso: conserva el 80 % y enciende las últimas totxanas
hasta el 100 % con la llamada final. Pulso suave del conjunto.

Equipo… es hora de despertar la Pirámide.

### 17. Reparto de tokens

Espera del GM, sin locución ni avance automático. Token centrado con un indicador circular.

Nota del GM: Reparte un token por persona o pareja. Cuando todos lo tengan, abre la pantalla para elegir el nombre del equipo.

### 18. Elegir el nombre

«Tenéis que elegir un nombre para el equipo». Cuando el grupo decida el nombre, introdúcelo en el control y pulsa «Guardar nombre».

### 19. Nombre del equipo

El nombre aparece en grande al confirmar el guardado. Cuando el grupo esté listo, pulsa «Explicar el funcionamiento». A partir de entonces, el nombre permanece arriba durante la partida y el cierre.

## Guió de locució en català

Versió revisada per a la narració. Els subtítols i les notes del GM utilitzen
aquest mateix text. Per veure-la, seleccioneu **Català** a `/test` → **Sesiones** i confirmeu la sessió.

### 1. La Piràmide

Davant vostre s’alça la Piràmide.

### 2. L’energia

Ara està en silenci. La seva energia està repartida entre deu terminals, esperant que algú aconsegueixi reunir-la.

### 3. La missió

Aquesta és la vostra missió.

### 4. Les pistes

Per aconseguir-ho, haureu de superar una sèrie de reptes. I aviat descobrireu que una pista pot estar davant d’una persona… i cobrar sentit gràcies a una altra.

### 5. Cada mirada compta

Algú recordarà un detall. Algú reconeixerà un patró. Una idea que semblava no dur enlloc trobarà el seu lloc en escoltar un company.

### 6. El primer batec

Així comença a despertar la Piràmide. Amb el que cadascú aporta. I amb el que sou capaços de fer junts.

### 7. Les vostres habilitats

Al llarg del recorregut necessitareu enginy, memòria, observació i precisió. Hi haurà moments per aturar-se i pensar, i d’altres en què haureu d’actuar alhora.

### 8. Fer lloc

Repartiu-vos les tasques. Feu lloc a altres idees. Quan un camí es tanqui, proveu-ne un altre. La propera solució pot venir d’algú que encara no ha parlat.

### 9. La cerca

Buscareu pistes d’un terminal a l’altre. La pantalla compartida us mostrarà cada repte.

### 10. Les eines

Els tokens, els botons, els llums i els símbols seran les vostres eines.

### 11. El recorregut

Primer aprendreu a utilitzar-les al Simulacre Inicial. Després començarà la missió. Amb cada repte superat, una part de la Piràmide recuperarà la seva energia.

### 12. QUIZ

A mig recorregut arribarà el QUIZ: un canvi de ritme per posar en comú el que sabeu i decidir junts.

### 13. Càrrega Final

Més endavant us esperen nous reptes. Fins a arribar a la Càrrega Final, on tot l’equip haurà de donar l’últim impuls.

### 14. Tornem a l’inici

Però aquest moment encara ha d’arribar.

### 15. Els vostres tokens

Ara rebreu els vostres tokens. Conserveu-lo tota la partida i seguiu el Game Master durant la primera pràctica.

### 16. Despertar la Piràmide

Equip… és hora de despertar la Piràmide.

### 17. Repartiment de tokens

Nota del GM (no es locuta ni se subtitula): Reparteix un token per persona o parella. Quan tothom en tingui, obre la pantalla per triar el nom de l’equip.

### 18. Triar el nom

«Heu d'escollir un nom per l'equip». Quan el grup decideixi el nom, escriu-lo al control i prem «Guardar nombre».

### 19. Nom de l’equip

El nom apareix en gran quan es confirma el desament. Quan el grup estigui a punt, prem «Explicar el funcionament». A partir d’aquí, el nom es manté a dalt durant la partida i el tancament.

## Reproducción y subtítulos

Al elegir Català en Sesiones, la primera intro reproduce la locución catalana.
Su reloj de audio gobierna subtítulos, animaciones y cambios de escena: las pausas
de la grabación dejan la banda vacía, sin adelantar la siguiente frase. La música
ambiente baja a volumen 0,06 durante la voz. Pausar detiene voz, gráficos y música;
anterior/siguiente, repetir y elegir un momento buscan su posición en la grabación.
Cambiar de idioma detiene la voz catalana. Si el navegador bloquea el sonido,
la intro queda pausada y muestra «Activar so»; el GM también recibe el aviso.
En un recorrido sin QUIZ se omiten su escena y su fragmento de audio.

Revisión del 9 octubre 2026: las cuatro habilidades y los resaltados de las
herramientas usan cues visuales propios de la grabación catalana, en lugar de
repartir su tiempo uniformemente. Cada nombre coincide con su gráfico; las
pausas y los saltos restauran el mismo estado. La llamada final ajusta sus dos
cues de subtítulos, conservando el texto. El MP3 permanece intacto.

Comprobado el recorrido completo con el MP3 real: 115,5 segundos de voz y
2,6 segundos de cierre antes de la espera del GM. Revisión de las 17 escenas,
33 cues y recursos a 1920 × 1080 y 1280 × 720, incluido movimiento reducido.
Evidencias: `output/intro-revisio-sincronitzacio/`. Solo simulación, sin MQTT
ni hardware; pendiente escucha y lectura desde la sala.

La banda inferior y=880–1080 contiene los subtítulos a 40 px, máximo dos líneas,
sin superponer titulares o gráficos. El fondo y su iluminación se extienden por
toda la pantalla; la zona de subtítulos es transparente, sin franja inferior. El catalán conserva íntegro el guion aprobado,
con cues ajustados por frase a la locución. `intro-ca.vtt` contiene los mismos cues
que la pantalla. Los subtítulos de castellano e inglés siguen siendo provisionales;
sus locuciones quedan pendientes de producción. El cierre catalán ya tiene
locución propia: `static/audios/intro/final-ca.mp3`, con el guion aprobado en
`docs/audio/cierre-final-ca.txt`; no sustituye al audio de esta apertura.

Al terminar la voz de forma natural, la Pirámide permanece 2,6 segundos en
pantalla y la música se desvanece progresivamente. No se recorta ni modifica la
locución; durante este cierre no aparecen subtítulos. Pausar conserva el tiempo
y el volumen del fundido, repetir o navegar lo cancela.

El reparto de tokens sucede después de ese cierre. La voz se detiene y, en
producción, la música de fondo recupera el volumen bajo sin reiniciar la pista;
la banda queda vacía y la pantalla espera sin temporizador. El GM decide cuándo
avanzar a la explicación del Simulacro Inicial; esto no inicia ningún puzzle.

Verificación con previsualización aislada y MQTT simulado: 17 escenas a 1920 × 1080
y 1280 × 720, subtítulos, controles de audio, cambio de idioma, recorrido sin QUIZ,
bloqueo de sonido y final natural. Resultados en `output/intro-ca-audio/`.
Falta el ensayo con altavoces en la sala.

Actualización visual y de cierre comprobada en `output/intro-ajustes/`: fondo
continuo, tres escenas de cooperación, fundido musical y pausa/reanudación del
cierre; castellano, catalán e inglés, dos resoluciones y movimiento reducido.

La música de la intro comparte el reproductor persistente de la ventana exterior
de jugadores. Continúa durante explicaciones, puzzles y transiciones; Código
Sonoro silencia el fondo y la escena siguiente lo recupera. El ensayo independiente
sigue utilizando el reproductor local. Detalles en la guía de marca y
comprobaciones en `output/musica-fondo/`.

Dirección visual corregida tras revisión del usuario: retirados los diagramas
confusos y las ilustraciones de personas que no encajaban con el diseño. Las tres
escenas usan ahora la iluminación narrativa de la Pirámide aprobada por el usuario:
cinco pasos acumulativos (20 %, 40 %, 60 %, 80 % y 100 %) que iluminan las
totxanas desde la base hacia la cúspide. Se conserva lo ya iluminado y solo
se completa en la llamada final. Se utiliza el relleno del progreso del juego
y un titular da protagonismo a todas las voces. El encendido sigue el reloj de la narración y se restaura al
retroceder. No registra retos superados.
Capturas y verificación aislada: `output/intro-cinc-passos/`.
