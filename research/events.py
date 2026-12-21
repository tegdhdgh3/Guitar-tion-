"""Compare native MIDI events to annotation CSV (onset, Hz, duration) or generated controls."""
import argparse
import json
import subprocess
import time
from pathlib import Path

import mir_eval
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly


def control(seed, poly):
    rng = np.random.default_rng(seed)
    x = np.zeros(12000 * 30)
    notes = []
    start = .2
    while start < 29:
        root = rng.integers(40, 65)
        dur = rng.uniform(.17, .72)
        for interval in ([0, 4, 7] if poly else [0]):
            midi = root + interval
            notes.append((start, start + dur, midi))
            t = np.arange(round(12000 * dur)) / 12000
            phase = 2 * np.pi * 440 * 2**((midi - 69) / 12) * t
            tone = np.sin(phase) + .4*np.sin(2*phase) + .2*np.sin(3*phase)
            i = round(start * 12000)
            x[i:i+len(t)] += .14 * tone * np.minimum(1, t*200) * np.exp(-2*t)
        start += dur + rng.uniform(.04, .15)
    return x, [np.array(notes)]


def score(ref, pred):
    def split(rows):
        a = np.array(rows).reshape(-1, 3)
        return a[:, :2], 440 * 2**((a[:, 2]-69)/12)
    for ratio in (.2, None):
        p, r, f, _ = mir_eval.transcription.precision_recall_f1_overlap(
            *split(ref), *split(pred), offset_ratio=ratio, pitch_tolerance=1)
        print('full' if ratio else 'onset', *(round(v*100, 2) for v in (p, r, f)))


def native(x, engine, mode):
    code = """
    const b=require('fs').readFileSync(0);
    const r=require(process.argv[1]).analyze(new Float32Array(b.buffer,b.byteOffset,b.length/4),12000,process.argv[2]);
    console.log(JSON.stringify(r.events))
    """
    raw = subprocess.check_output(['node', '-e', code, str(engine.resolve()), mode],
                                  input=x.astype('<f4').tobytes())
    notes, last = [], {}
    for e in json.loads(raw):
        for m in e.get('detected', [e.get('midi')]):
            if m is None:
                continue
            if m in last and last[m][1] == e['start']:
                last[m][1] = e['end']
            else:
                last[m] = [e['start'], e['end'], m]
                notes.append(last[m])
    return notes


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--engine', type=Path, default=Path('dist/analyzer.js'))
    parser.add_argument('--audio')
    parser.add_argument('--refs', nargs='+')
    parser.add_argument('--seed', type=int, default=410)
    parser.add_argument('--poly', action='store_true')
    parser.add_argument('--basic', action='store_true')
    args = parser.parse_args()
    if args.audio:
        if not args.refs:
            parser.error('missing --refs')
        x, sr = sf.read(args.audio, always_2d=True)
        x = resample_poly(x.mean(axis=1), 12000, sr)
        refs = []
        for filename in args.refs:
            t, hz, d = np.loadtxt(filename, delimiter=',', ndmin=2).T
            refs.append(np.c_[t, t+d, np.rint(69+12*np.log2(hz/440))])
    else:
        x, refs = control(args.seed, args.poly)
    if len(x) > 12000*120:
        parser.error('maximum clip 120 s')
    start = time.perf_counter()
    if args.basic:
        import tempfile
        from basic_pitch.inference import predict
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / 'clip.wav'
            sf.write(path, x, 12000, subtype='FLOAT')
            notes = [e[:3] for e in predict(str(path))[2]]
    else:
        notes = native(x, args.engine, 'poly' if args.poly else 'melody')
    print(len(notes), 'pred', round(time.perf_counter()-start, 3), 's')
    for ref in refs:
        print(len(ref), 'ref')
        score(ref, notes)
