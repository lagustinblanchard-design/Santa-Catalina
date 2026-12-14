import { redirect } from 'next/navigation'
import { SesionVencida, elegirLote, misDatos } from '@/lib/mi-lote'

/** Corre una lectura del portal; si la sesión venció o la cortaron, vuelve al ingreso. */
export async function conSesion<T>(f: () => Promise<T>): Promise<T> {
  try {
    return await f()
  } catch (e) {
    if (e instanceof SesionVencida) redirect(e.sinCookie ? '/mi-lote' : '/mi-lote/salir')
    throw e
  }
}

export type Busqueda = { searchParams: Promise<{ lote?: string | string[] }> }

/** Datos del titular y el lote elegido con ?lote= (o el primero). */
export async function loteElegido({ searchParams }: Busqueda) {
  const [datos, sp] = await Promise.all([conSesion(misDatos), searchParams])
  return { datos, lote: elegirLote(datos.lotes, sp.lote) }
}
