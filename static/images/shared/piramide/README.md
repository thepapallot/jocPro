## Actualización · 30 noviembre 2026

El progreso real utiliza ahora `token-principal.webp`, intacto, con máscaras de
iluminación en `static/js/pyramid-logo.js`. Ocho zonas visuales conservan la
proporción de pruebas superadas respecto al total configurado. No representan
puntos, participantes ni terminales. La imagen se reutiliza sin copias.
El SVG simplificado descrito debajo queda como referencia histórica y recurso
de compatibilidad; los visores anteriores pueden seguir usándolo.

# Nova identitat basada en el token imprès

Recursos seleccionats del kit aportat per Agustí el 28 novembre 2026.
La guia del kit descriu una peça de 70 × 70 × 55 mm. El número 5 és a la base.
Els renders són representacions del model, no fotografies de la impressió.

| Recurs | Origen i ús actual |
| --- | --- |
| `token-principal.webp` | `La_Piramide_Kit_Visual/piramide/renders/principal.webp`, mogut sense modificar. Render transparent 960 × 960 integrat a presentacions, taulers i ajudes del GM. |
| `simbol.svg` | `La_Piramide_Kit_Visual/piramide/marca/simbol.svg`, mogut sense modificar. Símbol simplificat del kit. |
| `favicon.svg` | `La_Piramide_Kit_Visual/piramide/marca/favicon.svg`, mogut sense modificar. Pestanyes de jugadors, GM i visor. |
| `simbol-progres.svg` | Mestre de progrés integrat, derivat de `simbol.svg`, amb 18 superfícies de maons il·luminables. Conserva contorn, juntes i franges originals. |

No s’han generat imatges amb IA ni s’han duplicat els recursos moguts.
Les altres vistes, logotips, vídeo i GLB continuen al kit de referència.

## Progrés integrat

Els 18 segments corresponen a les superfícies visibles del símbol simplificat
i substitueixen els 42 blocs del mestre anterior. No representen una assignació
de jugadors o terminals.
El joc representa `round(18 × reptes superats / total configurat)` segments, de baix a dalt.
Conserva les dues franges de color i afegeix llum a les cares dels maons.
Integrat a `PyramidLogo`, la intro narrada, les capçaleres i les celebracions.
El tancament usa el contorn nou per a l’ona i el centre de cada cara per als
efectes. Es conserven les API `markup`, `update` i `paint`, les classes
`.brick` / `.progress-fill` i els estats; canvien la geometria i els identificadors
de bloc, sense cap consumidor actiu amb identificadors antics fixos.
`PyramidLogo.center` proporciona el centre interior de cada cara.
El component síncron incorpora el mateix SVG; el test comprova que coincideix
exactament amb el mestre. L’enllaç `static/branding/piramide-vector.svg` evita
còpies sincronitzades i conserva la ruta antiga.

El visor usa únicament estat local en memòria. No llegeix ni escriu sessions,
punts, resultats o progrés de la partida. El selector 0–8 simula el recorregut
de referència; el joc integrat utilitza el total configurat real.
Repetir la llum reprodueix el pas de l’últim repte simulat. Moviment reduït
mostra directament l’estat final.

## Revisió

Visor: [`piramide-token.html`](../../../previews/piramide-token.html).
Canvia entre benvinguda, explicació de Memòria i celebració. A l’explicació,
les fletxes recorren objectiu → quatre targetes → Atenció i permeten tornar enrere.
«Només pantalla» obre la composició sense les eines de revisió.

Els textos de Memòria i la regla de puntuació provenen de
`static/js/presentation-flow.js`; l’alfa, el terminal i la botonera són els
recursos aprovats actuals. L’alfa amb pedestal apareix una sola vegada.
El titular de celebració conserva «Memòria d’equip!». No s’inventen punts guanyats.

### Comprovació de la primera proposta

40 comprovacions correctes en Chrome amb la previsualització estàtica:
1920 × 1080 i 1280 × 720; canvi de composició; objectiu, quatre targetes
i Atenció en els dos sentits; posicions fixes; progrés 0, 1, 4 i 8 de 8;
repetició de la llum i moviment reduït. Sense errors de JavaScript ni recursos
absents. Revisió visual de les captures a les dues resolucions.

Evidències locals a `output/piramide-token/` (captures i `report.json`).
Només simulació en català, sense MQTT, hardware, so ni desplegament.
La nova identitat s’ha aprovat i integrat després d’aquesta primera revisió.
La lectura des de la sala continua pendent. Comprovació de la integració i
evidències: `docs/INTEGRACION_TOKEN_3D.md` des de l’arrel del repositori.

Per obrir el visor sense iniciar el joc, des de l’arrel del repositori:

```sh
python3 -m http.server 8772 --bind 127.0.0.1
```

Visita `http://127.0.0.1:8772/static/previews/piramide-token.html`.
El visor carrega l’SVG per HTTP; no s’ha d’obrir com un fitxer `file://`.
