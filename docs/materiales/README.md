# Cartel de entrada

Fuente editable: `cartel-entrada-a4.html`. Una página A4 horizontal en castellano,
con Rajdhani e Inter locales y el token maestro sin modificar. El cartel da la
bienvenida al equipo; no incluye reglas, datos comerciales ni firma del organizador.

Generar el PDF desde la raíz del repositorio con Chrome:

```bash
mkdir -p output/pdf
google-chrome --headless --no-sandbox --disable-gpu \
  --user-data-dir=/tmp/la-piramide-cartel-chrome \
  --allow-file-access-from-files --no-pdf-header-footer \
  --print-to-pdf="$PWD/output/pdf/la-piramide-cartel-entrada-a4-horizontal.pdf" \
  --run-all-compositor-stages-before-draw --virtual-time-budget=3000 \
  "file://$PWD/docs/materiales/cartel-entrada-a4.html"
pdftoppm -r 300 -png -singlefile \
  output/pdf/la-piramide-cartel-entrada-a4-horizontal.pdf \
  output/pdf/la-piramide-cartel-entrada-a4-horizontal
```

Imprimir en A4 horizontal, a tamaño real (100 %), sin cabeceras ni pies. El diseño
lleva fondo hasta el borde y mantiene el contenido dentro de una zona segura de
17 mm. Para cubrir también el borde del papel se necesita impresión sin márgenes.

Verificación del 2 de diciembre de 2026: una página A4 horizontal, fuentes
incrustadas, textos completos y revisión visual del PDF renderizado. Los recursos
se leen desde sus rutas activas. No se modifican pantallas del juego ni se inicia
el servidor.
