(() => {
    const screen = document.querySelector('.level-exhaustion');
    const minimumDisplayMs = 3000;
    let shownAt = 0;
    let advanceTimer = null;

    function show() {
        if (!screen.hidden) return;
        shownAt = performance.now();
        screen.hidden = false;
    }

    function cancelAdvance() {
        clearTimeout(advanceTimer);
        advanceTimer = null;
    }

    window.PyramidLevelExhaustion = {
        show,
        hide() {
            cancelAdvance();
            screen.hidden = true;
        },
        advance() {
            show();
            if (advanceTimer !== null) return;
            const nextId = window.NEXT_PUZZLE_ID ?? window.PYRAMID_GAME?.finalId;
            if (!Number.isInteger(nextId)) {
                console.error('Cannot advance exhausted puzzle: missing next puzzle ID');
                return;
            }
            advanceTimer = setTimeout(() => {
                const path = '/presentacio/' + nextId;
                const language = window.PyramidLanguage?.current?.() || window.PYRAMID_GAME?.language || 'es';
                window.location.assign(window.PyramidLanguage?.path?.(path, language) || path + '?lang=' + encodeURIComponent(language));
            }, Math.max(0, minimumDisplayMs - (performance.now() - shownAt)));
        }
    };

    window.addEventListener('pagehide', cancelAdvance);
})();
