(function() {
    const tr = (key, fallback, values = {}) => window.PyramidLanguage?.t?.('game.' + key, fallback, values) ?? fallback;

    const PHASE_POPUP_DELAY_MS = 500;
    const PHASE_POPUP_VISIBLE_MS = 3000;
    const totalRounds = 1;
    const puzzleContainer = document.getElementById('puzzle-container');
    const bottomArea = document.getElementById('bottom-area');

    let solvedContainer = document.getElementById('solved-container');
    if (!solvedContainer) {
        solvedContainer = document.createElement('div');
        solvedContainer.id = 'solved-container';
        bottomArea.appendChild(solvedContainer);
    }

    const timerElement = document.getElementById('timer');
    const objectivePanel = document.getElementById('objective-panel');
    const objectiveFormula = document.getElementById('objective-formula');
    const formulaLeftImage = document.getElementById('formula-left-image');
    const formulaRightImage = document.getElementById('formula-right-image');
    const formulaLeftValue = document.getElementById('formula-left-value');
    const formulaRightValue = document.getElementById('formula-right-value');
    const formulaResultValue = document.getElementById('formula-result-value');
    const objectiveMessage = document.getElementById('objective-message');
    const pointsValueElement = document.getElementById('p1-points-value');
    const errorFeedback = document.getElementById('p1-error-feedback');
    let errorStageTimers = [];
    let errorSound = null;
    let formulaResetTimeout = null;

    let timer = 120;
    let timerInterval;
    let timerRunning = false;
    let exhausted = false;
    let currentRound = null;
    let currentRoundSize = null;
    let pendingSolvedResult = null;
    let incorrectFeedbackTimeout = null;
    let phasePopupTimer = null;
    let phasePopupDelayTimer = null;
    let phasePopupEl = null;
    let phasePopupTextEl = null;

    function resolvePhasePopupElements() {
        if (!phasePopupEl) {
            phasePopupEl = document.getElementById('p1-phase-popup');
        }
    }

    function showPhasePopup(message) {
        resolvePhasePopupElements();
        if (!phasePopupEl) return;
        if (phasePopupDelayTimer) {
            clearTimeout(phasePopupDelayTimer);
        }
        if (phasePopupTimer) {
            clearTimeout(phasePopupTimer);
        }
        phasePopupDelayTimer = setTimeout(() => {
            phasePopupDelayTimer = null;
            phasePopupEl.classList.remove('hidden');
            phasePopupEl.classList.add('is-visible');
            phasePopupTimer = setTimeout(() => {
                phasePopupEl.classList.remove('is-visible');
                phasePopupEl.classList.add('hidden');
                phasePopupTimer = null;
            }, PHASE_POPUP_VISIBLE_MS);
        }, PHASE_POPUP_DELAY_MS);
    }

    function playEffect(file) {
        try {
            const audio = new Audio(`/static/audios/effects/${file}`);
            audio.play().catch(() => {});
        } catch (e) {
            console.warn("Failed to play effect:", file, e);
        }
    }

    function clearSolvedContainer() {
        solvedContainer.innerHTML = '';
    }

    function setDangerScreenActive(isActive) {
        document.body.classList.toggle('p1-danger-state', Boolean(isActive));
    }

    function clearIncorrectFeedback() {
        if (incorrectFeedbackTimeout !== null) {
            clearTimeout(incorrectFeedbackTimeout);
            incorrectFeedbackTimeout = null;
        }
        errorStageTimers.forEach(clearTimeout);
        errorStageTimers = [];
        if (errorSound) { errorSound.pause(); errorSound.currentTime = 0; }
        errorFeedback.hidden = true;
        objectivePanel.classList.remove('has-error-feedback');
        document.body.classList.remove('p1-error-hold');
        puzzleContainer.querySelectorAll('.op.incorrect').forEach(op => op.classList.remove('incorrect'));
    }

    const retryPauseMs = 8000;

    function showErrorFeedback(reason, expression, resetsRound, durationMs = retryPauseMs) {
        // The 0.99-second alert repeats at 0, 1 and 2 seconds, within the
        // existing hold. Reuse one player and cancel all pulses on recovery.
        if (!errorSound) {
            errorSound = new Audio('/static/audios/effects/incorrecte.wav');
            errorSound.preload = 'auto';
        }
        const sound = () => {
            errorSound.pause();
            errorSound.currentTime = 0;
            errorSound.play().catch(() => {});
        };
        sound();
        for (const delay of [1000, 2000]) errorStageTimers.push(setTimeout(sound, delay));
        const action = document.getElementById('p1-error-action');
        action.textContent = resetsRound ? tr('sumStop', 'PARAD') : 'ERROR';
        const parsed = parseExpression(expression);
        document.getElementById('p1-error-reason').textContent = reason;
        document.getElementById('p1-error-expression').textContent = parsed
            ? `${parsed.left} + ${parsed.right} = ${parsed.result}` : '';
        const next = document.getElementById('p1-error-next');
        next.textContent = resetsRound
            ? tr('sumRetryPause', 'Pausa · La ronda se reiniciará')
            : tr('sumContinue', 'Continuad con las sumas pendientes');
        errorFeedback.dataset.phase = 'error';
        errorFeedback.hidden = false;
        objectivePanel.classList.add('has-error-feedback');
        document.body.classList.toggle('p1-error-hold', resetsRound);
        if (!resetsRound) return;

        // The server already blocks input for display_ms. This is a visual
        // countdown only: start_timer remains the authority for resuming play.
        const countdownSeconds = Math.max(0, Math.floor((durationMs - 3000) / 1000));
        for (let seconds = countdownSeconds; seconds >= 0; seconds--) {
            errorStageTimers.push(setTimeout(() => {
                errorFeedback.dataset.phase = 'prepare';
                action.textContent = tr('sumGetReady', 'PREPARADOS');
                next.textContent = seconds
                    ? tr('sumRetryCountdown', 'Nuevo intento en {count}', {count: seconds})
                    : tr('sumRetryWaiting', 'Preparando el nuevo intento…');
            }, Math.max(0, durationMs - seconds * 1000)));
        }
    }

    function renderStatus(kind, value = null) {
        if (kind !== 'countdown') window.PyramidCountdownAudio?.reset('p1-next');
        if (!solvedContainer) return;

        const badge = document.createElement('div');
        badge.className = 'status-badge';

        if (kind === 'success') {
            badge.classList.add('is-success');
        } else if (kind === 'error') {
            badge.classList.add('is-error');
        } else if (kind === 'reset') {
            badge.classList.add('is-reset');
        } else if (kind === 'timeout') {
            badge.classList.add('is-timeout');
        } else if (kind === 'countdown') {
            badge.classList.add('is-countdown');
        }

        if (value !== null && value !== undefined) {
            const valueNode = document.createElement('span');
            valueNode.className = 'status-badge-value';
            valueNode.textContent = String(value);
            badge.appendChild(valueNode);
        }

        clearSolvedContainer();
        solvedContainer.appendChild(badge);
    }

    function parseExpression(expression) {
        const normalized = String(expression || '').trim();
        const match = /(\d+)\s*\+\s*(\d+)\s*=\s*(\d+)\s*$/.exec(normalized);
        if (!match) return null;
        return {
            left: match[1],
            right: match[2],
            result: match[3]
        };
    }

    function resetObjectiveFormula() {
        if (!objectiveFormula) return;

        if (formulaResetTimeout) {
            clearTimeout(formulaResetTimeout);
            formulaResetTimeout = null;
        }

        objectiveFormula.classList.remove('show-values', 'success', 'error', 'result-only');
        if (objectivePanel) {
            objectivePanel.classList.remove('p1-formula-error');
        }
        if (formulaLeftValue) formulaLeftValue.textContent = '--';
        if (formulaRightValue) formulaRightValue.textContent = '--';
        if (formulaResultValue) formulaResultValue.textContent = '--';
        if (formulaLeftImage) formulaLeftImage.hidden = false;
        if (formulaRightImage) formulaRightImage.hidden = false;
        if (objectiveMessage) {
            objectiveMessage.textContent = '';
            objectiveMessage.classList.remove('is-visible', 'is-error');
        }
    }

    function setObjectiveMessage(text, state = 'idle') {
        if (!objectiveMessage) return;

        const value = String(text || '').trim();
        objectiveMessage.textContent = value;
        objectiveMessage.classList.remove('is-error');
        objectiveMessage.classList.toggle('is-visible', value.length > 0);
        if (state === 'error' && value.length > 0) {
            objectiveMessage.classList.add('is-error');
        }
    }

    function isFormulaPreviewActive() {
        return formulaResetTimeout !== null;
    }

    function setObjectiveFormula(expression, state = 'idle', resultOnly = false, displayMs = null) {
        const parsed = parseExpression(expression);
        if (!parsed || !objectiveFormula) {
            resetObjectiveFormula();
            return;
        }

        if (formulaResetTimeout) {
            clearTimeout(formulaResetTimeout);
            formulaResetTimeout = null;
        }

        objectiveFormula.classList.remove('success', 'error', 'result-only');
        objectiveFormula.classList.add('show-values');
        if (objectivePanel) {
            objectivePanel.classList.remove('p1-formula-error');
        }
        if (state === 'success' || state === 'error') {
            objectiveFormula.classList.add(state);
        }
        if (state === 'error' && objectivePanel) {
            objectivePanel.classList.add('p1-formula-error');
        }
        if (resultOnly) {
            objectiveFormula.classList.add('result-only');
        }

        if (formulaLeftImage) formulaLeftImage.hidden = true;
        if (formulaRightImage) formulaRightImage.hidden = true;
        if (formulaLeftValue) formulaLeftValue.textContent = parsed.left;
        if (formulaRightValue) formulaRightValue.textContent = parsed.right;
        if (formulaResultValue) formulaResultValue.textContent = parsed.result;

        const timeoutMs = Number(displayMs) > 0 ? Number(displayMs) : (resultOnly ? 2000 : 3000);
        formulaResetTimeout = setTimeout(() => {
            resetObjectiveFormula();
        }, timeoutMs);
    }

    function setRoundBodyClass(round) {
        if (!round) return;

        document.body.classList.remove(
            'round-1-active',
            'round-2-active'
        );
        if (round <= totalRounds) {
            document.body.classList.add(`round-${round}-active`);
        }
    }

    function setPuzzleGridClass(round) {
        puzzleContainer.classList.remove('round-1', 'round-2');
        if (round <= totalRounds) {
            puzzleContainer.classList.add(`round-${round}`);
        }
    }

    function animateGridIn() {
        puzzleContainer.style.transition = 'none';
        puzzleContainer.style.opacity = '0.3';
        puzzleContainer.style.transform = 'translateY(10px)';

        requestAnimationFrame(() => {
            puzzleContainer.style.transition = 'all 0.35s ease';
            puzzleContainer.style.opacity = '1';
            puzzleContainer.style.transform = 'translateY(0)';
        });
    }

    function animateCorrect(opElement) {
        if (!opElement || !opElement.animate) return;
        opElement.animate(
            [
                { transform: 'scale(1)' },
                { transform: 'scale(1.2)' },
                { transform: 'scale(1)' }
            ],
            { duration: 250, easing: 'ease-out' }
        );
    }

    function animateIncorrect(opElement) {
        if (!opElement || !opElement.animate) return;
        opElement.animate(
            [
                { transform: 'translateX(0)' },
                { transform: 'translateX(-8px)' },
                { transform: 'translateX(8px)' },
                { transform: 'translateX(0)' }
            ],
            { duration: 220, easing: 'ease-out' }
        );
    }

    function renderOperations(operations) {
        const list = Array.isArray(operations) ? operations : [];
        const round = currentRound;
        const recentSolvedResult = pendingSolvedResult;

        setRoundBodyClass(round);
        setPuzzleGridClass(round);

        puzzleContainer.innerHTML = '';

        list.forEach(([result, position, status]) => {
            const wrapper = document.createElement('div');
            wrapper.className = 'grid-cell';

            const opDiv = document.createElement('div');
            opDiv.className = 'op';
            opDiv.dataset.position = String(position);
            opDiv.dataset.result = String(result);

            if (status === 'Y') {
                const tickClass = String(result) === recentSolvedResult ? 'tick is-new' : 'tick';
                opDiv.innerHTML = `<span class="${tickClass}">✓</span>`;
                opDiv.classList.add('correct');
                if (String(result) === recentSolvedResult) opDiv.classList.add('is-latest');
            } else {
                opDiv.innerHTML = `<span>${result}</span>`;
            }

            wrapper.appendChild(opDiv);
            puzzleContainer.appendChild(wrapper);
        });

        if (!recentSolvedResult) animateGridIn();
        pendingSolvedResult = null;
    }

    function updatePoints(value) {
        const points = Number(value);
        if (pointsValueElement && Number.isFinite(points)) {
            pointsValueElement.textContent = String(points);
        }
    }

    function loadCurrentState() {
        fetch('/current_state')
            .then(r => r.json())
            .then(data => {
                if (!data) return;
                if (data.puzzle_id && data.puzzle_id !== 1) return;

                updatePoints(data.available_points);

                if (data.puzzle_exhausted) {
                    handleUpdate(data);
                    return;
                }

                if (data.round !== undefined) {
                    currentRound = data.round;
                    setRoundBodyClass(currentRound);
                    setPuzzleGridClass(currentRound);
                }

                if (data.round_size !== undefined) {
                    currentRoundSize = data.round_size;
                }

                if (data.operations) {
                    renderOperations(data.operations);
                    resetObjectiveFormula();
                }

                if (!timerRunning) {
                    startTimer();
                }
            })
            .catch(err => console.warn("Failed to load current state", err));
    }

    function handleUpdate(data) {
        if (window.PyramidLevelVictory?.active) return;
        try {
            if (!data || typeof data !== 'object') return;
            if (data.keep_alive) return;
            if (data.puzzle_id && data.puzzle_id !== 1) return;

            console.log('Received data from state_queue:', data);
            updatePoints(data.available_points);

            if (exhausted) return;
            if (data.puzzle_exhausted) {
                exhausted = true;
                clearIncorrectFeedback();
                window.PyramidCountdownAudio?.reset('p1-round');
                window.PyramidCountdownAudio?.reset('p1-next');
                clearInterval(timerInterval);
                timerRunning = false;
                setDangerScreenActive(false);
                window.PyramidLevelExhaustion.advance(data.exhaustion_reason);
                return;
            }

            if (data.puzzle_solved) {
                clearIncorrectFeedback();
                window.PyramidCountdownAudio?.reset('p1-round');
                window.PyramidCountdownAudio?.reset('p1-next');
                if (data.operations) renderOperations(data.operations);
                clearInterval(timerInterval);
                timerRunning = false;
                window.PyramidLevelVictory.complete(1, data);
                return;
            }

            if (data.start_timer) {
                clearIncorrectFeedback();
                playEffect('apareix_contingut.wav');
                timerElement.classList.remove('expired');
                setDangerScreenActive(false);
                clearSolvedContainer();
                resetObjectiveFormula();
                startTimer();
            }

            if (data.streak_completed) {
                window.PyramidCountdownAudio?.reset('p1-round');
                renderStatus('success');

                playEffect('fase_completada.wav');
                // Only show the phase popup when another round follows.
                const popupRound = Number(data.round) || Number(currentRound) || null;
                if (popupRound && popupRound < totalRounds) {
                    showPhasePopup(tr('phaseSuccess', "Primera fase superada"));
                }

                clearInterval(timerInterval);
                timerRunning = false;
            }

            if (data.countdown_next_round && typeof data.countdown_next_round.seconds === 'number') {
                const seconds = data.countdown_next_round.seconds;
                renderStatus('countdown', seconds);

                window.PyramidCountdownAudio?.tick('p1-next', seconds);
            }

            if (data.round_size !== undefined) {
                currentRoundSize = data.round_size;
            }

            if (data.round !== undefined) {
                if (currentRound === null) {
                    currentRound = data.round;
                    setRoundBodyClass(currentRound);
                    setPuzzleGridClass(currentRound);
                } else if (data.round !== currentRound) {
                    currentRound = data.round;
                    setRoundBodyClass(currentRound);
                    setPuzzleGridClass(currentRound);

                    solvedContainer.innerHTML = '';
                    resetObjectiveFormula();

                    puzzleContainer.style.transition = 'none';
                    puzzleContainer.style.opacity = '0.3';
                    puzzleContainer.style.transform = 'translateY(10px)';

                    requestAnimationFrame(() => {
                        puzzleContainer.style.transition = 'all 0.35s ease';
                        puzzleContainer.style.opacity = '1';
                        puzzleContainer.style.transform = 'translateY(0)';
                    });
                }
            }

            if (data.solved) {
                clearIncorrectFeedback();
                setDangerScreenActive(false);
                puzzleContainer.querySelectorAll('.is-latest').forEach(op => op.classList.remove('is-latest'));
                clearSolvedContainer();
                setObjectiveMessage('');
                setObjectiveFormula(data.solved.text, 'success', false);
                pendingSolvedResult = String(data.solved.result);

                const solvedOperation = document.querySelector(`.op[data-result="${data.solved.result}"]`);
                if (solvedOperation) {
                    solvedOperation.innerHTML = '<span class="tick is-new">✓</span>';
                    solvedOperation.classList.remove('incorrect');
                    solvedOperation.classList.add('correct', 'is-latest');
                    animateCorrect(solvedOperation);
                }
                const roundTarget = currentRoundSize;
                const completedCount = document.querySelectorAll('.op.correct').length;
                console.log('Round target:', roundTarget);
                console.log('Completed count:', completedCount);
                const isLastOpOfRound = completedCount >= roundTarget;

                if (!isLastOpOfRound) {
                    playEffect('correcte.wav');
                }
            }

            if (data.incorrect) {
                clearIncorrectFeedback();
                const resetsRound = data.incorrect.resets_round !== false;
                const incorrectDisplayMs = Number(data.incorrect.display_ms) || (resetsRound ? retryPauseMs : 5000);

                setDangerScreenActive(true);
                clearSolvedContainer();
                const incorrectLabel = data.incorrect.reason === 'already_solved'
                    ? tr('sumAlreadySolved', 'Suma ya realizada') : tr('sumNotExisting', 'Suma no existente');
                setObjectiveMessage(incorrectLabel, 'error');
                setObjectiveFormula(data.incorrect.text, 'error', false, incorrectDisplayMs);
                showErrorFeedback(incorrectLabel, data.incorrect.text, resetsRound, incorrectDisplayMs);

                if (resetsRound) {
                    clearInterval(timerInterval);
                    timerRunning = false;
                }

                const incorrectOperation = document.querySelector(`.op[data-result="${data.incorrect.result}"]`);
                if (incorrectOperation) {
                    incorrectOperation.classList.add('incorrect');
                    animateIncorrect(incorrectOperation);
                }

                incorrectFeedbackTimeout = setTimeout(() => {
                    incorrectFeedbackTimeout = null;
                    resetObjectiveFormula();
                    if (!resetsRound) {
                        clearIncorrectFeedback();
                        setDangerScreenActive(false);
                    }
                }, incorrectDisplayMs);
            }

            if (data.operations) {
                const applyOperationsUpdate = () => {
                    renderOperations(data.operations);
                    if (!isFormulaPreviewActive()) {
                        resetObjectiveFormula();
                    }

                    if (errorFeedback.hidden && !timerRunning && timer === 0 && timerElement.classList.contains('expired')) {
                        timerElement.classList.remove('expired');
                        startTimer();
                    }
                };

                applyOperationsUpdate();
            }

        } catch (error) {
            console.error('Error processing SSE data:', error);
        }
    }

    function installDebugHelpers() {
        window.puzzle1Debug = {
            push(payload) {
                handleUpdate({ puzzle_id: 1, ...payload });
            },
            round(round = 1, operations = null) {
                const defaultOperations = {
                    1: [[5, 1, 'N'], [8, 2, 'N'], [12, 3, 'N'], [17, 4, 'N']],
                    2: [[6, 1, 'N'], [9, 2, 'N'], [14, 3, 'N'], [18, 4, 'N'], [21, 5, 'N'], [24, 6, 'N'], [29, 7, 'N']],
                    3: [[5, 1, 'N'], [6, 2, 'N'], [7, 3, 'N'], [8, 4, 'N'], [9, 5, 'N'], [10, 6, 'N'], [11, 7, 'N'], [12, 8, 'N'], [13, 9, 'N'], [14, 10, 'N'], [15, 11, 'N'], [16, 12, 'N'], [17, 13, 'N'], [18, 14, 'N'], [20, 15, 'N'], [21, 16, 'N']]
                };
                handleUpdate({
                    puzzle_id: 1,
                    round,
                    operations: operations || defaultOperations[round] || defaultOperations[1],
                    start_timer: true
                });
            },
            solved(expression = '2 + 3 = 5', result = 5) {
                handleUpdate({
                    puzzle_id: 1,
                    solved: {
                        text: expression,
                        result
                    }
                });
            },
            incorrect(expression = '2 + 8 = 10', result = 10) {
                handleUpdate({
                    puzzle_id: 1,
                    incorrect: {
                        text: expression,
                        result
                    }
                });
            },
            streak(round = 1, nextRound = round + 1) {
                handleUpdate({
                    puzzle_id: 1,
                    streak_completed: true,
                    round,
                    next_round: nextRound
                });
            },
            countdown(seconds = 5, round = 1, nextRound = round + 1) {
                handleUpdate({
                    puzzle_id: 1,
                    round,
                    next_round: nextRound,
                    countdown_next_round: { seconds }
                });
            },
            solvedPuzzle() {
                handleUpdate({
                    puzzle_id: 1,
                    puzzle_solved: true
                });
            },
            demoRound1() {
                this.round(1, [
                    [5, 1, 'N'],
                    [8, 2, 'N'],
                    [12, 3, 'N'],
                    [17, 4, 'N']
                ]);
            },
            demoSuccess() {
                this.round(1, [
                    [5, 1, 'N'],
                    [8, 2, 'N'],
                    [12, 3, 'N'],
                    [17, 4, 'N']
                ]);
                setTimeout(() => this.solved('2 + 3 = 5', 5), 900);
                setTimeout(() => this.push({
                    round: 1,
                    operations: [
                        [5, 1, 'Y'],
                        [8, 2, 'N'],
                        [12, 3, 'N'],
                        [17, 4, 'N']
                    ]
                }), 1300);
                setTimeout(() => this.solved('4 + 4 = 8', 8), 2100);
                setTimeout(() => this.push({
                    round: 1,
                    operations: [
                        [5, 1, 'Y'],
                        [8, 2, 'Y'],
                        [12, 3, 'N'],
                        [17, 4, 'N']
                    ]
                }), 2500);
            },
            demoError() {
                this.round(1, [
                    [5, 1, 'N'],
                    [8, 2, 'N'],
                    [12, 3, 'N'],
                    [17, 4, 'N']
                ]);
                setTimeout(() => this.incorrect('6 + 4 = 10', 10), 900);
            },
            demoNextRound() {
                this.round(1, [
                    [5, 1, 'Y'],
                    [8, 2, 'Y'],
                    [12, 3, 'Y'],
                    [17, 4, 'Y']
                ]);
                setTimeout(() => this.streak(1, 2), 700);
                setTimeout(() => this.countdown(5, 1, 2), 1700);
                setTimeout(() => this.round(2), 7200);
            }
        };
    }

    function startTimer() {
        clearInterval(timerInterval);
        window.PyramidCountdownAudio?.reset('p1-next');
        window.PyramidCountdownAudio?.reset('p1-round');
        timer = 45;
        timerElement.classList.remove('expired', 'warning');
        setDangerScreenActive(false);
        updateTimerDisplay();

        timerInterval = setInterval(() => {
            timer--;

            if (timer <= 15 && timer > 0) {
                timerElement.classList.add('warning');
            }

            updateTimerDisplay();

            if (timer <= 0) {
                clearIncorrectFeedback();
                clearInterval(timerInterval);
                timerRunning = false;
                timer = 0;
                updateTimerDisplay();
                timerElement.classList.remove('warning');
                timerElement.classList.add('expired');

                setDangerScreenActive(true);

                // renderStatus('timeout');  // Keep for future use
                resetObjectiveFormula();
                if (objectivePanel) {
                    objectivePanel.classList.add('p1-formula-error');
                }
                setObjectiveMessage(tr('timeExpired', "Tiempo agotado"), 'error');

                clearSolvedContainer();
                showErrorFeedback(tr('timeExpired', 'Tiempo agotado'), '', true);

                fetch('/timer_expired', { method: 'POST' })
                    .catch(err => console.warn('timer_expired failed:', err));
            }
        }, 1000);

        timerRunning = true;
    }

    function updateTimerDisplay() {
        const minutes = Math.floor(timer / 60);
        const seconds = timer % 60;
        timerElement.textContent =
            `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        window.PyramidCountdownAudio?.tick('p1-round', timer);
    }

    function initSSE() {
        const es = new EventSource("/state_stream");

        es.onopen = () => {
            console.log("SSE connection opened.");
            fetch("/start_puzzle/1", { method: "POST" })
                .catch(err => console.warn("Failed to start puzzle 1:", err));
        };

        es.onmessage = (evt) => {
            try {
                console.log("Received SSE message:", evt.data);
                const data = JSON.parse(evt.data);
                handleUpdate(data);
            } catch (e) {
                console.warn("Bad SSE data", e);
            }
        };

        es.onerror = () => {
            console.error("SSE connection lost. Attempting to reconnect...");
            es.close();
            setTimeout(initSSE, 5000);
        };
    }

    window.addEventListener('pagehide', clearIncorrectFeedback);

    document.addEventListener('DOMContentLoaded', () => {
        //installDebugHelpers();
        //loadCurrentState();
        initSSE();
    });

})();
