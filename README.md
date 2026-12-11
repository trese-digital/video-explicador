# video-explicador

Skill de Claude Code que produce videos explicadores verticales (9:16, de 8 a 60 segundos) **dibujados y animados con código**. No usa video grabado ni generadores de imagen: todo es SVG, canvas y Three.js, así que puedes corregir un color, un texto o un segundo exacto sin que cambie lo demás.

Muestras en video: **https://trese-digital.github.io/video-explicador/**

## Los ocho estilos

| Estilo | Cómo se ve | Para qué sirve | Esfuerzo |
|---|---|---|---|
| `editorial` | Formas grandes y color sólido | Dinero, trámites, servicios, datos | Bajo |
| `plano-tecnico` | Línea blanca sobre azul, con cotas | Obra, ingeniería, inmuebles | Bajo |
| `pizarron` | Plumones y trazo a mano | Procesos, capacitación, conceptos | Bajo |
| `papel` | Cartulina recortada, stop motion | Comida, marcas con oficio, infantil | Medio |
| `ilustrado` | Luz, textura y cámara que entra al objeto | Ver algo por dentro | Medio |
| `isometrico` | Diorama que se arma por piezas | Inmuebles, sistemas | Medio |
| `maqueta-3d` | De un plano azul a una casa en pie | Casas y locales desde un plano | Medio |
| `comic-3d` | 3D con contorno de tinta y cámara viajera | Historias, obra, objetos cotidianos | Alto |

## Requisitos

- Node 22.19 o superior (lo exige Hyperframes).
- `ffmpeg` y `ffprobe` en el PATH.
- Internet la primera vez: `npx` baja Hyperframes, que puede pedir su propio navegador, y `nuevo.mjs` baja GSAP, Three.js y las fuentes de npm a `~/.cache/video-explicador`.

## Instalación

**Claude Code (plugin, recomendado):**

```
/plugin marketplace add trese-digital/video-explicador
/plugin install video-explicador@trese-video-explicador
```

**Manual:** copia `skills/video-explicador/` a `~/.claude/skills/` (para todos tus proyectos) o a `.claude/skills/` de un proyecto.

**claude.ai:** comprime la carpeta `skills/video-explicador/` en un .zip y súbela en *Customize > Skills* (requiere ejecución de código activada). No está probada ahí: el entorno debe tener ffmpeg, un navegador para Hyperframes y acceso a npm.

## Uso rápido

Pídeselo a Claude Code con tus palabras:

> hazme un video explicador de 20 segundos sobre por qué se empaña el espejo del baño; recomiéndame un estilo y enséñame el cuadro final antes de animarlo

Por dentro corre estos comandos (rutas relativas a `skills/video-explicador/`):

```
node scripts/nuevo.mjs papel mi-video          # crea el proyecto desde la plantilla
cd mi-video
npx hyperframes@0.10 lint                           # revisa la composición
npx hyperframes@0.10 snapshot --at 0,1.5,3,5,7.5 --no-end   # hoja de contacto
node <skill>/scripts/entregar.mjs video.mp4    # render, compresión y tira.jpg
```

Tiempos de render en una laptop con gráficos integrados: de 20 segundos a 1 minuto los estilos planos, de 3 a 5 minutos los 3D.

## Qué incluye

| Ruta en `skills/video-explicador/` | Contenido |
|---|---|
| `SKILL.md` | Cómo elegir estilo, flujo y gotchas que lee Claude |
| `plantillas/` | Los ocho proyectos base, listos para renderizar |
| `muestras/` | Un MP4 por estilo |
| `references/` | Ficha por estilo, guion visual y contrato técnico del motor |
| `scripts/` | `nuevo.mjs` y `entregar.mjs` |

## Qué no hace

- No genera voz, música ni efectos de sonido. `references/motor.md` explica cómo agregar los tuyos.
- No edita video grabado. Para eso está [reel-desde-video](https://trese-digital.github.io/reel-desde-video/).
- No verifica los datos de tu guion: si explicas salud, leyes o dinero, que lo revise quien sabe del tema.

Las plantillas y las muestras usan datos ficticios de ejemplo. No son asesoría técnica ni de valuación.

## Licencias de las dependencias

El repositorio no incluye librerías ni fuentes de terceros; se descargan de npm al crear un proyecto.

- [Hyperframes](https://hyperframes.heygen.com) de HeyGen (Apache 2.0). Probada con la versión 0.10.
- [GSAP](https://gsap.com/standard-license) (licencia estándar sin costo; revísala si vas a vender una herramienta de animación).
- [Three.js](https://threejs.org) (MIT).
- Fuentes de [Fontsource](https://fontsource.org): Archivo, Barlow Condensed, Bricolage Grotesque, Fraunces, Gochi Hand y Sora (SIL Open Font License).
- [FFmpeg](https://ffmpeg.org) (LGPL o GPL, según la compilación).

## Autor y licencia

Trese Digital. Licencia MIT (ver `LICENSE`).
