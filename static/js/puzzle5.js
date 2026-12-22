(function() {
    const tr = (key, fallback, values = {}) => window.PyramidLanguage?.t?.('game.' + key, fallback, values) ?? fallback;
    const puzzleShellEl = document.getElementById('puzzle5-shell');
    const terminalNoticeEl = document.getElementById('p5-terminal-notice');
    const objectiveCardEl = document.getElementById('objective-card');
    const briefObjectiveEl = document.getElementById('brief-objective');
    const briefObjectiveValueEl = document.getElementById('brief-objective-value');
    const briefObjectiveUnitEl = document.getElementById('brief-objective-unit');
    const objectiveEl = document.getElementById('objective-text');
    const objectiveSubtextEl = document.getElementById('objective-subtext');
    const errorEl = document.getElementById('error-text');
    const contributionsEl = document.getElementById('p5-contributions');
    const errorLimitTextEl = document.getElementById('error-limit-text');
    const tallyEl = document.getElementById('p5-tally');
    const tallyInitEl = document.getElementById('p5-tally-init');
    const tallyFinalEl = document.getElementById('p5-tally-final');
    const tallyLimitEl = document.getElementById('p5-tally-limit');
    const tallyObjectiveEl = document.getElementById('p5-tally-objective');
    const tallyChips = document.querySelectorAll('.p5-tally-chip');
    const tallySteps = document.querySelectorAll('.p5-tally-step');
    // Matches --lead, --step and --land in puzzle5.css: the last terminal has landed.
    const TALLY_MS = 3450;
    // Players see their own results before the summary takes over the screen.
    const TALLY_PAUSE_MS = 2000;
    let tallyActive = false;
    let tallyTimer = null;
    let tallyReady = false;
    let tallyResult = null;
    let tallyVerdictAt = 0;
    // The verdict stays at least this long; the next phase's updates wait in line.
    const TALLY_HOLD_MS = 2500;
    let heldUpdates = [];
    let heldTimer = null;
    const lastAttemptWarning = document.getElementById('last-attempt-warning');
    const pointsValueEl = document.getElementById('p5-points-value');
    const preparationLimitEl = document.getElementById('p5-preparation-limit');
    let attempt = 1;
    let maxAttempts = 10;
    let availablePoints = 100;
    const playerBoxes = document.querySelectorAll('.player-box');
    const playersSection = document.getElementById('players-section');
    const errorSection = document.getElementById('error-section');
    const roundSteps = document.querySelectorAll('.round-step');
    
    const preparationCountdownEl = document.getElementById('p5-countdown-value');
    let solved = false;
    let currentRound = 0;
    let countdownInterval = null;
    let roundObjectives = 30;
    let roundLimits = 14;
    let lastRoundResult = null;  // Track if we just showed a result
    let snapshotPending = false;

    // Sound helpers and URLs
    function playSound(url) {
        const audio = new Audio(url);
        audio.play().catch(err => console.warn("Audio play failed:", err));
    }
    const BTN_SOUND_URL = "/static/audios/effects/boto.wav";
    const ROUND_OK_SOUND_URL = "/static/audios/effects/fase_completada.wav";
    const ROUND_KO_SOUND_URL = "/static/audios/effects/fase_nocompletada.wav";
    const TICK_SOUND_URL = "/static/audios/effects/tic_tac.wav";
    const BGM_COUNTING_VOLUME = 0.07;
    function setDisplayMode(mode = 'play') {
        const isCountdown = mode === 'countdown';
        if (puzzleShellEl) {
            puzzleShellEl.classList.toggle('is-countdown', isCountdown);
        }
        if (objectiveCardEl) {
            objectiveCardEl.classList.toggle('is-countdown', isCountdown);
        }
        if (briefObjectiveEl) {
            briefObjectiveEl.classList.toggle('is-hidden', isCountdown);
        }
    }

    function setObjectiveValue(value, unit = 's') {
        if (objectiveEl) {
            objectiveEl.textContent = String(value);
        }
        if (objectiveSubtextEl) {
            objectiveSubtextEl.textContent = unit === 'segundos' ? tr('seconds', unit) : unit;
        }
        if (briefObjectiveValueEl && value !== '') {
            briefObjectiveValueEl.textContent = `${value}`;
        }
        if (briefObjectiveUnitEl) {
            briefObjectiveUnitEl.textContent = unit === 'segundos' ? 's' : unit;
        }
    }

    function clearCountdown(preserveSound = false) {
        if (!preserveSound) window.PyramidCountdownAudio?.reset('p5-preparation');
        if (countdownInterval) {
            clearInterval(countdownInterval);
            countdownInterval = null;
        }
        lastAttemptWarning.hidden = true;
    }

    function showCountdownMessage(waitingSeconds, lastRetry) {
        playersSection.style.display = 'none';
        errorSection.style.display = 'none';
        setDisplayMode('countdown');
        clearCountdown(true);
        setObjectiveValue(roundObjectives || '—', 'segundos');
        const endsAt = performance.now() + waitingSeconds * 1000;
        const tick = () => {
            const leftMs = Math.max(0, endsAt - performance.now());
            const remaining = Math.ceil(leftMs / 1000);
            const warn = lastRetry && leftMs > 0 && leftMs <= 3000;
            if (lastAttemptWarning.hidden === warn) lastAttemptWarning.hidden = !warn;
            preparationCountdownEl.textContent = remaining > 0 ? `${remaining} s` : '…';
            window.PyramidCountdownAudio?.tick('p5-preparation', remaining);
            // Finishing preparation does not tell players to count: each terminal gives its own signal.
            if (remaining === 0) clearCountdown();
        };
        if (waitingSeconds > 0) countdownInterval = setInterval(tick, 100);
        tick();
    }

    function showGameUI(round) {

        // Clear any countdown interval
        clearCountdown();
        setDisplayMode('play');

        // Show boxes and error counter
        playersSection.style.display = 'grid';
        errorSection.style.display = 'block';
        // Update objective text
        if (round && roundObjectives) {
            setObjectiveValue(roundObjectives, 's');
        }
    }

    function showWaitingState({ objective = roundObjectives,
        waitingSeconds = 0, lastRetry = false } = {}) {
        if (objective) roundObjectives = objective;
        showCountdownMessage(waitingSeconds, lastRetry);
    }

    function updateStreak(round) {
        if (pointsValueEl) pointsValueEl.textContent = String(availablePoints);
        roundSteps.forEach(step => {
            const stepRound = Number(step.dataset.roundStep);
            step.classList.remove('is-current', 'is-complete');
            if (round > stepRound) {
                step.classList.add('is-complete');
            } else if (round === stepRound) {
                step.classList.add('is-current');
            }
        });
    }

    function updateErrorCounter(total, limit, result) {
        if (errorEl) {
            errorEl.textContent = `${total.toFixed(1)} / ${limit}`;
            
            // Remove any previous result classes
            errorEl.classList.remove('success-result', 'failure-result');
            
            // Add result class if provided
            if (result === 'success') {
                errorEl.classList.add('success-result');
            } else if (result === 'failure') {
                errorEl.classList.add('failure-result');
            }
        }

        if (errorLimitTextEl) {
            const numericLimit = Number(limit);
            if (Number.isFinite(numericLimit)) {
                errorLimitTextEl.textContent = `${numericLimit.toFixed(0)} S`;
            }
        }
    }

    function resolvePhaseLimit(explicitLimit = null) {
        const numericExplicit = Number(explicitLimit);
        if (Number.isFinite(numericExplicit) && numericExplicit > 0) {
            return numericExplicit;
        }

        const knownCurrentLimit = Number(roundLimits);
        return Number.isFinite(knownCurrentLimit) && knownCurrentLimit > 0 ? knownCurrentLimit : 10;
    }

    function refreshPhaseLimitLabel(explicitLimit = null) {
        if (!errorLimitTextEl) {
            return;
        }
        const limit = resolvePhaseLimit(explicitLimit);
        errorLimitTextEl.textContent = `${limit.toFixed(0)} S`;
        if (preparationLimitEl) preparationLimitEl.textContent = `${limit.toFixed(0)} S`;
    }

    function errorSeconds(error) {
        const seconds = Math.abs(error).toLocaleString(document.documentElement.lang, {
            minimumFractionDigits: 1, maximumFractionDigits: 1
        });
        return `${seconds} s`;
    }

    function animateContribution({player, time}) {
        const source = playerBoxes[player]?.querySelector('.box-error');
        if (!source || !Number.isFinite(time) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const layer = contributionsEl.getBoundingClientRect();
        const scale = layer.width / contributionsEl.offsetWidth;
        if (!scale) return;
        const from = source.getBoundingClientRect();
        const to = errorEl.getBoundingClientRect();
        const chip = document.createElement('span');
        chip.className = 'p5-contribution';
        chip.textContent = `+${errorSeconds(time)}`;
        contributionsEl.append(chip);

        // DOM rectangles include the player screen's scale. Animate in stage pixels.
        const position = (x, y) => `translate(${(x - layer.left) / scale}px, ${(y - layer.top) / scale}px) translate(-50%, -50%)`;
        const start = position(from.left + from.width / 2, from.bottom + (chip.offsetHeight / 2 + 3) * scale);
        const end = position(to.left - (chip.offsetWidth / 2 + 12) * scale, to.top + to.height / 2);
        const animation = chip.animate([
            {transform: start, opacity: 1},
            {transform: start, opacity: 1, offset: 0.18},
            {transform: end, opacity: 1, offset: 0.75},
            {transform: end, opacity: 0}
        ], {duration: 1250, easing: 'ease-in-out'});
        animation.onfinish = () => chip.remove();
    }

    function updatePlayerBoxes(times) {
        const objective = roundObjectives || 30;
        
        // Reset all boxes
        playerBoxes.forEach(box => {
            box.classList.remove('filled', 'error-positive', 'error-negative');
            const timeEl = box.querySelector('.box-time');
            if (timeEl) {
                timeEl.textContent = '';
            }
            const errorEl = box.querySelector('.box-error');
            if (errorEl) {
                errorEl.textContent = '';
            }
        });
        
        // Fill boxes for players who submitted times
        if (Array.isArray(times)) {
            times.forEach(item => {
                const playerIndex = item.player;
                if (playerIndex >= 0 && playerIndex < playerBoxes.length) {
                    const box = playerBoxes[playerIndex];
                    box.classList.add('filled');
                    if (item.time > 0) {
                        box.classList.add('error-positive');
                    } else if (item.time < 0) {
                        box.classList.add('error-negative');
                    }
                    
                    const timeEl = box.querySelector('.box-time');
                    if (timeEl) {
                        // Display objective + error time
                        const totalTime = objective + item.time;
                        timeEl.textContent = `${totalTime.toFixed(1)}`;
                    }

                    const errorEl = box.querySelector('.box-error');
                    if (errorEl) {
                        // The shared margin sums absolute errors, so show the
                        // same positive contribution for this terminal.
                        errorEl.textContent = `ERROR: ${errorSeconds(item.time)}`;
                    }
                }
            });
        }
    }

    function setRoundResultVisual(result = null) {
        playerBoxes.forEach(box => {
            box.classList.remove('result-success', 'result-failure');
            if (result === 'success') {
                box.classList.add('result-success');
            } else if (result === 'failure') {
                box.classList.add('result-failure');
            }
        });
    }

    function stopTally() {
        clearTimeout(tallyTimer);
        tallyTimer = null;
        tallyActive = tallyReady = false;
        tallyResult = null;
        tallyVerdictAt = 0;
        puzzleShellEl.classList.remove('p5-tally-on');
        tallyEl.classList.remove('is-verdict', 'is-success', 'is-failure');
    }

    // Verdict waits for both the sequence and the backend result.
    function showTallyVerdict() {
        if (!tallyReady || !tallyResult) return;
        const {success, total} = tallyResult;
        tallyResult = null;
        tallyVerdictAt = performance.now();
        tallyFinalEl.textContent = errorSeconds(total);
        tallyEl.classList.add('is-verdict', success ? 'is-success' : 'is-failure');
        playSound(success ? ROUND_OK_SOUND_URL : ROUND_KO_SOUND_URL);
    }

    // Terminals land one by one and each adds its seconds to the shared error.
    function startTally(times, limit, delay = 0) {
        if (tallyActive) return;
        const errors = new Map((Array.isArray(times) ? times : []).map(({player, time}) => [player, time]));
        let sum = 0;
        tallyInitEl.textContent = errorSeconds(0);
        tallyChips.forEach((chip, player) => {
            const error = errors.get(player);
            const known = Number.isFinite(error);
            const add = known ? `+${errorSeconds(error)}` : '';
            if (known) sum += Math.abs(error);
            chip.classList.toggle('is-missing', !known);
            chip.setAttribute('data-add', add);
            chip.querySelector('.p5-tally-add').textContent = add;
            tallySteps[player].textContent = errorSeconds(sum);
        });
        tallyLimitEl.textContent = `${resolvePhaseLimit(limit)} s`;
        tallyObjectiveEl.textContent = `${roundObjectives} s`;
        tallyActive = true;
        tallyReady = false;
        tallyResult = null;
        tallyEl.classList.remove('is-verdict', 'is-success', 'is-failure');
        const show = () => {
            puzzleShellEl.classList.add('p5-tally-on');
            tallyTimer = setTimeout(() => {
                tallyReady = true;
                showTallyVerdict();
            }, TALLY_MS);
        };
        if (delay) tallyTimer = setTimeout(show, delay);
        else show();
    }

    // The 20 s tic-tac loops over the background music while players count.
    let tickAudio = null;
    function duckMusic(on) {
        try {
            const music = window.top.BGM;
            if (on) music?.setVolume(BGM_COUNTING_VOLUME, 400);
            else music?.setMode(window.BGM_CONTEXT?.mode || 'medium', 400);
        } catch (error) {
            // Cross-frame access is best effort; the tic-tac still plays.
        }
    }

    function startCounting() {
        if (!tickAudio) {
            tickAudio = new Audio(TICK_SOUND_URL);
            tickAudio.loop = true;
            tickAudio.volume = 0.6;
        }
        if (tickAudio.paused) {
            tickAudio.currentTime = 0;
            tickAudio.play().catch(err => console.warn('Audio play failed:', err));
            duckMusic(true);
        }
    }

    function stopCounting() {
        if (!tickAudio || tickAudio.paused) return;
        tickAudio.pause();
        tickAudio.currentTime = 0;
        duckMusic(false);
    }

    window.addEventListener('pagehide', stopCounting);

    const leavesSummary = d => d.round_start || d.countdown_message || d.waiting ||
        d.terminal_notice || d.puzzle_exhausted || d.puzzle_solved;

    function releaseHeldUpdates() {
        heldTimer = null;
        const queue = heldUpdates;
        heldUpdates = [];
        queue.forEach(({d, func, at}) => {
            // The countdown already ran while the verdict was held.
            const age = (performance.now() - at) / 1000;
            applyUpdate(Number.isFinite(d.waiting_seconds)
                ? {...d, waiting_seconds: Math.max(0, d.waiting_seconds - age)} : d, func);
        });
    }

    function handleUpdate(d, func) {
        if (heldTimer) {
            heldUpdates.push({d, func, at: performance.now()});
            return;
        }
        const wait = tallyVerdictAt && d && leavesSummary(d)
            ? tallyVerdictAt + TALLY_HOLD_MS - performance.now() : 0;
        if (wait > 0) {
            heldUpdates.push({d, func, at: performance.now()});
            heldTimer = setTimeout(releaseHeldUpdates, wait);
            return;
        }
        applyUpdate(d, func);
    }

    function applyUpdate(d,func) {
        if (window.PyramidLevelVictory?.active) return;
        if (!d || d.puzzle_id !== 5) return;

        if (Number.isInteger(d.attempt)) attempt = d.attempt;
        if (Number.isInteger(d.max_attempts)) maxAttempts = d.max_attempts;
        const waitingSeconds = Number.isFinite(d.waiting_seconds) ? Math.max(0, d.waiting_seconds) : 0;
        const lastRetry = d.waiting && !d.active_round && d.round > 0 &&
            (d.total_rounds === 1 || d.countdown_message?.includes(' reinicia ')) &&
            attempt + 1 === maxAttempts;
        if (Number.isInteger(d.available_points)) availablePoints = d.available_points;
        const limit = Number(d.limit);
        if (Number.isFinite(limit) && limit > 0) roundLimits = limit;
        refreshPhaseLimitLabel();
        updateStreak(currentRound);
        if (d.round_start || d.countdown_message || d.waiting || d.terminal_notice ||
            d.puzzle_exhausted || d.puzzle_solved) stopTally();

        // From the end of the terminal notice until the tenth token or the result.
        const everyoneDone = Array.isArray(d.times) && d.times.length >= playerBoxes.length;
        if (d.active_round && !d.round_result && !everyoneDone) startCounting();
        else stopCounting();

        // Results remain on the board until the backend publishes exhaustion.
        // No local timer, victory or progress is authorized by a failed attempt.
        terminalNoticeEl.hidden = !d.terminal_notice;
        if (d.terminal_notice) {
            clearCountdown();
            return;
        }
        if (d.puzzle_exhausted) {
            clearCountdown();
            puzzleShellEl.style.display = 'none';
            window.PyramidLevelExhaustion.show();
            if (d.auto_advance) window.PyramidLevelExhaustion.advance();
            return;
        }
        window.PyramidLevelExhaustion.hide();
        puzzleShellEl.style.display = '';

        // If backend snapshot says we're waiting but didn't include countdown_message,
        // rebuild the best possible UI instead of staying blank.
        if (d.waiting && !d.active_round && !d.countdown_message && !d.round_result && (d.round === 0 || d.round === undefined)) {
            currentRound = 0;
            roundObjectives = d.objective || roundObjectives;
            roundLimits = d.limit || roundLimits;
            refreshPhaseLimitLabel(d.limit);
            updateStreak(1);
            showWaitingState({
                objective: roundObjectives,
                waitingSeconds
            });
            return;
        }

        if (d.waiting && !d.active_round && !d.countdown_message && !d.round_result && d.round) {
            currentRound = d.round;
            roundLimits = d.limit || roundLimits;
            roundObjectives = d.objective || roundObjectives;
            refreshPhaseLimitLabel(d.limit);
            updateStreak(d.round);

            if (Array.isArray(d.times) && d.times.length && waitingSeconds === 0) {
                showGameUI(d.round);
                updatePlayerBoxes(d.times);
                if (d.total !== undefined && d.limit !== undefined) {
                    updateErrorCounter(d.total, d.limit);
                }
            } else {
                showWaitingState({
                    objective: roundObjectives,
                    waitingSeconds,
                    lastRetry
                });
            }
            return;
        }

        // Handle countdown message - ALWAYS hide boxes during countdown
        if (d.countdown_message) {
            // Clear boxes and colors first if we had a result
            if (lastRoundResult) {
                playerBoxes.forEach(box => {
                    box.classList.remove('filled', 'error-positive', 'error-negative', 'result-success', 'result-failure');
                    const timeEl = box.querySelector('.box-time');
                    if (timeEl) {
                        timeEl.textContent = '';
                    }
                });
                
                if (errorEl) {
                    errorEl.classList.remove('success-result', 'failure-result');
                }
                
                lastRoundResult = null;
            }
            
            roundObjectives = d.objective || roundObjectives;
            refreshPhaseLimitLabel(d.limit);
            showCountdownMessage(waitingSeconds, lastRetry);

            return;
        }

        // Update round and show game UI
        if (d.round_start || d.round) {
            currentRound = d.round;
            roundLimits = d.limit || roundLimits;
            roundObjectives = d.objective || roundObjectives;
            refreshPhaseLimitLabel(d.limit);
            setRoundResultVisual(null);
            showGameUI(d.round);
            updateStreak(d.round);
            // Update error counter limit when round changes
            if (d.limit !== undefined) {
                updateErrorCounter(0, d.limit);
            }
        }

        // Update error counter
        if (d.total !== undefined && d.limit !== undefined && !d.round_result) {
            updateErrorCounter(d.total, d.limit);
        }

        // Play boto.wav for each player_time event
        if (d.player_time) {
            playSound(BTN_SOUND_URL);
        }

        // Update player boxes
        if (d.times) {
            updatePlayerBoxes(d.times);
        }
        if (d.player_time && func !== 'loadSnapshot' && Array.isArray(d.times) &&
            d.times.length === playerBoxes.length) startTally(d.times, d.limit, TALLY_PAUSE_MS);

        if (d.player_time && func !== 'loadSnapshot') animateContribution(d.player_time);

        // Handle round result with color feedback and sound
        if (d.round_result) {
            const rr = d.round_result;
            const result = rr.success ? 'success' : 'failure';
            const repeatResult = lastRoundResult === `${attempt}:${result}`;
            lastRoundResult = `${attempt}:${result}`;
            showGameUI(d.round || 1);
            roundLimits = resolvePhaseLimit(rr.limit);
            refreshPhaseLimitLabel();
            updateErrorCounter(rr.total, rr.limit, result);
            setRoundResultVisual(result);
            // Play corresponding round result sound
            if (func !== 'loadSnapshot' && !repeatResult && !d.puzzle_solved) {
                startTally(d.times, rr.limit);
                tallyResult = rr;
                showTallyVerdict();
            }
        }

        // Puzzle solved
        if (d.puzzle_solved && !solved) {
            solved = true;
            clearCountdown();
            window.PyramidLevelVictory.complete(5, d);
        }
    }

    function installDebugHelpers() {
        function getDebugObjective() {
            return 30;
        }

        function getDebugLimit(attempt) {
            return 14 + 3 * (attempt - 1);
        }

        function debugState(attempt = 1) {
            return {round: 1, total_rounds: 1, objective: 30,
                attempt, max_attempts: 10, available_points: 100 - 10 * (attempt - 1),
                total_points: 0, puzzle_exhausted: false, auto_advance: false,
                limit: getDebugLimit(attempt)};
        }

        window.puzzle5Debug = {
            push(payload) {
                handleUpdate({ puzzle_id: 5, ...payload }, 'debug');
            },
            countdown(seconds = 5, objective = null, round = 1) {
                handleUpdate({
                    puzzle_id: 5,
                    ...debugState(round),
                    countdown_message: `Ronda ${round} empieza en ${seconds} segundos`,
                    waiting_seconds: seconds,
                    objective: objective ?? getDebugObjective(round),
                    total_rounds: 1
                }, 'debug-countdown');
            },
            round(round = 1, objective = null, limit = null) {
                handleUpdate({
                    puzzle_id: 5,
                    ...debugState(round),
                    round_start: true,
                    objective: objective ?? getDebugObjective(round),
                    limit: limit ?? getDebugLimit(round),
                    total_rounds: 1,
                    times: [], total: 0
                }, 'debug-round');
            },
            partial(times, round = 1, objective = null, limit = null) {
                const total = (times || []).reduce((acc, item) => acc + Math.abs(item.time), 0);
                handleUpdate({
                    puzzle_id: 5,
                    ...debugState(round),
                    objective: objective ?? getDebugObjective(round),
                    limit: limit ?? getDebugLimit(round),
                    total_rounds: 1,
                    times,
                    total
                }, 'debug-partial');
            },
            success(round = 1, total = 7.5, limit = null) {
                handleUpdate({
                    puzzle_id: 5,
                    ...debugState(round),
                    total_points: 100 - 10 * (round - 1),
                    round_result: {
                        success: true,
                        total,
                        limit: limit ?? getDebugLimit(round)
                    }
                }, 'debug-success');
            },
            failure(round = 1, total = 38.1, limit = null) {
                handleUpdate({
                    puzzle_id: 5,
                    ...debugState(round),
                    round_result: {
                        success: false,
                        total,
                        limit: limit ?? getDebugLimit(round)
                    }
                }, 'debug-failure');
            },
            exhausted(autoAdvance = false) {
                this.push({...debugState(10), puzzle_exhausted: true,
                    available_points: 0, total_points: 0, auto_advance: autoAdvance});
            },
            solved() {
                const previousSolved = solved;
                solved = false;
                handleUpdate({
                    puzzle_id: 5,
                    puzzle_solved: true
                }, 'debug-solved');
                solved = previousSolved;
            },
            demoSuccess() {
                const times = [
                    { player: 0, time: -0.7 },
                    { player: 1, time: 1.2 },
                    { player: 2, time: 0.4 },
                    { player: 3, time: -1.1 },
                    { player: 4, time: 0.6 },
                    { player: 5, time: 0.8 },
                    { player: 6, time: -0.5 },
                    { player: 7, time: 1.0 },
                    { player: 8, time: -0.9 },
                    { player: 9, time: 0.3 }
                ];
                this.countdown();
                setTimeout(() => this.round(), 5000);
                setTimeout(() => this.partial(times.slice(0, 5)), 6500);
                setTimeout(() => this.partial(times), 8500);
                setTimeout(() => this.success(), 10500);
            },
            demoFailure() {
                const times = [
                    { player: 0, time: 5.4 },
                    { player: 1, time: -4.2 },
                    { player: 2, time: 3.7 },
                    { player: 3, time: -2.9 },
                    { player: 4, time: 4.6 },
                    { player: 5, time: -3.8 },
                    { player: 6, time: 2.7 },
                    { player: 7, time: -4.9 },
                    { player: 8, time: 3.1 },
                    { player: 9, time: -2.8 }
                ];
                this.countdown();
                setTimeout(() => this.round(), 5000);
                setTimeout(() => this.partial(times), 7000);
                setTimeout(() => this.failure(), 9000);
                setTimeout(() => this.countdown(9, 30, 2), 14000);
            }
        };
    }

    function loadSnapshot() {
        if (snapshotPending) return;
        snapshotPending = true;

        return fetch('/current_state')
            .then(r => r.json())
            .then(d => handleUpdate(d,'loadSnapshot'))
            .catch(e => console.error('[P5] Snapshot load error:', e))
            .finally(() => { snapshotPending = false; });
    }

    function initSSE() {
        const es = new EventSource('/state_stream');
        es.onmessage = evt => { 
            try { 
                handleUpdate(JSON.parse(evt.data),'SSE'); 
            } catch(e) {
                console.error('[P5] SSE parse error:', e);
            } 
        };
        es.onopen = () => {
            // Start is idempotent. Recover state after it, on every reconnection.
            fetch("/start_puzzle/5", { method: "POST" })
                .then(() => loadSnapshot())
                .catch(err => console.warn("Failed to start puzzle 5:", err));
        };
        es.onerror = () => console.error('[P5] SSE error');
        
    }

    document.addEventListener('DOMContentLoaded', () => {
        updateStreak(1);
        setDisplayMode('countdown');
        playersSection.style.display = 'none';
        errorSection.style.display = 'none';
        installDebugHelpers();
        initSSE();
    });

    // Clean up interval on page unload
    window.addEventListener('beforeunload', () => {
        clearCountdown();
    });
})();
