import type { Metadata } from 'next'
import { hubMetadata } from '@/lib/hub-metadata'
import MapaCorrientes from '@/components/hub/MapaCorrientes'
import SeccionesInicio from '@/components/hub/SeccionesInicio'
import { HubFooter, HubHeader } from '@/components/hub/HubChrome'
import { getConteos } from '@/lib/hub'
import PiluChat from '@/components/pilu/PiluChat'

// Inicio de Payé Desarrollos: es la raíz de payedesarrollos.com (ver rewrites en next.config.ts).
export const metadata: Metadata = hubMetadata({
  titulo: 'Payé Desarrollos: loteos en Corrientes',
  descripcion: 'Barrios propios en Corrientes Capital: Santa Catalina, en venta, y Barrio Independencia, próximamente.',
  ruta: '/',
})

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
      {/* Pilu (apagado sin NEXT_PUBLIC_PILU_API_URL): habla de la empresa y de sus proyectos. */}
      <PiluChat variante="empresa" />
    </main>
  )
}
