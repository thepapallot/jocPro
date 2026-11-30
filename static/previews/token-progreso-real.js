/* Visual prototype only. Uses the original token render, never session state. */
(() => {
  'use strict';
  let serial = 0;
  // Eight lighting zones follow the photographed/rendered faces, base to apex.
  // Their count is visual only: progress always derives from completed / total.
  const zones = [
    '0,604 138,604 581,677 597,960 0,960',
    '581,677 825,550 960,550 960,960 597,960',
    '0,530 207,530 558,582 760,484 960,484 960,550 825,550 581,677 138,604 0,604',
    '0,444 273,444 540,486 694,414 960,414 960,476 754,476 557,573 207,520 0,520',
    '0,374 335,374 523,399 632,351 960,351 960,414 694,414 540,486 273,444 0,444',
    '0,300 393,300 506,314 574,284 960,284 960,344 627,344 523,390 335,366 0,366',
    '0,240 437,240 491,248 523,236 960,236 960,284 574,284 506,314 393,300 0,300',
    '0,0 960,0 960,236 523,236 491,248 437,240 0,240',
  ];
  function markup(src) {
    const id = 'real-token-' + ++serial;
    return `<svg class="real-token" viewBox="0 0 960 960" role="img" aria-label="Pirámide: sin pruebas superadas" data-lit="0">
      <defs>
        <filter id="${id}-light" color-interpolation-filters="sRGB">
          <feComponentTransfer>
            <feFuncR type="linear" slope="1.7" intercept="0.08"/>
            <feFuncG type="linear" slope="1.85" intercept="0.17"/>
            <feFuncB type="linear" slope="2" intercept="0.24"/>
            <feFuncA type="identity"/>
          </feComponentTransfer>
        </filter>
        ${zones.map((points,i)=>`<clipPath id="${id}-${i}"><polygon points="${points}"/></clipPath>`).join('')}
      </defs>
      <image href="${src}" width="960" height="960"/>
      ${zones.map((_,i)=>`<g clip-path="url(#${id}-${i})" class="token-light-zone"><image href="${src}" width="960" height="960" filter="url(#${id}-light)"/></g>`).join('')}
    </svg>`;
  }
  function set(svg, completed, total, animate = true) {
    const count = Number.isFinite(completed) ? Math.max(0, completed) : 0;
    const validTotal = Number.isFinite(total) && total > 0;
    const lit = validTotal ? Math.round(zones.length * Math.min(count / total, 1)) : 0;
    const previous = Number(svg.dataset.lit || 0);
    svg.classList.toggle('instant', !animate);
    svg.querySelectorAll('.token-light-zone').forEach((zone, i) => {
      zone.style.transitionDelay = animate && i >= previous && i < lit ? `${(i - previous) * 100}ms` : '0ms';
      zone.classList.toggle('is-lit', i < lit);
    });
    svg.dataset.lit = lit;
    svg.setAttribute('aria-label', validTotal ? `Pirámide: ${Math.min(count, total)} de ${total} pruebas superadas` : 'Pirámide: sin progreso disponible');
  }
  window.RealTokenPreview = { markup, set };
})();
