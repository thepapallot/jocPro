/* Shared token renderer. Visual progress only; no session mutations. */
(() => {
  let serial=0;
  const imageURL=new URL('../images/shared/piramide/token-principal.webp',document.currentScript.src).href;
  const zones=[
    '0,604 138,604 581,677 597,960 0,960',
    '581,677 825,550 960,550 960,960 597,960',
    '0,530 207,530 558,582 760,484 960,484 960,550 825,550 581,677 138,604 0,604',
    '0,444 273,444 540,486 694,414 960,414 960,476 754,476 557,573 207,520 0,520',
    '0,374 335,374 523,399 632,351 960,351 960,414 694,414 540,486 273,444 0,444',
    '0,300 393,300 506,314 574,284 960,284 960,344 627,344 523,390 335,366 0,366',
    '0,240 437,240 491,248 523,236 960,236 960,284 574,284 506,314 393,300 0,300',
    '0,0 960,0 960,236 523,236 491,248 437,240 0,240',
  ];
  const centres=[[330,690],[740,665],[440,600],[440,510],[470,430],[470,345],[480,275],[480,213]];
  const outline='M67 694 L137 602 L200 520 L270 438 L334 365 L392 294 L435 240 L463 190 L477 185 L494 187 L523 236 L570 279 L627 344 L689 408 L757 476 L824 550 L895 629 L597 775 Z';
  function markup(options={}){
    const id='pyramid-token-'+(++serial);
    const holder=document.createElement('div');
    holder.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" class="pyramid-vector pyramid-token" viewBox="40 170 880 620" role="img" aria-labelledby="${id}-title" data-face-top="185" data-face-bottom="775" data-summit-x="480" data-summit-y="185">
      <title id="${id}-title">La Pirámide</title><defs>
      <clipPath id="${id}-outline"><path d="${outline}"/></clipPath>
      <filter id="${id}-light" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="linear" slope="1.7" intercept="0.08"/><feFuncG type="linear" slope="1.85" intercept="0.17"/><feFuncB type="linear" slope="2" intercept="0.24"/><feFuncA type="identity"/></feComponentTransfer></filter>
      ${zones.map((points,i)=>`<clipPath id="${id}-zone-${i}"><polygon points="${points}"/></clipPath>`).join('')}
      </defs><style>
      .pyramid-token .brick .progress-fill{opacity:0;transition:opacity .8s ease;animation:none}
      .pyramid-token .brick.is-complete .progress-fill{opacity:1}
      .pyramid-token .brick.is-new .progress-fill{transition-delay:var(--brick-delay,0ms)}
      .pyramid-token .brick{transform:none!important;animation:none!important}
      .v-stage .pyramid-token .brick .progress-fill{transition:none}
      .v-stage .pyramid-token .brick.is-complete .progress-fill,.f-cinema .pyramid-token .brick.is-complete .progress-fill{opacity:1}
      @media(prefers-reduced-motion:reduce){.pyramid-token .brick .progress-fill{transition:none}}
      </style>
      <image href="${imageURL}" width="960" height="960"/>
      <path class="pyramid-outline" d="${outline}" fill="none" stroke="none"/>
      ${zones.map((_,i)=>`<g class="brick" id="${id}-brick-${i}" data-row="${8-i}" data-column="0" data-cx="${centres[i][0]}" data-cy="${centres[i][1]}" clip-path="url(#${id}-zone-${i})"><image class="progress-fill" href="${imageURL}" width="960" height="960" filter="url(#${id}-light)"/></g>`).join('')}
    </svg>`;
    const root=holder.firstElementChild;
    root.classList.add(...String(options.className||'').split(' ').filter(Boolean));
    update(root,options.progress||0,options.previous);
    return holder.innerHTML;
  }
  function update(container, percentage, previous) {
    const svg = container.matches?.('svg') ? container : container.querySelector('svg.pyramid-vector');
    if (!svg) return;
    const progress = Math.max(0, Math.min(100, Number(percentage) || 0));
    const bricks = [...svg.querySelectorAll('.brick')].sort((a,b) => Number(b.dataset.row)-Number(a.dataset.row) || Number(a.dataset.column)-Number(b.dataset.column));
    const completed = Math.round(bricks.length * progress / 100);
    const old = previous === undefined ? completed : Math.round(bricks.length * Math.max(0,Math.min(100,Number(previous)||0)) / 100);
    bricks.forEach((brick,index) => {
      brick.style.setProperty('--brick-delay',Math.max(0,index-old)*110+'ms');
      brick.style.setProperty('--brick-order',index);
      brick.classList.toggle('is-complete', index < completed);
      brick.classList.toggle('is-new', index >= old && index < completed);
    });
    svg.dataset.progress = progress;
  }
  function paint(container, brickId, color) {
    const brick = [...container.querySelectorAll('.brick')].find(b => b.id.endsWith(brickId));
    if (!brick) return false;
    brick.classList.toggle('is-selected', Boolean(color));
    if (color) brick.style.setProperty('--brick-color', color);
    else brick.style.removeProperty('--brick-color');
    return true;
  }
  // Polygon centres keep particles on the visible masonry of both faces.
  function center(brick) {
    if (brick.hasAttribute('data-cx')) return {x:Number(brick.dataset.cx), y:Number(brick.dataset.cy)};
    const box = brick.querySelector('.progress-fill').getBBox();
    return {x:box.x+box.width/2, y:box.y+box.height/2};
  }
  window.PyramidLogo = {markup, update, paint, center};
})();
