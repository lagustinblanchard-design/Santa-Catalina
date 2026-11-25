// Homografía plano (lib/plano.ts, unidades a 2.4 px/m) -> píxeles de la imagen v1.
// Resuelta por DLT (4 correspondencias exactas -> sistema 8x8 por eliminación gaussiana).

function solveNxN(M0, n) {
  const M = M0.map((row) => [...row])
  for (let col = 0; col < n; col++) {
    let piv = col
    for (let r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r
    ;[M[col], M[piv]] = [M[piv], M[col]]
    const pivVal = M[col][col]
    for (let c = col; c <= n; c++) M[col][c] /= pivVal
    for (let r = 0; r < n; r++) {
      if (r === col) continue
      const factor = M[r][col]
      for (let c = col; c <= n; c++) M[r][c] -= factor * M[col][c]
    }
  }
  return M.map((row) => row[n])
}

// planPts, imgPts: arrays de N>=4 puntos [x,y]. Con N=4 resuelve exacto; con N>4
// ajusta por mínimos cuadrados (ecuaciones normales A^T A x = A^T b) — necesario
// porque la v1 es una imagen generada por IA, no una foto real: sus líneas no son
// perfectamente rectas/proyectivas, así que 4 puntos exactos pueden interpolar mal
// lejos de ellos. Más puntos promedian el error en vez de propagarlo.
export function fitHomography(planPts, imgPts) {
  const n = planPts.length
  const A = []
  const b = []
  for (let i = 0; i < n; i++) {
    const [X, Y] = planPts[i]
    const [u, v] = imgPts[i]
    A.push([X, Y, 1, 0, 0, 0, -X * u, -Y * u])
    b.push(u)
    A.push([0, 0, 0, X, Y, 1, -X * v, -Y * v])
    b.push(v)
  }
  // A^T A (8x8) y A^T b (8x1)
  const AtA = Array.from({ length: 8 }, () => new Array(8).fill(0))
  const Atb = new Array(8).fill(0)
  for (let row = 0; row < A.length; row++) {
    for (let i = 0; i < 8; i++) {
      Atb[i] += A[row][i] * b[row]
      for (let j = 0; j < 8; j++) AtA[i][j] += A[row][i] * A[row][j]
    }
  }
  const augmented = AtA.map((row, i) => [...row, Atb[i]])
  const [a, bb, c, d, e, f, g, h] = solveNxN(augmented, 8)
  return function planToImg(X, Y) {
    const w = g * X + h * Y + 1
    return [(a * X + bb * Y + c) / w, (d * X + e * Y + f) / w]
  }
}
