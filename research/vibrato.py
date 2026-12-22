"""Prespecified monophonic stress test. No audio is written to disk."""
import sys
from pathlib import Path

import numpy as np
from events import native, score


def vibrato(seed):
    rng = np.random.default_rng(seed)
    sr = 12000
    samples = np.zeros(30*sr)
    ref = []
    start = .2
    while start < 29:
        midi = rng.integers(40, 77)
        duration = rng.uniform(.12, .66)
        t = np.arange(round(sr*duration))/sr
        depth, speed = rng.uniform(.25, .85), rng.uniform(4, 7)
        motion = depth*np.sin(2*np.pi*speed*t + rng.uniform(0, 2*np.pi))
        pitch = midi + rng.uniform(-.16, .16) + motion
        phase = 2*np.pi*np.cumsum(440*2**((pitch-69)/12))/sr
        wave = np.sin(phase) + .4*np.sin(2*phase) + .2*np.sin(3*phase)
        i = round(sr*start)
        samples[i:i+len(t)] = .14*wave*np.minimum(1, t*200)*np.exp(-2*t)
        ref.append([start, start+duration, midi])
        start += duration + rng.uniform(.045, .15)
    return samples, np.array(ref)


if __name__ == "__main__":
    for seed in map(int, sys.argv[2:]):
        x, ref = vibrato(seed)
        pred = native(x, Path(sys.argv[1]), "melody")
        print(seed, len(ref), len(pred))
        score(ref, pred)
