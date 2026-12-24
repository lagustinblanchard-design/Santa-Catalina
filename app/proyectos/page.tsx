import type { Metadata } from 'next'
import { hubMetadata } from '@/lib/hub-metadata'
import { HubFooter, HubHeader, HubHero } from '@/components/hub/HubChrome'
import ProyectoCard from '@/components/hub/ProyectoCard'
import { PROYECTOS } from '@/lib/proyectos'
import { SERVICES, SITE } from '@/lib/data'
import { getConteos } from '@/lib/hub'
import { getLotes } from '@/lib/lots'
import Showroom from '@/components/showroom/Showroom'
import { Kicker } from '@/components/hub/HubChrome'
import PiluChat from '@/components/pilu/PiluChat'

// Vista previa del hub de Payé Desarrollos: sin indexar hasta mudar el dominio.
export const metadata: Metadata = hubMetadata({
  titulo: 'Proyectos — Payé Desarrollos',
  descripcion: 'Los barrios de Payé Desarrollos en Corrientes Capital.',
  ruta: '/proyectos',
})
export const dynamic = 'force-dynamic'

// Lo que se destaca de cada loteo debajo de su disponibilidad.
function detalle(slug: string) {
  if (slug === 'santa-catalina') {
    const listos = SERVICES.filter((s) => s.status === 'ejecutado').map((s) => s.label.toLowerCase())
    return (
      <ul className="space-y-1">
        <li>{SITE.stage} · {SITE.ordinance}</li>
        <li>{SITE.location}</li>
        {listos.length > 0 && <li>Obra: {listos.join(' y ')} terminados</li>}
        <li>Cuotas en pesos o en dólares</li>
      </ul>
    )
  }
  if (slug === 'barrio-independencia') return <p>Lanzamiento próximo. Dejanos tus datos y te avisamos primero.</p>
  return null
}

export default async function Proyectos() {
  const [conteos, lotes] = await Promise.all([getConteos(), Promise.all(PROYECTOS.map((p) => getLotes(p)))])
  return (
    <main className="bg-paye-bone">
      <HubHeader fijo />
      <HubHero kicker="Proyectos" titulo="Loteos en Corrientes" bajada="Cada barrio con su plano, la disponibilidad de lotes en vivo y el avance de obra publicado." />
      <section className="px-4 py-16 sm:px-8">
        <div className="mx-auto grid max-w-6xl gap-8 sm:grid-cols-2">
          {PROYECTOS.map((p) => <ProyectoCard key={p.slug} proyecto={p} conteo={conteos[p.slug]} detalle={detalle(p.slug)} />)}
        </div>
      </section>
      <section className="bg-white px-4 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <Kicker>Showroom</Kicker>
          <h2 className="mt-3 text-3xl font-bold text-paye-graphite sm:text-4xl">Recorré cada loteo sin salir de la página</h2>
          <p className="mt-3 max-w-2xl text-paye-gray-mid">Tocá un lote para ver sus medidas y su estado. Cambiá de ángulo con las flechas.</p>
          <div className="mt-10 space-y-12">
            {PROYECTOS.map((p, n) => <Showroom key={p.slug} slug={p.slug} nombre={p.nombre} lots={lotes[n]} manzanas={p.slug === 'barrio-independencia' ? p.plano.letraManzana : undefined} />)}
          </div>
        </div>
      </section>
      <HubFooter />
      {/* Pilu (apagado sin NEXT_PUBLIC_PILU_API_URL): habla de la empresa y de sus proyectos. */}
      <PiluChat variante="empresa" />
    </main>
  )
}
