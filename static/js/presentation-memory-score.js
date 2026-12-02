/* Shared pre-game scoring examples, based on Memory's animated screen.
   These figures illustrate rules; they never read or write game scores. */
(() => {
  const medallion = '/static/images/redesign-v2/objects/points-medallion.svg';
  const breakSound = '/static/audios/effects/punts_trencats.wav';
  const lossSequence = [['error', 1500], ['break', 2900], ['settled', 4000]];
  const gainSequence = [['golden-cue', 3000], ['settled', 5000]];
  const fragments = [
    ['0 0, 32% 0, 29% 23%, 35% 49%, 0 56%', -176, -105, -24],
    ['32% 0, 68% 0, 62% 24%, 69% 50%, 35% 49%, 29% 23%', -14, -156, 16],
    ['68% 0, 100% 0, 100% 42%, 69% 50%, 62% 24%', 161, -108, 24],
    ['0 56%, 35% 49%, 30% 74%, 38% 100%, 0 100%', -160, 138, -27],
    ['35% 49%, 69% 50%, 64% 77%, 71% 100%, 38% 100%, 30% 74%', 9, 167, -15],
    ['69% 50%, 100% 42%, 100% 100%, 71% 100%, 64% 77%', 178, 127, 28],
  ];

  function coinMarkup() {
    return `<span class="mscore-coin" aria-hidden="true">
      <span class="mscore-coin-body">
        ${[-3, -2, -1, 0, 1, 2, 3].map(d => `<span class="mscore-coin-edge" style="--coin-depth:${d}px"></span>`).join('')}
        <img class="mscore-coin-face mscore-coin-front" src="${medallion}" alt="" width="236" height="236">
        <img class="mscore-coin-face mscore-coin-back" src="${medallion}" alt="" width="236" height="236">
      </span>
    </span>`;
  }

  function markup(lang, example) {
    const t = example.copy[lang];
    if (example.kind === 'gain') return `<section class="mscore" data-state="points" data-kind="gain" data-lang="${lang}" aria-label="${t.label}">
      <div class="mscore-aura" aria-hidden="true"></div>
      <div class="mscore-eyebrow">${t.eyebrow}</div>
      <div class="mscore-regular">
        <div class="mscore-tally">
          ${coinMarkup()}
          <div class="mscore-value">
            <p class="mscore-regular-value">+${example.from}</p>
            <span class="mscore-unit">${t.stake}</span>
          </div>
        </div>
        <p class="mscore-rule">${t.rule}</p>
      </div>
      <div class="mscore-golden">
        <p class="mscore-golden-cue">${t.cue}</p>
        <div class="mscore-tally mscore-golden-tally">
          ${coinMarkup()}
          <p class="mscore-penalty"><span class="mscore-penalty-delta">+${example.to}</span><span>${t.penalty}</span></p>
        </div>
      </div>
    </section>`;
    return `<section class="mscore" data-state="points" data-kind="${example.kind}" data-lang="${lang}">
      <div class="mscore-aura" aria-hidden="true"></div>
      <div class="mscore-eyebrow">${t.eyebrow}</div>
      <div class="mscore-tally">
        ${coinMarkup()}
        <div class="mscore-value">
          <div class="mscore-numbers" role="img" aria-label="${t.stake} · ${example.from} → ${example.to}">
            <span class="mscore-number mscore-number-from" aria-hidden="true">${example.from}</span>
            <span class="mscore-number mscore-number-next" aria-hidden="true">${example.to}</span>
            <div class="mscore-fragments" aria-hidden="true">
              ${fragments.map(([outline,x,y,rotation])=>`<span class="mscore-number mscore-fragment"
                style="--outline:polygon(${outline});--dx:${x}px;--dy:${y}px;--rotation:${rotation}deg">${example.from}</span>`).join('')}
            </div>
          </div>
          <span class="mscore-unit">${t.stake}</span>
        </div>
      </div>
      <div class="mscore-message">
        <p class="mscore-rule">${t.rule}</p>
        <p class="mscore-penalty"><span class="mscore-penalty-delta" aria-hidden="true">−${example.delta}</span><span>${t.penalty}</span></p>
        ${t.detail?`<p class="mscore-detail">${t.detail}</p>`:''}
      </div>
    </section>`;
  }

  function stop(root) {
    (root.mscoreTimers || []).forEach(clearTimeout);
    root.mscoreTimers = [];
    root.mscoreAudio?.pause();
    delete root.mscoreAudio;
  }

  function mount(root) {
    if (!root) return;
    stop(root);
    const gain = root.dataset.kind === 'gain';
    if (!gain && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.dataset.state = 'settled';
      return;
    }
    root.dataset.state = 'points';
    const audio = root.dataset.kind === 'loss' ? new Audio(breakSound) : null;
    if (audio) {
      audio.preload = 'auto';
      root.mscoreAudio = audio;
    }
    root.mscoreTimers = (gain ? gainSequence : lossSequence).map(([state, at]) => setTimeout(() => {
      root.dataset.state = state;
      if (state === 'break' && audio) {
        audio.play().catch(error => {
          if (root.mscoreAudio === audio) console.warn('[presentation-memory-score] Could not play the points break effect:', error);
        });
      }
    }, at));
  }

  window.PyramidMemoryScore = { markup, mount, stop };
})();
