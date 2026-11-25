import CalibradorClient from './CalibradorClient'
import { getLotes } from '@/lib/lots'
import { SANTA_CATALINA } from '@/lib/proyectos'

// Herramienta dev para calibrar HANDOFF_VIEW (ver plan de /v4). No linkeada,
// noindex, se puede borrar una vez que el valor quede fijado en el código.
export const metadata = { robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function CalibrarPage() {
  const lots = await getLotes(SANTA_CATALINA)
  return <CalibradorClient lots={lots} />
}
