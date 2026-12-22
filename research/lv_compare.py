"""Diagnostic only. Supply the scratch directory. No model or recordings in Git."""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time
import tomllib

import numpy as np
import soundfile as sf

NAMES = "C C♯ D E♭ E F F♯ G A♭ A B♭ B".split()
SUFFIX = {"maj": "", "min": "m", "min7": "m7", "min9": "m9", "min6": "m6",
          "maj6": "6", "hdim7": "m7♭5", "min7(b5)": "m7♭5", "7(b9)": "7♭9",
          "7(#9)": "7♯9", "7(b5)": "7♭5", "7(#5)": "7♯5", "aug(b7)": "7♯5",
          "(b5,b7,3)": "7♭5", "(1,b3,b5,6)": "dim7"}
COMMON = {"", "m", "7", "maj7", "m7"}


def harte(label):
    if label in ("N", "X"):
        return None, None
    root, _, suffix = label.split("/")[0].partition(":")
    if not re.fullmatch("[A-G][b#]?", root):
        raise ValueError(label)
    pc = (NAMES.index(root[0]) + root.count("#") - root.count("b")) % 12
    return pc, SUFFIX.get(suffix, suffix)


def cases(folder):
    if folder.name.startswith("jim-"):
        for row in json.loads((folder / "diagnostic.json").read_text()):
            if not row.get("label"):
                continue
            data = (folder / (row["sha256"] + ".raw")).read_bytes()
            if hashlib.sha256(data).hexdigest() != row["sha256"]:
                raise ValueError("Audio hash mismatch")
            yield np.frombuffer(data, "<f4"), [(NAMES.index(row["label"][0]), row["label"][1:])]
    else:
        start = {"diverse": 144, "styles": 120}[folder.name]
        for i in range(start, start + 6):
            layers = [np.fromfile(folder / f"{i}-{k}.raw", "<f4") for k in range(4)]
            yield sum(layers), json.loads((folder / f"{i}.json").read_text())


def score(labels, seconds, predictions):
    totals = np.zeros(7)
    totals[6] = seconds
    last = 0
    for a, b, *_ in predictions:
        if not (last <= a <= b):
            raise ValueError("Overlapping predictions")
        last = b
    for i, (root, suffix) in enumerate(labels):
        left, right = i * seconds / len(labels), (i + 1) * seconds / len(labels)
        index = 0 if suffix in COMMON else 2
        totals[index + 1] += right - left
        for a, b, pc, quality in predictions:
            span = max(0, min(b, right) - max(a, left))
            totals[5] += span * (pc is not None)
            totals[4] += span * (pc == root)
            totals[index] += span * (pc == root and quality == suffix)
    return totals


NODE = """
const model=require(process.argv[1]),fs=require('fs');
for(const p of process.argv.slice(2)){
 const b=fs.readFileSync(p);
 const start=performance.now();
 const result=model.analyze(new Float32Array(b.buffer,b.byteOffset,b.length/4),12000,'extended');
 console.log(JSON.stringify([(performance.now()-start)/1000,result.chords]));
}
"""


def compare(session, folder, tmp):
    inputs = list(cases(folder))
    for i, (x, _) in enumerate(inputs):
        x.tofile(tmp / f"{i}.raw")
        sf.write(tmp / f"{i}.wav", x, 12000, subtype="FLOAT")
    engine = Path(__file__).resolve().parents[1] / "dist/analyzer.js"
    local = subprocess.check_output(["node", "-e", NODE, engine,
                                     *(tmp / f"{i}.raw" for i in range(len(inputs)))], text=True)
    rows = [json.loads(line) for line in local.splitlines()]
    for name in ("extended", "submission", "full"):
        totals = np.zeros(7)
        elapsed = 0
        for i, (x, labels) in enumerate(inputs):
            if name == "extended":
                cost, segments = rows[i]
                elapsed += cost
                pred = [(s["start"], s["end"], s["root"], s["name"][len(NAMES[s["root"]]):]
                         if s["root"] is not None else None) for s in segments]
            else:
                t = time.perf_counter()
                segments = session.infer(tmp / f"{i}.wav", chord_dict_name=name)
                elapsed += time.perf_counter() - t
                pred = [(s["start_time"], s["end_time"], *harte(s["chord"])) for s in segments]
            totals += score(labels, len(x) / 12000, pred)
        c, ct, z, zt, root, covered, duration = totals
        def pct(n, d=duration):
            return round(100 * n / d, 2) if d else None
        print(json.dumps(dict(group=folder.name, model=name, n=len(inputs), seconds=round(duration, 2),
                              common=pct(c, ct), complex=pct(z, zt), exact=pct(c+z),
                              root=pct(root), coverage=pct(covered), runtime=round(elapsed, 2))), flush=True)


def main(base, groups):
    os.environ["TORCH_FORCE_WEIGHTS_ONLY_LOAD"] = "1"
    start = time.perf_counter()
    import lv_chordia
    from lv_chordia.mir.common import WEIGHTS_PATH
    package = Path(lv_chordia.__file__).resolve().parent
    config = tomllib.loads((package / "config/checkpoints.toml").read_text())
    artifacts = config["models"]["lv_chordia"]["artifacts"]
    if len({a["name"] for a in artifacts}) != 5:
        raise ValueError("Expected five checkpoints")
    for entry in artifacts:
        data = (Path(WEIGHTS_PATH) / entry["name"]).read_bytes()
        if hashlib.sha256(data).hexdigest() != entry["sha256"]:
            raise ValueError("Checkpoint hash mismatch")
    with lv_chordia.LVChordiaSession(device="cpu") as session, tempfile.TemporaryDirectory() as tmp:
        print("load_s", round(time.perf_counter()-start, 2), flush=True)
        for group in groups or ["diverse", "styles", "jim-dev", "jim-val"]:
            compare(session, base / group, Path(tmp))


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve(), sys.argv[2:])
