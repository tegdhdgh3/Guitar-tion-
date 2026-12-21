"""Local Spleeter experiment. No uploads or automatic model download."""
import argparse
import os
import subprocess
import time
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly

ORDER = ('other', 'bass', 'drums', 'vocals')


def separator():
    folder = Path(os.environ['MODEL_PATH']) / '4stems'
    for name in ('checkpoint', 'model.data-00000-of-00001', 'model.index'):
        if not (folder / name).is_file():
            raise FileNotFoundError(folder / name)
    from spleeter.separator import Separator
    return Separator('spleeter:4stems', multiprocess=False)


def infer(model, stereo):
    # Limit peak memory. Keep the center, with two seconds of context per side.
    rate = 44100
    chunks = []
    for start in range(0, len(stereo), 10*rate):
        end = min(len(stereo), start+10*rate)
        a, b = max(0, start-2*rate), min(len(stereo), end+2*rate)
        out = model.separate(stereo[a:b])
        chunks.append(np.stack([out[key][start-a:end-a] for key in ORDER]))
    result = np.concatenate(chunks, axis=1)
    if result.shape != (4, *stereo.shape) or not np.isfinite(result).all():
        raise ValueError('invalid stem shape or values')
    return result


def export(audio, folder):
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-nostdin', '-protocol_whitelist',
                                   'file,pipe', '-i', str(audio.resolve()), '-t', '121',
                                   '-f', 'f32le', '-ar', '44100', '-ac', '2', '-'])
    stereo = np.frombuffer(raw, '<f4').reshape(-1, 2)
    if not 22050 <= len(stereo) <= 120*44100:
        raise ValueError('Seleccione una grabación local de 0,5 a 120 segundos')
    folder.mkdir(exist_ok=False)
    layers = infer(separator(), stereo)
    scale = 32767 / max(1., np.abs(layers).max())
    for key, layer in zip(ORDER, layers):
        wavfile.write(folder / (key+'.wav'), 44100, np.rint(layer*scale).astype('<i2'))


def sisdr(ref, est):
    x, y = ref.astype(float), est.astype(float)
    x -= x.mean()
    y -= y.mean()
    if not x.any() or not y.any():
        raise ValueError('SI-SDR undefined on silence')
    projected = x * (x @ y) / (x @ x)
    return 10*np.log10((projected @ projected) / np.sum((y-projected)**2))


def compare(model, prefix, vocal):
    # Hybrid, not a real multitrack. The same 12 kHz mono mixture feeds both models.
    parts = [np.fromfile(f'{prefix}-{j}.raw', '<f4') for j in range(3)]
    sr, voice = wavfile.read(vocal)
    v = resample_poly(voice.astype('f'), 12000, sr)
    n = min(len(parts[0]), len(v))
    refs = np.stack([p[:n] for p in parts]+[.045*v[:n]/v[:n].std()])
    mix = refs.sum(axis=0, dtype='f')
    start = time.perf_counter()
    code = """
    const b=require('fs').readFileSync(0);
    const x=new Float32Array(b.buffer,b.byteOffset,b.length/4);
    for(const y of require('./dist/analyzer').separate(x,12000))
      process.stdout.write(Buffer.from(y.buffer,y.byteOffset,y.byteLength))
    """
    raw = subprocess.check_output(['node', '-e', code], input=mix.tobytes())
    local = np.frombuffer(raw, '<f4').reshape(4, n)
    middle = time.perf_counter()
    stereo = np.repeat(resample_poly(mix, 147, 40)[:, None], 2, axis=1)
    sp = resample_poly(infer(model, stereo).mean(axis=2), 40, 147, axis=1)[:, :n]
    print(prefix, 'duration/local/sp', n/12000, middle-start, time.perf_counter()-middle)
    for ref, a, b, name in zip(refs, local, sp, ORDER):
        base = sisdr(ref, mix)
        print(name, *(round(v, 3) for v in (base, sisdr(ref,a)-base, sisdr(ref,b)-base)))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('audio', type=Path)
    command = parser.add_mutually_exclusive_group(required=True)
    command.add_argument('--out', type=Path)
    command.add_argument('--compare', nargs='+')
    args = parser.parse_args()
    if args.out:
        export(args.audio, args.out)
    else:
        engine = separator()
        for prefix in args.compare:
            compare(engine, prefix, args.audio)
