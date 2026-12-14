import { Suspense } from 'react'
import { misDatos } from '@/lib/mi-lote'
import { salir } from '../actions'
import { conSesion } from './datos'
import { Nav } from './nav'

export default async function Cuenta({ children }: { children: React.ReactNode }) {
  const datos = await conSesion(misDatos)
  const lotes = datos.lotes.map((l) => ({ id: l.id, nombre: `Mz ${l.mz} · Lote ${l.lote}` }))
  return (
    <div className="space-y-5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-lg">Hola, <span className="font-semibold">{datos.nombre}</span></p>
        <form action={salir}>
          <button className="text-sm text-paye-gray-mid underline">Salir</button>
        </form>
      </div>
      <Suspense>
        <Nav lotes={lotes} />
      </Suspense>
      {datos.lotes.length === 0 ? (
        <p className="rounded-xl bg-white p-5 text-sm">
          Todavía no tenés un lote asociado a tu cuenta. Escribinos y lo revisamos.
        </p>
      ) : (
        children
      )}
    </div>
  )
}
