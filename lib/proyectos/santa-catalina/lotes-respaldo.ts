// Estado de cada lote de Santa Catalina al último relevamiento de la planilla
// DISPONIBILIDAD LOTES (Drive). Es sólo el respaldo: en cada carga manda la planilla en
// vivo (lib/sheets.ts); esto se usa para la manzana que no responda.
//
// Layout del plano (norte → sur):
//   Calle Pública (norte)
//   MZ 12  MZ  8  MZ  5  MZ  1   ← fila 1 (letras I J K L)
//   MZ 13  MZ  9  MZ  6  MZ  2   ← fila 2 (letras E F G H)
//   MZ 14  MZ 10  MZ  7  MZ  3   ← fila 3 (letras A B C D)
//   Calle Pública (sur)
//   Reserva Municipal 2 | Reserva Municipal 1
//   MZ 11 (ancha)       | MZ  4 (ancha)         ← letras N M
//   Av. Tito Aranda (ripio)
import type { LotStatus } from '@/lib/data'

type S = LotStatus
const V: S = 'VENDIDO', D: S = 'DISPONIBLE', R: S = 'RESERVADO',
      F: S = 'FIDEICOMISO', NC: S = 'NO_COMERCIALIZABLE'

const lot = (d: string, s: S): [string, S] => [d, s]

// ---- datos por manzana (fuente: planilla DISPONIBILIDAD LOTES - Drive) ----
export const MANZANAS_RESPALDO: Record<number, [string, S][]> = {
  1: [
    lot('16.25x32',V), lot('15.5x32.5',V),  lot('15.5x32.5',V),  lot('15.5x32.5',F),
    lot('15x32.5',F),  lot('15.5x32.5',V),  lot('15.5x32.5',V),  lot('15.5x32.5',V),
    lot('12x30',V),    lot('12x30',D),    lot('12x30',D),    lot('12x30',D),
    lot('12x30',D),    lot('12x30',D),    lot('12x30',D),    lot('12x30',D),
    lot('12x30',V),    lot('15x32',V),    lot('15x32',D),    lot('16.25x32',D),
  ],
  2: [
    lot('16x32.5',V),   lot('15.5x32.5',V), lot('15.5x32.5',V), lot('15.5x32.5',V),
    lot('15x32.5',V),   lot('15.5x32.5',F), lot('15.5x32.5',F), lot('15.5x32.5',V),
    lot('16x32.5',V),   lot('16x30',V),     lot('12x30',V),     lot('12x30',R),
    lot('12x30',D),     lot('12x30',D),     lot('12x30',D),     lot('12x30',D),
    lot('12x30',D),     lot('12x30',V),     lot('12x30',V),     lot('16x30',V),
  ],
  3: [
    lot('15.5x32.5',V), lot('15.5x32.5',V), lot('15.5x32.5',V), lot('15x32.5',V),
    lot('15.5x32.5',V), lot('15.5x32.5',V), lot('15.5x32.5',V), lot('16.25x32',V),
    lot('16.25x32',V),  lot('15x32',V),     lot('15x32',V),     lot('12x30',V),
    lot('12x30',V),     lot('12x30',V),     lot('12x30',V),     lot('12x30',V),
    lot('12x30',V),     lot('12x30',V),     lot('12x30',V),     lot('12x30',V),
  ],
  4: [
    lot('15x30',V),     lot('15x30',V),     lot('15x30',V),     lot('15x30',V),
    lot('16.07x30',V),  lot('16.07x30',V),  lot('16.07x30',V),  lot('16.07x30',V),
    lot('16.07x30',V),  lot('16.07x30',V),  lot('16.08x30',V),  lot('16.08x30',V),
    lot('16.07x30',V),  lot('16.07x30',V),  lot('16.07x30',V),  lot('16.07x30',V),
    lot('16.07x30',V),  lot('16.07x30',V),
  ],
  5: [
    lot('15x30',V),  lot('12x30',D),  lot('12x30',D),  lot('12x30',D),
    lot('12x30',D),  lot('12x30',D),  lot('12x30',D),  lot('12x30',D),
    lot('12x26',V),  lot('12x26',V),  lot('12x26',V),  lot('12x26',V),
    lot('12x26',V),  lot('12x30',D),  lot('12x30',D),  lot('12x30',D),
    lot('12x30',D),  lot('12x30',D),  lot('12x30',D),  lot('12x30',D),
    lot('15x30',V),  lot('15x30',D),  lot('15x30',D),
  ],
  6: [
    lot('12x28',V),  lot('12x30',V),  lot('12x30',D),  lot('12x30',V),
    lot('12x30',V),  lot('12x30',V),  lot('12x30',V),  lot('12x30',V),
    lot('12x28',V),  lot('12x28',V),  lot('12x28',V),  lot('12x28',V),
    lot('12x28',V),  lot('12x30',D),  lot('12x30',D),  lot('12x30',D),
    lot('12x30',D),  lot('12x30',V),  lot('12x30',D),  lot('12x30',D),
    lot('12x28',V),  lot('12x28',V),  lot('12x28',R),  lot('12x28',V),
  ],
  7: [
    lot('12x26',V),  lot('12x30',V),  lot('12x30',V),  lot('12x30',V),
    lot('12x30',V),  lot('12x30',V),  lot('12x30',V),  lot('12x30',V),
    lot('15x30',V),  lot('15x30',V),  lot('15x30',V),  lot('15x30',V),
    lot('12x30',NC), lot('12x30',NC), lot('12x30',NC), lot('12x30',NC),
    lot('12x30',V),  lot('12x30',V),  lot('12x30',D),
    lot('12x26',V),  lot('12x26',D),  lot('12x26',V),  lot('12x26',V),
  ],
  8: [
    lot('15x30',D),  lot('12x30',D),  lot('12x30',D),  lot('12x30',D),
    lot('12x30',D),  lot('12x30',D),  lot('12x30',D),  lot('12x30',D),
    lot('12x26',V),  lot('12x26',V),  lot('12x26',V),  lot('12x26',V),
    lot('12x26',V),  lot('12x30',D),  lot('12x30',D),  lot('12x30',D),
    lot('12x30',D),  lot('12x30',D),  lot('12x30',D),  lot('12x30',D),
    lot('15x30',D),  lot('15x30',D),  lot('15x30',D),
  ],
  9: [
    lot('12x28',V),  lot('12x30',D),  lot('12x30',D),  lot('12x30',D),
    lot('12x30',D),  lot('12x30',D),  lot('12x30',NC), lot('12x30',D),
    lot('12x28',V),  lot('12x28',V),  lot('12x28',V),  lot('12x28',V),
    lot('12x28',V),  lot('12x30',D),  lot('12x30',D),  lot('12x30',D),
    lot('12x30',D),  lot('12x30',V),  lot('12x30',D),  lot('12x30',D),
    lot('12x28',V),  lot('12x28',V),  lot('12x28',V),  lot('12x28',D),
  ],
  10: [
    lot('12x26',V),  lot('12x30',D),  lot('12x30',NC), lot('12x30',NC),
    lot('12x30',NC), lot('12x30',NC), lot('12x30',V),  lot('12x30',V),
    lot('15x30',V),  lot('15x30',D),  lot('15x30',V),  lot('15x30',V),
    lot('12x30',V),  lot('12x30',D),  lot('12x30',D),  lot('12x30',D),
    lot('12x30',D),  lot('12x30',D),  lot('12x30',D),
    lot('12x26',V),  lot('12x26',V),  lot('12x26',V),  lot('12x26',V),
  ],
  11: [
    lot('15.55x30',V), lot('15.55x30',V), lot('15.55x30',V), lot('15.55x30',R),
    lot('15.55x30',R), lot('15.55x30',R), lot('15.55x30',D), lot('15.55x30',D),
    lot('15.55x30',F), lot('15.55x30',F), lot('15.55x30',F), lot('15.55x30',F),
    lot('15.55x30',D), lot('15.55x30',D), lot('15.55x30',D), lot('15.55x30',D),
    lot('15.55x30',D), lot('15.55x30',D),
  ],
  12: [
    lot('15x30',V),  lot('12x30',D),  lot('12x30',D),  lot('12x30',D),
    lot('12x30',D),  lot('12x30',D),  lot('12x30',D),  lot('12x30',D),
    lot('12x26',V),  lot('12x26',V),  lot('12x26',V),  lot('12x26',V),
    lot('12x26',NC), lot('12x30',D),  lot('12x30',D),  lot('12x30',D),
    lot('12x30',D),  lot('12x30',D),  lot('12x30',D),  lot('12x30',D),
    lot('15x30',V),  lot('15x30',D),  lot('15x30',D),
  ],
  13: [
    lot('12x28',D),  lot('12x30',D),  lot('12x30',D),  lot('12x30',D),
    lot('12x30',D),  lot('12x30',D),  lot('12x30',D),  lot('12x30',D),
    lot('12x28',V),  lot('12x28',D),  lot('12x28',V),  lot('12x28',V),
    lot('12x28',V),  lot('12x30',NC), lot('12x30',NC), lot('12x30',V),
    lot('12x30',D),  lot('12x30',D),  lot('12x30',D),  lot('12x30',D),
    lot('12x28',V),  lot('12x28',V),  lot('12x28',D),  lot('12x28',D),
  ],
  14: [
    lot('12x26',V),  lot('12x30',D),  lot('12x30',D),  lot('12x30',D),
    lot('12x30',V),  lot('12x30',D),  lot('12x30',D),  lot('12x30',V),
    lot('15x30',V),  lot('15x30',R),  lot('15x30',D),  lot('15x30',V),
    lot('12x30',NC), lot('12x30',NC), lot('12x30',F),  lot('12x30',NC),
    lot('12x30',D),  lot('12x30',V),  lot('12x30',D),
    lot('12x26',V),  lot('12x26',V),  lot('12x26',V),  lot('12x26',V),
  ],
}
