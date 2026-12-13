import type { Metadata } from 'next'
import MapaCorrientes, { type Conteo } from '@/components/hub/MapaCorrientes'
import { PROYECTOS } from '@/lib/proyectos'
import { countByStatus, getLotes } from '@/lib/lots'

// Vista previa interna del inicio de Payé Desarrollos (hub de payedesarrollos.com): sin
// enlazar ni indexar hasta mudar el dominio. Cuando el hub esté listo, esto pasa a ser '/'.
export const metadata: Metadata = {
  title: 'Payé Desarrollos — vista previa',
  robots: { index: false, follow: false },
}

// Disponibilidad en vivo (planilla o CRM) en cada carga, como las páginas de cada loteo.
export const dynamic = 'force-dynamic'

export default async function InicioPreview() {
  const conteos: Record<string, Conteo> = Object.fromEntries(
    await Promise.all(PROYECTOS.map(async (p) => {
      const c = countByStatus(await getLotes(p))
      return [p.slug, { disponibles: c.DISPONIBLE ?? 0, reservados: c.RESERVADO ?? 0, vendidos: c.VENDIDO ?? 0 }] as const
    })),
  )
  return (
    <main className="fixed inset-0 h-dvh w-dvw">
      <h1 className="sr-only">Payé Desarrollos: loteos en Corrientes</h1>
      <MapaCorrientes conteos={conteos} />
    </main>
  )
}
