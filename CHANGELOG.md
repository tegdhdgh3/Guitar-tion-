# 0.8.2
- Nuevo perfil multigénero con 20 clases por raíz. El anterior sigue disponible junto al básico.
- Red de cuatro capas con 30 entradas y 40 unidades ocultas. Ajustes de inferencia y umbrales polifónicos.
- Estimación opcional de tonalidad y tempo por secciones, sin modificar el ritmo escrito. Etiquetado de posibles aproximaciones cromáticas monofónicas y corrección de grados alterados.
- Corrección de acordes y bajos en el mezclador, con opción de deshacer y conservar el intervalo al recalcular.
- Nueva versión de recursos y caché. Mantener las transcripciones existentes al actualizar el análisis.

## Desarrollo posterior a 0.8.2 · sin publicar
- Importación de fuentes y pruebas, con ZIP original y medición reproducible.
- Límites armónicos ajustados por cambios espectrales en el perfil multigénero. Mayor resolución temporal de melodía y control de silencio mono y polifónico.
- Caché de desarrollo separada y restauración sin conexión probada en Chromium. El registro de versión estable sigue en 0.8.2.
- Herramientas experimentales externas para evaluar contexto, eventos y separación con cuatro WAV importables.
- Los silencios interrumpen el voto de notas polifónicas. Se distinguen repeticiones breves de la misma tríada con evidencia en al menos dos cuadros. Caché de desarrollo 82d.
- La melodía estabiliza oscilaciones de afinación acotadas antes del redondeo. Se añadieron pruebas de vibrato y pasos cromáticos rápidos. Caché de desarrollo 82e.
