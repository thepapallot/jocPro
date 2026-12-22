const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function chrono(nextId = 12, snapshot = {}) {
    const elements = new Map(), listeners = {}, timers = new Map();
    const sounds = [], victories = [], navigations = [], countdowns = [], audios = [];
    const requests = [];
    let rejectSnapshot = false;
    let stream, timerId = 0, elapsed = 0, wallClock = Date.now();
    const element = id => {
        if (!elements.has(id)) elements.set(id, {
            textContent: '', hidden: true, style: {}, dataset: {},
            addEventListener() {}, setAttribute() {},
            classList: {values: new Set(),
                add(...values) {values.forEach(v => this.values.add(v));},
                remove(...values) {values.forEach(v => this.values.delete(v));},
                contains(value) {return this.values.has(value);},
                toggle(value, on) {on ? this.values.add(value) : this.values.delete(value);}},
            querySelector: selector => element(id + selector)
        });
        return elements.get(id);
    };
    const boxes = Array.from({length: 10}, (_, i) => element('box' + i));
    const windowListeners = {}, reports = [];
    const opener = {postMessage: message => reports.push(message)};
    const window = {NEXT_PUZZLE_ID: nextId, PYRAMID_GAME: {language: 'ca', finalId: 6},
        location: {assign: url => navigations.push(url)}, opener,
        addEventListener: (name, handler) => {(windowListeners[name] ||= []).push(handler);},
        matchMedia: () => ({matches: true}),
        PyramidCountdownAudio: {reset() {}, tick: (_, value) => countdowns.push(value)},
        PyramidLevelVictory: {active: false, complete(id) {victories.push(id); this.active = true;}}};
    const context = vm.createContext({
        window, location: {origin: 'http://game'}, document: {documentElement: {lang: 'ca'}, getElementById: element,
            querySelector: selector => selector === '.level-exhaustion' ? element('p5-exhausted-screen') : null,
            querySelectorAll: selector => selector === '.player-box' ? boxes : [],
            addEventListener: (name, handler) => {listeners[name] = handler;}},
        console: {log() {}, warn() {}, error() {}}, Date: {now: () => wallClock},
        performance: {now: () => elapsed},
        Audio: class {
            constructor(url) {this.url = url; this.paused = true; audios.push(this);}
            play() {this.paused = false; sounds.push(this.url); return Promise.resolve();}
            pause() {this.paused = true;}
        },
        EventSource: class {constructor() {stream = this;}},
        fetch: url => {
            requests.push(url);
            if (url === '/current_state' && rejectSnapshot) {
                rejectSnapshot = false;
                return Promise.reject(new Error('Simulated snapshot failure'));
            }
            return Promise.resolve({json: () => Promise.resolve(snapshot)});
        },
        setTimeout: (fn, delay) => {timers.set(++timerId, {fn, due: elapsed + delay}); return timerId;},
        setInterval: (fn, delay) => {timers.set(++timerId, {fn, delay}); return timerId;},
        clearTimeout: id => timers.delete(id), clearInterval: id => timers.delete(id)
    });
    for (const script of ['level-exhaustion.js', 'puzzle5.js']) {
        vm.runInContext(fs.readFileSync(path.join(__dirname, '../static/js', script), 'utf8'), context);
    }
    listeners.DOMContentLoaded();
    return {window, boxes, element, timers, sounds, victories, navigations, countdowns, audios, reports,
        next: () => (windowListeners.message || []).forEach(handler => handler({
            origin: 'http://game', source: opener,
            data: {type: 'pyramid-presentation-command', action: 'next'}})),
        requests, failNextSnapshot: () => {rejectSnapshot = true;},
        advance(ms) {
            elapsed += ms;
            wallClock += ms;
            for (const [id, {fn, due}] of [...timers]) {
                if (due > elapsed) continue;
                if (due !== undefined) timers.delete(id);
                fn();
            }
        },
        changeClock(ms) {wallClock += ms;},
        open: () => stream.onopen(),
        push: data => window.puzzle5Debug.push(data),
        sse: data => stream.onmessage({data: JSON.stringify({puzzle_id: 5, ...data})})};
}

test('only the final retry shows an alert in the last two seconds of preparation', () => {
    const game = chrono();
    const warning = game.element('last-attempt-warning');
    const retry = {round: 1, total_rounds: 1, waiting: true, active_round: false,
        countdown_message: 'Ronda 1 reinicia en 9 segundos', waiting_seconds: 9, max_attempts: 10};
    game.sse({...retry, attempt: 8});
    game.advance(6000);
    assert.equal(warning.hidden, true);
    game.sse({...retry, attempt: 9});
    game.advance(5999);
    assert.equal(warning.hidden, true);
    game.advance(1);
    assert.equal(warning.hidden, false);
    game.advance(2999);
    assert.equal(warning.hidden, false);
    game.advance(1);
    assert.equal(warning.hidden, true);
    game.sse({...retry, attempt: 9, waiting_seconds: 1});
    assert.equal(warning.hidden, false);
    game.sse({round: 1, round_start: true, active_round: true, attempt: 10});
    assert.equal(warning.hidden, true);
});

test('every event updates authoritative attempt/points and margin, including preparation snapshots', () => {
    const game = chrono();
    const state = {round: 1, waiting: true, active_round: false, objective: 30,
        waiting_seconds: 9, attempt: 4, max_attempts: 10, available_points: 70, limit: 22};
    game.push(state);
    game.sse(state);
    assert.equal(game.element('p5-points-value').textContent, '70');
    assert.equal(game.element('p5-preparation-limit').textContent, '22 S');
    assert.equal(game.element('error-limit-text').textContent, '22 S');
    assert.equal(game.element('objective-text').textContent, '30');
    assert.equal(game.element('p5-countdown-value').textContent, '9 s');
    game.push({countdown_message: 'retry', waiting_seconds: 9, attempt: 5,
        available_points: 60, limit: 26});
    assert.equal(game.element('p5-preparation-limit').textContent, '26 S');
    game.push({round: 1, objective: 30});
    assert.equal(game.element('error-limit-text').textContent, '26 S', 'no stale per-round fallback');
    assert.deepEqual(game.victories, []);
});

test('initial five-second preparation and nine-second retry remain distinct', () => {
    const game = chrono();
    game.window.puzzle5Debug.countdown();
    assert.equal(game.element('p5-countdown-value').textContent, '5 s');
    assert.equal(game.element('p5-preparation-limit').textContent, '14 S');
    game.window.puzzle5Debug.countdown(9, null, 2);
    assert.equal(game.element('p5-countdown-value').textContent, '9 s');
    assert.equal(game.element('p5-preparation-limit').textContent, '17 S');
    assert.equal(game.element('p5-points-value').textContent, '90');
});

test('preparation uses elapsed time and a reconnect snapshot uses the remaining seconds', async () => {
    const snapshot = {puzzle_id: 5, waiting: true, round: 0, waiting_seconds: 2, countdown_deadline: 1005};
    const game = chrono(12, snapshot);
    const countdown = game.element('p5-countdown-value');
    const board = game.element('players-section');
    game.sse({...snapshot, waiting_seconds: 5, countdown_message: 'Preparación'});
    assert.equal(countdown.textContent, '5 s');
    game.changeClock(24 * 60 * 60 * 1000);
    game.advance(1000);
    assert.equal(countdown.textContent, '4 s');
    game.open();
    await new Promise(setImmediate);
    assert.equal(countdown.textContent, '2 s');
    game.changeClock(-48 * 60 * 60 * 1000);
    game.advance(2000);
    assert.equal(countdown.textContent, '…');
    assert.equal(board.style.display, 'none');
    game.sse({round: 1, round_start: true, active_round: true});
    assert.equal(board.style.display, 'grid');
});

test('tenth failure retains results until exhaustion, then waits for authorized navigation exactly once', () => {
    const game = chrono();
    const times = Array.from({length: 10}, (_, player) => ({player, time: 5}));
    game.push({round: 1, objective: 30, attempt: 10, available_points: 10, limit: 46,
        times, round_result: {success: false, total: 50, limit: 46}});
    assert.equal(game.element('p5-exhausted-screen').hidden, true);
    assert.ok(game.boxes.every(box => box.classList.contains('result-failure')));
    assert.equal(game.element('box0.box-time').textContent, '35.0');
    assert.equal(game.element('error-text').textContent, '50.0 / 46');
    assert.equal(game.timers.size, 1, 'only the presentation timer for the shared-error tally is pending');
    assert.deepEqual(game.sounds, [], 'the verdict sound waits for the tally');
    game.advance(4000);
    assert.equal(game.sounds.length, 1);
    assert.ok(game.element('p5-tally').classList.contains('is-failure'));
    const exhausted = {attempt: 10, available_points: 0, total_points: 0, puzzle_exhausted: true};
    game.push(exhausted);
    assert.equal(game.element('p5-exhausted-screen').hidden, true, 'the verdict is held before leaving');
    game.advance(2500);
    assert.equal(game.timers.size, 0, 'exhaustion clears the tally');
    assert.equal(game.element('p5-exhausted-screen').hidden, false);
    assert.equal(game.element('puzzle5-shell').style.display, 'none');
    assert.equal(game.element('p5-points-value').textContent, '0');
    assert.deepEqual(game.navigations, []);
    assert.deepEqual(game.victories, []);
    game.push({...exhausted, auto_advance: true});
    game.sse({...exhausted, auto_advance: true});
    assert.equal(game.reports.at(-1).kind, 'exhausted');
    assert.equal(game.reports.at(-1).canNext, true);
    assert.deepEqual(game.navigations, [], 'the Game Master decides when to move on');
    game.next();
    game.next();
    assert.deepEqual(game.navigations, ['/presentacio/12?lang=ca']);
    assert.deepEqual(game.victories, []);
    assert.equal(game.sounds.length, 1, 'exhaustion has no victory/failure sound');
});

test('shared-error tally starts with the tenth terminal and the verdict waits for the result', () => {
    const game = chrono();
    const shell = game.element('puzzle5-shell'), tally = game.element('p5-tally');
    const verdictSounds = () => game.sounds.filter(url => url.includes('fase_'));
    const times = Array.from({length: 10}, (_, player) => ({player, time: player % 2 ? -1 : 1}));
    game.push({round: 1, round_start: true, limit: 14, times: [], total: 0});
    game.push({round: 1, limit: 14, times: times.slice(0, 9), total: 9, player_time: times[8]});
    assert.equal(shell.classList.contains('p5-tally-on'), false);
    game.push({round: 1, limit: 14, times, total: 10, player_time: times[9]});
    assert.equal(shell.classList.contains('p5-tally-on'), false, 'two seconds of pause after the last token');
    game.advance(1999);
    assert.equal(shell.classList.contains('p5-tally-on'), false);
    game.advance(1);
    assert.equal(shell.classList.contains('p5-tally-on'), true);
    assert.equal(game.element('p5-tally-objective').textContent, '30 s');
    game.advance(3450);
    assert.equal(tally.classList.contains('is-verdict'), false, 'no verdict before the backend result');
    game.push({round: 1, limit: 14, times, total: 10, round_result: {success: true, total: 10, limit: 14}});
    assert.equal(tally.classList.contains('is-success'), true);
    assert.equal(game.element('p5-tally-final').textContent, '10,0 s');
    assert.equal(verdictSounds().length, 1);
    game.push({round: 1, limit: 14, times, total: 10, round_result: {success: true, total: 10, limit: 14}});
    assert.equal(verdictSounds().length, 1, 'a repeated result does not repeat the verdict');
    game.push({round: 1, round_start: true, limit: 17, times: [], total: 0});
    assert.equal(shell.classList.contains('p5-tally-on'), true, 'verdict stays at least 2.5 s');
    game.advance(2499);
    assert.equal(shell.classList.contains('p5-tally-on'), true);
    game.advance(1);
    assert.equal(shell.classList.contains('p5-tally-on'), false);
    assert.equal(game.timers.size, 0);
});

test('held countdown updates discount the time already spent on the verdict', () => {
    const game = chrono();
    const times = Array.from({length: 10}, (_, player) => ({player, time: 5}));
    game.push({round: 1, limit: 14, times, total: 50, round_result: {success: false, total: 50, limit: 14}});
    game.advance(3450);
    game.advance(1000);
    game.push({round: 1, limit: 17, waiting: true, active_round: false, countdown_message: 'retry', waiting_seconds: 9, max_attempts: 10});
    assert.equal(game.element('p5-countdown-value').textContent, '', 'held while the verdict is shown');
    game.advance(1500);
    assert.equal(game.element('p5-countdown-value').textContent, '8 s');
});

test('tic-tac loops while players count and restarts on every attempt', () => {
    const game = chrono();
    const music = [];
    game.window.top = {BGM: {setVolume: (level) => music.push(['volume', level]), setMode: (mode) => music.push(['mode', mode])}};
    const tick = () => game.audios.find(audio => audio.url.endsWith('tic_tac.wav'));
    const times = Array.from({length: 10}, (_, player) => ({player, time: 1}));
    const play = {round: 1, limit: 14, active_round: true, times: [], total: 0};
    game.sse({...play, terminal_notice: true, active_round: false, waiting: true});
    assert.equal(tick(), undefined, 'silent during the terminal notice');
    game.sse({...play, round_start: true});
    assert.equal(tick().paused, false);
    assert.equal(tick().loop, true);
    game.sse({...play, times: times.slice(0, 9), player_time: times[8]});
    assert.equal(tick().paused, false);
    game.sse({...play, times, player_time: times[9]});
    assert.equal(tick().paused, true, 'stops when the last terminal registers');
    assert.deepEqual(music, [['volume', 0.07], ['mode', 'medium']], 'music is lowered only while counting');
    game.sse({...play, active_round: false, times, round_result: {success: false, total: 10, limit: 14}});
    assert.equal(tick().paused, true);
    game.sse({...play, active_round: false, waiting: true, countdown_message: 'retry', waiting_seconds: 9});
    game.sse({...play, round_start: true});
    assert.equal(tick().paused, false, 'restarts on the next attempt');
    assert.equal(game.audios.filter(audio => audio.url.endsWith('tic_tac.wav')).length, 1);
    game.sse({...play, active_round: false, puzzle_solved: true});
    assert.equal(tick().paused, true);
});

test('exhaustion recovery supports final fallback and invalid next ids do not navigate', () => {
    const game = chrono(null);
    game.push({puzzle_exhausted: true, auto_advance: true, attempt: 10, available_points: 0});
    game.next();
    assert.deepEqual(game.navigations, ['/presentacio/6?lang=ca']);
    const invalid = chrono('12');
    invalid.push({puzzle_exhausted: true, auto_advance: true});
    invalid.next();
    assert.deepEqual(invalid.navigations, []);
    assert.equal(invalid.reports.at(-1).canNext, false);
});

test('snapshot restores result colors and margins without repeating feedback audio', async () => {
    const state = {puzzle_id: 5, round: 1, waiting: true, active_round: false, objective: 30,
        attempt: 3, max_attempts: 10, available_points: 80, limit: 18,
        times: [{player: 0, time: -2}], round_result: {success: false, total: 20, limit: 18}};
    const game = chrono(12, state);
    game.open();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(game.element('players-section').style.display, 'grid');
    assert.equal(game.element('box0.box-time').textContent, '28.0');
    assert.ok(game.boxes[0].classList.contains('result-failure'));
    assert.equal(game.element('p5-preparation-limit').textContent, '18 S');
    assert.deepEqual(game.sounds, []);
    game.sse(state);
    assert.deepEqual(game.sounds, []);
});

test('successful result is not victory; puzzle_solved starts shared celebration once', () => {
    const game = chrono();
    game.window.puzzle5Debug.success(10, 40);
    assert.equal(game.element('error-text').textContent, '40.0 / 41');
    assert.equal(game.element('p5-points-value').textContent, '10');
    assert.deepEqual(game.victories, []);
    game.push({round_result: {success: true, total: 40, limit: 46}, puzzle_solved: true});
    game.push({puzzle_solved: true});
    assert.deepEqual(game.victories, [5]);
    assert.deepEqual(game.navigations, []);
});

test('other puzzle payloads do not alter chrono state', () => {
    const game = chrono();
    game.push({puzzle_id: 8, attempt: 10, available_points: 0, puzzle_exhausted: true, auto_advance: true});
    assert.equal(game.element('p5-points-value').textContent, '100');
    assert.deepEqual(game.navigations, []);
});

test('reconnection reloads current scoring after the idempotent start request', async () => {
    const state = {puzzle_id: 5, round: 1, attempt: 2, max_attempts: 10,
        available_points: 90, limit: 14, objective: 30};
    const game = chrono(12, state);
    game.open();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(game.element('p5-points-value').textContent, '90');
    Object.assign(state, {attempt: 4, available_points: 70, limit: 22});
    game.open();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(game.element('p5-points-value').textContent, '70');
    assert.equal(game.element('error-limit-text').textContent, '22 S');
    assert.deepEqual(game.requests, ['/start_puzzle/5', '/current_state',
        '/start_puzzle/5', '/current_state']);
});

test('a failed snapshot request does not prevent recovery on the next connection', async () => {
    const game = chrono(12, {puzzle_id: 5, attempt: 10, available_points: 0,
        puzzle_exhausted: true, auto_advance: true});
    game.failNextSnapshot();
    game.open();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(game.navigations, []);
    game.open();
    await new Promise(resolve => setImmediate(resolve));
    game.next();
    assert.deepEqual(game.navigations, ['/presentacio/12?lang=ca']);
});
