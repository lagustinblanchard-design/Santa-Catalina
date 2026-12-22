// Modelo de proyecto: todo lo que distingue a un loteo de otro (plano, georreferencia,
// planilla de disponibilidad, foto aérea). Los componentes de mapa 2D/3D, la ficha de lote
// y el chequeo diario de la planilla reciben un Proyecto en vez de tener los datos de
// Santa Catalina metidos adentro — sumar un loteo nuevo es cargar su carpeta en
// lib/proyectos/<slug>/ y registrarlo en lib/proyectos/index.ts.
//
// Sólo datos (nada de funciones): un Proyecto viaja de componentes de servidor a
// componentes de cliente, y para eso tiene que poder serializarse.
import type { LotStatus } from '@/lib/data'

/** Punto en coordenadas del plano, con el eje Y hacia abajo (como en un SVG). */
export type Punto = [number, number]

/** Rectángulo en coordenadas del plano (las del PDF de mensura): [x0, y0, x1, y1]. */
export type Rect = [number, number, number, number]

/**
 * Forma de un lote o reserva en el plano: un rectángulo (Santa Catalina, cuadrícula
 * ortogonal) o un polígono con sus vértices en orden (loteos girados o con trapecios).
 */
export type Forma = Rect | Punto[]

/** Lote ya armado, con estado y precio — lo que consumen mapas, fichas y calculadoras. */
export type Lot = {
  id: string      // 'M1-L1'
  block: number   // número de manzana
  lot: number     // número dentro de la manzana
  /** Cómo se muestra el lote si no es su número (ej. 'VIII' en Barrio Independencia). */
  etiqueta?: string
  dims: string    // e.g. "12×30"
  sqm: number     // m²
  status: LotStatus
  price?: number  // USD de lista (sólo DISPONIBLE con precio publicado)
}

/**
 * Transformación conforme (rotación + escala uniforme) plano → lat/lng, ajustada por
 * mínimos cuadrados sobre puntos GPS reales. Ver lib/geo/calibration.ts.
 */
export type Calibracion = {
  refSvg: [number, number]     // punto de referencia en el plano
  refLngLat: [number, number]  // el mismo punto en el terreno
  a: number                    // m por unidad del plano
  b: number                    // m por unidad del plano
  /** Corrimiento rígido en Y para las filas del plano que estén por debajo de `desdeY`. */
  bandaInferior?: { desdeY: number; offsetY: number }
}

export type Proyecto = {
  slug: string             // URL: payedesarrollos.com/<slug>
  nombre: string           // 'Santa Catalina'
  marca: string            // nombre comercial del loteo ('Distrito Payé')
  ciudad: string
  /** Centro del loteo, para encuadrar mapas y para los datos estructurados. */
  centro: { lat: number; lng: number }

  disponibilidad:
    | {
        /** Planilla de Google Sheets publicada a la web, con una hoja "MZ <n>" por manzana. */
        fuente: 'planilla'
        sheetId: string
        manzanas: number[]
        /** Total de lotes esperado: el chequeo diario avisa si la planilla no da este número. */
        totalLotes: number
      }
    | {
        /** CRM (api.payedesarrollos.com): GET /desarrollos/<slug>/disponibilidad → { lotes: {id: estado} }. */
        fuente: 'crm'
        slug: string
        totalLotes: number
      }

  plano: {
    lotes: Record<string, Forma>         // por id de lote ('M1-L1')
    letraManzana: Record<number, string> // letra catastral de cada manzana
    /** Espacios verdes / reservas municipales: se dibujan como parque, nunca como lotes. */
    reservas: { name: string; coords: Forma }[]
    /** Nombres de calle para el plano 2D: posición del centro del texto y giro en grados. */
    calles?: { nombre: string; x: number; y: number; angulo: number }[]
  }

  calibracion: Calibracion

  /** Ortomosaico del vuelo de dron, si existe. bounds = [oeste, sur, este, norte] (WGS84). */
  ortofoto?: { url: string; fecha: string; bounds: [number, number, number, number] }

  /** Precio de lista USD por medida ('12x30'). */
  precioPorMedida: Record<string, number>

  /** Lotes del loteo con el estado del último relevamiento. El sitio usa la lista, no esos estados. */
  lotesRespaldo: Lot[]
}
