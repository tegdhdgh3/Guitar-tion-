"""External, local CPU diagnostic only. No application downloads or uploaded audio."""
from pathlib import Path
import hashlib
import json
import sys
import time

import numpy as np
import onnxruntime as ort
from scipy.signal import resample_poly
from events import score

MODEL_SHA = "a77be8262d3742ce4d9e7d29146d8b17f5755650a7d2aee952bf5bf5ed190ac4"
STEP = 512/16000
SCALE = [48, 52, 55, 60, 64, 67, 72, 76]


def load(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != MODEL_SHA:
        raise ValueError("Unexpected model")
    options = ort.SessionOptions()
    options.intra_op_num_threads = options.inter_op_num_threads = 1
    return ort.InferenceSession(str(path), options, providers=["CPUExecutionProvider"])


def decode(session, x, delay):
    duration = len(x)/12000
    audio = resample_poly(x, 4, 3).astype("f")
    blocks = np.pad(audio, (0, -len(audio) % 512 + 12*512)).reshape(-1, 512)
    tensors = session.get_inputs()[2:]
    state = {a.name: np.zeros(a.shape, dtype="int64" if a.type=="tensor(int64)" else "f")
             for a in tensors}
    active = {}
    events = []
    previous = np.zeros(88, dtype=int)
    for i, block in enumerate(blocks):
        output = session.run(None, {**state, "audio_chunk": block[None],
                                    "reset": np.array([i == 0])})
        state = {a.name: value for a, value in zip(tensors, output[2:], strict=True)}
        current = state["previous_output"].reshape(-1) if output[1].item() else np.zeros(88, int)
        t = min(duration, max(0, (i+1)*STEP-delay))
        for key in np.flatnonzero(current != previous):
            midi = int(key)+21
            attack = current[key] == 4 or (current[key] == 3 and previous[key] < 3)
            if (attack or current[key] <= 1) and midi in active:
                start = active.pop(midi)
                if t > start:
                    events.append([start, t, midi])
            if attack and t < duration:
                active[midi] = t
        previous = current
    events.extend([start, duration, midi] for midi, start in active.items())
    return sorted(events)


def calibrate(session):
    x = np.zeros(12000*len(SCALE), dtype="f")
    for i, midi in enumerate(SCALE):
        t = np.arange(7200)/12000
        phase = 2*np.pi*440*2**((midi-69)/12)*t
        start = 12000*i+2400
        x[start:start+len(t)] = .2*np.exp(-3*t)*(np.sin(phase)+.4*np.sin(2*phase)+.2*np.sin(3*phase))
    events = decode(session, x, 0)
    offsets = []
    for i, midi in enumerate(SCALE):
        starts = [a for a, _, m in events if i <= a < i+1 and m == midi]
        if starts:
            offsets.append(round(starts[0]-i-.2, 6))
    print("calibration", offsets)
    if len(offsets) < 6:
        raise ValueError("Not enough calibration attacks")
    return float(np.median(offsets))


def evaluate(session, index, delay):
    predicted, reference, pedal = [], [], []
    tic = time.monotonic()
    for i, row in enumerate(json.loads(index.read_text())):
        sha = row["sha256"]
        data = (index.parent / (sha+".raw")).read_bytes()
        if hashlib.sha256(data).hexdigest() != sha:
            raise ValueError("PCM mismatch")
        events = decode(session, np.frombuffer(data, "<f4"), delay)
        print(row["piece"], len(events), flush=True)
        score(row["poly"], events)
        for dest, source in [(predicted, events), (reference, row["poly"]), (pedal, row.get("pedal", []))]:
            dest.extend([[a+40*i, b+40*i, m] for a,b,m in source])
    print("total", len(predicted), round(time.monotonic()-tic, 2), "s")
    score(reference, predicted)
    if len(pedal) == len(reference):
        print("pedal diagnostic only")
        score(pedal, predicted)


if __name__ == "__main__":
    model = load(Path(sys.argv[1]))
    if len(sys.argv) == 2:
        print("delay seconds", calibrate(model))
    else:
        evaluate(model, Path(sys.argv[2]), float(sys.argv[3]))
