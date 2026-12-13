import type { Metadata } from 'next'
import MapaCorrientes from '@/components/hub/MapaCorrientes'
import SeccionesInicio from '@/components/hub/SeccionesInicio'
import { HubFooter, HubHeader } from '@/components/hub/HubChrome'
import { getConteos } from '@/lib/hub'

// Vista previa interna del inicio de Payé Desarrollos (hub de payedesarrollos.com): sin
// enlazar ni indexar hasta mudar el dominio. Cuando el hub esté listo, esto pasa a ser '/'.
export const metadata: Metadata = {
  title: 'Payé Desarrollos — vista previa',
  robots: { index: false, follow: false },
}

// Disponibilidad en vivo (planilla o CRM) en cada carga, como las páginas de cada loteo.
export const dynamic = 'force-dynamic'

export default async function InicioPreview() {
  const conteos = await getConteos()
  return (
    <main>
      <h1 className="sr-only">Payé Desarrollos: loteos en Corrientes</h1>
      <section className="relative h-dvh">
        <MapaCorrientes conteos={conteos} />
      </section>
      {/* La barra queda fija arriba una vez que se baja de la vista aérea. */}
      <HubHeader fijo />
      <SeccionesInicio conteos={conteos} />
      <HubFooter />
    </main>
  )
}
