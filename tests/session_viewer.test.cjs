const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const manager = fs.readFileSync(path.join(root, 'static/js/session-manager.js'), 'utf8');
const score = fs.readFileSync(path.join(root, 'static/js/presentation-score.js'), 'utf8');
const detail = manager.slice(manager.indexOf('  async function detail('), manager.indexOf('  window.PyramidSessions='));

function harness(payload, ok = true) {
    const pane = {hidden: true, innerHTML: '', querySelector: () => ({after() {}})};
    const window = {TEST_PUZZLE_TUTORIAL: 11, PyramidPuzzleNames: {name: id => `Puzzle ${id}`}};
    vm.runInNewContext(score, {window});
    const context = {
        window, detailRequest: 0, $: () => pane, status: () => 'Finalizada',
        document: {createElement: () => ({})}, records: [], competitionLabel: () => '',
        duration: (start, end) => start && end ? `${start} → ${end}` : '—',
        esc: value => String(value),
        fetch: async () => ({ok, json: async () => payload}),
        console: {error() {}},
    };
    vm.createContext(context);
    vm.runInContext(detail, context);
    return {context, pane};
}

test('viewer shows individual rounds and the same total as the final screen', async () => {
    const puzzles = [
        {session_id: 7, puzzle_num: 11, total_points: 0, started_at: 'a', ended_at: 'b'},
        {session_id: 7, puzzle_num: 3, round_num: 1, total_points: 60, started_at: 'a', ended_at: 'b'},
        {session_id: 7, puzzle_num: 3, round_num: 2, total_points: 20, started_at: 'c', ended_at: 'd'},
        {session_id: 7, puzzle_num: 8, total_points: 0, started_at: 'e', ended_at: null},
    ];
    const h = harness({session: {session_id: 7, name: 'Grupo'}, puzzles});
    await h.context.detail(7);
    assert.equal(h.pane.hidden, false);
    assert.match(h.pane.innerHTML, /Total registrado:<\/strong> 80 puntos/);
    assert.match(h.pane.innerHTML, /No puntúa/);
    assert.match(h.pane.innerHTML, /a → b/);
    assert.match(h.pane.innerHTML, /Sin cierre registrado/);
    assert.equal((h.pane.innerHTML.match(/Puzzle 3/g) || []).length, 2);
});

test('viewer distinguishes no recorded puzzles from an unavailable or invalid result', async () => {
    const empty = harness({session: {session_id: 7}, puzzles: []});
    await empty.context.detail(7);
    assert.match(empty.pane.innerHTML, /No hay retos registrados/);
    assert.doesNotMatch(empty.pane.innerHTML, /Total registrado/);
    for (const payload of [
        {session: {session_id: 8}, puzzles: []},
        {session: {session_id: 7}, puzzles: [{session_id: 7, puzzle_num: 3, total_points: -1}]},
    ]) {
        const h = harness(payload);
        await h.context.detail(7);
        assert.match(h.pane.innerHTML, /No se ha podido cargar el resultado/);
    }
});
