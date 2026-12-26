// Tarjeta de un loteo para el hub: recorte de la vista aérea del inicio centrado en el loteo
// (con sus lotes resaltados, igual que en el inicio), estado comercial y disponibilidad en vivo.
import Link from 'next/link'
import type { Proyecto } from '@/lib/proyectos/tipos'
import { DESTINO, type Conteo } from '@/lib/empresa'
import NombreProyecto from './NombreProyecto'
import VISTA from './vista-inicio.json'

const V = VISTA.escritorio
const ZOOM = 2.6 // cuántas veces el ancho de la tarjeta ocupa la vista completa

export default function ProyectoCard({ proyecto, conteo, detalle }: { proyecto: Proyecto; conteo?: Conteo; detalle?: React.ReactNode }) {
  const v = V.proyectos.find((p) => p.slug === proyecto.slug)
  const destino = DESTINO[proyecto.slug]
  const enVenta = destino?.estado === 'En venta'
  return (
    <Link href={destino?.href ?? `/${proyecto.slug}`} className="group block overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-paye-gray-light/70 transition hover:shadow-lg">
      <div className="relative aspect-[16/10] overflow-hidden bg-paye-graphite">
        {v && (
          <div
            className="absolute left-1/2 top-1/2 transition-transform duration-700 group-hover:scale-105"
            style={{ width: `${ZOOM * 100}%`, aspectRatio: `${V.ancho} / ${V.alto}`, transform: `translate(-${(v.marca[0] / V.ancho) * 100}%, -${(v.marca[1] / V.alto) * 100}%)`, transformOrigin: `${(v.marca[0] / V.ancho) * 100}% ${(v.marca[1] / V.alto) * 100}%` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/inicio/vista-escritorio.webp" alt={`Vista aérea de ${proyecto.nombre}`} className="absolute inset-0 h-full w-full" loading="lazy" />
            <svg viewBox={`0 0 ${V.ancho} ${V.alto}`} className="absolute inset-0 h-full w-full">
              <path d={v.lotes} fill="#ff1200" fillOpacity={0.6} stroke="white" strokeOpacity={0.6} strokeWidth={0.5} />
            </svg>
          </div>
        )}
        <span className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${enVenta ? 'bg-paye-red text-white' : 'bg-white text-paye-graphite'}`}>
          {destino?.estado}
        </span>
      </div>
      <div className="p-5">
        <h3 className="text-xl font-bold text-paye-graphite"><NombreProyecto proyecto={proyecto} /></h3>
        <p className="mt-0.5 text-sm text-paye-gray-mid">{proyecto.ciudad} · {proyecto.disponibilidad.totalLotes} lotes</p>
        {conteo && (
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-paye-gray-mid">
            <span><b className="text-green-700">{conteo.disponibles}</b> disponibles</span>
            <span><b className="text-yellow-700">{conteo.reservados}</b> reservados</span>
            <span><b className="text-paye-red">{conteo.vendidos}</b> vendidos</span>
          </p>
        )}
        {detalle && <div className="mt-3 text-sm text-paye-gray-mid">{detalle}</div>}
        <p className="mt-4 text-sm font-bold text-paye-red group-hover:underline">Ver proyecto →</p>
      </div>
    </Link>
  )
}
