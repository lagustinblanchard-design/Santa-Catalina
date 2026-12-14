import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getLotes } from '@/lib/lots'
import { BARRIO_INDEPENDENCIA } from '@/lib/proyectos'
import { ProyectoProvider } from '@/lib/proyectos/contexto'
import LoteoVistaPrevia from '@/components/LoteoVistaPrevia'

// Vista previa interna de Barrio Independencia: sin enlazar ni indexar hasta que el loteo
// esté listo (precios, plano final). La disponibilidad sale en vivo del CRM.
//
// En producción la página no se abre (404) hasta que se definan precios y financiación.
// Para publicarla: cargar INDEPENDENCIA_PUBLICA=1 en las variables de Vercel (Production)
// y volver a desplegar. En previews y en local se sigue viendo para revisarla.
export const metadata: Metadata = {
  title: 'Barrio Independencia — vista previa',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

function independenciaVisible() {
  if (process.env.VERCEL_ENV !== 'production') return true
  return process.env.INDEPENDENCIA_PUBLICA === '1'
}

export default async function BarrioIndependenciaPage() {
  if (!independenciaVisible()) notFound()
  const lots = await getLotes(BARRIO_INDEPENDENCIA)
  return (
    <ProyectoProvider slug={BARRIO_INDEPENDENCIA.slug}>
      <LoteoVistaPrevia lots={lots} />
    </ProyectoProvider>
  )
}
