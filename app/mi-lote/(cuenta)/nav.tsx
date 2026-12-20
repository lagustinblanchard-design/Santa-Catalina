'use client'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'

const SECCIONES = [
  ['inicio', 'Resumen'],
  ['cuotas', 'Cuotas'],
  ['recibos', 'Recibos'],
  ['pagar', 'Cómo pagar'],
  ['obra', 'Obra'],
  ['contacto', 'Contacto'],
] as const

export function Nav({ lotes }: { lotes: { id: number; nombre: string }[] }) {
  const path = usePathname()
  const sp = useSearchParams()
  const actual = Number(sp.get('lote')) || lotes[0]?.id
  const q = lotes.length > 1 ? `?lote=${actual}` : ''
  return (
    <div className="space-y-3">
      {lotes.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {lotes.map((l) => (
            <Link
              key={l.id}
              href={`${path}?lote=${l.id}`}
              className={`rounded-full px-3 py-1 text-sm ${l.id === actual ? 'bg-paye-graphite text-white' : 'bg-white'}`}
            >
              {l.nombre}
            </Link>
          ))}
        </div>
      )}
      <nav className="-mx-5 flex gap-1 overflow-x-auto px-5 pb-1 text-sm">
        {SECCIONES.map(([slug, nombre]) => {
          const href = `/mi-lote/${slug}`
          const activo = path === href
          return (
            <Link
              key={slug}
              href={href + q}
              className={`whitespace-nowrap rounded-lg px-3 py-2 ${activo ? 'bg-paye-red text-white' : 'text-paye-graphite hover:bg-white'}`}
            >
              {nombre}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
