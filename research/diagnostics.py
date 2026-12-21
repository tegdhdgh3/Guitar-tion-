"""Build local diagnostic excerpts, without copying media to the app."""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly


def prepare(root, out, noisy):
    out.mkdir(parents=True, exist_ok=True)
    rows = []
    def add(path, **annotations):
        x, sr = sf.read(path, always_2d=True)
        seconds = len(x)/sr
        if 'label' in annotations and not .5 <= seconds <= 4:
            print('excluded', path.name, seconds)
            return
        # Millisecond annotations can extend past the recording by one tick.
        for note in annotations.get("poly", []):
            if seconds < note[1] <= seconds+.002:
                print('clipped final note by', note[1]-seconds)
                note[1] = seconds
        # The hex pickup contains six isolated strings, not a surround mix.
        x = resample_poly(x.mean(axis=1), 12000, sr).astype('<f4')
        if not np.isfinite(x).all() or not x.any():
            raise ValueError(path)
        key = hashlib.sha256(x.tobytes()).hexdigest()
        if any(row['sha256']==key for row in rows):
            print('duplicate', path.name)
            return
        x.tofile(out / (key+'.raw'))
        rows.append(dict(sha256=key, **annotations))

    folder = 'Other_Instruments/Guitar' if noisy else 'Guitar_Only'
    corpus = root / 'Chord-Recognition/Dataset/jim2012Chords' / folder
    for name in 'a am bm c d dm e em f g'.split():
        for i in range(1,11 if noisy else 21):
            add(corpus / name / f'{name}{i}.wav', label=name.capitalize())
    if not noisy:
        samples = root / 'madmom/tests/data'
        ref = np.loadtxt(samples/'annotations/stereo_sample.notes')
        add(samples/'audio/stereo_sample.wav', poly=np.c_[ref[:,0],ref[:,0]+ref[:,2],ref[:,1]].tolist())
        add(samples/'audio/sample.wav', bpm=87.5, meter='4/4')
        for title in ['00_Funk2-119-G_comp','00_Jazz3-137-Eb_comp']:
            add(root/'Guitario-v2/song_examples'/(title+'_hex_cln.wav'),
                bpm=int(title.split('-')[1]),tonic=7 if 'Funk' in title else 3)
    (out / 'diagnostic.json').write_text(json.dumps(rows))
    print('included',len(rows))


if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('root',type=Path)
    parser.add_argument('out',type=Path)
    parser.add_argument('--noisy',action='store_true')
    args=parser.parse_args()
    prepare(args.root,args.out,args.noisy)
