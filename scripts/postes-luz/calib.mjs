// Puntos de calibración plano -> imagen, medidos a mano contra cordones reales en
// v1-BACKUP-original.png. 7 puntos (no 4): la v1 es una imagen generada por IA, no
// una foto real, y una homografía exacta de 4 puntos interpolaba mal lejos de
// ellos (postes cayendo dentro de manzanas). Con más puntos, mínimos cuadrados
// promedia el error en vez de propagarlo.
export const CALIB_PLAN = [
  [154, 265],  // SW
  [154, 603],  // borde izquierdo, esquina Mz12/13 (fila1/fila2)
  [154, 988],  // borde izquierdo, esquina Mz13/14 (fila2/fila3)
  [154, 1374], // borde izquierdo, esquina Mz14/reservas (fila3/banda reservas)
  [880, 603],  // borde derecho, esquina Mz1 (fila1/fila2)
  [880, 1785], // NE
  [154, 1785], // SE
]
export const CALIB_IMG = [
  [1135, 400],
  [1115, 600],
  [1425, 1410],
  [1600, 1900],
  [3600, 1005],
  [4095, 1950],
  [1740, 2070],
]
