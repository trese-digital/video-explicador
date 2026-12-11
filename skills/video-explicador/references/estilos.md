# Fichas de estilo

Lee solo la del estilo elegido. Cada ficha dice cómo se ve, cómo se mueve, qué conservar y qué reemplazar de la plantilla, y qué vigilar. Los nombres entre comillas son los comentarios de sección del código: búscalos con Grep en lugar de leer todo el archivo. Las cinco primeras del índice cuentan la misma escena (humedad que sube por una pared), así que sirven para comparar. `ilustrado` cuenta el mismo tema en un video más largo.

Índice: [editorial](#editorial) · [plano-tecnico](#plano-tecnico) · [papel](#papel) · [pizarron](#pizarron) · [isometrico](#isometrico) · [ilustrado](#ilustrado) · [maqueta-3d](#maqueta-3d) · [comic-3d](#comic-3d)

## editorial
**Se ve:** formas geométricas grandes, color sólido, 5 colores más sus tonos. El volumen se da con una segunda forma plana más oscura de borde duro. Sin textura, degradado ni sombra difusa. Fuente Archivo 800; la palabra clave va en un bloque de color.
**Se mueve:** seco y con ritmo. `expo.out` de 0.5 a 0.6 s y rebote mínimo.
- Palabras por máscara, una cada 0.14-0.25 s; el bloque clave entra como sello (escala 1.9 a 1 en 0.42 s y su sombra se desliza después).
- Construcción por hiladas de abajo hacia arriba: 0.17 s entre hiladas, 0.05 s entre piezas.
- Cambio de color **de golpe** cuando el frente toca la pieza, nunca gradual.
- Elementos repetidos a compás: `pasos(t)` da saltos secos cada 0.6 s con columnas desfasadas 0.2 s.
**Plantilla:** paleta al inicio; `front0(x)` forma del frente; `brickSvg`, `gotaU`, `flecha`, `hoja` dibujan; `cinta(...)` genera una tira que se enrolla; `dibujar(t)` mueve lo continuo.
- **Conserva:** "paleta", "utilidades", `cinta`, `pasos` y la forma de armar el timeline.
- **Reemplaza:** "fondo" a "planta" (cada una es un bloque de SVG) y, dentro de `dibujar(t)`, las secciones de agua, poros y pintura. Las posiciones del texto están medidas a mano para esa frase: mide las tuyas.
**Cuida:** demasiados elementos iguales se vuelven patrón. Varía tamaños y deja aire.

## plano-tecnico
**Se ve:** azul profundo con retícula, línea blanca en tres grosores (corte, proyección, detalle), achurados reales por material. Un solo color pleno para lo que importa (cian) y ámbar para la palabra clave. Barlow Condensed 500/600, etiquetas de 42 px o más.
**Se mueve:** con precisión de máquina, sin rebotes: `power2.inOut` o `power3.out`.
- Orden de dibujante: ejes y cotas (0-0.9 s), contorno grueso (0-1.5), hiladas (0.75-2.0), achurado que barre en diagonal (1.1-2.5).
- Una cruz de mira acompaña la punta del trazo principal.
- La etiqueta aparece cuando su línea guía llega: guía 0.38 s, punto 0.18, texto 0.4.
- El nivel sube como instrumento, con una cota que lo sigue.
**Plantilla:** `P(d, clase)` crea trazos con `pathLength=1`; `dash(sel, t0, dur)` los dibuja; `cota(...)`; `flakeGeom`; `updTitulo(t)`; `dibujar(t)`.
- **Conserva:** utilidades, "defs" (achurados por material), "reticula", `cota`, `dash`, `fillpop` y `updTitulo`.
- **Reemplaza:** "geometria base", "suelo", "muro", "agua en muro", "pintura" e "interior". En "textos" van las palabras y etiquetas con coordenadas medidas para esa frase.
**Cuida:** no inventes medidas. Las cotas pueden ir sin número. Lo secundario (muebles) en línea media, o compite con el corte.

## papel
**Se ve:** capas de cartulina con fibra, borde de corte claro de 2-3 px y 5 a 7 alturas reales con una sola dirección de luz. Contornos irregulares, como de tijera. Crema, terracota, mostaza, salvia y azules opacos. Fraunces 600/900.
**Se mueve:** stop motion.
- Tiempo cuantizado a 12 pasos por segundo, con temblor por pieza de ±1.5 px y ±0.3°.
- Las hojas caen: entran de 1.12 a 1.25 veces más grandes con la sombra lejana y difusa; al asentarse la sombra se cierra (0.4-0.65 s).
- Olas apiladas que suben por turnos con 0.3 s de desfase y vaivén lateral.
- Cambios de estado volteando la pieza en 3 pasos de `scaleX`.
**Plantilla:** `gen()` arma la lista de piezas por capa con `add(nivel, id, svg)`; `raster(...)` pinta cada pieza una sola vez; `dropAnim`, `popAnim`, `growAnim`, `riseAnim` son las entradas; `buildPeels` y `peelGeom`, las tiras enrolladas. La construcción es asíncrona: registra el timeline al final.
- **Conserva:** "util", "filtros", "piezas" (`mk` y las animaciones base), "montaje en orden de capa", `textPiece` y "reloj".
- **Reemplaza:** "agua: tiempos", todo `gen()` (la escena) y "configuracion de movimiento por id". Si no usas tiras enrolladas, quita el item `peels`.
- **Capas:** el nivel va de 1 (fondo) a 7 (arriba) y define altura y sombra. Dentro de un nivel manda el orden de `add()`. Lo que no tiene configuración de movimiento se queda quieto y se pinta junto.
- **`mode`:** `drop` para lo que cae (lleva sombra lejana y cercana por separado); `full` para lo que gira, crece, sube o se recorta, como agujas de reloj o masa que se infla.
- **Título:** se dibuja a 108 px y se reduce con `TE` (.87) alrededor de `TX,TY`. Es el único lugar donde se cambia.
- **Colocar y agrandar:** dibuja cada objeto alrededor de (0,0) y ponlo con `en(x, y, escala, svg)`. Su pivote para animar es `pp(x, y, escala)`, así no recalculas coordenadas al moverlo o crecerlo.
- **Primer cuadro:** da `t0` negativo (por ejemplo `dropAnim(-.75, ...)`) a lo que debe estar puesto desde el inicio; si todo arranca en 0, abres con la pared vacía. Usa -0.8 o menos, o la sombra sale a medio cerrar.
**Cuida:** las sombras lejanas se ven como manchas si caen muchas piezas juntas; escalónalas. Pesa más que los otros (unos 13 MB por 8 s).

## pizarron
**Se ve:** blanco cálido, tres plumones (negro, azul, naranja). Línea con temblor, grosor variable y doble pasada; relleno de rayado semitransparente que se sale del contorno. Notas cortas con flecha. Gochi Hand.
**Se mueve:** alguien lo dibuja.
- `stroke-dashoffset` con velocidad de mano: lento en curvas y extremos, rápido en rectas.
- Un plumón SVG sigue la punta del trazo principal y cambia de color al cambiar de tema.
- Título revelado letra por letra, ponderado por el ancho de cada una.
- Rayado en zigzag que sigue al nivel del agua.
- Al terminar, las líneas respiran: 3 versiones del temblor, una cada 4 cuadros, solo en trazos principales.
**Plantilla:** `ink`, `line`, `rect`, `oval`, `hatch`, `arrow`, `drop`, `note` dibujan a mano; `place(nodos, t0, t1)` reparte el dibujo en el tiempo; `warp` da la velocidad; `mkPen` y `plumas(t)` mueven los plumones; `boil` hace la respiración.
- **Conserva:** todo lo anterior a "suelo" (azar, trazo a mano, rayado, piezas reutilizables) y desde "curva de tiempo de un trazo" hasta "unidades de dibujo", más "titulo", "plumones" y "boiling".
- **Reemplaza:** "suelo" a "sol y notas" (la escena), "calendario de dibujo" (qué se traza y cuándo) y "agua", "gotas" y "pintura".
**Cuida:** máximo 2 o 3 trazos en paralelo o deja de parecer una mano. Debe parecer dibujo de alguien con buena mano, no un filtro tembloroso.

## isometrico
**Se ve:** diorama en proyección isométrica real sobre fondo liso, con tres tonos por volumen (arriba claro, izquierda medio, derecha oscuro). Ocupa 85-95% del ancho. Sora 800.
**Se mueve:** juguete que se arma, solo sobre los ejes x, y, z.
- `caer(sel, t0, dz)`: cae por z con `power2.in` en 0.3 s, se aplasta de 6 a 10% y asienta. Un mueble cada 0.25-0.4 s.
- Los muros crecen desde la base: sube el recorte y la corona baja con la altura.
- La lámpara se prende con un parpadeo y cambia la luz de todo el cuarto.
- El diorama flota 8 px con periodo de 4 s y su sombra reacciona.
**Plantilla:** `iso(x,y,z)` proyecta; `face(...)` dibuja en coordenadas locales de un plano, así las texturas quedan en perspectiva solas; `box`, `cyl`, `leaf`; `section`, `stainFace`; `flkGeom` dobla desde una bisagra; `dibujar(t)`.
- **Conserva:** "Proyeccion isometrica real", `face`, "Cajas, cilindros, hojas" y `caer`.
- **Reemplaza:** "Perfiles del terreno", "Cara de tierra cortada", "Corte de muro" y lo que arma `buildScene()`. Dibuja de atrás hacia adelante.
**Cuida:** el orden de dibujo mientras caen las piezas. Cada escena nueva es otra maqueta: es el estilo plano que menos se reutiliza.

## ilustrado
**Se ve:** ilustración con volumen, textura de ruido, luz cálida contra fría y brillos. Es el look de los reels de "esto pasa por dentro". Bricolage Grotesque 700; palabra clave en ámbar con subrayado que crece.
**Se mueve:** cine. Acercamiento lento en cada escena y **viaje al interior**: la cámara se mete en el objeto y corta a lo que pasa dentro.
- Transición: escala de 1 a 6 con `power3.in` en 0.7 s y cruce de 0.15-0.25 s con la escena siguiente, que sigue acercándose.
- Frentes orgánicos: un campo de "tiempo de llegada" con ruido; subir el umbral hace crecer la mancha, con borde y sales.
- Cristales, gotas y lascas con arranque escalonado y gravedad real.
**Plantilla:** todo en canvas 2D (`escena.js`). `fbm` y `tex` generan texturas una vez; `stain(p)`, `wet(h)`; `crystal`; `film` y `bulge` deforman y rompen una capa; `layer(...)` monta cámara y cruces; `PG` son los textos.
- **Conserva:** "utilidades deterministas", "cámara y montaje" y "subtítulos por palabra".
- **Reemplaza:** "cuarto", "corte de la pared" y "macro". Cada escena es una función `(g, t)` que pinta el cuadro completo; `draw(t)` decide cuál se ve y con qué acercamiento.
**Cuida:** el velo oscuro detrás del texto es necesario para que se lea. El grano pesa: comprime con `entregar.mjs`.

## maqueta-3d
**Se ve:** maqueta blanca con piso de madera, corona de muro oscura, muebles simples y pocos acentos de color. Sombra suave de render profesional. Archivo 700.
**Se mueve:** un plano azul se dibuja, la cámara se inclina y los muros se levantan desde el trazo. Entran muebles, árboles y coche, y al final las etiquetas ancladas.
- Plano 0-2.6 s, inclinación 2.55-4.7, muros desde 3.3 con `back` escalonados de atrás hacia adelante, muebles desde 4.1 cada 0.05-0.1 s, etiquetas cada 1.2 s.
**Plantilla:** `PLAN.muros` es la fuente de datos, en metros: `{o: eje, c: coordenada, a, b, v: [[tipo, desde, hasta]]}` con `vent`, `vtal` (ventanal) y `pta`. De ahí salen el trazo, los muros, los vanos y las puertas. Pisos, muebles (`grupo(x, z, t0, f)`) y etiquetas (`TAGS`) se acomodan a mano. `pose(t)` es la cámara.
- **Conserva:** todo menos los datos de la casa.
- **Reemplaza:** `PLAN`, "cotas y nombres", "pisos interiores y lote", "muebles", "exterior", "eventos" y `TAGS`.
**Cuida:** la luz se promedia en 24 pasadas por cuadro (`SAMPLES`): unos 3 min de render por 10 s. Para probar, bájalo a 8. Si el plano es de un cliente, quita nombre y dirección.

## comic-3d
**Se ve:** 3D con contorno de tinta, textura ligera, sol fuerte y cielo con nubes. Texto Archivo 800 negro con borde blanco grueso. Es el look de las cuentas de "cómo funciona" en tendencia.
**Se mueve:** **una sola cámara que nunca corta**: viaja de un detalle al siguiente y se detiene lo que dura la frase.
- Gancho con transformación en el primer segundo (una casa se divide en dos).
- Golpes físicos: flecha que cae, letrero que se desploma, bloques que se apilan, grieta que avanza con polvo y sacudida corta.
- Cierre con vista general y números sobre cada punto.
**Plantilla:** `casas.js`. `K` es la lista de paradas de cámara `[t, posición, mirada]` con curva suave; `casa()` arma el objeto; `bx`, `cyl`, `mata` son piezas; `ids` y el paso de normales dibujan el contorno (todo objeto nuevo debe pasar por `add` para tener línea); `lascas`, `grieta` y `cuarto` son los daños; `draw(t)`.
- **Conserva:** "utilidades", "escena base", "cielo", "tubería" y `curva`.
- **Reemplaza:** "suelo" a "números finales", la lista `K` y el cuerpo de `draw(t)` hasta la cámara.
**Cuida:** es el más laborioso. Unos 4 min de render por 20 s con 10 pasadas. La plantilla viene muda; el comentario al final de `index.html` trae los segundos donde quedan bien los efectos de sonido.
