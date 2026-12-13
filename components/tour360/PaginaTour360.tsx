// Página del tour 360 de un loteo (componente de servidor): disponibilidad en vivo, lotes
// en coordenadas reales y las fotos registradas en lib/tour360. La usan /tour-360 y
// /barrio-independencia/tour-360.
import type { Proyecto } from '@/lib/proyectos/tipos'
import { getLotes } from '@/lib/lots'
import { SITE } from '@/lib/data'
import { buildFeatures } from '@/components/lot-scene/geometry'
import { panoramasDe, panoramaDeEjemplo } from '@/lib/tour360'
import Tour360 from './Tour360'

export type ParamsTour = { lote?: string; punto?: string; ajustar?: string; ejemplo?: string }

export default async function PaginaTour360({
  proyecto, params, rutaMapa,
}: {
  proyecto: Proyecto
  params: ParamsTour
  rutaMapa: string
}) {
  const lotes = buildFeatures(proyecto, await getLotes(proyecto))
  const reales = panoramasDe(proyecto.slug)
  // ?ejemplo=1 muestra la foto dibujada sólo mientras no haya fotos reales cargadas.
  const esEjemplo = params.ejemplo === '1' && reales.length === 0
  const panoramas = esEjemplo ? [panoramaDeEjemplo(proyecto.centro)] : reales

  return (
    <main className="fixed inset-0 h-dvh w-dvw bg-gray-900">
      <h1 className="sr-only">Tour 360 de {proyecto.nombre}, {proyecto.ciudad}</h1>
      <Tour360
        nombre={proyecto.nombre}
        lotes={lotes}
        panoramas={panoramas}
        puntoInicial={params.punto}
        loteInicial={params.lote && lotes.some((l) => l.id === params.lote) ? params.lote : undefined}
        ajustar={params.ajustar === '1'}
        rutaMapa={rutaMapa}
        waNumber={SITE.WA_NUMBER}
        esEjemplo={esEjemplo}
      />
    </main>
  )
}
