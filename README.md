# Guitar-tion v0.8.2 — copia portátil para Codex Cloud

App personal de estudio de guitarra en español, HTML/CSS/JavaScript estático. Estado inicial: commit de Sites 9ed32d2b7bf9516c8ed4e827b65e3bbae998f270, versión publicada 0.8.2. Esta copia de migración es independiente del alojamiento original.

## Arranque y pruebas
- Node.js 20+ recomendado. El motor y los tests unitarios no requieren npm install.
- En la raíz: `node --test tests/*.test.cjs`.
- Previsualización local: `python -m http.server 8000 --bind 0.0.0.0 --directory dist`. Configurar el puerto 8000 en HTTP Previews del entorno si está disponible. Para uso fuera del preview, usar HTTPS y hosting autorizado.
- Python 3, NumPy, SciPy, scikit-learn, FluidSynth (libfluidsynth.so.3) y TimGM6mb.sf2 son dependencias de experimentos reproducibles. Pillow y PyMuPDF para el test de PDF rasterizado. Revisar las versiones e instalar solo lo necesario. El entorno debe permitir los repositorios de paquetes. Los recursos de voz y modelos externos son opcionales.
- Consultar AGENTS.md, PROGRESS.md, LIMITATIONS.md, ROADMAP.md, TESTS.md y BENCHMARKS.md.

## Migración
El ZIP contiene los archivos del código y documentación, no incluye el MP3 privado, claves de firma, tokens, ni la identidad de Sites. Se añadió el motor 0.8.1 como referencia para reproducir mediciones sin depender del historial del repositorio original. La app seguirá funcionando con sus ejemplos sintéticos.
La revisión en GitHub/Codex Cloud no actualiza automáticamente la web de Sites existente. Esa integración debe verificarse y autorizarse por separado. Mantener el enlace de Sites como versión usable hasta disponer de una publicación nueva validada.

## Desarrollo Cloud
El código editable y los recursos estáticos están en dist. No se requiere compilación. El puerto 8000 está reservado en este entorno. Para la prueba local usar `python -m http.server 3000 --bind 127.0.0.1 --directory dist` en un puerto libre. El ZIP sigue registrado y el README inicial del repositorio está en README.original.md.

Ver [estado](PROGRESS.md), [resultados](BENCHMARKS.md) y [experimentos CPU y exportación de pistas](research/CLOUD.md). La rama de desarrollo no cambia la publicación de Sites.
