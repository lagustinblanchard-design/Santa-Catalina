import type { Metadata } from 'next'
import { getLotes } from '@/lib/lots'
import { BARRIO_INDEPENDENCIA } from '@/lib/proyectos'
import { ProyectoProvider } from '@/lib/proyectos/contexto'
import LoteoVistaPrevia from '@/components/LoteoVistaPrevia'

// Vista previa interna de Barrio Independencia: sin enlazar ni indexar hasta que el loteo
// esté listo (precios, plano final). La disponibilidad sale en vivo del CRM.
export const metadata: Metadata = {
  title: 'Barrio Independencia — vista previa',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function BarrioIndependenciaPage() {
  const lots = await getLotes(BARRIO_INDEPENDENCIA)
  return (
    <ProyectoProvider slug={BARRIO_INDEPENDENCIA.slug}>
      <LoteoVistaPrevia lots={lots} />
    </ProyectoProvider>
  )
}
