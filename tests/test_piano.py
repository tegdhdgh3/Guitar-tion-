"""Use the isolated events environment with unittest discovery."""
from types import SimpleNamespace
import unittest

from research.piano import pedal_reference, SECONDS


def cc(t, value, number=64):
    return SimpleNamespace(time=t, number=number, value=value)


class PedalTest(unittest.TestCase):
    def test_pedal_boundaries(self):
        events = [[.1, .3, 51], [.25, .4, 52], [.5, .6, 51], [1., 1.1, 60]]
        controls = [cc(.2, 64), cc(.3, 127), cc(.4, 0, 65), cc(.75, 63)]
        self.assertEqual(pedal_reference(events, controls),
                         [[.1, .5, 51], [.25, .75, 52], [.5, .75, 51], [1., 1.1, 60]])
        self.assertEqual(events[0][1], .3)
        self.assertEqual(pedal_reference(events, []), events)

    def test_clamp_at_fragment_end(self):
        self.assertEqual(pedal_reference([[1, 1.5, 70]], [cc(.1, 127)]), [[1, SECONDS, 70]])
        self.assertEqual(pedal_reference([[1, 1.5, 70]], [cc(.1, 127), cc(1.5, 0)]),
                         [[1, 1.5, 70]])
