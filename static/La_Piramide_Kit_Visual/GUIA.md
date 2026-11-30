# La Piràmide · Recursos visuals

La carpeta `piramide/` conté els recursos del token número 5. Als renders i al fitxer 3D, la peça té la geometria del model d’impressió de 70 × 70 × 55 mm. El símbol vectorial simplifica els maons i fa més gruixudes les dues franges perquè es llegeixin en petit.

**Selecció per a la maqueta del 28 novembre 2026:** `renders/principal.webp`,
`marca/simbol.svg` i `marca/favicon.svg` s’han mogut, sense modificar ni duplicar,
a [`../images/shared/piramide/`](../images/shared/piramide/README.md).
Ara es diuen `token-principal.webp`, `simbol.svg` i `favicon.svg`.
La resta del kit conserva les ubicacions indicades a continuació.

## Tria el recurs

| Ús | Fitxer dins de `piramide/` | Format |
| --- | --- | --- |
| Símbol sobre fons clar o fosc | [`simbol.svg`](../images/shared/piramide/simbol.svg) (mogut) · `marca/simbol-fosc.svg` | SVG transparent |
| Símbol d’una tinta | `marca/simbol-monocrom.svg` · `marca/simbol-blanc.svg` | SVG transparent |
| Logotip amb el nom | `marca/logotip-ca.svg` · `marca/logotip-es.svg` · `marca/logotip-en.svg` | SVG amb lletres vectoritzades |
| Icona de pestanya | [`favicon.svg`](../images/shared/piramide/favicon.svg) (mogut) · `marca/favicon-32.png` | SVG i PNG |
| Símbol per a un editor de vídeo | `marca/simbol.png` · `marca/simbol-blanc.png` | PNG transparent de 640 × 520 |
| Peça en tres quarts per a la web | [`token-principal.webp`](../images/shared/piramide/token-principal.webp) (mogut) | WebP transparent de 960 × 960 |
| Peça en alta resolució | `renders/principal.png` | PNG transparent de 1800 × 1800 |
| Altres angles | `renders/frontal.png` · `renders/revers.png` · `renders/superior.png` · `renders/base-05.png` | PNG transparents de 1600 × 1600 |
| Portada a punt per projectar | `presentacio/portada-ca.jpg` · `presentacio/portada-es.jpg` · `presentacio/portada-en.jpg` | 1920 × 1080 |
| Fotograma o primer pla dels maons | `presentacio/obertura.png` · `presentacio/detall.png` | 2560 × 1440 |
| Escena amb la peça a la dreta | `presentacio/escenari.png` | 1920 × 1080, espai a l’esquerra per al títol |
| Fons per a textos i transicions | `presentacio/fons-per-a-text.png` | Plató buit per muntar-hi gràfics al damunt |
| Entrada de vídeo | `presentacio/entrada-7s.mp4` | 7 s, 1920 × 1080, 25 fps, H.264, sense àudio ni text |
| Model per a web o animació | `model/token-05.glb` | glTF binari amb quatre materials i un gir complet de 12 s |

## Incorpora-ho al projecte

En aquest projecte, utilitza els recursos seleccionats a `static/images/shared/piramide/`.
No cal copiar ni sincronitzar una segona carpeta. Aquesta plantilla mostra el token
sobre el fons de la pantalla. El render i el símbol ja s’utilitzen al frontend del joc; el visor conserva la proposta inicial.

```html
<img src="{{ url_for('static', filename='images/shared/piramide/token-principal.webp') }}"
     width="320" height="320" alt="Token de La Piràmide">
```

Per posar el símbol a la pestanya del navegador, afegeix aquesta línia dins de `<head>`.

```html
<link rel="icon" type="image/svg+xml"
      href="{{ url_for('static', filename='images/shared/piramide/favicon.svg') }}">
```

El GLB s’obre en un visor glTF, a Blender o amb Three.js. Utilitza metres, l’eix Y apunta amunt i l’origen és al centre de la base. Pots activar l’animació `Gir_360_12s` al visor o triar una vista fixa. Els quatre materials es diuen `grafit`, `numero-blanc`, `blau-clar` i `lila`.

Els colors base del 3MF són `#191B22` (grafit), `#FAFAFC` (blanc), `#79CCFB` (blau clar) i `#BC9CEF` (lila). La il·luminació de plató crea els reflexos dels fotogrames. El número blanc queda a la cara inferior.

