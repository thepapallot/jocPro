(function() {
    const tr = (key, fallback, values = {}) => window.PyramidLanguage?.t?.('game.' + key, fallback, values) ?? fallback;

    const countdownEl = document.getElementById('countdown');
    const pointsValueEl = document.getElementById('p6-points-value');
    const messageEl = document.getElementById('message');
    const statusBadgeEl = document.getElementById('status-badge');
    const trackerPanelEl = document.getElementById('tracker-panel');
    const shellEl = document.getElementById('puzzle6-shell');
    const retryScreen = document.getElementById('p6-retry-screen');
    const retryTitle = document.getElementById('p6-retry-title');
    const retryCountdown = document.getElementById('p6-retry-countdown');
    const DEFAULT_MESSAGE = tr('energyAction', "Alinea cada token con su color antes de que desaparezca.");
    const WAITING_MESSAGE = tr('waitingSync', "Esperando sincronizacion del sistema.");

    let solved = false;
    let exhausted = false;
    let active = false;
    let endTime = null;
    let countdownTimer = null;
    let resetTimer = null;
    let lastRenderedSecond = null;
    let urgency = null;

    // Sound helper and URLs
    function playSound(url, options = {}) {
        const audio = new Audio(url);
        if (typeof options.playbackRate === 'number') {
            audio.playbackRate = options.playbackRate;
        }
        if (typeof options.volume === 'number') {
            audio.volume = options.volume;
        }
        audio.play().catch(err => console.warn("Audio play failed:", err));
    }
    const PHASE_KO_SOUND_URL = "/static/audios/effects/fase_nocompletada.wav";

    function clearTimers() {
        clearInterval(countdownTimer);
        clearInterval(resetTimer);
        countdownTimer = null;
        resetTimer = null;
    }

    function hideRetryScreen() {
        retryScreen.hidden = true;
        retryTitle.textContent = '';
        retryCountdown.textContent = '';
    }

    function setMessage(text = DEFAULT_MESSAGE, isFailure = false) {
        if (!messageEl) return;
        messageEl.textContent = text;
        messageEl.classList.toggle('failure', Boolean(isFailure));
    }

    function setStatusBadge(state = 'active', text = null) {
        if (!statusBadgeEl) return;
        statusBadgeEl.classList.remove('failure', 'solved');
        if (state === 'failure') {
            statusBadgeEl.classList.add('failure');
        } else if (state === 'solved') {
            statusBadgeEl.classList.add('solved');
        }
        statusBadgeEl.textContent = text || (state === 'failure' ? tr('recharging', "Recargando") : state === 'solved' ? tr('completed', "Completado") : 'Activa');
    }

    function setTrackerState(state = 'active') {
        if (!trackerPanelEl) return;
        trackerPanelEl.classList.remove('is-active', 'is-failure', 'is-solved', 'is-waiting');
        trackerPanelEl.classList.add(`is-${state}`);
    }

    function setUrgency(remainingSeconds = null) {
        const next = remainingSeconds == null || remainingSeconds > 30 ? null
            : remainingSeconds <= 10 ? 'time-critical'
            : remainingSeconds <= 18 ? 'time-low' : 'time-warning';
        if (next === urgency) return;
        if (urgency) shellEl.classList.remove(urgency);
        if (next) shellEl.classList.add(next);
        urgency = next;
    }

    function triggerBurst(type) {
        if (!shellEl) return;
        const className = type === 'error' ? 'is-error-burst' : 'is-solved-burst';
        shellEl.classList.remove(className);
        void shellEl.offsetWidth;
        shellEl.classList.add(className);
        setTimeout(() => {
            shellEl.classList.remove(className);
        }, type === 'error' ? 1100 : 1700);
    }

    function triggerTickPulse(remainingSeconds) {
        if (!shellEl) return;
        shellEl.classList.remove('tick-pulse', 'tick-pulse-critical');
        void shellEl.offsetWidth;
        shellEl.classList.add('tick-pulse');
        if (remainingSeconds <= 10) {
            shellEl.classList.add('tick-pulse-critical');
        }
    }

    function playCountdownBeep(remainingSeconds) {
        let playbackRate = 1;
        let volume = 0.55;

        if (remainingSeconds <= 30) {
            playbackRate = 1.04;
            volume = 0.62;
        }
        if (remainingSeconds <= 18) {
            playbackRate = 1.1;
            volume = 0.7;
        }
        if (remainingSeconds <= 10) {
            playbackRate = 1.16;
            volume = 0.8;
        }
        if (remainingSeconds <= 5) {
            playbackRate = 1.24;
            volume = 0.9;
        }

        window.PyramidCountdownAudio?.tick('p6-round', remainingSeconds, { playbackRate, volume });
    }

    function format(sec) {
        if (sec < 0) sec = 0;
        return String(sec);
    }

    function startLocalCountdown(remainingSeconds) {
        clearTimers();
        hideRetryScreen();
        window.PyramidCountdownAudio?.reset('p6-reset');
        if (!active) window.PyramidCountdownAudio?.reset('p6-round');
        active = true;
        solved = false;
        lastRenderedSecond = null;
        setMessage(DEFAULT_MESSAGE, false);
        countdownEl.classList.remove('failure');  // Remove failure class when starting normal countdown
        countdownEl.classList.remove('expired');
        setStatusBadge('active', 'Activa');
        setTrackerState('active');
        endTime = Date.now() + Math.max(0, remainingSeconds) * 1000;
        updateCountdown(); // immediate
        countdownTimer = setInterval(updateCountdown, 120);
    }

    function updateCountdown() {
        if (!active || solved || endTime == null) return;
        const remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
        if (remaining === lastRenderedSecond) return;
        lastRenderedSecond = remaining;
        countdownEl.textContent = format(remaining);
        setUrgency(remaining);
        triggerTickPulse(remaining);
        playCountdownBeep(remaining);

        // Add expired class when time runs out
        if (remaining <= 0) {
            clearInterval(countdownTimer);
            active = false;
            lastRenderedSecond = null;
            countdownEl.classList.add('expired');
        }
    }

    function handleReset(waitSeconds, playError = true) {
        const entering = retryScreen.hidden;
        if (!entering && playError) return;
        window.PyramidCountdownAudio?.reset('p6-round');
        active = false;
        lastRenderedSecond = null;
        clearTimers();
        if (entering && playError) playSound(PHASE_KO_SOUND_URL);

        retryScreen.hidden = false;
        if (entering) {
            retryTitle.textContent = tr('energyTerminalEmpty', 'Un terminal se ha quedado sin energía.');
        }
        setStatusBadge('failure', tr('recharging', "Recargando"));
        setTrackerState('failure');
        setUrgency(null);
        const end = Date.now() + waitSeconds * 1000;
        function tick() {
            const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
            const text = left > 0
                ? tr('energyRetryIn', `Nuevo intento en ${left}`, { count: left })
                : tr('energyRestart', 'Reiniciando…');
            if (retryCountdown.textContent !== text) retryCountdown.textContent = text;
            window.PyramidCountdownAudio?.tick('p6-reset', left);
            if (left <= 0) {
                clearInterval(resetTimer);
                resetTimer = null;
            }
        }
        if (waitSeconds > 0) resetTimer = setInterval(tick, 120);
        tick();
    }

    function applySolvedState() {
        window.PyramidCountdownAudio?.reset('p6-round');
        window.PyramidCountdownAudio?.reset('p6-reset');
        solved = true;
        active = false;
        lastRenderedSecond = null;
        endTime = null;
        clearTimers();
        hideRetryScreen();
        countdownEl.textContent = '0';
        countdownEl.classList.add('expired');
        countdownEl.classList.remove('failure');
        setMessage(tr('sequenceCompleted', "Secuencia completada."), false);
        setStatusBadge('solved', tr('completed', "Completado"));
        setTrackerState('solved');
        setUrgency(null);
        triggerBurst('solved');
        shellEl.classList.remove('tick-pulse', 'tick-pulse-critical');
        // Ensure the puzzle shell stays visible during the banner
        shellEl.style.visibility = '';
        shellEl.style.opacity = '';
    }

    function updatePoints(d) {
        if (pointsValueEl && Number.isFinite(d.available_points)) {
            const points = String(d.available_points);
            if (pointsValueEl.textContent !== points) pointsValueEl.textContent = points;
        }
    }

    function applyExhaustedState(d) {
        exhausted = true;
        window.PyramidCountdownAudio?.reset('p6-round');
        window.PyramidCountdownAudio?.reset('p6-reset');
        active = false;
        lastRenderedSecond = null;
        endTime = null;
        clearTimers();
        hideRetryScreen();
        setUrgency(null);
        shellEl?.classList.remove('tick-pulse', 'tick-pulse-critical');
        window.PyramidLevelExhaustion.advance(d.exhaustion_reason || 'attempts');
    }

    function applySnapshot(d) {
        updatePoints(d);
        if (d.puzzle_exhausted) {
            applyExhaustedState(d);
            return;
        }
        if (d.puzzle_solved) {
            applySolvedState();
            return;
        }
        if (d.restart_pending) {
            handleReset(d.waiting_seconds ?? 0, false);
            return;
        }
        if (d.active) {
            countdownEl.classList.remove('expired');
            setStatusBadge('active', 'Activa');
            startLocalCountdown(d.remaining);
            return;
        }

        active = false;
        lastRenderedSecond = null;
        endTime = null;
        clearTimers();
        hideRetryScreen();
        countdownEl.classList.remove('failure', 'expired');
        countdownEl.textContent = format(d.remaining ?? 60);
        setMessage(WAITING_MESSAGE, false);
        setStatusBadge('active', tr('waiting', "En espera"));
        setTrackerState('waiting');
        setUrgency(null);
        shellEl?.classList.remove('tick-pulse', 'tick-pulse-critical');
    }

    function handleUpdate(d) {
        if (window.PyramidLevelVictory?.active) return;
        if (d.puzzle_id !== 6) return;

        updatePoints(d);

        if (exhausted) return;
        if (d.puzzle_exhausted) {
            applyExhaustedState(d);
            return;
        }

        if (d.countdown_start) {
            const info = d.countdown_start;
            startLocalCountdown(info.duration);
        }

        if (d.countdown_tick && active && !solved) {
            endTime = Date.now() + Math.max(0, d.countdown_tick.remaining) * 1000;
            updateCountdown();
        }

        if (d.countdown_reset) {
            handleReset(d.countdown_reset.waiting_seconds ?? 10);
        }

        if (d.puzzle_solved && !solved) {
            applySolvedState();
            window.PyramidLevelVictory.complete(6, d);
        }
    }

    function installDebugHelpers() {
        window.puzzle6Debug = {
            push(payload) {
                handleUpdate({ puzzle_id: 6, ...payload });
            },
            start(remaining = 60) {
                handleUpdate({
                    puzzle_id: 6,
                    countdown_start: {
                        duration: remaining,
                        start_ts: Math.floor(Date.now() / 1000)
                    }
                });
            },
            tick(remaining = 40) {
                handleUpdate({
                    puzzle_id: 6,
                    countdown_tick: { remaining }
                });
            },
            reset(box = 4, waitingSeconds = 10) {
                handleUpdate({
                    puzzle_id: 6,
                    countdown_reset: {
                        box,
                        message: `Caja Numero ${box} sin energia, cargando sistema...`,
                        waiting_seconds: waitingSeconds
                    }
                });
            },
            solved() {
                const previousSolved = solved;
                solved = false;
                handleUpdate({
                    puzzle_id: 6,
                    puzzle_solved: true
                });
                solved = previousSolved;
            },
            demoActive() {
                this.start(60);
                setTimeout(() => this.tick(45), 1200);
                setTimeout(() => this.tick(30), 2200);
            },
            demoReset() {
                this.start(60);
                setTimeout(() => this.reset(7, 10), 1400);
            },
            demoSolved() {
                this.start(8);
                setTimeout(() => this.tick(4), 1200);
                setTimeout(() => this.solved(), 2400);
            }
        };
    }

    function loadSnapshot() {
        fetch('/current_state')
            .then(r => r.json())
            .then(d => {
                if (d.puzzle_id === 6) applySnapshot(d);
            })
            .catch(() => {});
    }

    function initSSE() {
        const es = new EventSource('/state_stream');
        es.onmessage = evt => {
            try { handleUpdate(JSON.parse(evt.data)); } catch(e) {
                console.error('[P6] SSE error:', e);
            }
        };
        es.onopen = () => {
            // Start Puzzle 6 when SSE is connected
            fetch("/start_puzzle/6", { method: "POST" })
                .catch(err => console.warn("Failed to start puzzle 6:", err));
        };
        es.onerror = () => console.error('[P6] SSE connection error');
    }

    document.addEventListener('DOMContentLoaded', () => {
        setStatusBadge('active', 'Activa');
        setTrackerState('waiting');
        loadSnapshot();
        installDebugHelpers();
        initSSE();
    });
})();
