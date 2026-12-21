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

## Protocolo Cloud previo a los cambios
- Comparar contra f913696. En diverse 144–149 y styles 120–125 desarrollar, congelar antes de repetir 150–167 y 126–137. Exigir mejora de duración exacta raíz+calidad en ambos corpus sin degradar los dos grupos para activar cambios armónicos. Informar raíz, cobertura, resultados por estilo y coste. Rechazar cambios que fuercen silencio o sustituyan evidencia fuerte.
- Eventos monofónicos y polifónicos por separado, MIDI original al semitono más cercano, emparejamiento máximo uno a uno, inicio ±50 ms, final ±máx(50 ms, 20 % de duración), P/R/F1 con y sin final. Para activar cambios exigir ganancia de F1 completo en desarrollo y confirmación, sin perder la secuencia de la muestra. Vocadito 1 se usa como diagnóstico con dos anotaciones, nunca como prueba de aceptación.
- Objetivos independientes según ACCEPTANCE.md. Tonalidad exacta por tónica y modo, compás exacto, cambios ±1 s y BPM ±3 %. Digitación por porcentaje de alturas reproducidas, acordes tocables y cambios de posición. OMR por F1 de símbolo y altura tras rasterización. Medir desfase p95, restauración sin pérdida y latencia por segundo de audio. Separación por SI-SDR y Δ frente a mezcla en fuentes activas, fuga de fuentes ausentes, error de reconstrucción y F1 posterior.

## Comprobación al reanudar
Desde la raíz, ejecutar `node --test tests/*.test.cjs`, `python tests/score_import.py` y `node tests/mixer.browser.cjs`. Esta última requiere Playwright, /usr/bin/chromium y permiso de escucha en loopback. Emula 360 × 740 táctil y verifica importación, mezcla, mute, solo, búsqueda, transcripción y restauración con red y sin ella. Con STEM_DIR se añaden los cuatro archivos de Spleeter. El test de línea temporal comprueba que pedir 180 s limita la selección a 120 s sin recortar los 196 s de armonía.

Consultar [research/CLOUD.md](research/CLOUD.md) para las mediciones por intervalo, revisión contextual, eventos y SI-SDR. El script histórico measure.cjs con FAST=1 omite separación y muestra NaN en esas columnas. No interpretarlas como mediciones.
