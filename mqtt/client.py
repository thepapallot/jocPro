import paho.mqtt.client as mqtt
import json
import threading
from typing import Optional

class MQTTClient:
    def __init__(self, app, puzzle_order):
        self.app = app
        self.puzzle_order = puzzle_order
        self.tutorial_puzzle_id = None
        self.final_puzzle_id = None
        self.puzzles = {}
        self.current_puzzle_id = None
        self.current_puzzle_index = 0
        self.update_callback = None
        self.lock = threading.Lock()
        self.connected = False
        self.last_connect_rc = None
        self.telemetry_writer = None
        self.telemetry_queries = None
        self.active_session_id = None
        self.active_puzzle_row_id = None
        self.active_puzzle_num = None
        
        # MQTT setup
        self.client = mqtt.Client()
        self.client.on_connect = self._on_connect
        self.client.on_disconnect = self._on_disconnect
        self.client.on_message = self._on_message
        self.client.connect("localhost", 1883, 60)
        self.client.loop_start()
        
    def _on_connect(self, client, userdata, flags, rc):
        print(f"Connected to MQTT broker: {rc}")
        self.connected = (rc == 0)
        self.last_connect_rc = rc
        client.subscribe("TO_FLASK")

    def _on_disconnect(self, client, userdata, rc):
        self.connected = False
        self.last_connect_rc = rc
        
    def _on_message(self, client, userdata, msg):
        try:
            topic = msg.topic
            payload = msg.payload.decode('utf-8')
            parts = payload.split(',')
            
            # Route to appropriate puzzle
            if parts[0].startswith('P') and len(parts[0]) > 1:
                puzzle_id = int(parts[0][1:])
                if puzzle_id in self.puzzles:
                    self.puzzles[puzzle_id].handle_message(parts)
        except Exception as e:
            print(f"Error in _on_message: {e}")
    
    def register_puzzle(self, puzzle):
        with self.lock:
            self.puzzles[puzzle.id] = puzzle

    def set_special_puzzle_ids(self, tutorial_puzzle_id: Optional[int] = None, final_puzzle_id: Optional[int] = None):
        with self.lock:
            self.tutorial_puzzle_id = tutorial_puzzle_id
            self.final_puzzle_id = final_puzzle_id

    def set_telemetry_writer(self, telemetry_writer):
        with self.lock:
            self.telemetry_writer = telemetry_writer

    def set_telemetry_queries(self, telemetry_queries):
        with self.lock:
            self.telemetry_queries = telemetry_queries

    def set_active_session_id(self, session_id: Optional[int]):
        with self.lock:
            if self.active_session_id != session_id and 4 in self.puzzles:
                self.puzzles[4].set_second_round_enabled(False)
            self.active_session_id = session_id
            if session_id is None:
                self.active_puzzle_row_id = None
                self.active_puzzle_num = None

    def get_active_session_language(self) -> Optional[str]:
        # Read without acquiring the lock: this method is called from puzzle.reset()
        # which is itself called from inside start_puzzle() while holding self.lock,
        # so taking the lock here would deadlock. CPython's GIL makes plain attribute
        # reads on simple types atomic, so this is safe.
        session_id = self.active_session_id
        telemetry_queries = self.telemetry_queries

        if session_id is None or telemetry_queries is None:
            return None

        try:
            session = telemetry_queries.get_session_stats(session_id)
        except Exception:
            return None

        if not session:
            return None

        language = session.get("language")
        if language is None:
            return None
        return str(language).strip().lower()

    def _resolve_puzzle_order(self, puzzle_id: int) -> int:
        if puzzle_id in self.puzzle_order:
            return self.puzzle_order.index(puzzle_id) + 1
        if self.tutorial_puzzle_id is not None and puzzle_id == self.tutorial_puzzle_id:
            return 0
        if self.final_puzzle_id is not None and puzzle_id == self.final_puzzle_id:
            return len(self.puzzle_order) + 1
        return -1

    def _record_puzzle_start_locked(self, puzzle_id: int, round_num: int = 1):
        self.active_puzzle_row_id = None
        self.active_puzzle_num = None
        if self.telemetry_writer is None or self.active_session_id is None:
            return

        puzzle_order = self._resolve_puzzle_order(puzzle_id)
        if puzzle_order < 0:
            return

        try:
            puzzle_row_id = self.telemetry_writer.record_puzzle_start(
                session_id=self.active_session_id,
                puzzle_num=puzzle_id,
                round_num=round_num,
                order=puzzle_order,
            )
            self.active_puzzle_row_id = puzzle_row_id
            self.active_puzzle_num = puzzle_id
        except Exception as e:
            print(f"[telemetry] record_puzzle_start failed: {e}")
            raise

    def start_next_round(self, puzzle_id: int, round_num: int):
        telemetry_writer = None
        active_session_id = None
        active_row_id = None
        puzzle_order = -1

        with self.lock:
            if round_num <= 1:
                return
            if self.telemetry_writer is None or self.active_session_id is None:
                return
            if self.active_puzzle_num is not None and self.active_puzzle_num != puzzle_id:
                return

            telemetry_writer = self.telemetry_writer
            active_session_id = self.active_session_id
            active_row_id = self.active_puzzle_row_id
            puzzle_order = self._resolve_puzzle_order(puzzle_id)

        if puzzle_order < 0:
            return

        if active_row_id is not None:
            try:
                telemetry_writer.end_puzzle(active_row_id)
            except Exception as e:
                print(f"[telemetry] end_puzzle failed: {e}")

        try:
            puzzle_row_id = telemetry_writer.record_puzzle_start(
                session_id=active_session_id,
                puzzle_num=puzzle_id,
                round_num=round_num,
                order=puzzle_order,
            )
        except Exception as e:
            print(f"[telemetry] record_puzzle_start failed: {e}")
            return

        with self.lock:
            if self.active_session_id != active_session_id:
                return
            self.active_puzzle_row_id = puzzle_row_id
            self.active_puzzle_num = puzzle_id

    def end_active_puzzle(self, puzzle_num: Optional[int] = None,
                          total_points: Optional[int] = None):
        with self.lock:
            if self.active_puzzle_row_id is None or self.telemetry_writer is None:
                return
            if puzzle_num is not None and self.active_puzzle_num is not None and puzzle_num != self.active_puzzle_num:
                return

            puzzle_row_id = self.active_puzzle_row_id
            self.active_puzzle_row_id = None
            self.active_puzzle_num = None

        try:
            if total_points is None:
                self.telemetry_writer.end_puzzle(puzzle_row_id)
            else:
                self.telemetry_writer.end_puzzle(puzzle_row_id, total_points=total_points)
        except Exception as e:
            print(f"[telemetry] end_puzzle failed: {e}")
            
    def start_puzzle(self, puzzle_id):
        with self.lock:
            if puzzle_id not in self.puzzles:
                return
            if self.telemetry_writer is None or self.telemetry_queries is None or self.active_session_id is None:
                raise ValueError("No hay una partida activa para registrar este puzzle.")
            session = self.telemetry_queries.get_session_stats(self.active_session_id)
            if not session or not session.get("started_at") or session.get("ended_at"):
                raise ValueError("La partida debe estar iniciada y sin finalizar antes de abrir un puzzle.")
            if self._resolve_puzzle_order(puzzle_id) < 0:
                raise ValueError("Este puzzle no pertenece al recorrido de la partida.")
            self.stop_current_puzzle()
            # Do not start timers or hardware unless the run has been persisted.
            self._record_puzzle_start_locked(puzzle_id)
            if puzzle_id != 4 and 4 in self.puzzles:
                self.puzzles[4].set_second_round_enabled(False)
            self.current_puzzle_id = puzzle_id
            self.puzzles[puzzle_id].reset()
            self.send_message("FROM_FLASK", f"P{puzzle_id}Start")
            
    def stop_current_puzzle(self):
        if self.current_puzzle_id and self.current_puzzle_id in self.puzzles:
            self.puzzles[self.current_puzzle_id].stop()
        self.current_puzzle_id = None
            
    def push_update(self, data):
        if self.update_callback:
            self.update_callback(data)
        topic = f"puzzles/{data.get('puzzle_id', 'unknown')}"
        self.client.publish(topic, json.dumps(data))
        
    def set_update_callback(self, callback):
        self.update_callback = callback
        
    def set_current_sequence_index(self, index):
        self.current_puzzle_index = index
        
    def send_message(self, topic, message):
        self.client.publish(topic, message)
        
    def get_current_state(self):
        if self.current_puzzle_id and self.current_puzzle_id in self.puzzles:
            puzzle = self.puzzles[self.current_puzzle_id]
            state = dict(puzzle.get_state())
            state.setdefault("puzzle_solved", puzzle.solved)
            return state
        return {}
        
    def timer_expired(self):
        if self.current_puzzle_id and self.current_puzzle_id in self.puzzles:
            self.puzzles[self.current_puzzle_id].timer_expired()
        #if self.current_puzzle_id == -1:
        #    self.puzzles[-1].timer_expired()
