import { fitHomography } from './homography.mjs'
import { CALIB_PLAN, CALIB_IMG } from './calib.mjs'

const homography = fitHomography(CALIB_PLAN, CALIB_IMG)

// El borde x=154 (perímetro izquierdo, lado monte/fondo) no se ajusta bien con
// NINGUNA homografía: los residuos del fit muestran ~150-200px de error
// sistemático ahí (ver calib.mjs), mientras el resto de la grilla ajusta con
// <25px. Esto es esperable — v1 es una imagen generada por IA a partir de una
// foto real, no una foto real en sí, así que esa línea no es perfectamente recta/
// proyectiva. Para ESTE borde puntual se usa interpolación lineal directa entre
// los puntos medidos a mano (exactos por construcción), en vez de la homografía.
const LEFT_EDGE_PLAN_Y = [265, 603, 988, 1374, 1785]
const LEFT_EDGE_IMG = [
  [1135, 400],
  [1115, 600],
  [1425, 1410],
  [1600, 1900],
  [1740, 2070],
]

function interpLeftEdge(y) {
  let i = 0
  while (i < LEFT_EDGE_PLAN_Y.length - 2 && y > LEFT_EDGE_PLAN_Y[i + 1]) i++
  const y0 = LEFT_EDGE_PLAN_Y[i], y1 = LEFT_EDGE_PLAN_Y[i + 1]
  const t = (y - y0) / (y1 - y0)
  const [x0, py0] = LEFT_EDGE_IMG[i]
  const [x1, py1] = LEFT_EDGE_IMG[i + 1]
  return [x0 + (x1 - x0) * t, py0 + (py1 - py0) * t]
}

export function planToImg(X, Y) {
  if (X === 154) return interpLeftEdge(Y)
  return homography(X, Y)
}
