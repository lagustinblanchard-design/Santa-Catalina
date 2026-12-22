// Tipos y tablas comunes a todos los loteos (estados de lote y su presentación).
//
// TRANSITORIO: el contenido de Santa Catalina (SITE, precios, financiación, etapas…) vive
// ahora en lib/proyectos/santa-catalina/contenido.ts y se re-exporta acá para que los
// componentes que lo importan de '@/lib/data' sigan andando igual. A medida que cada
// componente pase a recibir el proyecto, se importa de su carpeta y esta línea desaparece.
export * from './proyectos/santa-catalina/contenido'

// Disponibilidad de la tabla de 36 cuotas: NO va acá; sale en vivo de la planilla (availableBySize en lib/lots.ts).
// Acá solo el texto, para que la calculadora (cliente) no importe lib/lots entero.
export function availabilityLabel(n: number | null = 0): string {
  if (n === null) return 'Consultar'
  return n === 0 ? 'Sin unidades' : n === 1 ? '1 lote disponible' : `${n} lotes disponibles`
}

export type LotStatus = 'DISPONIBLE' | 'RESERVADO' | 'VENDIDO' | 'FIDEICOMISO' | 'NO_COMERCIALIZABLE'
  | 'CONSULTAR' // sin dato confiable de la planilla: nunca se ofrece como disponible

export const STATUS_LABELS: Record<LotStatus, string> = {
  DISPONIBLE:        'Disponible',
  RESERVADO:         'Reservado',
  VENDIDO:           'Vendido',
  FIDEICOMISO:       'Acuerdo privado',
  NO_COMERCIALIZABLE: 'No comercializable',
  CONSULTAR:         'Consultar',
}

export const STATUS_COLORS: Record<LotStatus, string> = {
  DISPONIBLE:        'bg-green-100 text-green-800 border-green-300',
  RESERVADO:         'bg-yellow-100 text-yellow-800 border-yellow-300',
  VENDIDO:           'bg-red-100 text-red-800 border-red-300',
  FIDEICOMISO:       'bg-purple-100 text-purple-800 border-purple-300',
  NO_COMERCIALIZABLE: 'bg-gray-100 text-gray-500 border-gray-300',
  CONSULTAR:         'bg-blue-100 text-blue-800 border-blue-300',
}

// Paleta para el PDF imprimible (scripts/plano-pdf/). Los hex son los mismos que
// usa el SVG de components/InteractiveLotMap.tsx.
//
// La trama no es decorativa: en escala de grises los cinco `fill` caen dentro de una
// banda del 6% (luminancias 224,6 / 232,5 / 217,6 / 224,2 / 231,0), o sea que
// impresos en blanco y negro son indistinguibles entre sí. La trama es la única
// señal que sobrevive, y se dibuja con `stroke`, que sí está bien separado.
export type LotHatch = 'none' | 'diag45' | 'cross' | 'diag135' | 'vert90'

export const STATUS_PRINT: Record<LotStatus, {
  fill: string; stroke: string; hatch: LotHatch; abbr: string
}> = {
  // Sin trama a propósito: el vacío se lee más rápido que cualquier patrón, y es el
  // estado que el cliente busca primero.
  DISPONIBLE:        { fill: '#bbf7d0', stroke: '#16a34a', hatch: 'none',    abbr: 'DISP.' },
  RESERVADO:         { fill: '#fef08a', stroke: '#ca8a04', hatch: 'diag45',  abbr: 'RES.' },
  VENDIDO:           { fill: '#fecaca', stroke: '#dc2626', hatch: 'cross',   abbr: 'VEND.' },
  FIDEICOMISO:       { fill: '#e9d5ff', stroke: '#9333ea', hatch: 'diag135', abbr: 'AC. PRIV.' },
  NO_COMERCIALIZABLE:{ fill: '#e5e7eb', stroke: '#9ca3af', hatch: 'vert90',  abbr: 'N/C' },
  CONSULTAR:         { fill: '#bfdbfe', stroke: '#2563eb', hatch: 'vert90',  abbr: 'CONS.' },
}
