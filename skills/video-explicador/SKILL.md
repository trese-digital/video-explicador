---
name: video-explicador
description: 'Produce la parte GRÁFICA de videos explicadores verticales (9:16, 8-60 s) dibujados y animados con código, sin video grabado ni IA generativa, en ocho estilos con plantilla que ya funciona: editorial, plano técnico, papel recortado, pizarrón a mano, maqueta isométrica, ilustrado con textura, maqueta 3D desde un plano y cómic 3D. Úsala SIEMPRE que pidan "un video como este reel" y la referencia sea animada, "explicador animado", "video en 3D de una casa", "que se dibuje solo", "estilo papel / pizarrón / plano / isométrico", "muéstrame en varios estilos", "cómo funciona X en video", o quieran elegir el look de los reels de una marca, aunque no digan "explicador". NO es para editar video grabado ni para tutoriales de pantalla.'
---

# video-explicador

Ocho tipos de video explicador, cada uno con plantilla probada, muestra en MP4 y tips de movimiento. El motor es Hyperframes (HTML a MP4) con GSAP; los dos estilos 3D suman Three.js.

La skill cubre **solo lo gráfico**: no genera voz, música ni efectos de sonido. Si los piden, `references/motor.md` explica cómo montarlos con audio propio.

**Necesita:** Node 22.19 o superior, `ffmpeg` y `ffprobe` en el PATH, e internet la primera vez (descarga Hyperframes, GSAP, Three.js y fuentes). En los comandos, `<skill>` es la carpeta donde está este archivo.

## Elegir el estilo

Si la persona no trae uno decidido, recomienda **uno** y enséñale la muestra (`muestras/<estilo>.mp4`). Elegir viendo es más rápido que elegir leyendo.

| Estilo | Se siente | Úsalo para | Esfuerzo |
|---|---|---|---|
| `editorial` | Revista, seguro, gráfico | Dinero, trámites, servicios, datos | Bajo |
| `plano-tecnico` | Preciso, de arquitecto | Obra, ingeniería, inmuebles, cómo está hecho algo | Bajo |
| `pizarron` | Cercano, alguien te lo explica | Procesos, capacitación, conceptos | Bajo |
| `papel` | Cálido, artesanal | Comida, marcas con oficio, infantil | Medio |
| `ilustrado` | Rico, con luz y textura | "Por dentro": microscopio, materiales, salud | Medio |
| `isometrico` | Juguete, maqueta | Inmuebles, sistemas, varias partes a la vez | Medio |
| `maqueta-3d` | Serio, limpio | Casas y locales desde un plano, casos reales | Medio |
| `comic-3d` | Entretenido, de tendencia | Historias con cámara viajera, obra, objetos cotidianos | Alto |

Ficha completa de cada uno (paleta, movimiento, funciones de la plantilla, trampas): `references/estilos.md`. **Lee solo la ficha del estilo elegido.**

## Flujo

1. **Guion visual.** Una tabla de tiempo contra lo que se ve, con el texto en pantalla. Reglas de gancho, ritmo y cámara en `references/guion-visual.md`. Si el video trae afirmaciones técnicas, legales o de dinero, dilo y pide que las valide quien sabe del tema.
2. **Proyecto.** `node <skill>/scripts/nuevo.mjs <estilo> <carpeta>` copia plantilla, librerías y fuentes. Ya renderiza tal cual.
3. **Cuadro fijo primero.** La ficha del estilo dice qué secciones de la plantilla conservar y cuáles reemplazar. Dibuja la escena final y mírala antes de animar: encuadre lleno y protagonista grande (`guion-visual.md`, Encuadre). Si el objeto principal se ve plano o de clip-art, la animación no lo salva. Para una marca nueva, enseña este cuadro antes de seguir.
4. **Animar.** Contrato técnico en `references/motor.md`.
5. **Revisar.** `npx hyperframes@0.10 lint`, luego `npx hyperframes@0.10 snapshot --at <segundos> --no-end` y **abre la hoja de contacto**. Busca lo que se encima, lo que se corta y lo que no se entiende. Corrige y repite; lo normal son 2 a 4 vueltas.
6. **Entregar.** `node <skill>/scripts/entregar.mjs video.mp4` renderiza, comprime y deja `tira.jpg`. Ábrela antes de mandar el video.

Para comparar looks, dibuja la misma escena en varios estilos, un agente por estilo con un brief común, y pide la revisión a un agente que no haya dibujado ninguno.

## Lo que separa un video bueno de uno genérico

- **Cada estilo se mueve distinto.** El plano se traza, el papel cae, el pizarrón se escribe, la maqueta se arma. Si cambias el look pero todo entra con el mismo fundido, son el mismo video.
- **Un protagonista que cambia de estado.** La pared se moja, la casa se divide en dos, el hielo se derrite. La transformación cuenta la historia; el texto solo la nombra.
- **El primer cuadro ya se entiende** y algo se transforma antes de 1.5 s.
- **Algo nuevo cada medio segundo o segundo**, escalonado. Nada queda congelado, ni en el cierre.
- **Los detalles imperfectos son los que dan oficio:** poros, vetas, hiladas cuatrapeadas, una lasca que cae y rebota.

## Marca

Los colores y la fuente de la plantilla son de muestra. Si la persona tiene marca, pídele paleta, tipografía y logo, y cambia la paleta al principio del archivo; conserva la lógica de color del estilo (qué color significa qué). Sin marca, entrega sin logo y avísalo. De una referencia se copia el formato, nunca el guion, los dibujos ni el personaje.

## Entrega

MP4 1080x1920, 30 fps, H.264, normalmente entre 1 y 15 MB. No lo publiques en redes sin que la persona lo apruebe. Al entregar, di qué le falta (voz, música, marca, validación técnica) y qué quedó flojo.

## Gotchas

Salieron de hacer los ocho estilos y de probar la skill con un tema nuevo.

1. **La pintura que se despega parece gancho, hoja o plátano.** Le pasó a los cinco estilos que dibujan la escena de humedad. → Debe nacer pegada a la pared, seguir unida por un extremo, mostrar el hueco y tener reverso de otro color. Con movimiento se entiende mucho mejor que en cuadro fijo.
2. **Gotas con cola hacia abajo se leen como lluvia.** → Para agua que sube: punta arriba, más chicas conforme suben, y flechas.
3. **Azul translúcido sobre terracota da gris sucio.** → Cambia el color del objeto mojado a un azul opaco, no le pongas una capa encima.
4. **Objeto de escena tapando al protagonista** (un letrero frente a la mancha, un árbol frente al cuarto). Solo se ve en la hoja de contacto. → Que el objeto se caiga o se quite antes de que llegue la cámara.
5. **Cámara final demasiado de lado:** se salió de cuadro uno de los tres números del cierre. → Prueba el último cuadro por separado antes del render completo.
6. **Todo el 3D sale oscuro y sucio** la primera vez. → Sube la luz ambiente antes que el sol, y baja el contraste de la textura a menos de 0.15.
7. **Líneas de luz en las esquinas de los muros 3D.** → Entierra la base del muro 0.12, traslapa las piezas 0.012 y baja `shadow.bias` y `normalBias`.
8. **Muros que suben mientras la cámara está cenital:** se pierde el mejor momento. → Que suban cuando la cámara ya va inclinada.
9. **Palabras que entran con `y` o `scale` se ven desalineadas** con las de su línea. → En subtítulos palabra por palabra, solo opacidad.
10. **Filtros SVG de textura recalculados por cuadro** vuelven eterno el render. → Pinta cada capa una vez a canvas al cargar y mueve la imagen (plantilla `papel`).
11. **Un `rotate(-2.6${x}` sin espacio** no da error: mueve la pieza a otro lado. → Si algo aparece corrido sin razón, revisa las cadenas de `transform`.
12. **El grano dispara el peso** (un clip de 19 s pesó 117 MB). → Usa `entregar.mjs`; si sigue pesado, agrega `hqdn3d=1.5:1.5:4:4` al filtro de ffmpeg.
13. **Escena chica con media pantalla vacía y primer cuadro sin nada.** → Revisa el instante 0 y el encuadre antes de afinar el movimiento; da tiempo de entrada negativo a lo que debe estar desde el inicio.
<!-- alimentar con cada video nuevo: fallo real -> bullet aquí -->
