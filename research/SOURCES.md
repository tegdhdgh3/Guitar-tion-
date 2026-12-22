# Referencias musicales externas

Este inventario es para investigación local. Los enlaces identifican las revisiones consultadas. Para reproducirlo, preparar fuera del repositorio un directorio D con las carpetas indicadas, Python 3, PyYAML, ffmpeg y Node. Descargar solo las rutas citadas. Ejecutar desde la raíz `python research/corpora.py "$D"` y `python -m unittest discover -s tests -p test_corpora.py`. La salida contiene recuentos y diagnósticos sin audio ni referencias individuales. No genera particiones válidas para aceptación.

## GuitarSet
Xi, Bittner, Pauwels, Ye y Bello, ISMIR 2018. [GuitarSet 1.1.0](https://zenodo.org/records/3371780), [CC BY 4.0](https://datasetcatalog.nlm.nih.gov/dataset?q=0002257599). El repositorio de herramientas de MARL tiene licencia MIT. En Guitario-v2/song_examples usar los dos archivos hex_cln de TESTS.md. Cada uno tiene seis canales de cuerdas. Promediar los seis al pasar a mono. Las tónicas y tempos del nombre son objetivos de interpretación. Las anotaciones de acordes indicados y tocados se deben conservar por separado. Revisar tiempos y duplicados [documentados](https://github.com/marl/GuitarSet). No usar los ejemplos recortados de mirdata como canciones ni el archivo de acordes indicado como interpretación efectiva.

## ChoCo
De Pol et al., [smashub/choco](https://github.com/smashub/choco/tree/5fe168fd55be5c84512abcfbc4e6f1b1f8f0092a). [Licencia dual](https://github.com/smashub/choco/blob/5fe168fd55be5c84512abcfbc4e6f1b1f8f0092a/LICENSE.md). CC BY 4.0 excepto Chordify, Mozart y Jazz Audio-Aligned Harmony (JAAH), CC BY-NC-SA 4.0. Mantener las estadísticas experimentales que incluyen JAAH fuera de dist. Para isophonics, billboard, jaah y rock-corpus leer choco/partitions/COLECCIÓN/choco/jams/COLECCIÓN_N.jams con N de 0 a 2. El lector aísla los numerales de partitura de los acordes absolutos de audio y omite transiciones discontinuas. Las grabaciones correspondientes no se entregan con las etiquetas y requerirían permiso y verificación de edición y sincronía.

## Slakh2100
Manilow et al., [Slakh2100-redux](https://zenodo.org/records/4599666), [ejemplos oficiales y licencia](https://github.com/ethman/Slakh/tree/bc84207152469a207aa998d9460d9f7ac49c96a9). Slakh y Flakh, CC BY 4.0. Usar solo Slakh/audio/slakh_00499.mp3 y flakh_00499.mp3. El origen común es MIDI, los instrumentos son sintetizados. La concordancia entre renderizados sirve para estudiar sensibilidad al timbre. Para medir separación hacen falta fuentes sincronizadas. No confundir dos mezclas del mismo MIDI con fuentes aisladas. Conservar los grupos y omisiones de Redux al ampliar.

## MedleyDB
Bittner et al., ISMIR 2014. [Código y anotaciones](https://github.com/marl/medleydb/tree/537bb7bad0601fc58e4fff8404f71658b86ef60e), MIT para el software. [Condiciones del conjunto](https://medleydb.weebly.com/downloads.html) para investigación no comercial, CC BY-NC, acceso al audio sujeto a solicitud. Usar medleydb/medleydb/data con Metadata y Annotations/Melody/Melody2 de las cuatro piezas de TESTS.md. La curva de frecuencia predominante permite evaluar altura y voz activa cuando se alinee el audio. Evitar convertir sus cuadros en supuestos eventos humanos con inicios y finales precisos.

## Free Music Archive
Defferrard et al., [FMA](https://github.com/mdeff/fma/tree/607364e7d8263f890d23c838802f29637600611f), código MIT y metadatos CC BY 4.0. Cada artista fija la licencia del audio. Comprobarla por pista antes de incorporarla. Wong y Hernandez, [FMAK](https://github.com/stellaywong/fma_keys/tree/23dbccd73584af14c65528298b17f64f14ec11d4), [anotaciones CC BY 4.0](https://doi.org/10.5281/zenodo.10719860). Leer fma_keys/keys.csv de dos cabeceras e ignorar identificadores de servicios de streaming. Conservar la versión elegida y no mezclar etiquetas de FMAKv2. Estas anotaciones son de tonalidad global, sin modulación ni notas. No deducir acordes a partir de ellas.

## Piano de concierto · MAESTRO y (n)ASAP
Para investigación local no comercial usar [Matchmaker Benchmark Data](https://github.com/pymatchmaker/matchmaker-benchmark-data/tree/07f176614f2b00a3373e772ba684ba896ff44a41/asap), [CC BY-NC-SA 4.0](https://github.com/pymatchmaker/matchmaker-benchmark-data/blob/07f176614f2b00a3373e772ba684ba896ff44a41/asap/ATTRIBUTION.md). Se utilizaron los MP3 convertidos desde MAESTRO v2 de Hawthorne et al., *Enabling Factorized Piano Music Modeling and Generation with the MAESTRO Dataset* (ICLR 2019), con MIDI de interpretación de Foscarin et al., *ASAP* (ISMIR 2020), y Peter et al., *Automatic Note-Level Score-to-Performance Alignments in the ASAP Dataset* (TISMIR 2023, DOI 10.5334/tismir.149). El MIDI registra la ejecución. No procede del algoritmo evaluado. El final de la pulsación no equivale al fin de la resonancia del piano. No distribuir los datos ni sus derivados en la aplicación. Filosax se excluyó por las condiciones de acceso de su documentación y Bach10 por falta de una licencia suficientemente clara.

Basta con los archivos audio/NOMBRE.mp3 y midi/NOMBRE.mid declarados en GROUPS de research/piano.py. Con el entorno de eventos de CLOUD.md, D absoluto fuera del proyecto y la revisión fijada en D/matchmaker-benchmark-data, preparar solo el grupo que corresponda. El programa valida la sincronía y no admite guardar las grabaciones en el repositorio.

```sh
D=$(realpath ../scratch)
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
P="$D/bp/bin/python"
"$P" research/piano.py "$D/matchmaker-benchmark-data/asap" "$D/piano" dev
node research/piano.cjs "$D/piano/dev.json" dist/analyzer.js
PYTHONPATH="$D/basic-pitch" "$P" research/piano.py --basic "$D/piano/dev.json"
```

Reemplazar dev por confirm solo tras fijar el candidato. Comparar dos códigos de motor pasando sus rutas seguidas al programa Node. El F1 completo usa noteCounts de acceptance.cjs, y el contraste ONNX usa mir_eval bajo las mismas tolerancias. El resultado de ninguno de estos diagnósticos constituye un manifiesto final.

Los grupos second y duration añaden tres interpretaciones cada uno, con nombres y versiones fijos en piano.py. La reserva duration se descargó, pero no se ejecutó en el ciclo de densidad al fallar los filtros anteriores. No evaluar esa reserva salvo con protocolo previo, análisis nuevo y referencia de comparación fijada. Todas las series de este lector se mantienen fuera de la evaluación final.

## Viena y Online AMT
Werner Goebl (1999), [The Vienna 4×22 Piano Corpus](https://doi.org/10.21939/4X22), CC BY 4.0. Pares obtenidos de [Matchmaker](https://github.com/pymatchmaker/matchmaker-benchmark-data/tree/07f176614f2b00a3373e772ba684ba896ff44a41/vienna). Se decodificaron localmente 30 segundos por ejemplo, con reducción a mono y remuestreo. La segunda referencia extiende la duración por CC64. No se incorporan los datos a Git. No se da por descartada la coincidencia con repertorio de otros corpus.

[Dasaem Jeong, Online AMT](https://github.com/jdasam/online_amt) con entrenamiento declarado sobre MAESTRO v2. Utilizar solo fuera del producto. [Exportación de F. Schuh](https://github.com/fschuh/piano-transcription-engine/tree/9b61d159a320109a5bbe508ac4fd9b6e1679dfd6) con aviso MIT de Jeong en assets/models/online_amt.LICENSE.txt. Verificación SHA-256 previa a la inferencia del archivo de 71.955.821 bytes. ONNX Runtime CPU 1.32.0, un hilo. Filtrar los resultados sobre MAESTRO como diagnóstico con posible solapamiento de entrenamiento.

```sh
D=$(realpath ../scratch)
P="$D/bp/bin/python"
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
MODEL="$D/piano-transcription-engine/assets/models/online_amt_streaming.onnx"
"$P" research/online_piano.py "$MODEL"
"$P" research/piano.py "$D/matchmaker-benchmark-data/vienna" "$D/piano" vienna
"$P" research/online_piano.py "$MODEL" "$D/piano/vienna.json" 0.144
node research/piano.cjs "$D/piano/vienna.json" dist/analyzer.js
PYTHONPATH="$D/basic-pitch" "$P" research/piano.py --basic "$D/piano/vienna.json"
"$P" -m unittest discover -s tests -p test_piano.py
```
