# Reproducir el ciclo de audio en CPU

Trabajar desde la raíz en Bash. Los comandos usan un directorio hermano, nunca servido con la aplicación. En esta instancia ya están los directorios de investigación. Omitir descargas y generación si se conservan. Python 3.12, Node 24, FluidSynth (biblioteca libfluidsynth.so.3), TimGM6mb y FFmpeg. Las pruebas de la PWA no dependen de los modelos externos.

## Armonía

```sh
D=$(realpath -m ../scratch)
mkdir -p "$D"
git show f913696:dist/analyzer.js > "$D/base82.js"
python research/diverse.py "$D/diverse"
python research/styles.py "$D/styles"
for spec in 'diverse 144 149' 'styles 120 125' 'diverse 150 167' 'styles 126 137'
do
  node research/duration.cjs "$D"/$spec "$D/base82.js" dist/analyzer.js
  CONTEXT=general node research/duration.cjs "$D"/$spec dist/analyzer.js
  CONTEXT=style node research/duration.cjs "$D"/$spec dist/analyzer.js
done
node research/measure.cjs "$D/diverse" 150 167 "$D/base82.js" ../dist/analyzer.js
```

El perfil extended predeterminado conserva su penalización temporal. La segunda pasada experimental revisa alternativas cercanas con apoyo cromático y de bajo. Considera movimiento de quinta, ii–V–I en jazz y bossa y resolución de dominante a menor en el escenario de tango. El nombre de la carpeta styles y el índice del caso suministran la etiqueta del generador. No se estima género. La síncopa, anticipaciones y patrones de bajo cambian entre plantillas de styles.py. No se han validado como variables predictoras. Una séptima de dominante puede ser estable en blues, por lo que la presencia de una séptima no exige resolución. Probar también blues de doce compases, pulsos desplazados, mezclas de estilos y cadencias evitadas antes de dar más peso al contexto.

Referencias de trabajo: [modelos de duración y lenguaje](https://arxiv.org/abs/1808.05335), [armonía de blues](https://human.libretexts.org/Bookshelves/Music/Music_Theory/Open_Music_Theory_2e_%28Gotham_et_al.%29/06%3A_Jazz/6.08%3A_Blues_Harmony), [patrones latinos](https://hub.yamaha.com/keyboards/k-how-to/exploring-latin-rhythms/), [Blue Bossa](https://www.jazzguitar.be/blog/blue-bossa-chords/).

## Notas reales y controles

El diagnóstico usa [Vocadito v3](https://zenodo.org/records/5578807), Bittner, Pasalo, Bosch, Meseguer Brocal y Rubinstein, CC BY 4.0. Audio 1 con notas A1 y A2 distribuido en las pruebas de mirdata. Se remuestrea a mono 12 kHz y se redondea la altura a MIDI. Los tres MD5 coincidieron con el índice de muestra de mirdata. No usar las miniaturas de GuitarSet de esa biblioteca como referencia acústica. Se necesita el [conjunto completo](https://github.com/marl/GuitarSet).

```sh
git clone --filter=blob:none --no-checkout https://github.com/mir-dataset-loaders/mirdata.git "$D/mirdata"
git -C "$D/mirdata" checkout 956cc12f6b9530ab5c9fd9a9af74bc6ad8813eac -- tests/resources/mir_datasets/vocadito
V="$D/mirdata/tests/resources/mir_datasets/vocadito"
md5sum "$V"/Audio/vocadito_1.wav "$V"/Annotations/Notes/vocadito_1_notesA*.csv
git clone https://github.com/spotify/basic-pitch.git "$D/basic-pitch"
git -C "$D/basic-pitch" checkout fa5997af0a8210982619003269994a1be25eddf3
python -m venv "$D/bp"
"$D/bp/bin/python" -m pip install numpy==2.3.5 scipy==1.17.0 soundfile==0.14.0 mir_eval==0.8.2 onnxruntime==1.32.0 librosa==1.0.1 pretty_midi==0.2.11 resampy==0.4.3
export PYTHONPATH="$D/basic-pitch"
P="$D/bp/bin/python"
for opts in "--engine $D/base82.js" "--engine dist/analyzer.js" "--basic"
do
  "$P" research/events.py $opts --audio "$V/Audio/vocadito_1.wav" --refs "$V"/Annotations/Notes/vocadito_1_notesA*.csv
  "$P" research/events.py $opts --seed 410
  "$P" research/events.py $opts --seed 917
  "$P" research/events.py $opts --seed 917 --poly
done
GT_SEED=882104 python research/render.py "$D/newset"
for engine in "$D/base82.js" "$PWD/dist/analyzer.js"
do
  "$P" research/events.py --engine "$engine" --seed 1527 --poly
  ENGINE="$engine" NOTES=1 node research/validate.cjs "$D/newset" 16 31
done
```

[Basic Pitch](https://github.com/spotify/basic-pitch) usa aquí ONNX con umbrales predeterminados. El modelo TS queda pendiente de medir en móvil. Las anotaciones CSV son inicio en segundos, Hz y duración en segundos. No usar predicciones del modelo como referencia.

## Separación fuera del navegador

[Demucs](https://github.com/facebookresearch/demucs) tiene una variante de seis fuentes con guitarra y piano. El servidor de pesos está bloqueado. Se ensayó [Spleeter](https://github.com/deezer/spleeter) con TensorFlow CPU y los pesos oficiales de cuatro fuentes. Entorno separado por incompatibilidad de Python y NumPy. Ejecutar la preparación solo una vez en un directorio nuevo.

```sh
git clone https://github.com/deezer/spleeter.git "$D/spleeter"
git -C "$D/spleeter" checkout 6f2c8a2e283914faa544631430f65b793f1b1218
export UV_CACHE_DIR="$D/uvcache" UV_PYTHON_INSTALL_DIR="$D/python"
uv venv --python 3.11 "$D/sp"
uv pip install --python "$D/sp/bin/python" tensorflow-cpu==2.12.1 'numpy<1.25' 'scipy<1.12' norbert httpx ffmpeg-python 'pandas<2' 'typer<0.4'
(
  set -e
  cd "$D"
  curl -fsSL https://github.com/deezer/spleeter/releases/download/v1.4.0/4stems.tar.gz -o 4stems.tar.gz
  echo '3adb4a50ad4eb18c7c4d65fcf4cf2367a07d48408a5eb7d03cd20067429dfaa8  4stems.tar.gz' | sha256sum -c -
  mkdir -p pretrained_models/4stems
  tar -xf 4stems.tar.gz -C pretrained_models/4stems checkpoint model.data-00000-of-00001 model.index model.meta
)
```

Para reanudar con los recursos ya instalados, usar directamente este bloque. La carpeta de salida debe ser nueva. Elegir un WAV o audio local de 0,5 a 120 s. Para importar en el mezclador seleccionar el mismo intervalo o usar la pieza completa si coincide la duración. Las cuatro salidas estéreo comparten ganancia. El modelo recibe bloques de 10 s con hasta 2 s de contexto a cada lado.

```sh
D=$(realpath ../scratch)
export MODEL_PATH="$D/pretrained_models" PYTHONPATH="$D/spleeter"
export TF_NUM_INTEROP_THREADS=1 TF_NUM_INTRAOP_THREADS=2 OPENBLAS_NUM_THREADS=1
V="$D/mirdata/tests/resources/mir_datasets/vocadito"
"$D/sp/bin/python" research/stems.py "$V/Audio/vocadito_1.wav" --compare "$D"/diverse/{151,152,153}
"$D/sp/bin/python" research/stems.py dist/sample-mix.wav --out "$D/demo-stems"
STEM_DIR="$D/demo-stems" node tests/mixer.browser.cjs
```

El comparador híbrido usa el WAV mono de Vocadito 1, ajusta su desviación a 0,045 y recorta las fuentes a la duración compartida. Imprime SI-SDR de la mezcla y las dos mejoras en dB por fuente. La entrada de Spleeter se duplica en estéreo a 44,1 kHz y las salidas vuelven a mono a 12 kHz. Las cifras no describen su rendimiento con estéreo original.

### Comparar LV-Chordia en CPU
Usar Python 3.12 aislado con torch 2.10.0+cpu del índice CPU oficial, numpy 2.5.5, soundfile 0.14.0, librosa 1.0.1, pretty-midi 0.2.11.post0 y pydub 0.25.1. El código y los cinco pesos se leen desde [openmirlab/lv-chordia](https://github.com/openmirlab/lv-chordia/tree/91f77c5f829cf5839b7a28af84728153eebd7a53), revisión MIT fijada fuera de Git. Conservar los hashes declarados en config/checkpoints.toml. La lectura se restringe a pesos. PyTorch 2.16 rechazó el formato antiguo en ese modo. Evitar la carga sin restricciones.

Tras preparar diverse, styles, jim-dev y jim-val según TESTS.md, definir D como ruta absoluta de trabajo. En Cloud se usó la carpeta lv-torch para aislar la versión CPU del resto del entorno. Puede omitirse si el entorno ya contiene 2.10.0+cpu.

```sh
D=$(realpath ../scratch)
PYTHONPATH="$D/lv-torch:$D/lv-chordia" OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 \
  TORCH_FORCE_WEIGHTS_ONLY_LOAD=1 "$D/lv-env/bin/python" research/lv_compare.py "$D"
```

Se puede añadir un grupo al final para repetir solo ese diagnóstico. El programa verifica los cinco SHA-256 y los PCM de JIM, genera WAV flotantes temporales y analiza los mismos datos con el código local. No entrega audio ni predicciones al evaluador de aceptación.
