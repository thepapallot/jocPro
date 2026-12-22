import unittest
from unittest.mock import Mock, patch

from mqtt.puzzles.puzzle12 import Puzzle12


class Puzzle12TargetsTest(unittest.TestCase):
    def setUp(self):
        self.client = Mock()
        self.puzzle = Puzzle12(self.client)
        self.enterContext(patch('builtins.print'))

    def test_every_combination_requires_ten_buttons_of_exactly_one_color(self):
        self.assertEqual(len(self.puzzle.botons), 3)
        for level, combinations in enumerate(self.puzzle.botons, start=1):
            self.assertEqual(len(combinations), self.puzzle.counters[level - 1]['num_giff'])
            for combination, target in enumerate(combinations, start=1):
                with self.subTest(level=level, combination=combination):
                    self.assertEqual(len(target), 6)
                    self.assertEqual(target.count(10), 1)
                    self.assertTrue(all(isinstance(count, int) and 0 <= count <= 10
                                        for count in target))

    def test_reset_and_snapshot_publish_the_active_level_targets(self):
        self.assertEqual(self.puzzle.active_streaks, [3])
        for combination, target in enumerate(self.puzzle.botons[2], start=1):
            with self.subTest(combination=combination):
                with patch('mqtt.puzzles.puzzle12.random.choice', return_value=combination):
                    self.puzzle.reset()
                update = self.client.push_update.call_args.args[0]
                self.assertEqual(update['target'], list(target))
                self.assertEqual(update['level_id'], 3)
                self.assertEqual(update['duration'], 45)
                self.assertEqual(update['deadline'] - update['starts_at'], 45)
                self.assertEqual(update['total_rounds'], 1)
                self.assertEqual(self.puzzle.get_state()['target'], list(target))

    def test_each_target_solves_immediately_only_when_all_colors_match(self):
        for level, combinations in enumerate(self.puzzle.botons, start=1):
            for combination, target in enumerate(combinations, start=1):
                with self.subTest(level=level, combination=combination):
                    puzzle = Puzzle12(self.client)
                    puzzle.current_streak = level
                    puzzle.current_giff = combination
                    puzzle.current_target = list(target)
                    extra_color = next(index for index, count in enumerate(target) if count < 10)
                    with patch('mqtt.puzzles.puzzle12.threading.Timer') as timer:
                        for box in range(10):
                            buttons = ''.join('1' if box < count else '0' for count in target)
                            reported = list(buttons)
                            if box == 9:
                                reported[extra_color] = '1'
                            puzzle.handle_message(['P12', str(box), ''.join(reported)])
                            self.assertFalse(puzzle.solved)
                        puzzle.handle_message(['P12', '9', buttons])
                        self.assertTrue(puzzle.solved)
                        self.assertTrue(self.client.push_update.call_args.args[0]['puzzle_solved'])
                        timer.assert_not_called()
                        self.assertEqual(
                            [sum(state[color] for state in puzzle.box_states.values())
                             for color in range(6)],
                            list(target),
                        )


class Puzzle12RetryTests(unittest.TestCase):
    def setUp(self):
        self.client = Mock()
        self.puzzle = Puzzle12(self.client)
        self.enterContext(patch('builtins.print'))
        self.timer = self.enterContext(patch('mqtt.puzzles.puzzle12.threading.Timer'))
        self.choice = self.enterContext(patch('mqtt.puzzles.puzzle12.random.choice', return_value=1))
        self.enterContext(patch('mqtt.puzzles.puzzle12.time.sleep'))
        self.clock = self.enterContext(patch('mqtt.puzzles.puzzle12.time.time', return_value=100))
        self.puzzle.reset()
        self.initial_clock = self.timer.call_args
        self.timer.reset_mock()

    def expire(self):
        deadline = self.puzzle.get_state()['deadline']
        if deadline is not None:
            self.clock.return_value = deadline
        self.puzzle.timer_expired()

    def retry(self):
        self.expire()
        callback = self.timer.call_args.args[1]
        args = self.timer.call_args.kwargs['args']
        callback(*args)
        self.clock.return_value = self.puzzle.get_state()['starts_at']

    def solve(self):
        for box in range(10):
            buttons = ''.join('1' if box < count else '0'
                              for count in self.puzzle.current_target)
            self.puzzle.handle_message(['P12', str(box), buttons])

    def test_scoring_all_retries_above_zero_keeps_the_puzzle_open(self):
        for retries in (0, 1, 4, 5, 9):
            with self.subTest(retries=retries):
                self.puzzle.reset()
                for _ in range(retries):
                    self.retry()
                state = self.puzzle.get_state()
                self.assertFalse(state['puzzle_solved'])
                self.assertFalse(state['puzzle_exhausted'])
                self.assertEqual(state['timeout_count'], retries)
                self.assertEqual(state['total_points'], 0)
                self.assertEqual(state['available_points'], max(0, 100 - 10 * retries))
                self.solve()
                self.assertEqual(self.puzzle.get_state()['total_points'], max(0, 100 - 10 * retries))
                self.assertTrue(self.client.push_update.call_args.args[0]['puzzle_solved'])
                self.assertEqual(self.client.push_update.call_args.args[0]['total_points'],
                                 max(0, 100 - 10 * retries))

    def test_tenth_timeout_takes_points_to_zero_and_ends_the_level_by_time(self):
        for _ in range(9):
            self.retry()
        self.timer.reset_mock()
        self.expire()
        state = self.puzzle.get_state()
        self.assertTrue(state['puzzle_exhausted'])
        self.assertFalse(state['puzzle_solved'])
        self.assertEqual(state['available_points'], 0)
        self.assertEqual(state['total_points'], 0)
        update = self.client.push_update.call_args.args[0]
        self.assertTrue(update['puzzle_exhausted'])
        self.assertEqual(update['exhaustion_reason'], 'time')
        self.assertEqual(update['total_points'], 0)
        self.timer.assert_not_called()
        self.client.send_message.assert_any_call('FROM_FLASK', 'P12End')
        pushes = self.client.push_update.call_count
        self.solve()
        self.puzzle.complete_by_gm()
        self.expire()
        self.assertFalse(self.puzzle.solved)
        self.assertEqual(self.client.push_update.call_count, pushes)

    def test_fifth_retry_starts_monotonic_help_and_keeps_ten(self):
        original = self.puzzle.current_target.copy()
        for _ in range(4):
            self.retry()
            self.assertEqual(self.puzzle.current_target, original)
        self.assertEqual(self.choice.call_count, 5)
        previous = original
        for retry in range(5, 10):
            self.retry()
            target = self.puzzle.current_target
            expected = [count if count == 10 else max(1, count - 1) for count in previous]
            self.assertEqual(target, expected)
            self.assertEqual(target.count(10), 1)
            self.assertEqual(self.puzzle.current_giff, 1)
            self.assertEqual(self.choice.call_count, 5)
            self.assertEqual(self.puzzle.get_state()['target'], target)
            self.assertEqual(self.client.push_update.call_args.args[0]['target'], target)
            previous = target.copy()
        self.assertEqual(self.puzzle.botons[2][0], tuple(original))

    def test_duplicate_timeout_only_penalizes_once_and_clears_boxes(self):
        self.puzzle.box_states = {1: [1] * 6}
        self.expire()
        self.expire()
        self.assertEqual(self.puzzle.timeout_count, 1)
        self.timer.assert_called_once()
        callback = self.timer.call_args.args[1]
        args = self.timer.call_args.kwargs['args']
        callback(*args)
        self.assertEqual(self.puzzle.box_states, {})
        pushes = self.client.push_update.call_count
        callback(*args)
        self.assertEqual(self.client.push_update.call_count, pushes)

    def test_reset_clears_score_help_boxes_and_pending_retry(self):
        for _ in range(6):
            self.retry()
        self.expire()
        callback = self.timer.call_args.args[1]
        args = self.timer.call_args.kwargs['args']
        self.puzzle.reset()
        callback(*args)
        self.assertEqual(self.puzzle.timeout_count, 0)
        self.assertEqual(self.puzzle.total_points, 0)
        self.assertEqual(self.puzzle.current_target, list(self.puzzle.botons[2][0]))
        self.assertEqual(self.puzzle.box_states, {})
        self.assertFalse(self.puzzle.processing_wrong_result)

    def test_stop_invalidates_retry_and_clock_callbacks(self):
        for mode in ('retry', 'clock'):
            with self.subTest(mode=mode):
                self.puzzle.reset()
                if mode == 'retry':
                    self.expire()
                callback = self.timer.call_args.args[1]
                args = self.timer.call_args.kwargs['args']
                self.puzzle.stop()
                pushes = self.client.push_update.call_count
                callback(*args)
                self.assertEqual(self.client.push_update.call_count, pushes)
                self.assertFalse(self.puzzle.solved)

    def test_reduced_target_is_validated_not_original_pattern(self):
        original = self.puzzle.current_target.copy()
        for _ in range(5):
            self.retry()
        for box in range(10):
            buttons = ''.join('1' if box < count else '0' for count in original)
            self.puzzle.handle_message(['P12', str(box), buttons])
        self.assertFalse(self.puzzle.solved)
        self.solve()
        self.assertTrue(self.puzzle.solved)
        self.assertEqual(self.puzzle.total_points, 50)

    def test_snapshot_target_cannot_mutate_active_target(self):
        state = self.puzzle.get_state()
        state['target'][0] = 99
        self.assertNotEqual(self.puzzle.current_target[0], 99)

    def test_invalid_terminal_or_button_payload_cannot_satisfy_target(self):
        for box, buttons in ((-1, '111111'), (10, '111111'), (1, '1111111'),
                             (1, '11111'), (1, '211111')):
            self.puzzle.handle_message(['P12', str(box), buttons])
        self.assertEqual(self.puzzle.box_states, {})
        self.timer.assert_not_called()

    def test_test_override_replaces_only_selected_colors_and_reset_clears_it(self):
        self.puzzle.current_target = [10, 4, 4, 4, 4, 4]
        overrides = [10, None, 0, None, None, None]
        self.assertTrue(self.puzzle.set_test_overrides(overrides))
        self.puzzle.handle_message(['P12', '1', '111000'])
        self.puzzle.handle_message(['P12', '2', '101000'])
        state = self.puzzle.get_state()
        self.assertEqual(state['totals'], [10, 1, 0, 0, 0, 0])
        self.assertEqual(state['test_overrides'], overrides)
        self.assertTrue(self.puzzle.set_test_overrides([None] * 6))
        self.assertEqual(self.puzzle.get_state()['totals'], [2, 1, 2, 0, 0, 0])
        self.assertTrue(self.puzzle.set_test_overrides(overrides))
        with self.assertRaises(ValueError):
            self.puzzle.set_test_overrides([True, None, None, None, None, None])
        self.puzzle.reset()
        self.assertEqual(self.puzzle.get_state()['test_overrides'], [None] * 6)

    def test_retry_releases_all_colors_back_to_physical_terminals(self):
        self.assertTrue(self.puzzle.set_test_overrides([8, None, 0, None, None, None]))
        self.puzzle.handle_message(['P12', '1', '101000'])
        self.assertEqual(self.puzzle.get_state()['totals'], [8, 0, 0, 0, 0, 0])

        self.retry()
        update = self.client.push_update.call_args.args[0]
        self.assertTrue(update['startRound'])
        self.assertEqual(update['test_overrides'], [None] * 6)
        self.assertEqual(update['totals'], [0] * 6)
        self.assertEqual(self.puzzle.get_state()['test_overrides'], [None] * 6)

        self.puzzle.handle_message(['P12', '1', '101000'])
        self.assertEqual(self.puzzle.get_state()['totals'], [1, 0, 1, 0, 0, 0])

    def test_sustained_excess_costs_time_once_and_release_rearms(self):
        self.puzzle.current_target = [1, 1, 1, 1, 10, 1]
        self.puzzle.handle_message(['P12', '1', '100000'])
        self.puzzle.handle_message(['P12', '2', '100000'])
        delay, callback = self.timer.call_args.args
        args = self.timer.call_args.kwargs['args']
        self.assertEqual(delay, 1)
        self.assertEqual(self.client.push_update.call_args.args[0]['totals'], [2, 0, 0, 0, 0, 0])
        self.puzzle.handle_message(['P12', '2', '000000'])
        callback(*args)
        self.assertEqual(self.puzzle.get_state()['deadline'], 145)

        for deadline in (142, 139):
            self.puzzle.handle_message(['P12', '2', '100000'])
            charge = self.timer.call_args
            self.clock.return_value += 1
            charge.args[1](*charge.kwargs['args'])
            self.assertEqual(self.client.push_update.call_args.args[0]['time_penalty'], 3)
            self.puzzle.handle_message(['P12', '2', '100000'])
            charge.args[1](*charge.kwargs['args'])
            self.assertEqual(self.puzzle.get_state()['deadline'], deadline)
            self.assertEqual(self.puzzle.get_state()['available_points'], 100)
            self.assertNotIn('time_penalty', self.puzzle.get_state())
            self.puzzle.handle_message(['P12', '2', '000000'])

    def test_penalty_can_expire_round_only_once(self):
        self.puzzle.current_target = [1, 1, 1, 1, 10, 1]
        self.puzzle.timer_expired()
        self.assertEqual(self.puzzle.timeout_count, 0)
        old_clock = self.initial_clock
        self.clock.return_value = 142
        self.puzzle.handle_message(['P12', '1', '100000'])
        self.puzzle.handle_message(['P12', '2', '100000'])
        charge = self.timer.call_args
        self.clock.return_value = 143
        charge.args[1](*charge.kwargs['args'])
        old_clock.args[1](*old_clock.kwargs['args'])
        charge.args[1](*charge.kwargs['args'])
        self.assertTrue(self.puzzle.get_state()['round_timed_out'])
        self.assertEqual(self.puzzle.get_state()['available_points'], 90)
        self.assertEqual(self.puzzle.timeout_count, 1)


if __name__ == '__main__':
    unittest.main()