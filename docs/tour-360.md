# Tour 360

Vista 360 desde el dron con los lotes dibujados encima. Cada lote se pinta con el color de su estado (disponible, reservado, vendido) y al tocarlo se abre la ficha con el botón de WhatsApp.

- Santa Catalina: `/tour-360`
- Barrio Independencia: `/barrio-independencia/tour-360`

Mientras un proyecto no tenga fotos cargadas, la página muestra "Pronto", no se indexa en Google y los botones "360°" del mapa 3D y de la ficha del lote no aparecen. Así la rama se puede publicar sin que cambie nada para los visitantes.

## Ver cómo queda antes de tener fotos

Agregá `?ejemplo=1` a la dirección: usa `public/tour-360/ejemplo.jpg`, una foto falsa con anillos de distancia, para ver los lotes dibujados y la ficha.

## Cargar una foto del dron

1. Exportá la foto 360 como equirectangular 2:1 (por ejemplo 6000 x 3000) y comprimila a 2 a 4 MB en JPG.
2. Guardala en `public/tour-360/<proyecto>/`, por ejemplo `public/tour-360/santa-catalina/centro.jpg`.
3. Sumá una entrada en `lib/tour360/index.ts`, dentro de `PANORAMAS`, con:
   - `lat`, `lng`: dónde estaba el dron (sale de los datos GPS de la foto).
   - `altura`: altura sobre el suelo en metros (la "altura relativa" del dron, no la altura sobre el mar).
   - `rumbo`: hacia dónde mira el centro de la foto, en grados (0 = norte). Se ajusta en el paso siguiente.
   - `fecha`: cuándo se sacó.

## Ajustar el rumbo y la altura

Abrí la página con `?ajustar=1`. Aparecen dos barras para mover el rumbo y la altura hasta que los lotes dibujados calcen con las calles de la foto. Copiá los números que quedan en la entrada de `lib/tour360/index.ts`.

## Direcciones útiles

- `?lote=<id>`: abre mirando a ese lote y lo resalta en blanco. Lo usan los botones del mapa 3D y de la ficha.
- `?punto=<id>`: arranca en otra foto, si hay varias.
- Con dos o más fotos, se pasa de una a otra con las flechas del visor.

## Partes del código

- `lib/tour360/`: lista de fotos y cálculo de dónde cae cada lote en la foto.
- `components/tour360/`: el visor (Photo Sphere Viewer, licencia MIT) y la página.
- `app/tour-360/` y `app/barrio-independencia/tour-360/`: las rutas.
