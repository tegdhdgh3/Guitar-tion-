# Reproducción desde la raíz del proyecto
Requisitos de investigación en research/README.md. Entrenar en un directorio temporal, manteniendo types.json en el orden de Python. La aplicación distribuida ya incluye los pesos.

```sh
node --test tests/*.test.cjs
python tests/score_import.py
cp research/baselines/v0.8.1-analyzer.js /tmp/base81.js
python research/diverse.py /tmp/diverse
python research/styles.py /tmp/styles
python research/render.py /tmp/corpus
GT_SEED=882104 python research/render.py /tmp/newset
root=$PWD
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
(cd /tmp && python "$root/research/universal.py" /tmp/diverse && python "$root/research/role82.py" /tmp/diverse role82 40 32)
python research/embed.py dist/analyzer.js /tmp/diverse/types.json /tmp/harm64.json /tmp/role82.json /tmp/check.js
node research/measure.cjs /tmp/diverse 150 167 /tmp/base81.js ../dist/analyzer.js
FAST=1 node research/measure.cjs /tmp/styles 126 137 /tmp/base81.js ../dist/analyzer.js
for e in /tmp/base81.js ../dist/analyzer.js; do
 ENGINE=$e NOTES=1 node research/validate.cjs /tmp/newset 0 15
 ENGINE=$e NOTES=1 node research/validate.cjs /tmp/corpus
done
```

Para una pista privada decodificada por FFmpeg en mono f32le a 12000 Hz, ejecutar `node research/recording.cjs ../dist/analyzer.js /tmp/input.raw`. No versionar el audio. La prueba de imagen usa Pillow y PyMuPDF y verifica el reconocimiento del PNG original y su equivalente PDF rasterizado. Falta la comprobación interactiva con PDF.js y Android.

El modelo armónico usa 144 arreglos diversos y los primeros 84 de styles. El separador usa 72 diversos pares y 72 de styles, con 648000 muestras espectrales. Desarrollo en diverse 144–149 y styles 120–125. Ajuste de notas sobre casos de entrenamiento 32–39. Se alcanzaron los límites de épocas sin demostrar convergencia.
