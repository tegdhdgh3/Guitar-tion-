"""Prepare a fixed development or confirmation excerpt of acoustic piano outside Git."""
from bisect import bisect_right
import hashlib
import json
from pathlib import Path
import subprocess
import sys

import numpy as np

GROUPS = {
    "vienna": ("Chopin_op10_no3_p01", "Chopin_op38_p02", "Mozart_K331_1st-mov_p03",
               "Schubert_D783_no15_p04"),
    "duration": ("Beethoven_Piano_Sonatas_5-1_Colafelice02M", "Liszt_Transcendental_Etudes_3_Huang14M",
                 "Schumann_Toccata_DupreeF13M"),
    "second": ("Bach_Fugue_bwv_891_Duepree06M", "Chopin_Etudes_op_10_12_Bult-ItoS04M",
               "Rachmaninoff_Preludes_op_23_6_Nikiforov14M"),
    "dev": ("Bach_Fugue_bwv_858_VuV01M", "Bach_Prelude_bwv_862_Song04M",
            "Beethoven_Piano_Sonatas_10-1_Hou02M"),
    "confirm": ("Bach_Fugue_bwv_863_LeeN01M", "Bach_Prelude_bwv_873_Lisiecki13M",
                "Beethoven_Piano_Sonatas_3-2_MiyashitaM04M"),
}
SR = 12000
SECONDS = 30


def flux_offset(x, notes):
    # Positive spectral change in 5 ms hops, centered on each analysis frame.
    win = 480
    frames = np.lib.stride_tricks.sliding_window_view(np.pad(x, win//2), win)[::60]
    spectrum = np.abs(np.fft.rfft(frames*np.hanning(win), axis=1))
    flux = np.maximum(0, np.diff(np.log1p(spectrum), axis=0)).sum(axis=1)
    hits = np.unique([round(200*a) for a, _, _ in notes if .26 <= a < SECONDS-.26])
    if len(hits) < 8:
        raise ValueError("Insufficient attacks to check synchronization")
    offsets = np.arange(-50, 51)
    support = np.mean(flux[hits[:, None]+offsets], axis=0)
    return int(offsets[np.argmax(support)]) * 5


def pedal_reference(notes, controls):
    """Secondary timing only. Extend key releases under a depressed sustain pedal."""
    times = []
    for event in sorted(controls, key=lambda e: e.time):
        if event.number == 64 and (event.value >= 64) != bool(len(times) % 2):
            times.append(event.time)
    if len(times) % 2:
        times.append(float("inf"))
    next_attack = {}
    result = []
    for start, end, pitch in reversed(notes):
        pos = bisect_right(times, end)
        if pos % 2:
            end = max(end, min(SECONDS, times[pos], next_attack.get(pitch, SECONDS)))
        result.append([start, end, pitch])
        next_attack[pitch] = start
    return result[::-1]


def prepare(root, out, group):
    import pretty_midi
    if out.resolve().is_relative_to(Path(__file__).resolve().parents[1]):
        raise ValueError("Keep recordings and references outside this repository")
    out.mkdir(parents=True, exist_ok=True)
    records = []
    for name in GROUPS[group]:
        audio = root / "audio" / (name+".mp3")
        midi = root / "midi" / (name+".mid")
        data = subprocess.check_output(["ffmpeg", "-v", "error", "-i", audio, "-t", str(SECONDS),
                                        "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"])
        x = np.frombuffer(data, "<f4")
        if len(x) != SECONDS*SR or not np.isfinite(x).all() or not x.any():
            raise ValueError("Invalid recording")
        performance = pretty_midi.PrettyMIDI(str(midi))
        notes = sorted([n.start, min(SECONDS, n.end), n.pitch] for inst in performance.instruments
                       for n in inst.notes if 0 <= n.start < SECONDS)
        offset = flux_offset(x, notes)
        print(name, len(notes), "notes, flux peak", offset, "ms")
        if abs(offset) > 50:
            raise ValueError("Check MIDI timing")
        sha = hashlib.sha256(data).hexdigest()
        (out / (sha+".raw")).write_bytes(data)
        if len(performance.instruments) != 1:
            raise ValueError("Expected a single piano part")
        controls = performance.instruments[0].control_changes
        records.append(dict(piece=name, sha256=sha, poly=notes, offsetMs=offset,
                            pedal=pedal_reference(notes, controls)))
    (out / (group+".json")).write_text(json.dumps(records))


def compare_basic(index):
    import tempfile
    import time
    import soundfile as sf
    from basic_pitch.inference import predict
    from events import score

    reference, predicted = [], []
    start = time.monotonic()
    with tempfile.TemporaryDirectory() as folder:
        audio = Path(folder) / "clip.wav"
        for i, row in enumerate(json.loads(index.read_text())):
            digest = row["sha256"]
            data = (index.parent / (digest + ".raw")).read_bytes()
            if hashlib.sha256(data).hexdigest() != digest:
                raise ValueError("Changed PCM")
            sf.write(audio, np.frombuffer(data, "<f4"), SR, subtype="FLOAT")
            events = [e[:3] for e in predict(str(audio))[2]]
            print(row["piece"], len(events))
            score(row["poly"], events)
            # Disjoint time ranges prevent matches between different recordings.
            shift = i*(SECONDS + 10)
            for target, rows in [(reference, row["poly"]), (predicted, events)]:
                target.extend([[a+shift, b+shift, m] for a, b, m in rows])
    print("overall", len(predicted), round(time.monotonic()-start, 2), "s")
    score(reference, predicted)


if __name__ == "__main__":
    if sys.argv[1] == "--basic":
        compare_basic(Path(sys.argv[2]))
    else:
        prepare(Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3])
