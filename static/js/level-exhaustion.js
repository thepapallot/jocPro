(() => {
    const screen = document.querySelector('.level-exhaustion');
    const game = window.PYRAMID_GAME;
    const titles = {
        attempts: ['game.memoryExhausted', 'INTENTOS AGOTADOS'],
        time: ['game.levelTimeExhausted', 'TIEMPO AGOTADO']
    };
    let leaving = false;
    let delay, frame, stage;
    let ready = false;

    const host = () => {
        try { return window.parent !== window && window.parent.location.origin === location.origin ? window.parent : null; }
        catch { return null; }
    };
    // The final level has no next puzzle: it closes on the final presentation.
    const closing = () => game?.puzzleId !== undefined && game.puzzleId === game.finalId;
    const language = () => window.PyramidLanguage?.current?.() || game?.language || 'es';
    function destination() {
        if (closing()) return '/final';
        const nextId = window.NEXT_PUZZLE_ID ?? game?.finalId;
        return Number.isInteger(nextId) ? '/presentacio/' + nextId : null;
    }

    // The backend names how the points reached zero; the template sets the default.
    function setReason(reason) {
        const key = titles[reason] ? reason : screen.dataset?.reason;
        const title = screen.querySelector?.('h2');
        if (!titles[key] || !title) return;
        const [i18n, fallback] = titles[key];
        screen.dataset.reason = key;
        title.dataset.i18n = i18n;
        title.textContent = window.PyramidLanguage?.t?.(i18n, fallback) ?? fallback;
    }

    // The Game Master moves on from the control panel, like after a victory.
    function report() {
        if (screen.hidden) return;
        const sessionId = host()?.PyramidRun?.snapshot().sessionId;
        (host() || window.opener)?.postMessage({
            type: 'pyramid-presentation-state', sessionId, realPage: true, phase: 'slides', mode: 'live',
            kind: 'exhausted', screen: 'exhausted', step: 0, labels: ['Nivel agotado'],
            puzzleId: game?.puzzleId, language: language(), name: game?.name,
            canNext: ready && Boolean(destination()), nextLabel: closing() ? 'Mostrar cierre y foto →' : 'Siguiente nivel →',
            automatic: false,
            note: ready ? 'La pirámide está iluminada. Avanza cuando el equipo esté preparado.' : 'Nivel agotado. El equipo conserva 0 puntos y se iluminará su tramo de la pirámide.'
        }, location.origin);
    }

    function next() {
        const path = destination();
        if (screen.hidden || !ready || !path || leaving) return;
        leaving = true;
        window.location.assign(window.PyramidLanguage?.path?.(path, language()) || path + '?lang=' + encodeURIComponent(language()));
    }

    function show(reason) {
        if (!screen.hidden) return;
        setReason(reason);
        screen.hidden = false;
        const run = host()?.PyramidRun;
        const before = run?.snapshot();
        const lighting = window.PyramidVictory;
        ready = !lighting;
        if (lighting) {
            delay = setTimeout(() => {
                screen.insertAdjacentHTML('afterend', lighting.markup());
                stage = screen.nextElementSibling;
                const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
                const view = lighting.create(stage, {
                    order: [...game.order, game.finalId], puzzleId: game.puzzleId, language: language(), reduced,
                    previousIds: before?.completedIds || [], completedIds: (before?.completedIds || []).filter(id => id !== game.puzzleId),
                    previousLitIds: [...(before?.completedIds || []), ...(before?.failedIds || [])],
                    failedIds: [...(before?.failedIds || []), game.puzzleId]
                });
                stage.setAttribute('aria-label', game.name);
                screen.setAttribute('aria-hidden', 'true');
                const start = performance.now();
                function tick(now) {
                    const end = lighting.CUES.end;
                    const elapsed = reduced ? end : Math.min(end, (now - start) / 1000);
                    view.render(elapsed);
                    if (elapsed < end) frame = requestAnimationFrame(tick);
                    else { ready = true; report(); }
                }
                tick(start);
            }, 5000);
        }
        report();
    }

    window.PyramidLevelExhaustion = {
        show,
        // Puzzles still call advance() when the backend closes the level.
        advance: show,
        hide() {
            if (screen.hidden) return;
            screen.hidden = true;
            if (delay !== undefined) clearTimeout(delay);
            if (frame !== undefined) cancelAnimationFrame(frame);
            if (stage) screen.removeAttribute('aria-hidden');
            stage?.remove();
            stage = null;
            ready = false;
        },
        get active() { return !screen.hidden; }
    };

    window.addEventListener('message', event => {
        if (screen.hidden || event.origin !== location.origin ||
            event.source !== (host() || window.opener) ||
            event.data?.type !== 'pyramid-presentation-command') return;
        if (event.data.action === 'sync') report();
        if (event.data.action === 'next') next();
    });
})();
