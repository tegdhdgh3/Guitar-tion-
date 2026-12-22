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

## Segundo ciclo · protocolo antes de ajustar
Solo diagnóstico. JIM 2012, guitarra 1, archivos 1–20 de cada una de las diez tríadas, desarrollo. Validación separada en las diez tomas por acorde de Other_Instruments/Guitar, sala ruidosa. No hay identidad verificable de intérpretes ni repertorio completo. No usar como evaluación final. Aceptar tomas individuales de 0,5 a 4 s, excluir archivos largos sin correspondencia unívoca. Medir toda la duración restante, incluidos silencios y desconocidos. Comparar extended, classic y mix sin restringir el vocabulario. No alterar el perfil predeterminado si empeoran los controles previos de acordes complejos. Vocadito 1, fragmentos didácticos de madmom y ejemplos de GuitarSet son diagnósticos. No usar anotaciones deducidas del propio motor como referencia.

## Comprobación automática de aceptación

Ejecutar `node research/acceptance.cjs /ruta/manifest.json SHA256_PREVIAMENTE_REGISTRADO`. Salida JSON, código 0 si pasan las cuatro tareas, 1 si falta cobertura o no se alcanza el umbral y 2 si falta evidencia o no es válida. Sin manifiesto no se puede aprobar. Ejecutar `node --test tests/acceptance.test.cjs` para probar el propio evaluador.

1. Antes de entrenar o elegir variantes, auditar la procedencia, el consentimiento/licencia, el repertorio y la independencia, congelar las particiones y guardar el SHA-256 del manifiesto en el registro del experimento. El hash comprueba integridad. La fecha y la representatividad requieren revisión externa. Conservar los datos fuera de Git.
2. JSON con `review` (representative e independent booleanos y rationale explicando muestreo e independencia) y `tracks`. Cada pista indica split (train, validation o test), artist y piece como identificadores normalizados y sha256 del PCM mono f32le a 12 kHz. El archivo de prueba se llama HASH.raw y va junto al JSON. Evitar que versiones de una canción o intérpretes compartidos crucen particiones. Registrar también toda fuente de ajuste previa.
3. En test exigir real=true, style, source y annotation con referencia verificable. Campos de referencia opcionales según tarea: chords con filas [inicio, fin, raíz 0–11, sufijo exacto del motor], mono o poly con [inicio, fin, MIDI original], key en nomenclatura de la app, bpm, meter y modulations con [segundo, tonalidad de destino]. Tiempos en segundos desde el PCM. Máximo 600 s para armonía, 120 s por clip de notas. Para clasificar una referencia como polifónica debe haber solapamiento superior a 50 ms. No asignar nota a silencios. Usar referencias completas por clip.
4. El motor se ejecuta directamente sin leer predicciones. Se puntúan los estilos por separado, sin redondear. Para cada tarea se requiere más de una pieza, intérprete y estilo como control mínimo de diversidad. Exigir las cinco calidades convencionales y extensiones de novena, oncena o trecena en el conjunto. Los acordes se ponderan por duración y las notas se emparejan uno a uno, con P, R y F1 ≥0,90 simultáneos. Se informa dispersión por pista. Los indicadores auxiliares de tonalidad, tempo, compás y modulaciones se informan aparte de la decisión de las cuatro tareas primarias. Los estudios de separación se ejecutan según research/CLOUD.md.

### Diagnóstico real aislado
En un directorio externo D, usar los siguientes repositorios de muestras, sin redistribuirlas.
- [Chord-Recognition](https://github.com/regisrfn/Chord-Recognition/tree/55558298f012deed69e772a2de61fd4ff008e90a) con Dataset/jim2012Chords, base de Osmalskyj y colaboradores.
- [madmom](https://github.com/CPJKU/madmom/tree/27f032e8947204902c675e5e341a3faf5dc86dae) con tests/data, únicamente investigación no comercial, licencia de datos CC BY-NC-SA 4.0.
- [Guitario-v2](https://github.com/byteingWolf/Guitario-v2/tree/8e1189be8b82249d7766ffd14ca4a08b5ce66429) con song_examples. Se usan dos grabaciones hexafónicas de GuitarSet (Xi et al.) y solo el tempo nominal y la tónica del nombre de archivo.

Desde la raíz con el Python de eventos de research/CLOUD.md y D apuntando al directorio padre de los tres repositorios:

```sh
"$D/bp/bin/python" research/diagnostics.py "$D" "$D/jim-dev"
"$D/bp/bin/python" research/diagnostics.py "$D" "$D/jim-val" --noisy
git show cd2dd01:dist/analyzer.js > "$D/base2.js"
for e in "$D/base2.js" dist/analyzer.js
do
  node research/diagnostics.cjs "$D/jim-dev" "$e" extended
  node research/diagnostics.cjs "$D/jim-val" "$e" extended
done
```

No reutilizar estas muestras como evaluación final. El conversor trunca al final del archivo solo desfases de anotación ≤2 ms y elimina duplicados idénticos de cada lote.

### Pulso y tonalidad · protocolo previo
Comparar con 8952fde, error relativo de tempo ≤3 % sin equivalencia por octava y compás exacto, abstenciones como errores. Probar pulsos simples, subdivididos, swing y síncopas, 3/4 y 4/4, nueve compases por pieza sintética. Desarrollo en 68, 84, 100, 116, 132, 148 y 164 BPM. Confirmación en otros siete tempos con otra semilla y mayor variación temporal. No activar si se pierde precisión global en tempo o compás en alguno de los dos lotes o empeora la duración armónica de los controles previos. Ninguno de estos lotes aporta validación musical real. Medir también pasajes tonales con modulación y controles sin cambio, acierto local por tiempo y F1 de cambios con nueva tonalidad y tolerancia de 1 s.

Las modulaciones sintéticas de desarrollo ocurren a 23 y 25 s para las raíces 0, 5 y 10. Confirmar a 22 y 26 s con las raíces 1, 4 y 8, sin forzar la rejilla de 4 s. En cada lote hay seis controles sin cambio. Exigir mejora simultánea de exactitud local y F1 de cambios, sin falsos cambios en controles. Los estímulos contienen tríadas y séptimas en cadencias repetidas y no sustituirán el repertorio de aceptación.

### Comparación LV-Chordia (desarrollo, contra 72f3ff9)
Congelar antes de medir. Misma señal mono float32 a 12 kHz por caso, cuatro capas sumadas en orden en diverse 144–149 y styles 120–125. JIM dev y val por separado, todos los clips etiquetados aislados, sin concatenación. Comparar extended, submission y full por segundos de intersección exacta, raíz y cobertura, desglosando las cinco calidades convencionales y el resto. Normalizar enarmonías y sufijos Harte, ignorar bajo sin referencia, conservar alteraciones. N, X y huecos en audio etiquetado son errores. Sin ajuste de bordes ni relleno. Cronometrar CPU separando carga de modelos. Si un modelo falla, registrar y detener la comparación. Ni clips aislados ni síntesis ni fuentes con posible solapamiento de entrenamiento califican para aceptación.

### Ataques polifónicos y silencios
Fijar como base el motor de 72f3ff9. En desarrollo usar las tríadas de events.py 410 y 917, cuadros de 50 ms en newset 0–15 (882104), prueba difícil de inversiones 33 y diagnóstico de ocho notas de madmom. Investigar la ventana de voto de notas alrededor de silencios reales, manteniendo salto de 1024. Exigir ganancia de F1 completo en ambas semillas y sin pérdida de F1 por cuadros ni de eventos de madmom. Congelar variante antes de confirmar con semillas 32177, 32178, 32179 y newset 16–31. No confundir estas pruebas con la aceptación.

Se fija para confirmación la variante de unanimidad en ventanas de dos o tres cuadros activos, cuatro votos a partir de cuatro, sin cruzar silencios ni aceptar un solo cuadro. Se eligió por F1 de eventos en 410 y 917, con el mismo número de predicciones que la base en madmom.

### Diagnóstico de las cinco fuentes y contexto aprendido
Antes de medir, seleccionar dos GuitarSet de song_examples con el mismo intérprete, versiones Slakh y Flakh de 00499, primeras tres anotaciones por colección de ChoCo (Isophonics, Billboard, JAAH y Rock Corpus), MELODY2 de AmarLal_Rest y MusicDelta 80sRock, BebopJazz y Beethoven, y el catálogo de claves FMAK. Los dos últimos son controles de lectura. Comparar los dos renderizados por concordancia temporal de raíz y nombre, sin tratarlos como verdad de referencia. En GuitarSet comparar únicamente BPM nominal ±3 % y tónica, por separado.
En ChoCo contar movimientos de raíz en semitonos, excluyendo silencios, repeticiones de raíz, huecos o solapamientos mayores de 1 ms. Separar numerales romanos. Probar en diverse 144–149 y styles 120–125 contra el motor sin contexto, el contexto general y el estilístico existente. La nueva variante otorga como máximo 0,012 por enlace adyacente según su frecuencia relativa al movimiento más frecuente. Para jazz usar JAAH y para estilo desconocido o sin colección propia usar frecuencias combinadas. Mantener todos los vetos acústicos. Descartar la variante si no mejora duración exacta en ambos conjuntos sin pérdida por categoría.

### Notas monofónicas con vibrato
Base b7e981a. Sintetizar notas entre MIDI 40 y 76, 120–660 ms, separación 45–150 ms, desviación de afinación ±0,16 semitonos, oscilación 4–7 Hz de amplitud 0,25–0,85 semitonos con fases aleatorias, envolvente y tres armónicos. Comparar suavizado local de la frecuencia continua antes del redondeo, radios 2, 3 y 4 cuadros. Elegir la variante con mejor media de F1 completo en 662, 663 y 664. Congelarla antes de medir 667, 668 y 669. Exigir ganancia de F1 en cada semilla, sin perder F1 de las dos referencias humanas de Vocadito 1, controles sin vibrato 410 y 917, silencios y secuencia de la muestra. Verificar saltos cromáticos rápidos por separado. Mismas tolerancias publicadas para eventos, sin corrección de octava. Las oscilaciones sintéticas no representan por sí solas la técnica de un intérprete.

Se congela radio 4 por su F1 medio en desarrollo. Control cromático legato de 16 notas a 120, 160 y 250 ms por nota con tolerancias de eventos completas. Base con 16/16 en cada caso.

Radio 4 sin protección descartado por regresión en la segunda anotación humana. Segunda hipótesis, mantener el tono instantáneo cuando la ventana completa atraviesa un salto mayor de 1,5 semitonos, en lugar de promediar un fragmento truncado. Conservar radio 4. Congelar antes de confirmar en 711, 712, 713. Comprobar también 662–664, las dos anotaciones de la voz, controles 410/917 y los tres ejercicios cromáticos. Aplicar los mismos requisitos de F1 completo, sin seleccionar parámetros con las nuevas semillas.

La protección de saltos también pierde F1 completo en A2. Última variante de este ciclo, activar solo con evidencia de inversión de dirección. Dentro del entorno contiguo de ±4 cuadros cercanos, al menos una subida y una bajada de 0,10 semitonos o más entre cuadros y rango total máximo de 1,75 semitonos. Así un deslizamiento monótono conserva la altura instantánea. Misma regla de aceptación que antes, confirmación adicional prefijada 831–833. Si falla, no publicar suavizado.

Repetir con el entorno de events.py y `python research/vibrato.py dist/analyzer.js 662 663 664 831 832 833`. Para la base, extraer `git show b7e981a:dist/analyzer.js` a un archivo JS fuera del repositorio y sustituir la ruta del motor. Usar las anotaciones A1 y A2 de Vocadito 1 con events.py.

### Piano acústico con referencia MIDI de ejecución
Base 81ba57a. Primeros 30 s desde el origen de cada MP3, sin desplazar ni seleccionar notas. Usar CC BY-NC-SA 4.0 de MAESTRO v2 y (n)ASAP en Matchmaker 07f176614f2b00a3373e772ba684ba896ff44a41. Desarrollo en BWV 858 fuga (VuV01M), BWV 862 preludio (Song04M) y sonata 10-1 (Hou02M). Confirmación reservada en BWV 863 fuga (LeeN01M), BWV 873 preludio (Lisiecki13M) y sonata 3-2 (MiyashitaM04M). Los seis pares quedan fuera de la aceptación final. Separación por intérprete y obra, compositores repetidos. Conservar todas las alturas originales, duración desde tecla pulsada hasta tecla liberada sin extender por pedal y recortar ambos extremos al fragmento. Inspeccionar sincronía por máximo de flujo espectral acumulado entre ±250 ms de los inicios MIDI. No corregir el desfase a partir de predicciones. Si supera 50 ms, investigar antes de usar esa toma. Métricas primarias P/R/F1 completo de acceptance.cjs por toma y acumulado, F1 de ataques MIDI sin duración como diagnóstico.

Comparar en desarrollo el motor local, Basic Pitch ONNX predeterminado y ventanas de voto más cortas (3 cuadros a 1024, 5 o 3 a 512 muestras). Conservar el margen temporal de las entradas de la red de notas. Comparar además newset 0–15 por cuadros, inversiones difíciles semilla 33, eventos sintéticos 410/917 y madmom. Antes de activar una mejora exigir que suba el F1 de eventos de piano tanto en desarrollo como en confirmación sin pérdida agregada en los controles de cuadros, de pausas y de eventos sintéticos. Si se usa cadencia adaptativa, fijar la regla antes de evaluar confirmación. Repetir con newset 16–31 y 32177–32179. Informar pérdidas individuales y coste. Mantener 120 s y las alturas originales.

Se fija la variante de salto 512 a 12 kHz con once cuadros de votación, reducidos a cinco si hay más de 3,5 aumentos espectrales por segundo. Se usa cambio positivo normalizado frente a 85 ms antes, umbral 0,25, máximos locales de ±2 cuadros, FFT de 1024 muestras. Las entradas temporales de la red se conservan en ±85 y ±171 ms. No modificar estos parámetros sobre las tres interpretaciones de confirmación.

### Segunda prueba de cadencia polifónica
Conservar el motor de 81ba57a y reservar 512 muestras con voto de 5 para ataques densos (>3,5 picos/s con el mismo detector) o al menos tres pausas internas de 30–200 ms y una por segundo, medidas por RMS en ventanas de 10 ms, umbral 0,0015. En los demás casos conservar salto 1024 y voto de 7. Verificar desarrollo y todos los controles anteriores. Para confirmación nueva, misma extracción de los primeros 30 s de la fuga BWV 891 Duepree06M, estudio op. 10 n.º 12 Bult-ItoS04M y preludio op. 23 n.º 6 Nikiforov14M, además de newset 32–39 y tríadas 65401–65403. Exigir aumento agregado de P, R y F1 completos en piano nuevo y ausencia de pérdida agregada en los controles de cuadros, pausas y eventos sintéticos. No usar estas tres grabaciones para ajustar umbrales.

### Voto de acuerdo con la duración de candidatos
Con el salto original de 1024 y la misma red, medir tramos consecutivos de una altura antes del voto. Descartar cuadros aislados al estimar densidad. Si hay al menos 24 tramos de dos o más cuadros y más de un tercio dura dos o tres, usar voto 2 de 3 en lugar de 4 de 7. La pausa sigue interrumpiendo el voto. Congelar antes de preparar Beethoven sonata 5-1 Colafelice02M, Liszt estudio 3 Huang14M y Schumann Toccata DupreeF13M. No usar los compositores como indicación al motor. Exigir mejora de P/R/F1 agregado de eventos y F1 de ataque en desarrollo y en estas tres piezas nuevas, sin perder F1 agregado en ninguna de las dos series anteriores ni en los controles de cuadros y silencios. Mantener las mismas tolerancias. No añadir el cambio si no pasa la comprobación.

El voto de 2/3 se descarta antes de consumir la reserva duration al perder F1 acumulado en la primera confirmación. Nueva hipótesis, mantener exactamente el indicador de tramos y repetir a 512 muestras solo cuando se active. En ese caso usar 3 de 5, desplazamientos temporales de la red conservados. Mismos requisitos y reserva sin abrir. Medir el coste de repetir el análisis.

La repetición a 512 con criterio de un tercio también falló en la primera serie antes de tocar la reserva duration. Última variante prefijada para este lote, activar la repetición solo cuando la mayoría estricta de los tramos estables no llegue al soporte de cuatro cuadros. No interpretar estos recuentos correlacionados como confianza estadística. Mantener mínimo de 24 y todos los requisitos anteriores. Si falla, no incorporar la detección adaptativa al motor.

### Online AMT · diagnóstico externo de piano
Fijar antes de ejecutar. Usar el modelo ONNX de Dasaem Jeong en CPU con su estado ponderado, sin ajustar umbrales. Entrada del mismo PCM 12 kHz convertido a 16 kHz. Medir retardo de transmisión únicamente con una escala sintética de ocho notas 48, 52, 55, 60, 64, 67, 72, 76 de 0,6 s cada 1 s. Calcular la mediana del primer ataque correcto de cada nota en el segundo correspondiente, exigir al menos seis y fijar la compensación antes de tocar grabaciones. Bloques de 512 muestras con vaciado final y reinicio por pieza. Estados 3 y 4 de ataque y reataque, 2 de mantenimiento, 0/1 de fin. No extender finales ni equiparar octavas. Medir P/R/F1 de eventos completos e inicios con mir_eval. Comparar primero con la serie dev del piano. MAESTRO v2 fue usado para entrenar este modelo y se excluye de su evaluación independiente. No abrir la reserva duration.

Contraste externo al origen de entrenamiento declarado, de investigación y fuera de aceptación. Cuatro pianistas en cuatro piezas de Vienna 4x22, identificadores p01 Chopin op. 10 n.º 3, p02 Chopin op. 38, p03 Mozart K331 y p04 Schubert D783 n.º 15. Mismos primeros 30 s y control de sincronía. Medición principal hasta liberar la tecla. Secundaria, extender si CC64 ≥64 hasta soltar pedal, siguiente ataque del mismo MIDI o fin del corte, lo que ocurra antes. No reemplazar el resultado primario.

La calibración sintética produjo 7/8 ataques correctos con retardos de 120 a 168 ms. Se fija 144 ms de compensación para Online AMT antes de medir grabaciones. No reajustar en ninguna pieza.
