# Comparación 0.8.1 → 0.8.2
18 arreglos reservados de diverse.py (150–167), 216 acordes, 20 puntos equidistantes por acorde. Sintetizados con TimGM6mb en ambos conjuntos, con variaciones de instrumentos, notas omitidas, intensidades y duraciones. Los puntos dentro de un acorde están correlacionados. Se compara nombre de raíz y tipo, sin exigir inversión.

| Medida | Antes | Ahora |
|---|---:|---:|
| Mayor, menor, 7, maj7, m7 | 1249/1980 | 1546/1980 |
| Otras 15 clases, incluidas suspensiones | 869/2340 | 1487/2340 |
| Raíz sola | 3111/4320 | 3530/4320 |
| Acompañamiento, 18 | 3.34 dB | 4.66 dB |
| Bajo, 16 | 7.86 dB | 8.37 dB |
| Percusión, 16 | 15.76 dB | 16.12 dB |
| Melodía, 16 | 8.38 dB | 9.66 dB |

dB de mejora de señal a error frente a la mezcla mono, media por arreglo sobre capas presentes, redondeada a partir de tres lotes de seis. La primera variante de 24 entradas redujo el resultado melódico en desarrollo y fue descartada. El clasificador de 64 unidades ganó al de 96 en desarrollo diverso. En las 12 variaciones especializadas reservadas (styles, 126–137), los tipos complejos bajan de 1355/1520 a 1303/1520 y los convencionales suben de 1146/1360 a 1169/1360. Conservar el perfil anterior.

En acompañamiento aislado del corpus histórico 40–47 el F1 MIDI medio por cuadros de 50 ms pasó de 87.56 a 88.17 %. Coincidencia de conjuntos de 53.46 a 55.68 %. Una variante con umbral más alto perdió el mi grave y se descartó. Confirmación independiente con 16 arreglos de semilla 882104, F1 de 84.73 a 85.44 % y coincidencia de 41.71 a 43.11 %. Sin medida de articulación.

Grabación real de 195.756 s sin etiquetas. Node sobre CPU, 12 kHz, una ejecución por versión. Análisis completo 2.20 → 2.42 s, separación 16.21 → 13.29 s, polifonía del acompañamiento de los primeros 120 s 0.86 → 0.85 s. RSS máximo 138836 → 140364 KiB. Suma de las capas con error absoluto máximo inferior a 0.000001 respecto a la entrada mono. Esto no mide aislamiento. Se detectaron 108 segmentos frente a 181. El tempo estimado fue 127 con baja confianza y la métrica quedó indeterminada. Sin partitura ni pistas aisladas fiables no se puntúa la grabación.

Controles de tempo y clave globales en la muestra de 100 BPM y do mayor, acentos de 3/4 y 4/4, dos secciones de 100 y 120 BPM. Sin medida representativa de modulación, sincronía física ni compatibilidad móvil.

## Cloud · f913696 frente a desarrollo

El motor base reprodujo exactamente los cuatro recuentos históricos de acordes y las mejoras de señal a error en diverse. Se conservan esos datos arriba. Con la misma rejilla de 20 puntos, desarrollo obtuvo 1579/1980 y 1519/2340 en diverse, raíz 3601/4320. En styles obtuvo 1184/1360 y 1326/1520, raíz 2763/2880.

### Acordes por duración
Porcentaje sobre segundos anotados, intersección exacta de intervalos, sin inversión. Desconocidos penalizados. C incluye mayor, menor, 7, maj7 y m7. X agrupa las demás clases. En cada par se muestra base → desarrollo. El ajuste desplaza límites existentes hasta 320 ms como máximo sin cambiar la elección de etiquetas.

| Sintético | n | segundos | C | X | Exacto | Raíz | Cobertura |
|---|---:|---:|---|---|---|---|---|
| diverse 150–167 |18|370,62|79,70 → 81,28|64,97 → 66,59|71,84 → 73,45|83,63 → 85,24|96,40|
| styles 126–137 |12|257,14|86,06 → 87,03|85,16 → 86,51|85,59 → 86,76|94,41 → 95,86|100|
| Jazz |4|78,46|88,67 → 88,55|92,34 → 93,53|91,12 → 91,87|96,77 → 97,49|100|
| Bossa |4|93,57|86,03 → 88,07|68,78 → 69,60|77,40 → 78,83|91,22 → 93,03|100|
| Tango |4|85,11|84,72 → 85,26|96,19 → 98,46|89,50 → 90,76|95,75 → 97,47|100|

En desarrollo, exacto 85,33 → 86,71 % (diverse 144–149) y 86,91 → 87,10 % (styles 120–125). Regresión de 0,12 puntos en convencionales de jazz reservado. Cada estilo reservado repite una progresión con variaciones. Sin independencia estadística entre puntos ni evidencia de generalización real.

Ablación con el mismo ajuste acústico y decodificador temporal base, luego con revisión de quintas y finalmente con estilo conocido de la plantilla. Cero sustituciones en los tres modos, misma exactitud. En diverse la etiqueta de estilo se omite. Los controles unitarios demuestran un desempate y vetos por evidencia insuficiente. La aplicación conserva la vía acústica. Sin mejora atribuible al contexto.

### Notas por evento
P/R/F1 en %, incluyendo final según TESTS.md. Se comparan las alturas originales antes de trasladarlas al diapasón. Basic Pitch recibió el mismo audio mono a 12 kHz remuestreado por su cargador. Las dos anotaciones se refieren al mismo archivo.

| Diagnóstico | Eventos ref. | Base | Desarrollo | Basic Pitch |
|---|---:|---|---|---|
| Vocadito 1 A1 |59|45,10/38,98/41,82|45,07/54,24/49,23|22,22/27,12/24,43|
| Vocadito 1 A2 |64|43,14/34,38/38,26|43,66/48,44/45,93|33,33/37,50/35,29|
| Mono sintético 410 |51|57,14/54,90/56,00|100/100/100|98,08/100/99,03|
| Mono sintético 917 |50|57,14/56,00/56,57|100/100/100|94,23/98,00/96,08|
| Tríadas 917 |150|52,03/42,67/46,89|82,35/65,33/72,86|66,82/94,00/78,12|
| Tríadas 1527, confirmación |162|49,62/40,74/44,75|87,10/66,67/75,52|sin medir|

Vocadito (33,21 s) produjo 51 → 71 notas. F1 solo inicio A1 54,55 → 58,46 y A2 55,65 → 59,26 %. Coste observado 0,385 → 0,890 s con arranque de Node, Basic Pitch 2,279 s con carga. Una ejecución por variante bajo carga variable. Los tonos sintéticos tienen pausas limpias y afinación fija. El 100 % no representa canciones.

Polifonía con salto de 512 muestras sin control de energía cayó a 11,19 % F1 de eventos (917). Con control subió a 81,12 %, pero F1 por cuadros de 50 ms en render 882104, casos 0–15, bajó de 85,44 a 84,25 %. Se descartó. A 1024 muestras con control local, 85,46 %, conjuntos exactos 43,11 → 43,24 %. En casos 16–31 ambos motores dieron 88,88 y 57,18 %. En tests/poly.cjs 33 --hard se conservó F1 de 92,70 %.

### Separación experimental
Δ SI-SDR en dB frente a mezcla mono, local → Spleeter. Filas de diverse con la melodía sustituida por la misma toma Vocadito 1 escalada. Otras fuentes se compara con acompañamiento y voz con la capa melódica. Referencias centradas, proyección por mínimos cuadrados. Los tiempos incluyen inferencia y conversiones de cada caso bajo carga variable, sin arranque de Python.

| Caso | Otras | Bajo | Batería | Voz | segundos local → SP |
|---|---|---|---|---|---|
|151|1,40 → 6,82|5,00 → 4,18|12,02 → 14,30|−1,74 → 10,05|2,17 → 28,47|
|152|−0,13 → 2,91|1,20 → 0,48|9,84 → 0,67|−5,21 → 7,40|0,94 → 20,51|
|153|1,74 → 1,70|1,02 → −0,66|12,85 → 14,00|2,41 → 9,30|4,57 → 32,60|

Spleeter mejoró la voz en los tres casos y perdió en bajo en los tres. Destaca la pérdida de percusión débil en 152. Sin umbral de aceptación de separación ni sustitución del motor.

## Segundo ciclo · diagnóstico real frente a cd2dd01
JIM 2012 de Osmalskyj et al., diez tríadas aisladas, coincidencia de raíz y calidad exacta por duración. La etiqueta de cada archivo se extiende a toda la toma. Se excluyeron c3, c4 y f5 de 55 a 65 s según el filtro de duración predefinido. No hay extensiones ni canciones completas en esta prueba.

| Grupo | Tomas | s | Base extended | Nuevo extended | Cobertura |
|---|---:|---:|---:|---:|---:|
| Guitarra 1, desarrollo |197|355,846|81,04 %|85,76 %|98,08 %|
| Sala ruidosa, validación |100|141,506|80,58 %|83,48 %|99,73 %|

En desarrollo el perfil clásico dio 77,79 % y el básico 89,67 %. El básico no reconoce el vocabulario completo. De seis ajustes de refuerzo acústico, los cinco primeros dieron 85,10, 83,22, 83,19, 85,25 y 85,45 %. La sexta variante exige que la tríada lidere las plantillas cromáticas, explique más del 89 % de la energía normalizada y que su nota más débil supere el 12 % del máximo. En ruido E pasó de 47,96 a 67,06 % y Em de 80,54 a 90,27 %. Dm quedó en 42,23 %. En desarrollo D se mantuvo en 44,39 %. Los controles de duración diverse 150–167 y styles 126–137 mantuvieron 73,45 y 86,76 %, con 66,59 y 86,51 % en complejos. El conjunto histórico es solo regresión.

En stereo_sample de madmom, cero de ocho eventos completos emparejados entre nueve predicciones, con grandes errores de duración. El último final de referencia excedía el PCM en 1,18 ms y se recortó. En sample (2,8 s) se abstuvo en tempo y compás frente a 87,5 BPM y cuatro pulsos anotados. En las tomas GuitarSet Funk2 y Jazz3 se estimaron 158 frente a 119 y 141 frente a 137 BPM, un acierto de dos al 3 %. Tónica sol en ambas, una correcta de dos. Sin referencia verificada de modo, modulaciones ni notas. La suma de las seis cuerdas no equivale al micrófono. Ninguna de estas pruebas acredita el umbral de aceptación.

### Pulso y compás sintéticos
Frente a 8952fde, con acentos periódicos como evidencia secundaria cuando el pico de autocorrelación llega a 0,35, se obtuvo en desarrollo 39 → 45 aciertos de BPM y 45 → 50 de compás sobre 56. Confirmación con otros tempos y más fluctuación: 38 → 45 de BPM y 46 → 51 de compás sobre 56. Por patrón en confirmación, BPM simple 14 → 14, subdivisión recta 8 → 10, swing 14 → 14 y síncopas 2 → 7, todos sobre 14. Persisten errores a mitad y doble de tempo. El acierto de compás exige solo la etiqueta del compás, no el BPM.

Se descartó ponderar por intensidad de ataque, que en tres variantes perdió todas las síncopas de desarrollo. También se descartó segmentar los acordes directamente con el nuevo pulso, que bajó la duración exacta de diverse a 70,97 % y styles a 86,72 %. Separar los dos usos del pulso recuperó 73,45 y 86,76 %. Estas repeticiones son de regresión.

### Modulación y marcas temporales
Se comparó c3b5784 con el ajuste de transiciones por correlación de cromas a ambos lados de cada cambio. En desarrollo, F1 de cambios 20 → 75 %. En confirmación sintética de 18 piezas, exactitud local por segundos 94,44 → 98,61 %, 6/6 tonalidades globales correctas en piezas estables y cero cambios espurios en esos controles. En las otras 12 piezas había 12 cambios. Antes se predijeron 18 y ninguno coincidió en nueva tonalidad y tiempo ±1 s. Ahora se predijeron 12 y coincidieron 6 (P/R/F1 50 %). Ejecutar CONFIRM=1 node research/modulations.cjs con las rutas de ambos motores.

### Silencios entre ataques polifónicos · base 72f3ff9
MIDI nativo, eventos completos, porcentajes. Síntesis con events.py --poly, emparejamiento de research/acceptance.cjs. Se restringe la votación de siete cuadros al tramo activo contiguo y se requieren entre dos y cuatro votos. No se cambian la FFT ni la red.

| Semilla | Notas | P antes → después | R antes → después | F1 antes → después |
|---|---:|---:|---:|---:|
|410 desarrollo|153|77,59 → 89,29|58,82 → 81,70|66,91 → 85,32|
|917 desarrollo|150|82,35 → 90,91|65,33 → 86,67|72,86 → 88,74|
|32177 confirmación|159|81,89 → 90,00|65,41 → 84,91|72,73 → 87,38|
|32178 confirmación|156|69,16 → 91,22|47,44 → 86,54|56,27 → 88,82|
|32179 confirmación|168|80,51 → 88,24|56,55 → 80,36|66,43 → 84,11|

Las otras dos reglas de voto dieron F1 84,77/87,84 y 81,61/85,52 en desarrollo. F1 medio por cuadros de 50 ms en newset 0–15 de 85,46 a 85,62 %, 16–31 de 88,88 a 88,90 %. Inversiones difíciles 33 sin cambio en 92,70 %. Piano real de madmom, 0 aciertos completos entre 9 predicciones y 8 referencias en ambas versiones. Los ataques muy cortos sin armónicos aún pueden desaparecer. La prueba aporta evidencia sobre pausas en síntesis, insuficiente para aceptar polifonía en grabaciones reales.

### LV-Chordia · cinco modelos CPU frente a extended de 72f3ff9
Acierto por tiempo en porcentaje, con las calidades convencionales y complejas separadas. 3,32 s de carga Python y verificación. Tiempos de pared orientativos con otros procesos concurrentes, incluyendo lectura y remuestreo de LV, sin conversión de los WAV de entrada. El motor local recibe directamente PCM.

| Datos | Perfil | Conv. | Complejos | Exacto | Raíz | Cobertura | s |
|---|---|---:|---:|---:|---:|---:|---:|
|diverse 137,09 s|local|88,11|85,06|86,71|93,32|99,62|2,86|
| |submission|84,30|8,59|49,62|97,42|99,91|13,88|
| |full|84,30|8,59|49,62|97,42|99,91|16,08|
|styles 149,09 s|local|81,60|90,43|87,10|93,77|100|2,74|
| |submission|87,86|2,05|34,38|93,49|99,92|17,81|
| |full|85,67|2,05|33,56|93,81|99,92|17,24|
|JIM desarrollo 197|local|85,76|—|85,76|93,35|98,08|6,12|
| |submission|92,55|—|92,55|95,61|96,22|74,64|
| |full|92,55|—|92,55|95,61|96,23|77,87|
|JIM sala ruidosa 100|local|83,48|—|83,48|92,61|99,73|2,83|
| |submission|94,44|—|94,44|98,59|98,59|19,72|
| |full|94,44|—|94,44|98,59|98,59|25,79|

JIM contiene tomas aisladas de diez tríadas, sin cobertura de extensiones. Las dos series de seis arreglos son sintéticas y de desarrollo. El sufijo se compara literalmente tras normalizar equivalencias Harte explícitas. La raíz puede acertarse aun cuando falten extensiones. No se garantizan independencia respecto del entrenamiento de LV ni generalización a canciones. Se mantiene extended en la aplicación.

### Fuentes y contexto · motor a97f8e4
- GuitarSet, dos grabaciones de un intérprete. Funk 32,26 s, tónica correcta y pulso 158 frente a 119 BPM. Jazz 28,02 s, tónica incorrecta y 141 frente a 137 BPM, dentro del 3 %. Son referencias nominales.
- Slakh/Flakh 00499, dos MP3 de 9,33 s. Coincidencia de raíz por duración 45,48 %, nombre completo 12,54 %. No hay verificación de alineación a nivel de nota. La concordancia no permite determinar cuál es correcto.
- MedleyDB, cuatro curvas MELODY2 con 60.584 cuadros y 29 fuentes descritas. FMAK, 5.489 identificadores únicos y 24 combinaciones de tónica y modo, 2.812 mayores y 2.677 menores. Solo se comprobó la lectura.
- ChoCo, 1.111 etiquetas de audio y 482 numerales de partitura aparte. Entre cambios de raíz contiguos, el desplazamiento de cinco semitonos fue 68/183 en Isophonics, 98/343 en Billboard y 177/311 en JAAH. El de siete fue 58/183, 151/343 y 39/311. Tres piezas por colección no caracterizan géneros completos.
- Cuatro comparaciones en las mismas 12 piezas sintéticas, sin contexto, con contexto general, estilístico y con frecuencias de ChoCo. Cero sustituciones en los tres tratamientos. Exactitud 86,71 % en diverse y 87,10 % en styles en los cuatro casos. Jazz 90,43 %, bossa 83,77 % y tango 87,87 %. Sin ganancia demostrada, no se activan los patrones ni se relajan los controles acústicos.

### Vibrato y transcripción monofónica frente a b7e981a
En 662/663/664, F1 completo de base 81,30/73,13/85,50 %. Promedio local de radio 2 dio 91,53/91,80/98,39 y radio 3 dio 98,28/98,36/100. Radio 4 dio 100 en las tres. Este último logró 98,31/98,39/100 en 667–669, pero bajó Vocadito A2 de 45,93 a 44,78 %. Al conservar la altura ante saltos amplios, 711–713 pasaron de 82,09/83,82/67,65 a 100/98,44/98,33, con A2 en 43,61 %. Ambas variantes se descartaron.

Se conserva el promedio solo con oscilación local y rango limitado. Desarrollo 91,53/82,81/96,77 %. Confirmación y diagnóstico humano en porcentaje.

| Control | Referencias | P antes → después | R antes → después | F1 antes → después |
|---|---:|---:|---:|---:|
|831 sintético|62|75,36 → 96,77|83,87 → 96,77|79,39 → 96,77|
|832 sintético|61|79,71 → 98,36|90,16 → 98,36|84,62 → 98,36|
|833 sintético|64|79,71 → 93,85|85,94 → 95,31|82,71 → 94,57|
|Vocadito 1 A1|59|45,07 → 47,14|54,24 → 55,93|49,23 → 51,16|
|Vocadito 1 A2|64|43,66 → 44,29|48,44 → 48,44|45,93 → 46,27|

En la voz, 71 → 70 predicciones. F1 de inicio A1 58,46 → 60,47 y A2 59,26 → 59,70. Mismo cantante en ambas referencias, reutilizado como diagnóstico. El incremento de A2 se explica por una predicción menos sin ganar aciertos. No es validación independiente. Controles sin vibrato 410 y 917, 100 % antes y después. Los tres ejercicios cromáticos conservaron 16/16 notas cada uno.

### Piano acústico · línea base 81ba57a
Seis pares MAESTRO v2 y (n)ASAP de investigación local, 29 MiB de audio en total. Se midieron primero las tres tomas de desarrollo, 30 s cada una. Pico de flujo respecto a inicios MIDI de 0, −5 y −5 ms, respectivamente. Sin corrección de tiempos. F1 completo por nota y F1 de solo ataque en porcentaje. El pedal puede hacer audible una nota después del final de la pulsación de referencia.

| Interpretación | Notas | Local completo / inicio | Basic Pitch ONNX completo / inicio |
|---|---:|---:|---:|
|Bach fuga BWV 858|147|17,09 / 30,77|57,05 / 89,93|
|Bach preludio BWV 862|257|1,70 / 22,10|12,12 / 82,42|
|Beethoven sonata 10-1|253|3,84 / 29,59|16,58 / 79,28|
|Total|657|6,30 / 27,10|23,89 / 82,79|

En 90 s de música se obtuvieron 295 notas locales (P 10,17 %, R 4,57 %) y 691 de Basic Pitch (P 23,30 %, R 24,51 %). Tiempos observados 0,96 y 10,57 s respectivamente, con rutas de lectura y carga distintas. Se mantiene Basic Pitch como contraste externo. La duración es un problema incluso cuando la altura y el ataque son correctos.

### Resolución polifónica · primera iteración sobre piano
Con 1024 muestras de salto y voto de 3, F1 de eventos en desarrollo 11,37 %. Con salto de 512 y votos de 3/5/7/9/11 cuadros se obtuvo respectivamente 15,04/14,86/12,45/11,03/9,19 %. Por cuadros de 50 ms en newset 0–15 solo el voto de 11 superó 85,62 % (85,72 %). La variante adaptativa 5/11 logró 12,53 % en desarrollo frente a 6,30 %. Se descartó tras confirmación.

| Confirmación acústica | Notas | Base F1 | Adaptativo F1 | Basic Pitch F1 |
|---|---:|---:|---:|---:|
|Fuga BWV 863|115|27,47|32,00|55,34|
|Preludio BWV 873|135|8,29|5,31|20,07|
|Sonata 3-2|87|7,53|6,15|15,61|
|Total|337|15,09|15,50|30,79|

Se verificó desfase 0 ms en las tres piezas. P/R de base 16,05/14,24 %, adaptativo 15,57/15,43 % y Basic Pitch 28,05/34,12 %. F1 de ataques 48,11/50,07/81,66 %. El candidato pasó de 1,57 a 2,50 s en 90 s de PCM. El F1 de las tríadas sintéticas 32177–32179 subió a 96,84/99,04/97,25 %, pero newset 16–31 bajó de 88,90 a 88,80 % por cuadros. Se conserva la base en la aplicación.

### Densidad por cambios espectrales y silencios
La segunda hipótesis subió F1 completo en desarrollo de 6,30 a 10,16 % pero no se activó en ninguna toma de las dos confirmaciones. La nueva serie contiene 852 notas. Pico de flujo a −5/0/−5 ms. Los valores de F1 completo de base y candidato fueron idénticos, 11,52 % en Bach BWV 891, 0,34 % en Chopin op. 10 n.º 12 y 1,03 % en Rajmáninov op. 23 n.º 6. Total P/R/F1 4,64/2,00/2,79 %, F1 de inicio 28,08 %. Basic Pitch obtuvo 34,07/8,24/17,54 % de F1 completo por pieza, P/R/F1 total 18,94/15,14/16,83 % y 70,97 % de F1 de inicio. newset 32–39 quedó en 89,47 % por cuadros con ambos motores locales. Se descarta la regla de densidad. La duración mediana de tecla en Chopin es 95 ms y 399/434 pulsaciones duran menos de 256 ms. La presencia de resonancia entre ataques impide asumir que se producirán silencios.

### Duración de candidatos antes de votar
- Reducir a 2 votos de 3 cuando más de un tercio de los tramos dura 2 o 3 cuadros mejoró el F1 de desarrollo de 6,30 a 11,37 % y la segunda serie de 2,79 a 4,93 %, pero bajó el F1 acumulado de la primera serie de 15,09 a 14,81 %. Aunque ninguna pieza perdió F1 individual, cambió el peso de cada pieza al variar el número de predicciones.
- Con el mismo disparador, repetir a 512 muestras produjo 14,86/14,04/5,41 % en los tres grupos. Al exigir mayoría estricta se obtuvo 7,96/15,09/4,21 %, pero la precisión en desarrollo cayó de 10,17 a 9,80 %. El mayor número de notas propuestas no acredita una mejora equilibrada. Variantes descartadas antes de ejecutar la reserva duration.

### Online AMT · notas de piano frente a dos referencias de fin
La escala sintética produjo siete ataques de ocho con mediana de retardo de 144 ms. Sobre los 657 eventos de MAESTRO de desarrollo, Online AMT obtuvo P/R/F1 de 75,49 % en eventos completos, F1 de inicio 98,93 % y F1 de fin con pedal 85,08 % en 18,06 s. El modelo declara entrenamiento con MAESTRO v2. Esta medición no demuestra generalización.

Viena, cuatro interpretaciones de 30 s, picos de flujo a 5, 0, 0 y 5 ms. F1 completo / F1 de ataque en porcentaje, sin prolongar por pedal.

| Pieza | Notas | Motor local | Basic Pitch | Online AMT |
|---|---:|---:|---:|---:|
|Chopin op. 10 n.º 3|155|4,17 / 33,33|25,21 / 77,26|10,30 / 90,91|
|Chopin op. 38|173|5,74 / 34,43|21,08 / 75,58|7,75 / 80,39|
|Mozart K331|145|6,64 / 32,23|21,43 / 75,97|8,31 / 92,01|
|Schubert D783 n.º 15|195|0 / 27,54|7,14 / 71,43|1,99 / 90,32|
|Acumulado|668|3,91 / 31,72|18,01 / 74,83|6,85 / 88,01|

P/R local 6,27/2,84 % en 303 predicciones, Basic Pitch 16,15/20,36 % en 842 y Online AMT 6,32/7,49 % en 791. Tiempos respectivos 1,43/6,44/21,28 s en CPU para 120 s de audio con recorridos distintos. Al considerar el pedal en la referencia secundaria, Online AMT da P/R/F1 de 57,77/68,41/62,65 %. La diferencia de 55,80 puntos de F1 frente a la duración física de tecla impide interpretar ambos finales como intercambiables. No se altera la métrica principal.
