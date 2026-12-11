# Cambios

Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versionado semántico: sube `version` en `.claude-plugin/plugin.json` en cada publicación o quienes ya la instalaron no reciben el cambio.

## [0.1.0] - 2026-12-11

### Agregado
- Primera versión pública.
- Ocho estilos con plantilla que renderiza tal cual: `editorial`, `plano-tecnico`, `papel`, `pizarron`, `isometrico`, `ilustrado`, `maqueta-3d` y `comic-3d`, cada uno con muestra en MP4.
- `scripts/nuevo.mjs`: crea un proyecto desde un estilo. Descarga GSAP, Three.js y las fuentes de npm la primera vez y copia solo lo que usa la plantilla.
- `scripts/entregar.mjs`: render, compresión y tira de revisión en un paso.
- `references/`: ficha por estilo (qué conservar y qué reemplazar de cada plantilla), guion visual, y contrato técnico del motor.

### Limitaciones conocidas
- Solo cubre la parte gráfica: los videos salen mudos.
- Probada en Windows 11. En macOS y Linux no se ha probado.
- La plantilla `papel` falló una vez al sacar el primer `snapshot`; no se volvió a repetir y no se encontró la causa.
