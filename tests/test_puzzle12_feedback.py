"""Player feedback with real templates and isolated clocks, without MQTT."""
import json
import re
import shutil
import socket
import subprocess
import threading
import time
import unittest
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen

from flask import request
from werkzeug.serving import make_server
from presentation_fixture import create_runtime


SETUP = """
window.EventSource = class { constructor() { window.previewStream = this; } };
window.previewRequests = [];
window.previewSounds = [];
window.Audio = class {
    constructor(url) { this.url = url; }
    play() { window.previewSounds.push(this.url); return Promise.resolve(); }
    pause() {}
};
window.fetch = (url, options) => {
    window.previewRequests.push({url, options});
    return Promise.resolve({ok: true, json: () => Promise.resolve(window.previewSnapshot || {})});
};
window.requestAnimationFrame = () => 1;
window.cancelAnimationFrame = () => {};
const previewTimers = new Map();
let previewTime = 0;
Date.now = () => 100000 + previewTime;
let previewId = 0;
window.setTimeout = (callback, delay = 0) => {
    const id = ++previewId;
    previewTimers.set(id, {callback, due: previewTime + delay, repeat: 0});
    return id;
};
window.setInterval = (callback, delay) => {
    const id = window.setTimeout(callback, delay);
    previewTimers.get(id).repeat = delay;
    return id;
};
window.clearTimeout = window.clearInterval = id => previewTimers.delete(id);
window.advancePreview = milliseconds => {
    const end = previewTime + milliseconds;
    while (true) {
        const next = [...previewTimers.entries()].filter(([, timer]) => timer.due <= end)
            .sort((a, b) => a[1].due - b[1].due)[0];
        if (!next) break;
        const [id, timer] = next;
        previewTime = timer.due;
        if (timer.repeat) timer.due += timer.repeat;
        else previewTimers.delete(id);
        timer.callback();
    }
    previewTime = end;
};
window.previewCompleted = [];
window.PyramidLevelVictory = {active: false, complete: id => {window.PyramidLevelVictory.active=true;window.previewCompleted.push(id);}};
"""

CHECK = """
document.addEventListener('DOMContentLoaded', () => runPreview().catch(error => {
    document.body.dataset.feedbackResult = JSON.stringify({error: error.stack});
    document.dispatchEvent(new Event('preview-ready'));
}));
async function runPreview() {
    await document.fonts.ready;
    const checks = [];
    const test = (name, ok) => checks.push({name, ok});
    const good = document.getElementById('good-img');
    const wrong = document.getElementById('wrong-img');
    const wait = document.getElementById('wait-screen');
    const pattern = document.getElementById('button-pattern');
    const viewport = document.getElementById('final-viewport');
    const shown = element => getComputedStyle(element).display !== 'none';
    const target = [10, 4, 6, 4, 8, 2];
    const reducedTarget = [10, 3, 5, 3, 7, 1];
    const start = (round, counts = target) => window.puzzle12Debug.push({startRound: true,
        round, total_rounds: 3, level_id: 3, target: counts, duration: round === 1 ? 90 : 2});
    const success = () => document.body.classList.contains('p12-success-state');
    const danger = () => document.body.classList.contains('p12-danger-state');
    const fits = element => {
        const bounds = viewport.getBoundingClientRect();
        const rect = element.getBoundingClientRect();
        return rect.left >= bounds.left && rect.right <= bounds.right &&
            rect.top >= bounds.top && rect.bottom <= bounds.bottom;
    };
    const checkFeedback = kind => {
        const element = kind === 'success' ? good : wrong;
        const rgb = kind === 'success' ? '45, 255, 155' : '241, 92, 104';
        test(kind + ' text fits', fits(element.firstElementChild));
        test(kind + ' has no image', !shown(wait) && !element.querySelector('img'));
        test(kind + ' gradient color', getComputedStyle(viewport, '::before').backgroundImage.includes(rgb));
        test(kind + ' gradient animation', getComputedStyle(viewport, '::before').animationName ===
            (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'none' : 'p12FeedbackPulse'));
    };
    start(1);
    test('initial round starts without countdown', !shown(wait) && !shown(good) && !shown(wrong));
    test('initial timer starts immediately', shown(document.getElementById('timer-overlay')) &&
        document.getElementById('timer-text').textContent === '01:30');
    test('no extra initial countdown beep', window.previewSounds.filter(url =>
        url.endsWith('beep_countdown.wav')).length === 1);
    window.puzzle12Debug.push({available_points: 80});
    test('available points shown in the timer box', document.getElementById('p12-points-value').textContent === '80' &&
        document.getElementById('timer-overlay').contains(document.getElementById('p12-points-value')));
    test('full target has all 34 balls', shown(pattern) && pattern.children.length === 34);
    test('full target fits viewport', [...pattern.children].every(fits));
    window.puzzle12Debug.success();
    test('phase success immediately green', success() && !danger() && shown(good) && !shown(pattern));
    checkFeedback('success');
    const language = window.PYRAMID_GAME.language;
    const messages = {
        es: ['NIVEL SUPERADO', 'SE ACABÓ EL TIEMPO'],
        ca: ['NIVELL SUPERAT', 'TEMPS ESGOTAT'],
        eng: ['LEVEL COMPLETED', 'TIME IS UP']
    }[language];
    test('success translation', good.textContent.trim() === messages[0]);
    start(2);
    window.advancePreview(4000);
    test('no extra popup or pyramid during pause', success() && shown(good) && !shown(wait) &&
        !shown(document.getElementById('p12-phase-popup')));
    window.advancePreview(2000);
    test('next round clears success', !success() && shown(wait) && !shown(good));
    window.advancePreview(3000);
    window.advancePreview(2000);
    test('timeout immediately red', danger() && !success() && shown(wrong) && !shown(good) && !shown(pattern));
    test('timeout translation', wrong.textContent.trim() === messages[1]);
    checkFeedback('timeout');
    test('timeout still notifies backend once', window.previewRequests.filter(item => item.url === '/timer_expired' && item.options.method === 'POST').length === 1);
    test('timeout sound unchanged', window.previewSounds.filter(url => url.endsWith('fase_nocompletada.wav')).length === 1);
    start(2, reducedTarget);
    test('retry clears timeout', !danger() && !shown(wrong) && shown(wait));
    test('retry starts countdown at three', document.getElementById('countdown-number').textContent === '3' && !shown(pattern));
    window.advancePreview(2000);
    test('retry waits until countdown ends', document.getElementById('countdown-number').textContent === '1' && !shown(pattern));
    window.advancePreview(1000);
    test('retry starts pattern and full timer', shown(pattern) && !shown(wait) &&
        document.getElementById('timer-text').textContent === '00:02');
    test('help renders the reduced target', pattern.children.length === 29);
    test('help keeps ten black balls', pattern.querySelectorAll('.button-ball--black').length === 10);
    test('help target fits viewport', [...pattern.children].every(fits));
    window.advancePreview(2000);
    start(2, [10, 1, 1, 1, 1, 1]);
    window.advancePreview(3000);
    test('minimum help target has fifteen balls', pattern.children.length === 15);
    test('minimum help target fits viewport', [...pattern.children].every(fits));

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const status = document.getElementById('p12-live-status');
    const penalty = document.getElementById('p12-time-penalty');
    const timer = document.getElementById('timer-text');
    const round = {puzzle_id: 12, round: 1, total_rounds: 1, target, duration: 45, available_points: 100,
        starts_at: Date.now() / 1000, deadline: Date.now() / 1000 + 45, totals: [0, 0, 0, 0, 0, 0]};
    const send = data => window.previewStream.onmessage({data: JSON.stringify({puzzle_id: 12, ...data})});
    send({...round, startRound: true});
    test('server round starts at 45 seconds', timer.textContent === '00:45');
    const blue = pattern.querySelector('[data-color="blue"]');
    send({starts_at: round.starts_at, deadline: round.deadline, totals: [0, 0, 0, 0, 1, 0]});
    test('press consumes one ball of the matching color', blue.classList.contains('is-spent') &&
        pattern.querySelectorAll('.is-spent').length === 1);
    test('pop respects reduced motion', getComputedStyle(blue, '::before').animationName === (reduced ? 'none' : 'p12BallPop') &&
        getComputedStyle(blue, '::after').animationName === (reduced ? 'none' : 'p12BallFragments'));
    send({starts_at: round.starts_at, deadline: round.deadline, totals: round.totals});
    test('release restores the ball', !blue.classList.contains('is-spent') && getComputedStyle(blue, '::before').opacity === '1');
    const excess = {starts_at: round.starts_at, deadline: round.deadline, totals: [10, 5, 7, 5, 10, 3]};
    send(excess);
    const excessCopy = {
        ca: ['1 botó verd', '2 botons blaus'], es: ['1 botón verde', '2 botones azules'], eng: ['1 green button', '2 blue buttons']
    }[language];
    test('excess uses singular and plural per color', status.querySelector('.button-ball--green').textContent === excessCopy[0] &&
        status.querySelector('.button-ball--blue').textContent === excessCopy[1]);
    test('excess lists each color without overflow', status.querySelectorAll('.p12-excess-color').length === 5 &&
        [...status.querySelectorAll('.p12-excess-color')].every(element => fits(element) && element.scrollWidth <= element.clientWidth));
    window.advancePreview(1000);
    send({...excess, deadline: round.deadline - 3, time_penalty: 3});
    test('penalty changes clock without dropping points', penalty.textContent === '−3 s' && shown(penalty) && fits(penalty) &&
        timer.textContent === '00:41' && document.getElementById('p12-points-value').textContent === '100');
    window.advancePreview(1400);
    window.previewSnapshot = {...round, ...excess, deadline: round.deadline - 3};
    await window.previewStream.onopen();
    await window.previewStream.onopen();
    test('reconnect preserves penalty without replaying it', !shown(penalty) && timer.textContent === '00:40' &&
        window.previewRequests.filter(request => request.url === '/start_puzzle/12').length === 1);
    send({starts_at: round.starts_at, deadline: round.deadline - 3, totals: target});
    test('exact pattern clears the excess warning without asking players to wait',
        !status.textContent.trim() && pattern.querySelectorAll('.is-spent').length === 34);
    const expiryRequests = window.previewRequests.filter(item => item.url === '/timer_expired').length;
    window.advancePreview(42000);
    test('authoritative countdown does not ask the server to expire', timer.textContent === '00:00' &&
        window.previewRequests.filter(item => item.url === '/timer_expired').length === expiryRequests);
    send({round_timed_out: true, available_points: 90, time_penalty: 3});
    test('server timeout shows the final penalty and updates points', shown(wrong) && shown(penalty) &&
        document.getElementById('p12-points-value').textContent === '90');
    window.puzzle12Debug.success();
    window.puzzle12Debug.solved();
    test('final confirmation delegates to the shared victory', window.previewCompleted.join(',') === '12');
    test('final confirmation never shows the old green screen', !shown(document.getElementById('p12-solved-banner')));
    window.puzzle12Debug.solved();
    window.advancePreview(4000);
    test('duplicate confirmation does not replay victory', window.previewCompleted.join(',') === '12');
    document.body.dataset.feedbackResult = JSON.stringify({width: innerWidth, height: innerHeight, checks});
    document.dispatchEvent(new Event('preview-ready'));
}
"""


@unittest.skipUnless(shutil.which('firefox') and shutil.which('geckodriver'),
                     'Firefox and geckodriver are required for layout checks')
class Puzzle12FeedbackTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        app, _ = create_runtime()

        @app.route('/feedback-preview')
        def preview():
            language = request.args.get('lang', 'es')
            with app.test_client() as client:
                page = client.get('/puzzle/12?lang=' + language).get_data(as_text=True)
            page = re.sub(
                r'<script src="[^"]*(?:shell_guard|presentation-game-bridge|bgm_layer|level-victory)\.js"></script>',
                '', page)
            page = page.replace('<head>', '<head><script>' + SETUP + '</script>')
            return page.replace('</body>', '<script>' + CHECK + '</script></body>')

        cls.server = make_server('127.0.0.1', 0, app)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join(timeout=5)

    @staticmethod
    def webdriver(method, url, payload=None):
        data = None if payload is None else json.dumps(payload).encode()
        request = Request(url, data=data, method=method, headers={'Content-Type': 'application/json'})
        with urlopen(request, timeout=35) as response:
            return json.load(response)['value']

    def test_phase_timeout_retry_and_final_feedback(self):
        with socket.socket() as port:
            port.bind(('127.0.0.1', 0))
            driver_port = port.getsockname()[1]
        driver_url = f'http://127.0.0.1:{driver_port}'
        snap_dir = Path('/snap/firefox/current/usr/lib/firefox')
        snap_profile_root = Path.home() / 'snap/firefox/common'
        options = {'args': ['-headless']}
        command = ['geckodriver', '--port', str(driver_port)]
        if shutil.which('geckodriver').startswith('/snap/bin/') and (snap_dir / 'geckodriver').is_file():
            command[0] = str(snap_dir / 'geckodriver')
            command.extend(['--profile-root', str(snap_profile_root)])
            options['binary'] = str(snap_dir / 'firefox')
        with subprocess.Popen(command, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) as driver:
            try:
                deadline = time.monotonic() + 10
                while True:
                    try:
                        self.webdriver('GET', driver_url + '/status')
                        break
                    except URLError:
                        if driver.poll() is not None or time.monotonic() >= deadline:
                            raise
                        threading.Event().wait(0.05)
                for reduced in [False, True]:
                    self.check_firefox_session(driver_url, reduced, options)
            finally:
                driver.terminate()

    def check_firefox_session(self, driver_url, reduced, options):
        value = self.webdriver('POST', driver_url + '/session', {'capabilities': {'alwaysMatch': {
            'browserName': 'firefox', 'moz:firefoxOptions': {**options,
                'prefs': {'ui.prefersReducedMotion': int(reduced), 'layout.css.devPixelsPerPx': '1.0'}}}}})
        session = driver_url + '/session/' + value['sessionId']
        self.webdriver('POST', session + '/timeouts', {'script': 5000, 'pageLoad': 10000})
        execute = lambda script: self.webdriver('POST', session + '/execute/sync', {'script': script, 'args': []})
        try:
            for width, height in [(1920, 1080), (1280, 720)]:
                extra_width, extra_height = execute('return [outerWidth-innerWidth, outerHeight-innerHeight]')
                self.webdriver('POST', session + '/window/rect', {'width': width + extra_width,
                                                                  'height': height + extra_height})
                for language in ['es', 'ca', 'en']:
                    with self.subTest(width=width, height=height, language=language, reduced=reduced):
                        self.webdriver('POST', session + '/url', {'url':
                            f'http://127.0.0.1:{self.server.server_port}/feedback-preview?lang={language}'})
                        data = self.webdriver('POST', session + '/execute/async', {'args': [], 'script': '''
                            const done = arguments[arguments.length - 1];
                            const finish = () => done(JSON.parse(document.body.dataset.feedbackResult));
                            if (document.body.dataset.feedbackResult) finish();
                            else document.addEventListener('preview-ready', finish, {once: true});
                        '''})
                        self.assertNotIn('error', data)
                        self.assertEqual((data['width'], data['height']), (width, height))
                        failures = [check['name'] for check in data['checks'] if not check['ok']]
                        self.assertEqual(failures, [])
        finally:
            self.webdriver('DELETE', session)


if __name__ == '__main__':
    unittest.main()