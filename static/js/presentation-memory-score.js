/* Shared pre-game scoring examples, based on Memory's animated screen.
   These figures illustrate rules; they never read or write game scores. */
(() => {
  const medallion = '/static/images/redesign-v2/objects/points-medallion.svg';
  const sequence = [['error', 1500], ['break', 2900], ['settled', 4000]];

  function markup(lang, example) {
    const t = example.copy[lang],gain=example.kind==='gain';
    return `<section class="mscore" data-state="points" data-kind="${example.kind}" data-lang="${lang}">
      <div class="mscore-aura" aria-hidden="true"></div>
      <div class="mscore-eyebrow">${t.eyebrow}</div>
      <div class="mscore-tally">
        <span class="mscore-coin" aria-hidden="true">
          <span class="mscore-coin-body">
            ${[-3, -2, -1, 0, 1, 2, 3].map(d => `<span class="mscore-coin-edge" style="--coin-depth:${d}px"></span>`).join('')}
            <img class="mscore-coin-face mscore-coin-front" src="${medallion}" alt="" width="236" height="236">
            <img class="mscore-coin-face mscore-coin-back" src="${medallion}" alt="" width="236" height="236">
          </span>
        </span>
        <div class="mscore-value">
          <div class="mscore-numbers" role="img" aria-label="${t.stake} · ${gain?'+':''}${example.from} → ${gain?'+':''}${example.to}">
            <span class="mscore-number" aria-hidden="true">${gain?'+':''}${example.from}</span>
            <span class="mscore-number mscore-number-next" aria-hidden="true">${gain?'+':''}${example.to}</span>
            <svg class="mscore-crack" viewBox="0 0 320 340" preserveAspectRatio="none" aria-hidden="true">
              <path d="M152 0 130 64 176 100 122 176 168 226 146 340"/>
            </svg>
            <span class="mscore-shards" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>
          </div>
          <span class="mscore-unit">${t.stake}</span>
        </div>
      </div>
      <div class="mscore-message">
        <p class="mscore-rule">${t.rule}</p>
        <p class="mscore-penalty"><span class="mscore-penalty-delta" aria-hidden="true">${gain?'+':'−'}${example.delta}</span><span>${t.penalty}</span></p>
        ${t.detail?`<p class="mscore-detail">${t.detail}</p>`:''}
      </div>
    </section>`;
  }

  function stop(root) {
    (root.mscoreTimers || []).forEach(clearTimeout);
    root.mscoreTimers = [];
  }

  function mount(root) {
    if (!root) return;
    stop(root);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.dataset.state = 'settled';
      return;
    }
    root.dataset.state = 'points';
    root.mscoreTimers = sequence.map(([state, at]) => setTimeout(() => { root.dataset.state = state; }, at));
  }

  window.PyramidMemoryScore = { markup, mount, stop };
})();
