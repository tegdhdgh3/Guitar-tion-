"""Read-only, local diagnostics for public sources, never an acceptance manifest."""
import csv
from collections import Counter
import json
import math
from pathlib import Path
import re
import subprocess
import sys

import yaml


def pitch(label):
    match = re.fullmatch(r"([A-G])([b#]?)", label)
    if not match:
        raise ValueError(label)
    return ("C D EF G A B".index(match[1]) + label.count("#") - label.count("b")) % 12


def movement(events):
    counts = [0] * 12
    previous = None
    for event in events:
        start, duration, label = (event[k] for k in ("time", "duration", "value"))
        if not (math.isfinite(start) and start >= 0 and math.isfinite(duration) and duration > 0):
            raise ValueError("Invalid chord time")
        if label in ("N", "X"):
            previous = None
            continue
        root = pitch(re.split(r"[:/]", label)[0])
        if previous and abs(previous[0] - start) <= .001 and root != previous[1]:
            counts[(root - previous[1]) % 12] += 1
        previous = (start + duration, root)
    return counts


def choco(base):
    result = {}
    for name in ("isophonics", "billboard", "jaah", "rock-corpus"):
        folder = base / "partitions" / name / "choco/jams"
        counts, labels, roman = [0] * 12, 0, 0
        for i in range(3):
            jams = json.loads((folder / f"{name}_{i}.jams").read_text())
            for ann in jams["annotations"]:
                if ann["namespace"] == "chord_roman":
                    roman += len(ann["data"])
                if ann["namespace"] != "chord" or jams["sandbox"]["type"] != "audio":
                    continue
                if ann["annotation_metadata"]["data_source"] != "expert_human":
                    raise ValueError("Unreviewed harmony")
                counts = [a+b for a, b in zip(counts, movement(ann["data"]))]
                labels += len(ann["data"])
        result[name] = dict(absolute=labels, roman=roman, steps=counts)
    return result


def medley(base):
    data = base / "medleydb/data"
    rows = []
    for track in ("AmarLal_Rest", "MusicDelta_80sRock", "MusicDelta_BebopJazz", "MusicDelta_Beethoven"):
        meta = yaml.safe_load((data / f"Metadata/{track}_METADATA.yaml").read_text())
        path = data / f"Annotations/Melody/Melody2/{track}_MELODY2.csv"
        last, voiced, frames = -1, 0, 0
        with path.open() as f:
            for t, hz in csv.reader(f):
                t, hz = float(t), float(hz)
                if not (math.isfinite(t) and t > last and math.isfinite(hz) and hz >= 0):
                    raise ValueError("Invalid MELODY2")
                last = t
                frames += 1
                voiced += hz > 0
        if not voiced or not meta["stems"]:
            raise ValueError("Missing melody or stems")
        rows.append(dict(style=meta["genre"], stems=len(meta["stems"]), frames=frames, voiced=voiced))
    return rows


def fma_keys(path):
    result = {}
    with path.open() as f:
        rows = csv.reader(f)
        for key, _, label in rows:
            if label == "key_and_mode" and key in ("", "track_id"):
                continue
            root, mode = label.split()
            track = int(key)
            if track in result or mode not in ("Major", "minor"):
                raise ValueError("Duplicate track or invalid mode")
            result[track] = (pitch(root), mode)
    return result


def audio(path, channels):
    # Mix hex pickup channels equally, without LFE/surround weighting.
    pan = "pan=mono|c0<" + "+".join(f"c{i}" for i in range(channels))
    pcm = subprocess.check_output(["ffmpeg", "-loglevel", "error", "-i", path, "-af", pan,
                                   "-ar", "12000", "-f", "f32le", "-"])
    script = """
    const b=require('fs').readFileSync(0);
    const x=new Float32Array(b.buffer,b.byteOffset,b.length/4);
    if(!x.every(Number.isFinite)||!x.some(Boolean))throw Error('Invalid input');
    const {duration,key,tempo,chords}=require(process.argv[1]).analyze(x,12000,'extended');
    console.log(JSON.stringify({duration,key,tempo,chords}));
    """
    engine = Path(__file__).resolve().parents[1] / "dist/analyzer.js"
    return json.loads(subprocess.check_output(["node", "-e", script, engine], input=pcm))


def guitarset(folder):
    result = []
    for style, bpm, key in [("Funk2", 119, "G"), ("Jazz3", 137, "Eb")]:
        r = audio(folder / f"00_{style}-{bpm}-{key}_comp_hex_cln.wav", 6)
        pulse = (r["tempo"] or {}).get("bpm")
        result.append(dict(style=style, seconds=round(r["duration"], 2), nominal=bpm, estimated=pulse,
                           tempoHit=pulse is not None and abs(pulse-bpm) <= .03*bpm,
                           tonicHit=(r["key"] or {}).get("root") == pitch(key)))
    return result


def slakh(folder):
    a, b = [audio(folder / f"{name}_00499.mp3", 2) for name in ("slakh", "flakh")]
    if abs(a["duration"] - b["duration"]) > .01:
        raise ValueError("Different lengths")
    duration = min(a["duration"], b["duration"])
    same_root = same_name = 0
    for x in a["chords"]:
        for y in b["chords"]:
            span = max(0, min(x["end"], y["end"]) - max(x["start"], y["start"]))
            if x["root"] is not None and x["root"] == y["root"]:
                same_root += span
                if x["name"] == y["name"]:
                    same_name += span
    return dict(seconds=round(duration, 2), rootAgreement=round(same_root/duration, 4),
                chordAgreement=round(same_name/duration, 4))


if __name__ == "__main__":
    base = Path(sys.argv[1])
    keys = fma_keys(base / "fma_keys/keys.csv")
    print(json.dumps(dict(choco=choco(base / "choco"), medley=medley(base / "medleydb"),
                          fma=dict(tracks=len(keys), classes=len(set(keys.values())),
                                   modes=Counter(m for _, m in keys.values())),
                          guitarset=guitarset(base / "Guitario-v2/song_examples"),
                          slakh=slakh(base / "Slakh/audio")), indent=2))
