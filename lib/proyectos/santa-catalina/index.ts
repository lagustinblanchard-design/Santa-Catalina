// Santa Catalina (Distrito Payé) — Etapa 1: 14 manzanas, 306 lotes.
import type { Proyecto } from '../tipos'
import { construirLotes } from '@/lib/lots'
import GEO from '@/lib/lot_geometry.json'
import { SITE, PRICES } from './contenido'
import { MANZANAS_RESPALDO } from './lotes-respaldo'

// Precio de lista por medida: sale de PRICES (contenido.ts), una sola fuente.
const precioPorMedida: Record<string, number> = Object.fromEntries(
  Object.entries(PRICES).map(([medida, p]) => [medida, p.cashUSD]),
)

export const SANTA_CATALINA: Proyecto = {
  slug: 'santa-catalina',
  nombre: 'Santa Catalina',
  marca: SITE.name,
  ciudad: 'Corrientes',
  centro: { lat: -27.530160, lng: -58.805462 },

  disponibilidad: {
    fuente: 'planilla',
    sheetId: process.env.GOOGLE_SHEETS_ID ?? '1lpt7vGJRwPf_xgW-xisHj-xShxyivt91surRRKfXb7c',
    manzanas: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
    totalLotes: 306,
  },

  plano: {
    // lib/lot_geometry.json coincide exactamente con el plano de mensura (verificado contra
    // las coordenadas vectoriales de public/Loteo Sta. Catalina.pdf). No se edita a mano:
    // se regenera del PDF. Lo leen también los scripts de scripts/ (plano PDF, avance).
    lotes: GEO.lots as unknown as Proyecto['plano']['lotes'],
    letraManzana: {
       1: 'L',  2: 'H',  3: 'D',  4: 'M',
       5: 'K',  6: 'G',  7: 'C',  8: 'J',
       9: 'F', 10: 'B', 11: 'N', 12: 'I',
      13: 'E', 14: 'A',
    },
    reservas: [
      { name: 'Reserva Municipal 1', coords: [537.7, 1447.2, 879.9, 1592.4] },
      { name: 'Reserva Municipal 2', coords: [153.5, 1446.5, 489.7, 1591.7] },
    ],
  },

  // Corregida contra el ortomosaico real del vuelo del 29/07 (ver public/ortho-2607.webp).
  // La calibración anterior usaba un solo punto de referencia (M1-L1) y dejaba un
  // desfasaje sistemático de ~11 m (medido con 5 cruces de calle reales como puntos de
  // control) — visible como manzanas "corridas" pisando la calle. Este ajuste corrige
  // traslación y escala; no es una rotación que crezca con la distancia.
  calibracion: {
    refSvg: [860.5, 303.4], // centro de M1-L1
    refLngLat: [-58.8082423, -27.5283803],
    a: 0.06351723,
    b: 0.42557488,
    // Corrección local de la banda inferior (Reservas Municipales + manzanas 4 y 11).
    //
    // El ortomosaico se generó con ODM sin puntos de control en tierra (GCP/RTK), así que
    // arrastra ~3,3% de error de escala: el plano dice manzanas de 60 m y 142,5 m, y la
    // calibración las dibuja de 62 m y 147 m. Ese error se acumula con la distancia al punto
    // de referencia (M1-L1, esquina noreste), así que es imperceptible en las filas 1-3 pero
    // llega a ~10 m en la banda inferior — que es la más alejada. Efecto visible: las reservas
    // y las manzanas 4 y 11 se dibujaban encima de la Calle Proyectada.
    //
    // El valor sale de medir sobre el ortomosaico, optimizando cada franja por separado:
    // reservas -22 u y manzanas 4/11 -24 u (coinciden ⇒ es un corrimiento rígido de la banda,
    // no una deformación). El salto cae dentro de la calle de 30 m que separa la fila 3 de las
    // reservas, donde no se dibuja nada, así que no produce ninguna discontinuidad visible.
    //
    // NO se corrige lib/lot_geometry.json: los planos SVG esquemáticos (InteractiveLotMap,
    // scripts/avance-images/plano.mjs) no van georreferenciados y deben seguir fieles al
    // plano aprobado. La corrección vive acá, que es la capa plano → terreno.
    bandaInferior: { desdeY: 1400, offsetY: -24 },
  },

  // Ortomosaico real del loteo, procesado con OpenDroneMap (--fast-orthophoto) a partir
  // del vuelo del 29/07. Reemplaza al satélite de Esri/Google (desactualizado, muestra el
  // campo antes del loteo) dentro de su huella de cobertura. bounds: de gdalwarp
  // -t_srs EPSG:4326 sobre el odm_orthophoto.tif original, no recalculado a mano.
  ortofoto: {
    // ortho-2607-calle.webp: mismo vuelo del 29/07, con la calle entre las manzanas 1-2-3 y
    // 5-6-7 completada (en el vuelo estaba a medio abrir frente a M2/M6 y M3/M7; hoy ya está
    // abierta). Se copió el tramo ya abierto frente a M1/M5 sobre esos dos tramos. Para volver
    // al original, apuntar de nuevo a '/ortho-2607.webp'.
    url: '/ortho-2607-calle.webp',
    fecha: '2026-07-29',
    bounds: [-58.809258, -27.5322673, -58.8012783, -27.5278509],
  },

  precioPorMedida,
  lotesRespaldo: construirLotes(MANZANAS_RESPALDO, precioPorMedida),
}
