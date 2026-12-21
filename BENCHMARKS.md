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
