"""Run from the root with python -m unittest discover -s tests -p test_corpora.py."""
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from research.corpora import fma_keys, movement, pitch


class CorporaTest(unittest.TestCase):
    def test_abstentions_and_gaps(self):
        data = [dict(time=t, duration=1, value=value) for t, value in
                [(0, "D:min7"), (1, "G:7/3"), (2, "C:maj7"), (3, "N"),
                 (4, "F"), (6, "Bb:maj"), (6.8, "Eb"), (7.8, "D#")]]
        counts = movement(data)
        self.assertEqual(counts[5], 2)
        self.assertEqual(sum(counts), 2)
        self.assertEqual(pitch("Cb"), 11)
        self.assertEqual(pitch("B#"), 0)
        with self.assertRaises(ValueError):
            movement([dict(time=0, duration=-1, value="C")])

    def test_fma_key_mode_and_duplicates(self):
        with TemporaryDirectory() as folder:
            path = Path(folder) / "example.csv"
            text = ",spotify,key_and_mode\ntrack_id,spotify_uri,key_and_mode\n42,,Bb minor\n"
            path.write_text(text)
            self.assertEqual(fma_keys(path), {42: (10, "minor")})
            path.write_text(text + "42,,A Major\n")
            with self.assertRaises(ValueError):
                fma_keys(path)
