from .base import BasePuzzle
from scoring import calculate_points
import threading
import random
import time

class Puzzle12(BasePuzzle):
    HELP_START_RESTART = 5
    EXCESS_GRACE = 1.0
    EXCESS_COST = 3

    def __init__(self, mqtt_client):
        super().__init__(puzzle_id=12, mqtt_client=mqtt_client)
        
        self.lock = threading.Lock()
        self.solved = False
        self.exhausted = False
        self.processing_wrong_result = False
        self.current_giff = 0
        self.active_streaks = [3]
        self.current_active_index = 0
        self.current_streak = self.active_streaks[self.current_active_index]
        self.streaks = len(self.active_streaks)
        self.counters = [
            { "id": 1, "duration": 30, "num_giff": 5 },
            { "id": 2, "duration": 45, "num_giff": 5 },
            { "id": 3, "duration": 45, "num_giff": 5 }
        ]
        # box_states[box_id] = list of 6 ints (0/1), box_id 0-9
        self.box_states = {}
        self.test_overrides = [None] * 6
        self.current_target = None
        self.timeout_count = 0
        self.total_points = 0
        self._retry_timer = None
        self._clock_timer = None
        self._clock_token = None
        self._excess_timer = None
        self._excess_token = None
        self._starts_at = None
        self._deadline = None
        self._generation = 0
        self._stopped = False

        #negre,verd,vermell,groc,blau,blanc
        # Each combination requires all ten terminals to hold one shared color.
        self.botons = (((10,2,5,2,2,2),(2,10,4,2,3,1),(3,3,10,3,1,3),(1,1,3,10,4,2),(4,1,1,5,10,3)),
                ((2,2,1,2,2,10),(10,1,2,1,2,2),(1,10,1,3,3,1),(2,1,10,2,1,1),(1,2,1,10,1,3)),
                ((4,4,4,4,10,4),(4,3,5,2,6,10),(10,4,6,4,8,2),(6,10,2,8,4,3),(4,5,10,3,4,4)))
                        #((0,4,4,4,4,2),(0,3,6,5,2,2),(0,5,3,2,3,5),(0,3,5,6,2,2),(0,2,2,4,8,2)))

    def _display_round(self):
        return self.current_active_index + 1

    def _set_active_round(self, index):
        self.current_active_index = index
        self.current_streak = self.active_streaks[index]

    def _prepare_target(self):
        self.current_giff = self.get_giff()
        self.current_target = list(self.botons[self.current_streak - 1][self.current_giff - 1])

    def _score_state(self):
        return {
            "timeout_count": self.timeout_count,
            "available_points": calculate_points("puzzle12", self.timeout_count),
            "total_points": self.total_points,
        }

    def _round_state(self):
        return {
            "puzzle_id": self.id,
            "round": self._display_round(),
            "total_rounds": self.streaks,
            "level_id": self.current_streak,
            "num_giff": self.current_giff,
            "target": self.current_target.copy() if self.current_target is not None else None,
            "duration": self.counters[self.current_streak - 1]["duration"],
            **self._live_state(),
            **self._score_state(),
        }

    def _totals(self):
        return [override if override is not None else
            sum(buttons[color] for buttons in self.box_states.values())
            for color, override in enumerate(self.test_overrides)]

    def _live_state(self):
        return {"totals": self._totals(), "starts_at": self._starts_at,
                "deadline": self._deadline,
            "test_overrides": self.test_overrides.copy(),
                "round_timed_out": self.processing_wrong_result}

    def _clear_excess(self):
        if self._excess_timer is not None:
            self._excess_timer.cancel()
        self._excess_timer = self._excess_token = None

    def _clear_clock(self):
        if self._clock_timer is not None:
            self._clock_timer.cancel()
        self._clock_timer = self._clock_token = None
        self._starts_at = self._deadline = None
        self._clear_excess()

    def _schedule_clock(self, timestamp):
        if self._clock_timer is not None:
            self._clock_timer.cancel()
        self._clock_token = object()
        self._clock_timer = threading.Timer(max(0, timestamp - time.time()), self._clock_tick,
                                            args=(self._clock_token,))
        self._clock_timer.daemon = True
        self._clock_timer.start()

    def _begin_round(self, preparation=0):
        self.test_overrides = [None] * 6
        self._starts_at = time.time() + preparation
        self._deadline = self._starts_at + self.counters[self.current_streak - 1]["duration"]
        self._schedule_clock(self._starts_at if preparation else self._deadline)
        self._push({**self._round_state(), "startRound": True})

    def _clock_tick(self, token):
        with self.lock:
            if token is not self._clock_token:
                return
            self._clock_timer = None
            now = time.time()
            if now >= self._deadline:
                self._timeout_locked()
            elif now < self._starts_at:
                self._schedule_clock(self._starts_at)
            else:
                self._schedule_clock(self._deadline)
                self._push(self._live_state())
                self._evaluate_buttons(self._totals())

    def _charge_excess(self, token):
        with self.lock:
            if token is not self._excess_token or self._excess_timer is None:
                return
            self._excess_timer = None
            now = time.time()
            if now < self._deadline:
                self._deadline -= self.EXCESS_COST
                if now >= self._deadline:
                    self._timeout_locked(time_penalty=self.EXCESS_COST)
                    return
                self._push({**self._live_state(), "time_penalty": self.EXCESS_COST})
            if now >= self._deadline:
                self._timeout_locked()
            else:
                self._schedule_clock(self._deadline)

    def reset(self):
        print("Starting Puzzle 12")
        self.stop()
        super().reset()
        with self.lock:
            self._stopped = False
            self.exhausted = False
            self.processing_wrong_result = False
            self.timeout_count = 0
            self.total_points = 0
            self.box_states = {}
            self._set_active_round(0)
            self._prepare_target()
            self._begin_round()

    def complete_by_gm(self):
        """Use the normal scoring rule without requiring held terminal buttons."""
        with self.lock:
            if self._stopped or self.solved or self.exhausted:
                return
            self._complete_locked(forced_by_gm=True)

    def _complete_locked(self, forced_by_gm=False):
        """Finish once under self.lock, invalidating pending retry work."""
        self._generation += 1
        if self._retry_timer is not None:
            self._retry_timer.cancel()
        self._retry_timer = None
        self._clear_clock()
        self.processing_wrong_result = False
        self.mqtt_client.send_message("FROM_FLASK", f"P{self.id}End")
        self.solved = True
        self.total_points = calculate_points("puzzle12", self.timeout_count)
        payload = {"puzzle_solved": True, **self._score_state()}
        if forced_by_gm:
            payload["forced_by_gm"] = True
        self._push(payload)

    def handle_message(self, parts):
        # parts = ['P12', '<box_id>', '<buttons_string>']
        if len(parts) < 3:
            return
        try:
            box_id = int(parts[1])
            btn_str = parts[2].strip()
            buttons = [int(c) for c in btn_str]  # e.g. '110010' -> [1,1,0,0,1,0]
        except (ValueError, IndexError):
            return

        if not 0 <= box_id < 10 or len(buttons) != 6 or any(v not in (0, 1) for v in buttons):
            return

        with self.lock:
            if self._stopped or self.solved or self.exhausted or self.processing_wrong_result or self.current_target is None:
                return

            if self._deadline is not None and time.time() >= self._deadline:
                self._timeout_locked()
                return
            previous = self._totals()
            self.box_states[box_id] = buttons
            totals = self._totals()
            if self._starts_at is not None and time.time() < self._starts_at:
                return
            if totals != previous:
                self._push(self._live_state())
            self._evaluate_buttons(totals)

    def set_test_overrides(self, counts):
        if (not isinstance(counts, list) or len(counts) != 6 or
                any(count is not None and (type(count) is not int or not 0 <= count <= 10)
                    for count in counts)):
            raise ValueError("invalid_button_counts")

        with self.lock:
            if (self._stopped or self.solved or self.exhausted or self.processing_wrong_result
                    or self._deadline is None):
                return False
            now = time.time()
            if now >= self._deadline:
                self._timeout_locked()
                return False
            self.test_overrides = counts.copy()
            self._push(self._live_state())
            if now >= self._starts_at:
                self._evaluate_buttons(self._totals())
            return True

    def _evaluate_buttons(self, totals):
        target = self.current_target
        if self._deadline is not None and any(held > needed for held, needed in zip(totals, target)):
            if self._excess_token is None:
                self._excess_token = object()
                self._excess_timer = threading.Timer(self.EXCESS_GRACE, self._charge_excess,
                                                     args=(self._excess_token,))
                self._excess_timer.daemon = True
                self._excess_timer.start()
        else:
            self._clear_excess()

        if totals == target:
            self._clear_clock()
            print(f"Streak {self.current_streak} solved!")
            self._push({"puzzle_id": self.id, "streak_solved": True})

            if self.current_active_index >= self.streaks - 1 or self.saltarPuzzle:
                self._complete_locked()
            else:
                time.sleep(4)  # Brief pause before next round
                self._set_active_round(self.current_active_index + 1)
                self.mqtt_client.start_next_round(self.id, self.current_streak)
                self._prepare_target()
                if self.current_streak == 4:
                    self.mqtt_client.send_message("FROM_FLASK", f"P{self.id}Color{self.current_giff}")
                self.box_states = {}
                self._begin_round(preparation=5)

    def get_state(self):
        with self.lock:
            return {
                **self._round_state(),
                "puzzle_solved": self.solved,
                "puzzle_exhausted": self.exhausted,
                "box_states": self.box_states.copy()
            }

    def get_giff(self):
        num_giff = self.counters[self.current_streak-1]["num_giff"]
        choices = [i for i in range(1, num_giff + 1) if i != self.current_giff]
        self.current_giff = random.choice(choices)
        return self.current_giff
    
    def timer_expired(self):
        with self.lock:
            if self._deadline is not None and time.time() >= self._deadline:
                self._timeout_locked()

    def _timeout_locked(self, time_penalty=None):
        if self._stopped or self.solved or self.exhausted or self.processing_wrong_result or self.current_target is None:
            return
        self.processing_wrong_result = True
        self.timeout_count += 1
        if calculate_points("puzzle12", self.timeout_count) == 0:
            self._exhaust_locked()
            return
        self._generation += 1
        self._clear_clock()
        update = {**self._live_state(), **self._score_state()}
        if time_penalty is not None:
            update["time_penalty"] = time_penalty
        self._push(update)
        self._retry_timer = threading.Timer(5.0, self._restart_round, args=(self._generation,))
        self._retry_timer.start()

    def _exhaust_locked(self):
        """Zero available points ends the level; every penalty here is a timeout."""
        self._generation += 1
        if self._retry_timer is not None:
            self._retry_timer.cancel()
        self._retry_timer = None
        self._clear_clock()
        self.exhausted = True
        self.total_points = 0
        self.mqtt_client.send_message("FROM_FLASK", f"P{self.id}End")
        self._push({"puzzle_exhausted": True, "exhaustion_reason": "time",
                    **self._live_state(), **self._score_state()})

    def _restart_round(self, generation):
        with self.lock:
            if generation != self._generation or self._stopped or not self.processing_wrong_result:
                return
            self._retry_timer = None
            if self.timeout_count >= self.HELP_START_RESTART:
                self.current_target = [count if count == 10 else max(1, count - 1)
                                       for count in self.current_target]
            else:
                self._prepare_target()
            self.processing_wrong_result = False
            self.box_states = {}
            self._begin_round(preparation=3)

    def stop(self):
        with self.lock:
            self._stopped = True
            self.test_overrides = [None] * 6
            self._generation += 1
            self._clear_clock()
            if self._retry_timer is not None:
                self._retry_timer.cancel()
            self._retry_timer = None
