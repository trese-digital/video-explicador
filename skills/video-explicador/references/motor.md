# Motor: contrato técnico

## Reglas que no se rompen
El render pide los cuadros en cualquier orden y en varios procesos. Por eso todo debe ser **función del tiempo**:

- Un solo `gsap.timeline({ paused: true })` en `window.__timelines.main`, con la raíz `data-composition-id="main"` y `data-duration` en segundos.
- Lo continuo va en una función `dibujar(t)` (o `draw(t)`) sin estado previo:
  ```js
  const px = { t: 0 };
  tl.to(px, { t: DUR, duration: DUR, ease: 'none', onUpdate: () => dibujar(px.t) }, 0);
  dibujar(0);
  ```
- Azar solo con semilla (las plantillas traen `rng` o `mul`). Nada de `Math.random`, `Date.now`, `requestAnimationFrame`, `setTimeout` ni animación CSS.
- Todo local: fuentes, GSAP y Three.js en `assets/`. Sin red. `nuevo.mjs` las baja de npm una vez a `~/.cache/video-explicador` y copia solo lo que usa la plantilla. Para otra fuente, descarga su `.woff2` (por ejemplo de Fontsource) a `assets/fonts/` y cambia el `@font-face`.
- Si la construcción es asíncrona (fuentes, imágenes), registra la promesa en `window.__hf.buildReady.<nombre>` y el timeline al final.

Al cambiar la duración, cámbiala en **tres** lugares: `data-duration` en el HTML; la constante `DUR`, o el `{t:8, duration:8}` del proxy, en el código; y los tiempos de cada pieza, o el final queda sin acción.

## Trampas
- Estado inicial con `gsap.set` o `fromTo`, no con `tl.set(x, {...}, 0)`.
- No animes un `transform` que ya tiene valor en CSS o en el atributo SVG: envuélvelo en otro `<g>`.
- Nombres globales prohibidos: `top`, `name`, `parent`, `length`, `status`. Encierra todo en una función.
- El texto se mide después de cargar la fuente (`document.fonts.load`).

## Comandos
```bash
node <skill>/scripts/nuevo.mjs plano-tecnico mi-video
cd mi-video
npx hyperframes@0.10 lint
npx hyperframes@0.10 snapshot --at 0,1.5,3,5,7.5 --no-end   # imprime la ruta de contact-sheet.jpg: ábrela
npx hyperframes@0.10 check                                   # contraste, zonas seguras, textos cortos
node <skill>/scripts/entregar.mjs video.mp4
```
**Qué instantes pedir en `snapshot`:** siempre el 0 y el 0.5 (ahí se ve si el gancho existe), la mitad de cada acción, medio segundo después de cada cambio y el último cuadro. Con 8 a 10 instantes basta.

Si `snapshot` falla en la primera corrida de un proyecto nuevo, repítelo una vez antes de buscar el error: pasó una vez con `papel`, no se repitió en cinco intentos y no se encontró la causa.

`entregar.mjs` deja también `render.mp4` (sin comprimir, pesa de 2 a 10 veces más). Se puede borrar; solo se entrega el otro.

`check` tarda de 1 a 4 minutos y es la última revisión, no la de cada vuelta. Sale con error solo si encuentra `✗` (por ejemplo, texto con poco contraste): eso se corrige. De los avisos `⚠` atiende `outside_safe_zone` cuando el texto se tenga que leer; `container_overflow`, `composition_file_too_large` y `audio_none` son normales en estas plantillas.

## Tiempos de render medidos (laptop reciente con gráficos integrados)
| Estilo | Video | Render |
|---|---|---|
| pizarron, plano-tecnico | 8 s | 20-30 s |
| editorial, isometrico | 8 s | 40-50 s |
| papel | 8 s | 1 min |
| ilustrado | 19 s | 1 min |
| maqueta-3d | 10 s | 3 min |
| comic-3d | 20 s | 4-5 min |

Los 3D largos conviene mandarlos en segundo plano.

## Tubería 3D (maqueta-3d y comic-3d)
Cada cuadro se dibuja varias veces moviendo un poco la luz y la cámara, y se promedia en un buffer flotante. De ahí salen las sombras suaves y los bordes limpios, sin Blender.
- `SAMPLES`: 24 en la maqueta y 10 en el cómic. Baja a 6-8 para probar.
- Luz: un sol con sombra, una luz de cielo que cambia de dirección en cada pasada y ambiente. Una superficie blanca horizontal debe quedar cerca de 0.9, sin quemarse.
- Contorno del cómic: un segundo paso guarda normal, identificador y profundidad, y dibuja línea donde cambian. Lo transparente (manchas) se apaga en ese paso.
- Etiquetas y números son HTML anclado: se proyecta el punto 3D con `v.project(cam)` en cada cuadro.
- Las UV van en metros (`metros(geo)`), así la textura tiene la misma escala en todas las piezas.
- Three.js 0.187 no trae `.min.js`: se usan `three.module.js` y `three.core.js`.

## Agregar voz, música o efectos
La skill no los genera. Con audio propio o con licencia:
1. Copia el archivo a `assets/` y agrégalo dentro de la raíz con su propio `id`: `<audio id="voz" src="assets/voz.mp3" data-start="0" data-duration="18" data-volume="1"></audio>`. Sin `id`, el render sale mudo.
2. Para voz sincronizada necesitas el segundo en que se dice cada palabra: lo dan varios servicios de voz o un transcriptor con marcas de tiempo. Reemplaza con esos segundos los de la lista de textos (`PG` en ilustrado, maqueta y cómic).
3. Mueve cada evento visual a la palabra que lo nombra.

Genera la voz hasta que el guion esté aprobado: cambiar el texto después obliga a repetir audio y tiempos.
