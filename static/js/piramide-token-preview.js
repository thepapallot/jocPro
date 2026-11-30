/* Review fixture: no MQTT, live state, scores, persistence or game commands. */
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  const scenes = ['welcome', 'briefing', 'celebration'];
  const clean = params.get('clean') === '1';
  const stage = document.getElementById('stage');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let scene = scenes.includes(params.get('scene')) ? params.get('scene') : 'welcome';
  let step = Math.max(0, Math.min(5, Number(params.get('step') ?? 4) || 0));
  let completed = Math.max(0, Math.min(8, Math.round(Number(params.get('progress') ?? 4) || 0)));
  let svg;
  let frame;
  document.body.classList.toggle('clean', clean);

  function fit() {
    const viewport = document.getElementById('viewport');
    const toolbarHeight = clean ? 0 : document.querySelector('.review-tools').getBoundingClientRect().height;
    viewport.style.height = `${window.innerHeight - toolbarHeight}px`;
    stage.style.setProperty('--scale', Math.min(viewport.clientWidth / 1920, viewport.clientHeight / 1080));
  }
  function briefing() {
    document.querySelectorAll('[data-card]').forEach(card => {
      const visible = Number(card.dataset.card) <= step;
      card.classList.toggle('is-hidden', !visible);
      card.setAttribute('aria-hidden', String(!visible));
      card.inert = !visible;
    });
    document.getElementById('attention').hidden = step < 5;
    document.querySelector('.cards').inert = step === 5;
    document.getElementById('previous').disabled = step === 0;
    document.getElementById('next').disabled = step === 5;
    document.getElementById('step-label').textContent = step === 0 ? 'Objectiu' : step === 5 ? 'Atenció' : `Targeta ${step} / 4`;
  }
  function progress(animate = false) {
    if (!svg) return;
    cancelAnimationFrame(frame);
    const bricks = [...svg.querySelectorAll('.brick')];
    const count = Math.round(bricks.length * completed / 8);
    const previous = animate && !reduced.matches ? Math.round(bricks.length * Math.max(0, completed - 1) / 8) : count;
    svg.classList.remove('is-celebrating');
    svg.classList.toggle('has-progress', completed > 0);
    svg.setAttribute('aria-label', `Progrés simulat: ${completed} de 8 reptes`);
    bricks.forEach((brick, index) => {
      brick.style.setProperty('--delay', '0ms');
      brick.querySelector('.progress-fill').style.transition = 'none';
      brick.classList.toggle('is-complete', index < previous);
    });
    // Commit the previous state before adding the newly earned light.
    void svg.getBoundingClientRect();
    frame = requestAnimationFrame(() => {
      bricks.forEach((brick, index) => {
        brick.querySelector('.progress-fill').style.transition = '';
        brick.querySelector('.progress-fill').style.transitionDelay = `${animate ? Math.max(0, index - previous) * 180 : 0}ms`;
        brick.style.setProperty('--delay', `${animate ? Math.max(0, index - previous) * 180 : 0}ms`);
        brick.classList.toggle('is-complete', index < count);
      });
      if (animate && completed > 0 && !reduced.matches) svg.classList.add('is-celebrating');
    });
  }
  function show() {
    for (const name of scenes) document.getElementById(name).hidden = name !== scene;
    document.querySelectorAll('[data-scene]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.scene === scene)));
    document.getElementById('briefing-tools').hidden = scene !== 'briefing';
    document.getElementById('celebration-tools').hidden = scene !== 'celebration';
    document.getElementById('clean-link').href = `?scene=${scene}&clean=1&step=${step}&progress=${completed}`;
    document.documentElement.dataset.scene = scene;
    briefing();
    if (scene === 'celebration') progress();
    fit();
  }
  document.querySelectorAll('[data-scene]').forEach(button => button.addEventListener('click', () => { scene = button.dataset.scene; show(); }));
  document.getElementById('previous').addEventListener('click', () => { step = Math.max(0, step - 1); show(); });
  document.getElementById('next').addEventListener('click', () => { step = Math.min(5, step + 1); show(); });
  const select = document.getElementById('progress');
  for (let i = 0; i <= 8; i++) select.add(new Option(`${i} / 8`, i));
  select.value = completed;
  select.addEventListener('change', () => { completed = Number(select.value); show(); });
  document.getElementById('replay').addEventListener('click', () => progress(true));
  reduced.addEventListener('change', () => progress());
  window.addEventListener('resize', fit);
  new ResizeObserver(fit).observe(document.querySelector('.review-tools'));
  document.fonts.ready.then(fit);
  show();
  fetch('../images/shared/piramide/simbol-progres.svg').then(response => {
    if (!response.ok) throw new Error('No s’ha pogut carregar la piràmide de progrés.');
    return response.text();
  }).then(source => {
    // Only the trusted, local SVG included with this review fixture is inserted.
    const parsed = new DOMParser().parseFromString(source, 'image/svg+xml');
    svg = document.importNode(parsed.documentElement, true);
    document.getElementById('progress-art').append(svg);
    progress();
    document.documentElement.dataset.ready = 'true';
  }).catch(error => {
    document.getElementById('progress-art').textContent = error.message;
    document.documentElement.dataset.ready = 'error';
  });
})();
