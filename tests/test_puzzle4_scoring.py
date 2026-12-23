"""Deterministic Puzzle4 timing tests; no app, broker, audio or real workers."""
import unittest
from types import SimpleNamespace
from unittest.mock import Mock, patch

from mqtt.puzzles.puzzle4 import Puzzle4
from scoring_config import SCORING_CONFIG


class ManualClock:
    """Timer queue that can also replay canceled callbacks to simulate races."""

    def __init__(self):
        self.now = 1000.0
        self.timers = []

    def timer(self, delay, callback):
        clock = self

        class Timer:
            def __init__(self):
                self.due = clock.now + delay
                self.function = callback
                self.cancelled = False
                self.fired = False
                self.daemon = False

            def start(self):
                clock.timers.append(self)

            def cancel(self):
                self.cancelled = True

        return Timer()

    def advance(self, seconds):
        target = self.now + seconds
        while True:
            pending = [timer for timer in self.timers
                       if not timer.cancelled and not timer.fired and timer.due <= target]
            if not pending:
                break
            timer = min(pending, key=lambda item: item.due)
            self.now = max(self.now, timer.due)
            timer.fired = True
            timer.function()
        self.now = target


class Puzzle4Runtime:
    def __init__(self, case, client=None, two_rounds=False):
        self.clock = ManualClock()
        case.enterContext(patch('mqtt.puzzles.puzzle4.time.monotonic',
                                side_effect=lambda: self.clock.now))
        case.enterContext(patch('mqtt.puzzles.puzzle4.threading.Timer',
                                side_effect=self.clock.timer))
        case.enterContext(patch('builtins.print'))
        self.client = client or SimpleNamespace(
            app=SimpleNamespace(static_folder='/nonexistent-puzzle4-test-audio'),
            push_update=Mock(), send_message=Mock(), start_next_round=Mock())
        self.puzzle = Puzzle4(self.client)
        case.addCleanup(self.puzzle.stop)
        self.audio = case.enterContext(patch.object(self.puzzle, '_get_audio_duration', return_value=0))
        self.puzzle.set_second_round_enabled(two_rounds)
        self.puzzle.reset()
        self.reset_at = self.clock.now
        self.origin = self.reset_at + 3 + self.puzzle.streak1_sample_duration

    def at(self, elapsed):
        self.clock.advance(self.origin + elapsed - self.clock.now)

    def submit(self, correct=True):
        order = self.puzzle._get_current_required_order().copy()
        if not correct:
            order[-1] = '0' if order[-1] != '0' else '1'
        for song in order:
            self.puzzle.handle_message(['P4', '3', song])


class Puzzle4ScoringTests(unittest.TestCase):
    def runtime(self, **kwargs):
        return Puzzle4Runtime(self, **kwargs)

    def terminal_events(self, runtime):
        return [call.args[0] for call in runtime.client.push_update.call_args_list
                if call.args[0].get('puzzle_solved') or call.args[0].get('puzzle_exhausted')]

    def test_preview_register_undo_and_replay_use_the_terminal_protocol(self):
        runtime = self.runtime()
        runtime.at(29)
        puzzle = runtime.puzzle

        def send(payload):
            puzzle.handle_message(payload.split(','))
            return runtime.client.push_update.call_args.args[0]

        self.assertEqual(send('P4,0,9')['play']['code'], 9)
        self.assertEqual(puzzle.get_state()['played_sequence'], [])
        for invalid in ('P4,3', 'P4,3,10', 'P4,3,no', 'P4,0'):
            runtime.client.push_update.reset_mock()
            puzzle.handle_message(invalid.split(','))
            runtime.client.push_update.assert_not_called()
        event = send('P4,3,9')
        self.assertTrue(event['registered_fragment'])
        self.assertEqual(event['played_sequence'], ['9'])
        self.assertEqual(event['current_progress'], 1)
        self.assertFalse(event['storing'])
        self.assertEqual(send('P4,0,5')['played_sequence'], ['9'])
        self.assertTrue(send('P4,4,0')['play_mostra'])
        self.assertEqual(puzzle.get_state()['played_sequence'], ['9'])
        event = send('P4,1,7')
        self.assertTrue(event['removed_last'])
        self.assertEqual(event['played_sequence'], [])
        self.assertEqual(event['current_progress'], 0)

    def test_clock_starts_only_after_initial_sample(self):
        runtime = self.runtime()
        for wall_seconds in (2, 3, 27.5):
            runtime.clock.advance(runtime.reset_at + wall_seconds - runtime.clock.now)
            state = runtime.puzzle.get_state()
            self.assertFalse(state['clock_running'])
            self.assertEqual(state['elapsed_seconds'], 0)
            self.assertEqual(state['time_remaining_seconds'], 480)
            self.assertEqual(state['available_points'], 100)
        runtime.at(0)
        self.assertTrue(runtime.puzzle.get_state()['clock_running'])
        self.assertTrue(runtime.client.push_update.call_args.args[0]['clock_running'])
        self.assertEqual(runtime.puzzle.get_state()['elapsed_seconds'], 0)
        runtime.at(60)
        self.assertEqual(runtime.puzzle.get_state()['available_points'], 95)

    def test_all_time_band_boundaries_are_inclusive(self):
        for index, threshold in enumerate(range(60, 401, 20)):
            for offset, expected in [(-0.001, 100 - 5 * index),
                                     (0, 95 - 5 * index),
                                     (0.001, 95 - 5 * index)]:
                with self.subTest(elapsed=threshold + offset):
                    runtime = self.runtime()
                    runtime.at(threshold + offset)
                    runtime.submit()
                    runtime.clock.advance(2)
                    self.assertEqual(runtime.puzzle.get_state()['total_points'], expected)
                    self.assertEqual(len(self.terminal_events(runtime)), 1)

    def test_snapshot_exposes_budget_but_not_unearned_points(self):
        runtime = self.runtime()
        state = runtime.puzzle.get_state()
        self.assertEqual(state['available_points'], 100)
        self.assertEqual(state['elapsed_seconds'], 0)
        self.assertEqual(state['time_remaining_seconds'], 480)
        self.assertFalse(state['puzzle_exhausted'])
        self.assertNotIn('total_points', state)
        runtime.at(240)
        self.assertEqual(runtime.puzzle.get_state()['available_points'], 50)
        for call in runtime.client.push_update.call_args_list:
            self.assertNotIn('total_points', call.args[0])

    def test_same_total_elapsed_scores_equally_in_one_and_two_rounds(self):
        for two_rounds in [False, True]:
            with self.subTest(two_rounds=two_rounds):
                runtime = self.runtime(two_rounds=two_rounds)
                if two_rounds:
                    runtime.at(100)
                    runtime.submit()
                    runtime.at(192)
                    self.assertEqual(runtime.puzzle.streak, 1)
                    self.assertEqual(runtime.puzzle.get_state()['elapsed_seconds'], 151)
                    runtime.client.start_next_round.assert_called_once_with(4, 2)
                    self.assertFalse(runtime.puzzle.playing_sample)
                runtime.at(341 if two_rounds else 300)
                runtime.submit()
                runtime.clock.advance(2)
                state = runtime.puzzle.get_state()
                self.assertTrue(state['puzzle_solved'])
                self.assertEqual(state['total_points'], 35)
                self.assertEqual(state['elapsed_seconds'], 300)

    def test_last_track_and_celebration_do_not_cross_a_scoring_band(self):
        runtime = self.runtime()
        runtime.at(59)
        runtime.audio.return_value = 20
        runtime.submit()
        runtime.at(81)
        state = runtime.puzzle.get_state()
        self.assertEqual(state['total_points'], 100)
        self.assertEqual(state['elapsed_seconds'], 59)
        self.assertEqual(state['time_remaining_seconds'], 421)

    def test_celebration_alone_does_not_cross_a_scoring_band(self):
        runtime = self.runtime()
        runtime.at(59)
        runtime.submit()
        runtime.at(61)
        self.assertEqual(runtime.puzzle.total_points, 100)

    def test_correct_final_submission_before_deadline_survives_long_playback(self):
        runtime = self.runtime()
        runtime.at(479.999)
        runtime.audio.return_value = 25
        runtime.submit()
        runtime.at(481)
        self.assertFalse(runtime.puzzle.exhausted)
        self.assertFalse(runtime.puzzle.solved)
        runtime.at(507)
        self.assertTrue(runtime.puzzle.solved)
        self.assertEqual(runtime.puzzle.total_points, 10)
        self.assertAlmostEqual(runtime.puzzle.get_state()['elapsed_seconds'], 479.999)
        runtime.client.send_message.assert_called_once_with('FROM_FLASK', 'P4End')

    def test_submission_at_or_after_deadline_is_rejected_even_if_timer_is_late(self):
        for elapsed in [480, 480.001, 700]:
            with self.subTest(elapsed=elapsed):
                runtime = self.runtime()
                runtime.at(479)
                runtime.clock.now = runtime.origin + elapsed  # OS delayed the timer callback
                runtime.submit()
                state = runtime.puzzle.get_state()
                self.assertTrue(state['puzzle_exhausted'])
                self.assertFalse(state['puzzle_solved'])
                self.assertEqual(state['total_points'], 0)
                self.assertEqual(state['elapsed_seconds'], 480)
                self.assertEqual(state['time_remaining_seconds'], 0)
                self.assertEqual(len(self.terminal_events(runtime)), 1)
                runtime.client.send_message.assert_called_once_with('FROM_FLASK', 'P4End')

    def test_deadline_exhausts_without_any_input(self):
        runtime = self.runtime()
        runtime.at(480)
        self.assertTrue(runtime.puzzle.exhausted)
        self.assertFalse(runtime.puzzle.solved)
        self.assertEqual(runtime.puzzle.total_points, 0)
        self.assertTrue(all(timer.cancelled or timer.fired for timer in runtime.clock.timers))

    def test_wrong_last_track_listening_cannot_reserve_success(self):
        runtime = self.runtime()
        runtime.at(479)
        runtime.audio.return_value = 25
        runtime.submit(correct=False)
        runtime.at(510)
        self.assertTrue(runtime.puzzle.exhausted)
        self.assertFalse(runtime.puzzle.solved)
        self.assertFalse(any('validation_feedback' in call.args[0]
                             for call in runtime.client.push_update.call_args_list))

    def test_round_one_correct_track_crossing_deadline_still_exhausts(self):
        runtime = self.runtime(two_rounds=True)
        runtime.at(479)
        runtime.audio.return_value = 25
        runtime.submit()
        runtime.at(510)
        self.assertTrue(runtime.puzzle.exhausted)
        self.assertFalse(runtime.puzzle.solved)
        runtime.client.start_next_round.assert_not_called()

    def test_timeout_cancels_failure_feedback_reset(self):
        runtime = self.runtime()
        runtime.at(478)
        runtime.submit(correct=False)
        runtime.clock.advance(0)
        self.assertTrue(runtime.puzzle.validating)
        runtime.at(480)
        count = runtime.client.push_update.call_count
        for timer in list(runtime.clock.timers):
            timer.function()  # include callbacks that raced with cancellation
        self.assertEqual(runtime.client.push_update.call_count, count)
        self.assertTrue(runtime.puzzle.exhausted)

    def test_second_round_intro_pauses_and_extends_deadline(self):
        for submitted in [465, 470]:
            with self.subTest(submitted=submitted):
                runtime = self.runtime(two_rounds=True)
                runtime.at(submitted)
                runtime.submit()
                runtime.at(480)
                state = runtime.puzzle.get_state()
                self.assertFalse(state['clock_running'])
                self.assertFalse(state['puzzle_exhausted'])
                self.assertEqual(state['elapsed_seconds'], submitted)
                self.assertEqual(state['time_remaining_seconds'], 480 - submitted)
                runtime.at(submitted + 41)
                self.assertTrue(runtime.puzzle.get_state()['clock_running'])
                self.assertEqual(runtime.puzzle.get_state()['elapsed_seconds'], submitted)
                runtime.at(520.999)
                self.assertFalse(runtime.puzzle.exhausted)
                runtime.at(521)
                count = runtime.client.push_update.call_count
                for timer in list(runtime.clock.timers):
                    timer.function()
                self.assertTrue(runtime.puzzle.exhausted)
                self.assertEqual(runtime.client.push_update.call_count, count)

    def test_stop_and_reset_invalidate_every_queued_callback(self):
        for phase in ['initial', 'sample', 'validation', 'feedback', 'countdown', 'final']:
            for operation in ['stop', 'reset']:
                with self.subTest(phase=phase, operation=operation):
                    runtime = self.runtime(two_rounds=phase == 'countdown')
                    if phase == 'sample':
                        runtime.clock.advance(3)
                    elif phase not in ['initial', 'sample']:
                        runtime.at(100)
                        runtime.audio.return_value = 5 if phase == 'validation' else 0
                        runtime.submit(correct=phase != 'feedback')
                        if phase != 'validation':
                            runtime.clock.advance(0)
                    generation = runtime.puzzle._generation
                    old_timers = list(runtime.clock.timers)
                    getattr(runtime.puzzle, operation)()
                    count = runtime.client.push_update.call_count
                    rounds = runtime.client.start_next_round.call_count
                    for timer in old_timers:
                        timer.function()
                    runtime.puzzle._handle_validation(True, generation=generation)
                    self.assertEqual(runtime.client.push_update.call_count, count)
                    self.assertEqual(runtime.client.start_next_round.call_count, rounds)
                    runtime.client.send_message.assert_not_called()
                    self.assertTrue(all(timer.cancelled for timer in old_timers if not timer.fired))
                    if operation == 'reset':
                        self.assertEqual(runtime.puzzle.get_state()['elapsed_seconds'], 0)
                        self.assertNotIn('total_points', runtime.puzzle.get_state())
                    else:
                        runtime.submit()
                        self.assertEqual(runtime.client.push_update.call_count, count)

    def test_reset_reopens_exhausted_run_with_one_round(self):
        runtime = self.runtime(two_rounds=True)
        runtime.at(480)
        self.assertFalse(runtime.puzzle.get_round_options()["second_round_enabled"])
        runtime.puzzle.reset()
        self.assertEqual(runtime.puzzle.total_required, 1)
        self.assertFalse(runtime.puzzle.exhausted)
        self.assertEqual(runtime.puzzle.get_state()['available_points'], 100)
        self.assertEqual(runtime.puzzle.get_state()['time_remaining_seconds'], 480)

    def test_round_choice_is_committed_at_correct_submission_not_audio_end(self):
        for two_rounds in [False, True]:
            with self.subTest(two_rounds=two_rounds):
                runtime = self.runtime(two_rounds=two_rounds)
                runtime.at(100)
                runtime.audio.return_value = 5
                runtime.submit()
                runtime.puzzle.set_second_round_enabled(not two_rounds)
                self.assertEqual(runtime.puzzle.total_required, 2 if two_rounds else 1)
                runtime.at(107)
                self.assertEqual(runtime.puzzle.solved, not two_rounds)
                runtime.puzzle.reset()
                self.assertEqual(runtime.puzzle.total_required, 1)

    def test_preselection_is_consumed_once_and_stopping_discards_live_choice(self):
        runtime = self.runtime(two_rounds=True)
        puzzle = runtime.puzzle
        self.assertTrue(puzzle.get_round_options()["second_round_enabled"])
        puzzle.reset()
        self.assertEqual(puzzle.total_required, 1)
        puzzle.set_second_round_enabled(True)
        puzzle.stop()
        self.assertFalse(puzzle.get_round_options()["second_round_enabled"])
        puzzle.reset()
        self.assertEqual(puzzle.total_required, 1)

    def test_round_choice_can_still_change_during_wrong_validation(self):
        runtime = self.runtime()
        runtime.at(100)
        runtime.audio.return_value = 5
        runtime.submit(correct=False)
        runtime.puzzle.set_second_round_enabled(True)
        self.assertEqual(runtime.puzzle.total_required, 2)
        runtime.at(108)
        runtime.submit()
        runtime.at(113)
        self.assertEqual(runtime.puzzle.streak, 1)
        self.assertFalse(runtime.puzzle.solved)

    def test_late_mqtt_duplicate_validation_and_deadline_never_repeat_terminal(self):
        for success in [True, False]:
            with self.subTest(success=success):
                runtime = self.runtime()
                runtime.at(200)
                if success:
                    runtime.submit()
                    runtime.puzzle._handle_validation(True)
                    runtime.at(202)
                else:
                    runtime.at(480)
                count = runtime.client.push_update.call_count
                runtime.submit()
                runtime.puzzle._handle_validation(True)
                runtime.puzzle.timer_expired()
                for timer in list(runtime.clock.timers):
                    timer.function()
                runtime.at(900)
                self.assertEqual(runtime.client.push_update.call_count, count)
                self.assertEqual(len(self.terminal_events(runtime)), 1)
                runtime.client.send_message.assert_called_once_with('FROM_FLASK', 'P4End')

    def test_direct_validation_entry_remains_available_with_optional_metadata(self):
        runtime = self.runtime()
        runtime.at(240)
        runtime.puzzle.played_sequence = runtime.puzzle.streak1_required_order.copy()
        runtime.puzzle._handle_validation(True, 10, runtime.puzzle._generation,
                                          runtime.clock.now)
        runtime.at(252)
        self.assertEqual(runtime.puzzle.total_points, 50)

    def test_state_exposes_score_bands_for_the_live_hud(self):
        state = self.runtime().puzzle.get_state()
        config = SCORING_CONFIG['puzzle4']
        self.assertEqual(state['max_points'], config['max_points'])
        self.assertEqual(state['penalty_per_time_band'], config['penalty_per_time_band'])
        self.assertEqual(state['penalty_thresholds_seconds'], config['penalty_thresholds_seconds'])
        self.assertEqual(state['max_time_seconds'], config['max_time_seconds'])

    def test_maximum_time_is_read_from_configuration_and_must_be_finite(self):
        for invalid in [None, True, 0, -1, float('inf'), float('nan')]:
            with self.subTest(invalid=invalid):
                with patch.dict(SCORING_CONFIG['puzzle4'], max_time_seconds=invalid):
                    with self.assertRaises(ValueError):
                        Puzzle4(Mock())
        with patch.dict(SCORING_CONFIG['puzzle4'], max_time_seconds=60):
            runtime = self.runtime()
            runtime.at(60)
            self.assertTrue(runtime.puzzle.exhausted)

    def test_early_deadline_wakeup_is_rearmed(self):
        runtime = self.runtime()
        runtime.at(200)
        deadline = next(timer for timer in runtime.clock.timers
                        if timer.due == runtime.origin + 480)
        deadline.fired = True
        deadline.function()
        self.assertFalse(runtime.puzzle.exhausted)
        runtime.at(480)
        self.assertTrue(runtime.puzzle.exhausted)


if __name__ == '__main__':
    unittest.main()