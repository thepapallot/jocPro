from .base import BasePuzzle
from scoring import calculate_points
import threading
import time
import random

class Puzzle1(BasePuzzle):
    def __init__(self, mqtt_client):
        super().__init__(puzzle_id=1, mqtt_client=mqtt_client)
        self.suma_results_pool = [
            5, 6, 7, 8, 9, 30, 32, 33, 34, 41, 42, 43, 44, 10, 11, 12, 
            28, 29, 31, 35, 36, 37, 38, 39, 40, 13, 15, 16, 27, 14, 17, 
            24, 25, 26, 18, 20, 21, 23, 22
        ]
        self.operations_with_metadata = []
        self.processing_wrong_result = False
        self.countdown_next_round_active = False
        self.round = 1
        self.round_sizes = {1: 16}
        self.total_rounds = len(self.round_sizes)
        self.retry_pause_seconds = 8
        self.round_errors = 0
        self.scoring_errors = 0
        self.total_points = 0
        self.exhausted = False
        self.exhaustion_reason = None
        self.duplicate_reset_limit = 10
        self._run_serial = 0
        
    def _reset_operations(self, size=None):
        """Generate random operations for current round"""
        size = size or self.round_sizes[self.round]
        self.operations_with_metadata = [
            [result, index + 1, "N"]
            for index, result in enumerate(random.sample(self.suma_results_pool, size))
        ]
        
    def reset(self):
        """Full reset returns to round 1"""
        super().reset()
        with self.lock:
            self._run_serial += 1
            self.round_errors = 0
            self.scoring_errors = 0
            self.total_points = 0
            self.exhausted = False
            self.exhaustion_reason = None
            self.round = 1
            self._reset_operations()
            self.processing_wrong_result = False
            self.countdown_next_round_active = False
            self._push({
                "operations": self.operations_with_metadata.copy(),
                "start_timer": True,
                "round": self.round,
                "round_size": self.round_sizes[self.round]
            })

    #On_start no es fa servir mes
    '''        
    def on_start(self):
        """Called when puzzle becomes active"""
        with self.lock:
            self.round = 1
            self._reset_operations()
            self.processing_wrong_result = False
            self.countdown_next_round_active = False
            self._push({
                "operations": self.operations_with_metadata.copy(),
                "round": self.round,
                "start_timer": True,
                "round_size": self.round_sizes[self.round]
            })
    '''    

    def stop(self):
        """Cleanup on puzzle stop"""
        with self.lock:
            self._run_serial += 1
            self.processing_wrong_result = False
            self.countdown_next_round_active = False
            
    def get_state(self):
        """Return current puzzle state"""
        with self.lock:
            return {
                "puzzle_id": self.id,
                "operations": self.operations_with_metadata.copy(),
                "round": self.round,
                "round_size": self.round_sizes[self.round],
                "total_points": self.total_points,
                "available_points": self._available_points(),
                "puzzle_exhausted": self.exhausted,
                "exhaustion_reason": self.exhaustion_reason
            }

    def _available_points(self):
        return calculate_points("puzzle1", self.scoring_errors)

    def _exhaust_locked(self, reason):
        """Zero available points ends the level; reason is 'attempts' or 'time'."""
        self._run_serial += 1
        self.exhausted = True
        self.exhaustion_reason = reason
        self.processing_wrong_result = True
        self.total_points = 0
        self.mqtt_client.send_message("FROM_FLASK", f"P{self.id}End")
        self._push({
            "puzzle_exhausted": True,
            "exhaustion_reason": reason,
            "total_points": 0,
            "round": self.round
        })

    def _push(self, data):
        """Every update carries the points still available for the HUD."""
        super()._push({"available_points": self._available_points(), **data})
            
    def handle_message(self, parts):
        """Handle MQTT message: P1,a,b"""
        if len(parts) < 3:
            return
        try:
            a, b = map(int, parts[1:3])
        except ValueError:
            return
        self._check_sum_or_reset(a, b)
        
    def _check_sum_or_reset(self, a, b):
        """Validate sum and update state"""
        with self.lock:
            if self.solved or self.exhausted or self.processing_wrong_result or self.countdown_next_round_active:
                return
                
            result = a + b
            matching_operation = None
            
            # Check if result matches any unsolved operation
            for op in self.operations_with_metadata:
                if op[0] != result:
                    continue

                matching_operation = op
                if op[2] == "N":
                    op[2] = "Y"
                    solved_text = f"{a} + {b} = {result}"
                    
                    self._push({
                        "operations": self.operations_with_metadata.copy(),
                        "solved": {"result": result, "text": solved_text},
                        "round": self.round,
                        "round_size": self.round_sizes[self.round]
                    })
                    
                    # Check if round is complete
                    if all(o[2] == "Y" for o in self.operations_with_metadata):
                        if self.round < self.total_rounds and not self.saltarPuzzle:
                            # Advance to next round with countdown
                            next_round = self.round + 1
                            
                            # Notify streak completion
                            self.countdown_next_round_active = True
                            self._push({
                                "streak_completed": True,
                                "round": self.round,
                                "next_round": next_round
                            })
                            
                            def _countdown_and_advance():
                                time.sleep(3)  # Show last solved message
                                
                                # Countdown 5..1
                                for sec in range(5, 0, -1):
                                    self._push({
                                        "countdown_next_round": {"seconds": sec},
                                        "round": self.round,
                                        "next_round": next_round
                                    })
                                    time.sleep(1)
                                    
                                # Start next round
                                with self.lock:
                                    self.round = next_round
                                    self.mqtt_client.start_next_round(self.id, self.round)
                                    self.processing_wrong_result = False
                                    self.countdown_next_round_active = False
                                    self._reset_operations()
                                    self._push({
                                        "operations": self.operations_with_metadata.copy(),
                                        "round": self.round,
                                        "round_start": True,
                                        "start_timer": True,
                                        "round_size": self.round_sizes[self.round]
                                    })
                                    
                            threading.Thread(target=_countdown_and_advance, daemon=True).start()
                        else:
                            # Puzzle complete
                            self.total_points = calculate_points("puzzle1", self.scoring_errors)
                            self.solved = True
                            self.countdown_next_round_active = False
                            self.mqtt_client.send_message("FROM_FLASK", f"P{self.id}End")
                            self._push({
                                "puzzle_solved": True,
                                "round": self.round,
                                "total_points": self.total_points
                            })
                    return
                break
                    
            # Incorrect answer — silently ignore when alwaysCorrect is active
            if self.alwaysCorrect:
                return

            if matching_operation is None:
                reason = "Suma no existente"
                reason_key = "not_existing"
            else:
                if self.round_errors >= self.duplicate_reset_limit:
                    return
                reason = "Suma ya realizada"
                reason_key = "already_solved"

            self.scoring_errors += 1
            self.round_errors += 1
            if self._available_points() == 0:
                self._exhaust_locked("attempts")
                return
            self.processing_wrong_result = True

            self._push({
                "operations": self.operations_with_metadata.copy(),
                "incorrect": {
                    "result": result,
                    "text": f"{reason}  {a} + {b} = {result}",
                    "reason": reason_key,
                    "resets_round": True,
                    "display_ms": self.retry_pause_seconds * 1000
                },
                "round": self.round,
                "round_size": self.round_sizes[self.round]
            })
            threading.Thread(target=self._delayed_reset, args=(self._run_serial,), daemon=True).start()
            
    def _delayed_reset(self, run_serial):
        """Reset operations after wrong answer"""
        time.sleep(self.retry_pause_seconds)
        with self.lock:
            if run_serial != self._run_serial:
                return
            self.processing_wrong_result = False
            self._reset_operations()
            self._push({
                "operations": self.operations_with_metadata.copy(),
                "round": self.round,
                "start_timer": True,
                "round_size": self.round_sizes[self.round]
            })
            
    def timer_expired(self):
        """Handle timer expiration - reset current round only"""
        with self.lock:
            if self.solved or self.exhausted or self.processing_wrong_result or self.countdown_next_round_active:
                return
            self.processing_wrong_result = True
            self.round_errors += 1
            self.scoring_errors += 1
            if self._available_points() == 0:
                self._exhaust_locked("time")
                return
            run_serial = self._run_serial
            self._push({})
            
        def _later():
            time.sleep(self.retry_pause_seconds)
            with self.lock:
                if run_serial != self._run_serial:
                    return
                self._reset_operations()
                self.processing_wrong_result = False
                self._push({
                    "operations": self.operations_with_metadata.copy(),
                    "round": self.round,
                    "start_timer": True,
                    "round_size": self.round_sizes[self.round]
                })
                
        threading.Thread(target=_later, daemon=True).start()
