const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const { createServer } = require('node:net');
const { homedir } = require('node:os');
const { setTimeout: delay } = require('node:timers/promises');

const base = process.argv[2];
const snap = '/snap/firefox/current/usr/lib/firefox';

async function until(check) {
  for (let attempt = 0; attempt < 100; attempt++) {
    const result = await check();
    if (result) return result;
    await delay(50);
  }
  throw Error('Timed out: ' + check);
}

async function main() {
  const socket = createServer();
  await new Promise(resolve => socket.listen(0, '127.0.0.1', resolve));
  const { port } = socket.address();
  await new Promise(resolve => socket.close(resolve));
  const scoped = existsSync(`${snap}/geckodriver`);
  const driver = spawn(scoped ? `${snap}/geckodriver` : 'geckodriver', [
    '--port', String(port), ...(scoped ? ['--profile-root', `${homedir()}/snap/firefox/common`] : [])
  ], { stdio: 'ignore' });
  let session;
  const command = async (path, method = 'GET', body) => {
    const response = await fetch(`http://127.0.0.1:${port}${path}`, {
      method, ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {})
    });
    const { value } = await response.json();
    if (!response.ok) throw Error(JSON.stringify(value));
    return value;
  };
  const api = async (path, body) => {
    const response = await fetch(base + path, body && {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    const data = await response.json();
    assert.ok(response.ok, JSON.stringify(data));
    return data;
  };
  try {
    await until(() => command('/status').catch(() => null));
    const info = await command('/session', 'POST', { capabilities: { alwaysMatch: {
      browserName: 'firefox', 'moz:firefoxOptions': { args: ['-headless'], ...(scoped ? { binary: `${snap}/firefox` } : {}) }
    } } });
    session = '/session/' + info.sessionId;
    const exec = (script, ...args) => command(session + '/execute/sync', 'POST', { script, args });
    const navigate = () => command(session + '/url', 'POST', { url: base + '/audit' });
    const text = id => exec('return document.getElementById(arguments[0]).textContent', id);
    const click = selector => exec('document.querySelector(arguments[0]).click()', selector);
    const agenda = () => api('/test/sessions');
    const save = async name => {
      await exec(`const form = document.getElementById('gm-session-form');
        form.elements.sessionName.value = arguments[0]; form.elements.company.value = 'Escola Montseny';`, name);
      await click('#gm-save-session-btn');
      await until(async () => (await text('gm-session-editor-title')).includes(name));
      return (await agenda()).sessions.find(row => row.name === name);
    };
    await navigate();
    await until(async () => (await text('gm-competition-progress')).includes('No hay competiciones'));
    const independent = await save('Grupo independiente');
    assert.equal(independent.competition_id, null);
    await click('#gm-new-competition-btn');
    await exec(`const count = document.getElementById('gm-competition-count');
      count.value = '3'; count.dispatchEvent(new Event('input', { bubbles: true }));`);
    assert.match(await text('gm-competition-status'), /Equipo 1 de 3/);
    const first = await save('Grupo competición');
    const competition = first.competition_id;
    assert.ok(competition);
    await until(async () => (await text('gm-competition-next')).includes('Abrir partida del equipo 1 de 3'));
    await api('/test/session/confirm', { session_id: first.session_id });
    await api(`/test/session/${first.session_id}/close`, {});
    await navigate();
    await until(async () => (await text('gm-competition-next')).includes('Crear partida del equipo 2 de 3'));

    for (const [width, height] of [[1920, 1080], [1280, 720]]) {
      const [extraWidth, extraHeight] = await exec('return [outerWidth-innerWidth, outerHeight-innerHeight]');
      await command(session + '/window/rect', 'POST', { width: width + extraWidth, height: height + extraHeight });
      assert.equal(await exec(`const button = document.getElementById('gm-competition-next');
        const box = button.getBoundingClientRect();
        return box.height >= 48 && box.left >= 0 && box.right <= innerWidth && box.bottom <= innerHeight &&
          button.scrollWidth <= button.clientWidth && button.scrollHeight <= button.clientHeight;`), true);
    }

    await exec(`const fetchReal = window.fetch;
      window.nextPosts = 0;
      window.fetch = async (url, options) => {
        if (String(url).endsWith('/next')) window.nextPosts++;
        if (url === '/test/sessions' && window.nextPosts) throw Error('Simulated agenda refresh failure');
        return fetchReal(url, options);
      };
      const button = document.getElementById('gm-competition-next'); button.click(); button.click();`);
    await until(async () => (await text('gm-session-save-state')).includes('Equipo 2 de 3'));
    assert.equal(await exec('return window.nextPosts'), 1);
    const payload = await agenda();
    const teams = payload.sessions.filter(row => row.competition_id === competition);
    assert.equal(teams.length, 2);
    assert.equal(payload.active_session_id, null);
    const second = teams.find(row => row.team_number === 2);
    assert.equal(second.started_at, null);
    assert.match(await text('gm-competition-feedback'), new RegExp(`#${second.session_id} guardada.*Equipo 2 de 3.*Pendiente`));

    await click('[data-gm-section=agenda]');
    await click('[data-session-view=history]');
    const row = id => exec(`return document.querySelector('[data-agenda-id="' + arguments[0] + '"]')?.innerText`, id);
    assert.match(await row(first.session_id), new RegExp(`Competición #${competition} · Equipo 1 de 3`));
    assert.equal(await row(second.session_id), null);
    await click(`[data-agenda-id="${first.session_id}"]`);
    await until(async () => (await text('gm-session-results')).includes('Equipo 1 de 3'));
    await click('[data-session-view=pending]');
    assert.match(await row(second.session_id), new RegExp(`Competición #${competition} · Equipo 2 de 3`));
    assert.match(await row(independent.session_id), /Sin competición/);

    await navigate();
    await until(async () => (await text('gm-competition-next')).includes('Abrir partida del equipo 2 de 3'));
    await click('#gm-competition-next');
    assert.match(await text('gm-session-editor-title'), new RegExp(`#${second.session_id} ·`));
    assert.match(await text('gm-competition-status'), new RegExp(`Competición #${competition} · Equipo 2 de 3`));
    assert.equal((await agenda()).sessions.length, payload.sessions.length);
    await api('/test/session/confirm', { session_id: second.session_id });
    await api(`/test/session/${second.session_id}/close`, {});
    await navigate();
    await until(async () => (await text('gm-competition-next')).includes('Crear partida del equipo 3 de 3'));
    const third = await api(`/test/competition/${competition}/next`, {});
    await exec(`const actualFetch = window.fetch;
      window.fetch = (url, options) => {
        if (String(url).endsWith('/next')) throw Error('A stale view must not request another team');
        return actualFetch(url, options);
      };`);
    await click('#gm-competition-next');
    await until(async () => (await text('gm-competition-feedback')).includes('La competición ha cambiado'));
    assert.match(await text('gm-competition-next'), /Abrir partida del equipo 3 de 3/);
    await click('#gm-competition-next');
    assert.match(await text('gm-session-editor-title'), new RegExp(`#${third.session_id} ·`));
    await api('/test/session/confirm', { session_id: third.session_id });
    await navigate();
    await until(async () => (await text('director-previous-status')).includes('Todavía no hay'));
    const scores = await api(`/test/competition/${competition}`);
    await exec(`const scores = arguments[0];
      scores.ranking = [3, 2, 1].map(number => ({...scores.teams.find(team => team.team_number === number),
        team_name: 'Grupo ' + number, points: (number - 1) * 400}));
      const original = window.fetch;
      window.fetch = (url, options) => url === '/test/competition/' + scores.competition_id
        ? Promise.resolve(Response.json(scores)) : original(url, options);
      document.getElementById('director-previous-retry').click();`, scores);
    await until(async () => (await text('director-previous-list')).includes('400 pts'));
    assert.deepEqual(await exec(`return [...document.querySelectorAll('#director-previous-list li')]
      .map(row => [...row.children].map(cell => cell.textContent))`),
      [['Equipo 2 · Grupo 2', '400 pts'], ['Equipo 1 · Grupo 1', '0 pts']]);
    await api(`/test/session/${third.session_id}/close`, {});
    await api('/test/session/confirm', { session_id: independent.session_id });
    await navigate();
    await until(async () => (await text('gm-active-session-line')).includes('Grupo independiente'));
    assert.equal(await exec(`return document.getElementById('director-previous-teams').hidden`), true);
    console.log('Firefox: creation, offline refresh, history, reload and stale competition recovery verified.');
  } finally {
    if (session) await command(session, 'DELETE').catch(() => {});
    driver.kill();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });