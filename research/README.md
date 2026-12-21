# Guitar-tion 0.8.0

Los dos modelos se ejecutan en el worker de audio. Los pesos están integrados en analyzer.js. La máscara usa 12 neuronas ocultas y tres salidas. La clasificación de notas usa 24 neuronas ocultas y complementa los picos entre MIDI 40 y 80. Fuera de ese rango se conserva el análisis espectral. Los modelos se ajustaron con un presupuesto fijo de épocas. No se comprobó la convergencia.

## Reproducción

Usa FluidSynth, TimGM6mb, Python con NumPy, SciPy y scikit-learn, y Node. Desde el directorio del proyecto, ejecuta en una copia de trabajo y guarda los pesos fuera de dist.

```sh
python research/render.py /tmp/corpus
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
python research/train.py /tmp/corpus mask 12 22
python research/train.py /tmp/corpus notes 24 38
node research/validate.cjs /tmp/corpus
python research/render.py /tmp/unseen --chords
node research/chords.cjs /tmp/unseen
git show 0e9b2fbcaf48ff630da0083214d550b368a817eb:dist/analyzer.js >/tmp/v73.js
ENGINE=/tmp/v73.js node research/validate.cjs /tmp/corpus
ENGINE=/tmp/v73.js node research/chords.cjs /tmp/unseen
```

El entrenamiento genera mask.json y notes.json, correspondientes a las constantes MASK_MODEL y NOTE_MODEL. Las pruebas usan los pesos integrados. Los casos 0 a 39 entrenan los modelos. Del 40 al 47 se evalúan mezclas nuevas con el mismo banco de sonidos. Cada caso tiene el mismo peso. El F1 de notas compara alturas MIDI del acompañamiento aislado cada 50 ms con los intervalos de las notas programadas. La coincidencia exacta exige todo el conjunto y cuenta silencios. La separación mide la mejora de la relación señal a error respecto a usar la mezcla como estimación de cada capa, sin normalización de escala. Los acordes se puntúan por raíz e intervalos, sin exigir el bajo de inversión.

Estos datos no miden la precisión en grabaciones comerciales, teléfonos ni voces cantadas. Las tres capas son aproximaciones mono a 12 kHz. El modelo tonal agrupa acompañamiento y melodía. Puede asignar una guitarra grave al bajo o un ataque a la percusión.

## Guitar-tion 0.8.1

El modelo de cuatro capas usa 24 entradas y 32 neuronas ocultas. El clasificador armónico aplica la misma red de 96 neuronas a doce fundamentales candidatas. El orden de las calidades se conserva como una lista de pares en EXTENDED. No convertir a objeto JS porque las claves numéricas se reordenan. Se conserva el modelo de notas anterior.

Con /tmp/corpus generado como arriba, usar los siguientes comandos. El entrenamiento tiene un número fijo de épocas y no se verificó convergencia.

```sh
python research/styles.py /tmp/styles
python research/split.py /tmp/styles split2 32 42
python research/harmonic.py /tmp/styles
git show 2ab282b744f69ae608be63b53859c701aecca4ac:dist/analyzer.js >/tmp/base80.js
ENGINE=/tmp/base80.js node research/compare.cjs /tmp/styles mix 126 137
node research/compare.cjs /tmp/styles extended 126 137
```

Los pesos de split2.json y harm96.json se integran en MASK_MODEL y HARM_MODEL. El separador usa 75 arreglos nuevos y 25 del corpus previo. El clasificador usa 120 arreglos nuevos y sus variantes. Se compararon dos tamaños por modelo en los casos 120 a 125. Los casos 126 a 137 son cuatro variaciones de una progresión por estilo, en orden jazz, bossa nova y tango. El acompañamiento a veces omite la fundamental y el bajo la aporta. Se utiliza el mismo banco virtual que durante el entrenamiento.

La salida indica porcentaje de raíz y calidad correctas, porcentaje de raíz correcta y mejora en dB para conjunto tonal, bajo, percusión, acompañamiento y melodía. Las últimas dos columnas de la versión anterior usan la capa tonal completa como referencia de partida. La exactitud compara 20 posiciones por acorde sin puntuar inversiones. El perfil especializado obtuvo 1003 de 1600 en el conjunto general junto a 1094 del perfil general. Para probar el perfil especializado en ese conjunto, elegir extended en vez de mix en research/chords.cjs.
