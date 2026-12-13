import type { Metadata } from 'next'
import { HubFooter, HubHeader, HubHero } from '@/components/hub/HubChrome'
import ProyectoCard from '@/components/hub/ProyectoCard'
import { PROYECTOS } from '@/lib/proyectos'
import { SERVICES, SITE } from '@/lib/data'
import { getConteos } from '@/lib/hub'

// Vista previa del hub de Payé Desarrollos: sin indexar hasta mudar el dominio.
export const metadata: Metadata = {
  title: 'Proyectos — Payé Desarrollos',
  robots: { index: false, follow: false },
}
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
  const conteos = await getConteos()
  return (
    <main className="bg-paye-bone">
      <HubHeader fijo />
      <HubHero kicker="Proyectos" titulo="Loteos en Corrientes" bajada="Cada barrio con su plano, la disponibilidad de lotes en vivo y el avance de obra publicado." />
      <section className="px-4 py-16 sm:px-8">
        <div className="mx-auto grid max-w-6xl gap-8 sm:grid-cols-2">
          {PROYECTOS.map((p) => <ProyectoCard key={p.slug} proyecto={p} conteo={conteos[p.slug]} detalle={detalle(p.slug)} />)}
        </div>
      </section>
      <HubFooter />
    </main>
  )
}
