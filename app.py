from pathlib import Path
from player_window import register_player_window

from flask import Flask, render_template, redirect, url_for, request, Response, jsonify, stream_with_context, send_from_directory, abort
from mqtt import MQTTClient, create_puzzles
from config import PUZZLE_ORDER, PUZZLE_ALIASES, PUZZLE_FINAL, PUZZLE_TUTORIAL, SUBTITLE_LANG
import queue
import json
import threading
import atexit
import signal

try:
    from telemetry import init_telemetry, TelemetryQueries
    _TELEMETRY_AVAILABLE = True
except ImportError:
    _TELEMETRY_AVAILABLE = False

app = Flask(__name__)
register_player_window(app)
BASE_DIR = Path(__file__).resolve().parent #Directori base del projecte jocPro/

# Telemetry init (non-fatal: app boots even if DB is unavailable)
_telemetry_writer = None
_telemetry_queries = None
if _TELEMETRY_AVAILABLE:
    try:
        _DB_PATH = BASE_DIR / 'data' / 'db'
        _telemetry_writer = init_telemetry(_DB_PATH)
        _telemetry_queries = TelemetryQueries(_DB_PATH)
    except Exception as _e:
        print(f'[telemetry] init failed, DB unavailable: {_e}')

mqtt_client = MQTTClient(app, puzzle_order=PUZZLE_ORDER)
SPECIAL_PUZZLE_IDS = {PUZZLE_TUTORIAL, PUZZLE_FINAL}
mqtt_client.set_special_puzzle_ids(
    tutorial_puzzle_id=PUZZLE_TUTORIAL,
    final_puzzle_id=PUZZLE_FINAL,
)
mqtt_client.set_telemetry_writer(_telemetry_writer)
mqtt_client.set_telemetry_queries(_telemetry_queries)

# The confirmed session is distinct from its explicit start and finalization.
_active_game_lock = threading.Lock()
_active_game_session_id = None

LEGACY_ALIAS_TO_SCENE = {
    "simulacro": "scene_intro_simulacro",
    "sumas": "scene_intro_sumas",
    "laberinto": "scene_intro_laberinto",
    "trivial": "scene_intro_trivial",
    "musica": "scene_intro_musica",
    "cronometro": "scene_intro_cronometro",
    "energia": "scene_intro_energia",
    "memory": "scene_intro_memory",
    "apreta botons": "scene_intro_apreta_botons",
}

# Create puzzles based on PUZZLE_ORDER
create_puzzles(mqtt_client, PUZZLE_ORDER)

# Per-client SSE queues
_sse_clients_lock = threading.Lock()
_sse_clients = []  # list of queues, one per connected client

def push_state_update(data):
    if (data.get("puzzle_solved") or data.get("puzzle_exhausted")) and data.get("puzzle_id") == mqtt_client.current_puzzle_id:
        if "total_points" in data:
            mqtt_client.end_active_puzzle(data.get("puzzle_id"), total_points=data["total_points"])
        else:
            mqtt_client.end_active_puzzle(data.get("puzzle_id"))
    with _sse_clients_lock:
        for q in _sse_clients:
            q.put(data)

mqtt_client.set_update_callback(push_state_update)

def is_playable_puzzle_id(puzzle_id):
    return puzzle_id in PUZZLE_ORDER or puzzle_id in SPECIAL_PUZZLE_IDS


def get_sequence_index(puzzle_id):
    if puzzle_id == PUZZLE_TUTORIAL:
        return 0
    if puzzle_id in PUZZLE_ORDER:
        return PUZZLE_ORDER.index(puzzle_id) + 1
    if puzzle_id == PUZZLE_FINAL:
        return len(PUZZLE_ORDER) + 1
    return None


def get_display_level(puzzle_id):
    if puzzle_id == PUZZLE_TUTORIAL:
        return "TUTORIAL"
    if puzzle_id == PUZZLE_FINAL:
        return "FINAL"
    sequence_index = get_sequence_index(puzzle_id)
    return sequence_index if sequence_index is not None else 1


def normalize_subtitle_lang(raw_lang):
    lang = str(raw_lang or "es").strip().lower()
    if lang in ("en", "eng"):
        return "eng"
    return "es"


def resolve_active_subtitle_lang():
    session_lang = mqtt_client.get_active_session_language()
    if session_lang:
        return normalize_subtitle_lang(session_lang)
    return DEFAULT_SUBTITLE_LANG


DEFAULT_SUBTITLE_LANG = normalize_subtitle_lang(SUBTITLE_LANG)

@app.context_processor
def inject_player_defaults():
    return {
        "default_subtitle_lang": resolve_active_subtitle_lang(),
        "game_puzzle_order": PUZZLE_ORDER,
        "game_language": "ca" if mqtt_client.get_active_session_language() in ("ca", "cat") else resolve_active_subtitle_lang(),
    }


def presentation_page_data(scene_id, next_url="", puzzle_id=None, initial_step=0, session_id=None):
    # These pages are visual only: opening one never starts hardware.
    language = request.args.get("lang") or mqtt_client.get_active_session_language() or SUBTITLE_LANG
    language = "eng" if language in ("en", "eng") else "ca" if language in ("ca", "cat") else "es"
    sequence = [PUZZLE_TUTORIAL, *PUZZLE_ORDER, PUZZLE_FINAL]
    routes = {"welcome": url_for('welcome', embed=1), "opening": url_for('play_video_intro'), "closing": url_for('final')}
    for index, pid in enumerate(sequence):
        routes[f"puzzle-{pid}"] = url_for('puzzle_presentation', puzzle_id=pid)
        if index + 1 < len(sequence):
            routes[f"success-{pid}"] = url_for('play_video_puzzles', puzzle_id=sequence[index + 1])
    effective_session_id = session_id if session_id is not None else request.args.get("session_id", type=int)
    session = _telemetry_queries.get_session_stats(effective_session_id) if scene_id == 'closing' and effective_session_id and _telemetry_queries else None
    return {"routes": routes, "sceneId": scene_id, "nextUrl": next_url, "puzzleId": puzzle_id,
            "initialStep": initial_step, "language": language, "order": PUZZLE_ORDER,
            "tutorialId": PUZZLE_TUTORIAL, "finalId": PUZZLE_FINAL, "mode": "live",
            "sessionId": effective_session_id, "competitionId": session.get("competition_id") if session else None}


def render_presentation(scene_id, next_url="", puzzle_id=None, initial_step=0, session_id=None):
    return render_template("presentation.html", presentation_page=presentation_page_data(
        scene_id, next_url, puzzle_id, initial_step, session_id))


# Routes
@app.route('/')
def welcome():
    return render_template('welcome.html', presentation_page=presentation_page_data('welcome', url_for('play_video_intro')))

@app.route('/videoIntro')
def play_video_intro():
    with _active_game_lock:
        error = active_session_error()
        if error:
            return error
    return render_presentation('opening', url_for('play_video_tutorial'))


@app.route('/videoBetweenIntroGame')
def play_video_between_intro_game():
    return redirect(url_for('play_video_tutorial'))


@app.route('/videoTutorial', methods=['GET', 'POST'])
def play_video_tutorial():
    if not is_playable_puzzle_id(PUZZLE_TUTORIAL):
        return redirect(url_for('welcome'))
    return render_presentation('puzzle', url_for('puzzle', puzzle_id=PUZZLE_TUTORIAL), PUZZLE_TUTORIAL)

@app.route('/videoPuzzles/<int:puzzle_id>', methods=['GET','POST'])
def play_video_puzzles(puzzle_id):
    if not is_playable_puzzle_id(puzzle_id):
        return redirect(url_for('welcome'))

    if puzzle_id in PUZZLE_ORDER:
        index = PUZZLE_ORDER.index(puzzle_id)
        previous = PUZZLE_TUTORIAL if index == 0 else PUZZLE_ORDER[index - 1]
    elif puzzle_id == PUZZLE_FINAL and PUZZLE_ORDER:
        previous = PUZZLE_ORDER[-1]
    else:
        return redirect(url_for('puzzle_presentation', puzzle_id=puzzle_id))
    return render_presentation(f'success-{previous}', url_for('puzzle_presentation', puzzle_id=puzzle_id))


@app.route('/presentacio/<int:puzzle_id>')
def puzzle_presentation(puzzle_id):
    if not is_playable_puzzle_id(puzzle_id):
        abort(404)
    return render_presentation('puzzle', url_for('puzzle', puzzle_id=puzzle_id), puzzle_id)

# Legacy entry points resolve to the same new HTML pages.
@app.route('/direct/<int:idx_puzzle_id>')
def play_directa_explicacio_puzzles(idx_puzzle_id):
    return redirect(url_for('puzzle_presentation', puzzle_id=idx_puzzle_id))

@app.route('/explicacioPuzzles/<int:idx_puzzle_id>', methods=['GET', 'POST'])
def play_explicacio_puzzles(idx_puzzle_id):
    if not 1 <= idx_puzzle_id <= len(PUZZLE_ORDER):
        abort(404)
    return redirect(url_for('puzzle_presentation', puzzle_id=PUZZLE_ORDER[idx_puzzle_id - 1]))

@app.route('/puzzleSuperat/<int:puzzle_id>', methods=['GET', 'POST'])
def puzzle_superat(puzzle_id):
    sequence = [PUZZLE_TUTORIAL, *PUZZLE_ORDER, PUZZLE_FINAL]
    if puzzle_id not in sequence:
        abort(404)
    index = sequence.index(puzzle_id)
    return redirect(url_for('play_video_puzzles', puzzle_id=sequence[index + 1]) if index + 1 < len(sequence) else url_for('final'))

@app.route('/player/')
def scene_player():
    scene_id = request.args.get('scene', 'scene_intro_game')
    if scene_id == 'scene_intro_game':
        target = url_for('play_video_intro')
    elif scene_id == 'scene_tutorial':
        target = url_for('play_video_tutorial')
    elif scene_id == 'scene_final':
        target = url_for('final')
    else:
        matching = [pid for pid, alias in PUZZLE_ALIASES.items()
                    if LEGACY_ALIAS_TO_SCENE.get(alias) == scene_id and is_playable_puzzle_id(pid)]
        if not matching:
            abort(404)
        target = url_for('puzzle_presentation', puzzle_id=matching[0])
    return redirect(target + ('?lang=' + presentation_page_data('welcome')['language']))

@app.route('/player/<path:filename>')
def scene_player_assets(filename):
    if filename == 'index.html':
        return scene_player()
    return send_from_directory(BASE_DIR / 'player', filename)

@app.route('/final', methods=['GET', 'POST'])
def final():
    with _active_game_lock:
        _sid = _active_game_session_id
    return render_presentation('closing', session_id=_sid)

@app.route('/final-loop', methods=['GET'])
def final_loop():
    with _active_game_lock:
        _sid = _active_game_session_id
    return render_presentation('closing', initial_step=2,
                               session_id=request.args.get('session_id', type=int, default=_sid))


@app.route('/puzzle/final', methods=['GET', 'POST'])
def puzzle_final():
    print("STARTING PUZZLE FINAL")
    mqtt_client.stop_current_puzzle()
    mqtt_client.set_current_sequence_index(get_sequence_index(PUZZLE_FINAL) or len(PUZZLE_ORDER) + 1)
    return render_template(f'puzzle{PUZZLE_FINAL}.html', current_level='FINAL', puzzle_id=PUZZLE_FINAL, final_puzzle_id=PUZZLE_FINAL)

@app.route('/puzzle/<int:puzzle_id>', methods=['GET', 'POST'])
def puzzle(puzzle_id):
    print("STARTING PUZZLE", puzzle_id)
    
    if not is_playable_puzzle_id(puzzle_id):
        return "Invalid puzzle", 404
    
    mqtt_client.stop_current_puzzle()
    
    puzzle_index = get_sequence_index(puzzle_id)
    mqtt_client.set_current_sequence_index(puzzle_index or 0)

    # Determine next_puzzle_id according to requirements
    next_puzzle_id = None
    if puzzle_id == PUZZLE_TUTORIAL:
        # After tutorial, go to first in PUZZLE_ORDER
        next_puzzle_id = PUZZLE_ORDER[0] if PUZZLE_ORDER else None
    elif puzzle_id in PUZZLE_ORDER:
        idx = PUZZLE_ORDER.index(puzzle_id)
        if idx < len(PUZZLE_ORDER) - 1:
            next_puzzle_id = PUZZLE_ORDER[idx + 1]
        else:
            next_puzzle_id = PUZZLE_FINAL
            
    display_level = get_display_level(puzzle_id)
    puzzle_context = {}
    if puzzle_id == 8:
        # Show the token identities on the first paint, before the event stream opens.
        puzzle_context["token_numbers"] = mqtt_client.puzzles[8].token_numbers[:]
    return render_template(
        f'puzzle{puzzle_id}.html', current_level=display_level,
        next_puzzle_id=next_puzzle_id, puzzle_id=puzzle_id, final_puzzle_id=PUZZLE_FINAL, **puzzle_context
    )

@app.route('/puzzle4_sample_finished', methods=['POST'])
def puzzle4_sample_finished():
    # Simulate MQTT message: P4,4,0 (button 4 = sample finished)
    mqtt_client.puzzles[4].handle_message(['P4', '4', '0'])
    return '', 204

#To start the puzzle from frontend
def active_session_error(require_started=True):
    """Called with _active_game_lock held, before any gameplay side effects."""
    if _telemetry_writer is None or _telemetry_queries is None:
        return jsonify({"error": "No se puede registrar la partida: base de datos no disponible."}), 503
    if _active_game_session_id is None:
        return jsonify({"error": "Prepara una partida en Sesiones antes de iniciar el juego."}), 409
    session = _telemetry_queries.get_session_stats(_active_game_session_id)
    if not session or session.get("ended_at"):
        return jsonify({"error": "La partida ya no está disponible. Prepara otra partida."}), 409
    if require_started and not session.get("started_at"):
        return jsonify({"error": f"Inicia la partida #{_active_game_session_id} desde el control antes de abrir el juego."}), 409
    return None


@app.route('/start_puzzle/<int:puzzle_id>', methods=['POST'])
def start_puzzle_route(puzzle_id):
    if not is_playable_puzzle_id(puzzle_id):
        print("Invalid puzzle_id:", puzzle_id)
        return jsonify({"error": "invalid puzzle"}), 404
    with _active_game_lock:
        error = active_session_error()
        if error:
            return error
        if mqtt_client.current_puzzle_id == puzzle_id:
            return jsonify({"status": "already_started"}), 200
        mqtt_client.start_puzzle(puzzle_id)
    return jsonify({"status": "started", "puzzle_id": puzzle_id}), 200

@app.route('/start_puzzle_final', methods=['POST'])
def start_puzzle_final():
    with _active_game_lock:
        error = active_session_error()
        if error:
            return error
        mqtt_client.start_puzzle(PUZZLE_FINAL)
    return jsonify({"status": "started", "puzzle_id": PUZZLE_FINAL}), 200

@app.route('/restart_puzzle/<int:puzzle_id>', methods=['POST'])
def restart_puzzle_route(puzzle_id):
    if not is_playable_puzzle_id(puzzle_id):
        return jsonify({"error": "invalid puzzle"}), 404
    with _active_game_lock:
        error = active_session_error()
        if error:
            return error
        mqtt_client.start_puzzle(puzzle_id)
    return jsonify({"status": "restarted", "puzzle_id": puzzle_id}), 200

@app.route('/state_stream')
def state_stream():
    client_queue = queue.Queue()
    with _sse_clients_lock:
        _sse_clients.append(client_queue)

    @stream_with_context
    def event_stream():
        try:
            yield ': init\n\n'
            while True:
                try:
                    data = client_queue.get(timeout=15)
                    print("Sending SSE data:", data)
                    yield f"data: {json.dumps(data)}\n\n"
                except queue.Empty:
                    yield ': keep-alive\n\n'
        except GeneratorExit:
            print("Client disconnected from SSE.")
        finally:
            with _sse_clients_lock:
                _sse_clients.remove(client_queue)

    resp = Response(event_stream(), mimetype="text/event-stream")
    resp.headers['Cache-Control'] = 'no-cache'
    resp.headers['Connection'] = 'keep-alive'
    resp.headers['X-Accel-Buffering'] = 'no'
    return resp

@app.route('/current_state')
def current_state():
    return mqtt_client.get_current_state()

@app.route('/timer_expired', methods=['POST'])
def timer_expired():
    print("Timer expired. Resetting current round/puzzle.")
    mqtt_client.timer_expired()
    return '', 204


##### Entorn de desenvolupament per fer Tests#####
@app.route('/test/puzzle12_overrides', methods=['POST'])
def test_puzzle12_overrides():
    data = request.get_json(silent=True)
    counts = data.get('counts') if isinstance(data, dict) else None
    with _active_game_lock:
        error = active_session_error()
        if error:
            return error
        puzzle = mqtt_client.puzzles.get(12)
        if mqtt_client.current_puzzle_id != 12 or puzzle is None:
            return jsonify({'error': 'Inicia la prueba antes de aplicar prioridades.'}), 409
        try:
            applied = puzzle.set_test_overrides(counts)
        except ValueError:
            return jsonify({'error': 'Introduce un número de 0 a 10 o deja el color en Terminales.'}), 400
        if not applied:
            return jsonify({'error': 'Espera a que haya un intento activo.'}), 409
    return '', 204


@app.route('/test', methods=['GET'])
def test_lab():
    return render_template(
        'test.html',
        current_level=0,
        test_puzzle_order=PUZZLE_ORDER,
        test_puzzle_aliases=PUZZLE_ALIASES,
        test_puzzle_tutorial=PUZZLE_TUTORIAL,
        test_puzzle_final=PUZZLE_FINAL
    )

@app.route('/test/send', methods=['POST'])
def test_send_message():
    data = request.get_json(silent=True) or {}
    topic = (data.get('topic') or 'TO_FLASK').strip()
    payloads = data.get('payloads')
    payload = data.get('payload')

    if payloads is None:
        payloads = [payload]

    clean_payloads = [
        str(item).strip()
        for item in payloads
        if item is not None and str(item).strip()
    ]

    if not clean_payloads:
        return jsonify({"error": "empty_payload"}), 400

    for item in clean_payloads:
        mqtt_client.send_message(topic, item)

    return jsonify({
        "status": "sent",
        "topic": topic,
        "count": len(clean_payloads),
        "payloads": clean_payloads
    }), 200


@app.route('/test/puzzle3_solution', methods=['GET'])
def test_puzzle3_solution():
    state = mqtt_client.get_current_state() or {}
    question = state.get("question") or {}
    question_id = question.get("id")

    if state.get("puzzle_id") != 3 or question_id is None:
        return jsonify({"error": "puzzle3_not_active"}), 404

    puzzle3 = mqtt_client.puzzles.get(3)
    if puzzle3 is None:
        return jsonify({"error": "puzzle3_not_found"}), 404

    with puzzle3.lock:
        idx = puzzle3.current_question_idx
        chosen = puzzle3.chosen_questions
        if idx >= len(chosen):
            return jsonify({"error": "question_not_found"}), 404
        current = chosen[idx]

    correct_index = current.get("correct")
    answers = current.get("answers", [])
    correct_text = None
    if isinstance(correct_index, int) and 1 <= correct_index <= len(answers):
        correct_text = answers[correct_index - 1]

    return jsonify({
        "question_id": question_id,
        "correct_answer": correct_index,
        "correct_text": correct_text
    }), 200


@app.route('/test/puzzle6/solve', methods=['POST'])
def test_puzzle6_solve():
    data = request.get_json(silent=True) or {}
    solve_value = data.get("solvePuzzle", True)
    solve_puzzle = str(solve_value).strip().lower() in ("1", "true", "yes", "on")

    puzzle6 = mqtt_client.puzzles.get(6)
    if puzzle6 is None:
        return jsonify({"error": "puzzle6_not_found"}), 404

    with puzzle6.lock:
        puzzle6.solvePuzzle = solve_puzzle

    return jsonify({"status": "ok", "puzzle_id": 6, "solvePuzzle": solve_puzzle}), 200


def _parse_test_bool(value):
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return value != 0
    text = str(value).strip().lower()
    if text in ("1", "true", "yes", "on"):
        return True
    if text in ("0", "false", "no", "off", ""):
        return False
    raise ValueError(f"invalid_bool:{value}")


@app.route('/test/puzzle4/round_options', methods=['GET', 'POST'])
def test_puzzle4_round_options():
    puzzle = mqtt_client.puzzles.get(4)
    if puzzle is None:
        return jsonify({"error": "puzzle4_not_found"}), 404

    if request.method == 'GET':
        return jsonify(puzzle.get_round_options())

    data = request.get_json(silent=True)
    if not isinstance(data, dict) or not isinstance(data.get("second_round_enabled"), bool):
        return jsonify({"error": "invalid_second_round_enabled"}), 400

    # Deliberately do not push P4 into SSE while another puzzle is active.
    return jsonify(puzzle.set_second_round_enabled(data["second_round_enabled"]))


@app.route('/test/puzzle_flags', methods=['POST'])
def test_set_puzzle_flags():
    data = request.get_json(silent=True) or {}

    puzzle_id = data.get("puzzle_id")
    if puzzle_id is None:
        puzzle_id = mqtt_client.current_puzzle_id

    try:
        puzzle_id = int(puzzle_id)
    except (TypeError, ValueError):
        return jsonify({"error": "invalid_puzzle"}), 400

    puzzle = mqtt_client.puzzles.get(puzzle_id)
    if puzzle is None:
        return jsonify({"error": "puzzle_not_found"}), 404

    has_saltar = "saltarPuzzle" in data
    has_always = "alwaysCorrect" in data
    if not has_saltar and not has_always:
        return jsonify({"error": "no_flags_provided"}), 400

    try:
        saltar_value = _parse_test_bool(data.get("saltarPuzzle")) if has_saltar else None
        always_value = _parse_test_bool(data.get("alwaysCorrect")) if has_always else None
    except ValueError:
        return jsonify({"error": "invalid_flag_value"}), 400

    flags = puzzle.set_control_flags(
        saltar_puzzle=saltar_value,
        always_correct=always_value,
    )

    return jsonify({
        "status": "ok",
        "puzzle_id": puzzle_id,
        "saltarPuzzle": bool(flags.get("saltarPuzzle", False)),
        "alwaysCorrect": bool(flags.get("alwaysCorrect", False)),
    }), 200


@app.route('/test/system_status', methods=['GET'])
def test_system_status():
    """Operational health for the GM panel.

    Flask is already serving this endpoint when the panel can call it, so this
    route deliberately reports/refreshes services instead of trying to spawn a
    second Flask process from inside the running Flask app.
    """
    state = mqtt_client.get_current_state() or {}
    return jsonify({
        "flask": "ok",
        "mqtt_connected": bool(getattr(mqtt_client, "connected", False)),
        "mqtt_last_connect_rc": getattr(mqtt_client, "last_connect_rc", None),
        "current_puzzle_id": mqtt_client.current_puzzle_id,
        "current_puzzle_index": mqtt_client.current_puzzle_index,
        "current_state_available": bool(state),
        "known_puzzles": sorted(mqtt_client.puzzles.keys()),
        "note": "No se arranca Flask desde Flask; este endpoint comprueba el proceso activo y el estado MQTT."
    }), 200


@app.route('/test/initialize_system', methods=['POST'])
def test_initialize_system():
    # Safe initialization from an already running Flask server: publish a light
    # status message and return health. Starting another Flask process here would
    # be fragile and can duplicate ports/workers.
    try:
        mqtt_client.send_message("FROM_FLASK", "GM_SYSTEM_CHECK")
    except Exception as exc:
        return jsonify({"status": "warning", "error": str(exc)}), 200

    return jsonify({
        "status": "ok",
        "message": "Sistema comprobado desde el servidor Flask activo.",
        "mqtt_connected": bool(getattr(mqtt_client, "connected", False))
    }), 200


@app.route('/test/force_end', methods=['POST'])
def test_force_end():
    data = request.get_json(silent=True) or {}
    puzzle_id = data.get("puzzle_id") or mqtt_client.current_puzzle_id
    try:
        puzzle_id = int(puzzle_id)
    except (TypeError, ValueError):
        return jsonify({"error": "invalid_puzzle"}), 400

    if mqtt_client.current_puzzle_id != puzzle_id:
        return jsonify({"error": "puzzle_not_active"}), 409

    puzzle = mqtt_client.puzzles.get(puzzle_id)
    if puzzle is None:
        return jsonify({"error": "puzzle_not_found"}), 404

    end_payload = "P5_End" if puzzle_id == 5 else f"P{puzzle_id}End"
    try:
        if puzzle_id in (2, 6, 12):
            puzzle.complete_by_gm()
        else:
            with puzzle.lock:
                puzzle.solved = True
            mqtt_client.send_message("FROM_FLASK", end_payload)
            puzzle._push({"puzzle_solved": True, "forced_by_gm": True})
    except Exception as exc:
        return jsonify({"error": "force_end_failed", "detail": str(exc)}), 500

    return jsonify({"status": "sent", "puzzle_id": puzzle_id, "end_payload": end_payload}), 200


def session_form_fields(data, existing=None):
    """Validate operator metadata without changing puzzle mechanics."""
    from datetime import date, time
    existing = existing or {}
    merged = {**existing, **data}
    kind = merged.get('session_type', 'real')
    if kind not in ('real', 'test'):
        raise ValueError('El tipo de sesión no es válido.')
    if (existing.get('started_at') or existing.get('puzzle_count')) and kind != existing.get('session_type', 'real'):
        raise ValueError('No se puede cambiar el tipo de una sesión que ya ha empezado.')
    name = str(merged.get('name') or '').strip()
    company = str(merged.get('company') or '').strip()
    day = str(merged.get('expected_day') or '').strip()
    hour = str(merged.get('expected_time') or '').strip()
    if not name or not company or not day:
        raise ValueError('Completa el nombre, la empresa y la fecha.')
    try:
        date.fromisoformat(day)
        if hour:
            time.fromisoformat(hour)
        raw_players = merged.get('players_num')
        players = int(raw_players)
        if str(players) != str(raw_players).strip():
            raise ValueError()
    except (ValueError, TypeError):
        raise ValueError('Revisa la fecha, la hora y el número entero de jugadores.')
    if not (1 <= players <= 20 if kind == 'test' else 10 <= players <= 20):
        raise ValueError('Indica entre 10 y 20 jugadores para una partida real, o entre 1 y 20 para una prueba.')
    language = merged.get('language', 'es')
    if language not in ('ca', 'es', 'eng'):
        raise ValueError('Elige un idioma válido.')
    return dict(name=name, company=company, expected_day=day, expected_time=hour or None,
                players_num=players, language=language, session_type=kind,
                place=str(merged.get('place') or '').strip() or None,
                notes=str(merged.get('notes') or '').strip() or None,
                game_master=str(merged.get('game_master') or '').strip() or None,
                observations=str(merged.get('observations') or '').strip() or None)


@app.route('/test/sessions', methods=['GET'])
def test_sessions_agenda():
    if _telemetry_queries is None:
        return jsonify({'error': 'telemetry_unavailable'}), 503
    with _active_game_lock:
        active_id = _active_game_session_id
    return jsonify({'sessions': _telemetry_queries.get_session_agenda(), 'active_session_id': active_id})


@app.route('/test/session/<int:session_id>', methods=['GET'])
def test_session_detail(session_id):
    if _telemetry_queries is None:
        return jsonify({'error': 'telemetry_unavailable'}), 503
    session = _telemetry_queries.get_session_stats(session_id)
    if not session:
        return jsonify({'error': 'Sesión no encontrada.'}), 404
    return jsonify({'session': session, 'puzzles': _telemetry_queries.get_session_puzzles(session_id)})


@app.route('/test/session/<int:session_id>', methods=['PATCH'])
def test_session_update(session_id):
    if _telemetry_writer is None:
        return jsonify({'error': 'telemetry_unavailable'}), 503
    existing = _telemetry_queries.get_session_stats(session_id) if _telemetry_queries else None
    if not existing:
        return jsonify({'error': 'Sesión no encontrada.'}), 404
    try:
        fields = session_form_fields(request.get_json(silent=True) or {}, existing)
        _telemetry_writer.update_session_fields(session_id=session_id, **fields)
    except ValueError as exc:
        return jsonify({'error': str(exc)}), 400
    except Exception:
        return jsonify({'error': 'No se ha podido actualizar la sesión.'}), 500
    return jsonify({'session_id': session_id}), 200


@app.route('/test/session/<int:session_id>', methods=['DELETE'])
def test_session_delete(session_id):
    global _active_game_session_id
    if _telemetry_writer is None:
        return jsonify({'error': 'telemetry_unavailable'}), 503
    session = _telemetry_queries.get_session_stats(session_id) if _telemetry_queries else None
    if session and session.get('competition_id'):
        return jsonify({'error': 'No se puede eliminar una partida vinculada a una competición.'}), 409
    with _active_game_lock:
        if _active_game_session_id == session_id:
            return jsonify({'error': 'No se puede eliminar la sesión activa.'}), 409
    try:
        _telemetry_writer.delete_session(session_id)
    except Exception as exc:
        return jsonify({'error': 'delete_failed', 'detail': str(exc)}), 500

    with _active_game_lock:
        if _active_game_session_id == session_id:
            _active_game_session_id = None
            mqtt_client.set_active_session_id(None)

    return jsonify({'session_id': session_id, 'deleted': True}), 200


@app.route('/test/session/<int:session_id>/team-name', methods=['PUT'])
def test_session_team_name(session_id):
    data = request.get_json(silent=True)
    name = data.get('team_name') if isinstance(data, dict) else None
    name = name.strip() if isinstance(name, str) else ''
    if not 1 <= len(name) <= 160:
        return jsonify({'error': 'Escribe un nombre de equipo de entre 1 y 160 caracteres.'}), 400
    with _active_game_lock:
        if _active_game_session_id != session_id:
            return jsonify({'error': 'La partida activa ha cambiado. Actualiza el control.'}), 409
        try:
            error = active_session_error()
            if error:
                return error
            _telemetry_writer.update_team_name(session_id, name)
        except Exception:
            return jsonify({'error': 'No se ha podido guardar el nombre del equipo.'}), 500
    return jsonify({'session_id': session_id, 'team_name': name})


@app.route('/test/session/<int:session_id>/close', methods=['POST'])
def test_session_close(session_id):
    """Close the selected run, without activating it or changing another run."""
    global _active_game_session_id
    if _telemetry_writer is None or _telemetry_queries is None:
        return jsonify({'error': 'telemetry_unavailable'}), 503
    with _active_game_lock:
        try:
            session = _telemetry_queries.get_session_stats(session_id)
            if not session:
                return jsonify({'error': 'Sesión no encontrada.'}), 404
            if (not session.get('started_at') and not session.get('puzzle_count') and not session.get('ended_at')
                    and _active_game_session_id != session_id):
                return jsonify({'error': 'Esta sesión todavía no ha empezado.'}), 409
            # Do not move the recorded end time on retries/double clicks.
            if not session.get('ended_at'):
                _telemetry_writer.end_session(session_id)
        except Exception:
            return jsonify({'error': 'No se ha podido cerrar la sesión.'}), 500
        if _active_game_session_id == session_id:
            # Stop only this active run's timers. Never solve unfinished puzzles
            # or stop a different session when archiving an old run.
            mqtt_client.stop_current_puzzle()
            mqtt_client.set_active_session_id(None)
            _active_game_session_id = None
    return jsonify({'status': 'closed', 'session_id': session_id}), 200


@app.route('/test/session/confirm', methods=['POST'])
def test_session_confirm():
    global _active_game_session_id
    if _telemetry_queries is None:
        return jsonify({'error': 'telemetry_unavailable'}), 503

    data = request.get_json(silent=True) or {}
    raw_session_id = data.get('session_id')
    try:
        session_id = int(raw_session_id)
    except (TypeError, ValueError):
        return jsonify({'error': 'invalid_session_id'}), 400

    with _active_game_lock:
        try:
            session = _telemetry_queries.get_session_stats(session_id)
        except Exception as exc:
            return jsonify({'error': 'query_failed', 'detail': str(exc)}), 500
        if not session:
            return jsonify({'error': 'session_not_found'}), 404
        ended = session.get('ended_at')
        recorded = bool(session.get('started_at') or session.get('puzzle_count'))
        resume = data.get('resume') is True
        if (ended or recorded) and not resume:
            if ended:
                return jsonify({'error': f'La partida #{session_id} está finalizada. Confirma que quieres reabrirla para continuar sumando resultados.',
                                'resume_required': True}), 409
            return jsonify({'error': f'La partida #{session_id} ya tiene juego registrado. Confirma que quieres retomarla, no crear otra.',
                            'resume_required': True}), 409
        if _active_game_session_id not in (None, session_id):
            active = _telemetry_queries.get_session_stats(_active_game_session_id)
            if active and (active.get('started_at') or active.get('puzzle_count')) and not active.get('ended_at'):
                return jsonify({'error': f'La partida #{_active_game_session_id} está en curso. Finalízala y archívala antes de preparar otra.'}), 409
        # Reopen a finalized session so it can keep accumulating results.
        if ended and resume:
            if _telemetry_writer is None:
                return jsonify({'error': 'telemetry_unavailable'}), 503
            try:
                _telemetry_writer.reopen_session(session_id)
            except Exception:
                return jsonify({'error': 'No se ha podido reabrir la sesión.'}), 500
            session = _telemetry_queries.get_session_stats(session_id)
        if _active_game_session_id is not None and _active_game_session_id != session_id:
            mqtt_client.stop_current_puzzle()
        _active_game_session_id = session_id
        mqtt_client.set_active_session_id(session_id)

    return jsonify({'status': 'confirmed', 'session': session}), 200


@app.route('/test/session/active', methods=['GET'])
def test_session_active():
    """Return the currently confirmed session, or {"active": false} if none."""
    global _active_game_session_id
    with _active_game_lock:
        _sid = _active_game_session_id
        if _sid is None:
            return jsonify({'active': False}), 200
        if _telemetry_queries is None:
            return jsonify({'error': 'telemetry_unavailable'}), 503
        try:
            session = _telemetry_queries.get_session_stats(_sid)
        except Exception as exc:
            return jsonify({'error': 'query_failed', 'detail': str(exc)}), 500
        if not session or session.get('ended_at'):
            mqtt_client.stop_current_puzzle()
            _active_game_session_id = None
            mqtt_client.set_active_session_id(None)
            return jsonify({'active': False}), 200
        return jsonify({'active': True, 'session': session}), 200


@app.route('/test/session/start', methods=['POST'])
def test_session_start():
    """Start only the explicitly addressed, confirmed session; never create a row."""
    data = request.get_json(silent=True) or {}
    with _active_game_lock:
        error = active_session_error(require_started=False)
        if error:
            return error
        _sid = _active_game_session_id
        if type(data.get('session_id')) is not int or data['session_id'] != _sid:
            return jsonify({'error': 'La partida activa ha cambiado. Actualiza el control antes de iniciarla.'}), 409
        try:
            _telemetry_writer.start_session(_sid)
        except Exception as exc:
            return jsonify({'error': 'start_failed', 'detail': str(exc)}), 500
    return jsonify({'status': 'started', 'session_id': _sid}), 200


@app.route('/test/session/save', methods=['POST'])
def test_session_save():
    if _telemetry_writer is None:
        return jsonify({'error': 'telemetry_unavailable'}), 503
    try:
        data = request.get_json(silent=True) or {}
        fields = session_form_fields(data)
        session_id = _telemetry_writer.record_session_start(started_at=None, ended_at=None,
                                                             competition_team_count=data.get('competition_team_count'), **fields)
    except ValueError as exc:
        return jsonify({'error': str(exc)}), 400
    except Exception:
        return jsonify({'error': 'No se ha podido guardar la sesión.'}), 500
    return jsonify({'session_id': session_id}), 201


@app.route('/test/competition/<int:competition_id>', methods=['GET'])
def test_competition(competition_id):
    if _telemetry_queries is None:
        return jsonify({'error': 'telemetry_unavailable'}), 503
    competition = _telemetry_queries.get_competition(competition_id)
    if not competition:
        return jsonify({'error': 'Competición no encontrada.'}), 404
    return jsonify(competition)


@app.route('/test/competition/<int:competition_id>/next', methods=['POST'])
def test_competition_next(competition_id):
    if _telemetry_writer is None or _telemetry_queries is None:
        return jsonify({'error': 'telemetry_unavailable'}), 503
    with _active_game_lock:
        if _active_game_session_id is not None:
            return jsonify({'error': 'Archiva la partida activa antes de crear otro equipo.'}), 409
        try:
            session_id = _telemetry_writer.create_next_competition_session(competition_id)
        except ValueError as exc:
            return jsonify({'error': str(exc)}), 409
        except Exception as exc:
            app.logger.exception("Failed to create next competition session")
            return jsonify({'error': 'No se ha podido crear el siguiente equipo.', 'detail': str(exc)}), 500
    return jsonify({'session_id': session_id}), 200


@app.route('/test/sessions/pending', methods=['GET'])
def test_sessions_pending():
    if _telemetry_queries is None:
        return jsonify([]), 200
    try:
        sessions = _telemetry_queries.get_pending_sessions()
    except Exception as exc:
        return jsonify({'error': 'query_failed', 'detail': str(exc)}), 500
    return jsonify(sessions), 200


def _auto_close_active_session():
    """Finalize the confirmed run when the server shuts down gracefully.

    An abrupt crash or power loss never reaches this handler, so the run stays
    recorded as "in progress" and can be resumed from the Sessions panel later.
    """
    global _active_game_session_id
    with _active_game_lock:
        _sid = _active_game_session_id
    if _sid is None:
        return
    try:
        test_session_close(_sid)
    except Exception as exc:
        print(f"[telemetry] auto-close on shutdown failed: {exc}")


def _shutdown():
    _auto_close_active_session()
    if _telemetry_writer is not None:
        try:
            _telemetry_writer.shutdown()
        except Exception as exc:
            print(f"[telemetry] writer shutdown failed: {exc}")


def _signal_shutdown(signum, frame):
    _shutdown()
    raise SystemExit(0)


atexit.register(_shutdown)
try:
    signal.signal(signal.SIGTERM, _signal_shutdown)
    signal.signal(signal.SIGINT, _signal_shutdown)
except ValueError:
    # Not running in the main thread (e.g. the Flask debug reloader parent).
    pass


if __name__ == '__main__':
    app.run(debug=True)
