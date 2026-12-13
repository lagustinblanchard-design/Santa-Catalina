import type { Metadata } from 'next'
import { BARRIO_INDEPENDENCIA } from '@/lib/proyectos'
import PaginaTour360, { type ParamsTour } from '@/components/tour360/PaginaTour360'

// Tour 360 de Barrio Independencia. Igual que su vista previa: sin indexar hasta que el
// loteo esté listo (plano final y precios).
export const metadata: Metadata = {
  title: 'Barrio Independencia — tour 360',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function Tour360IndependenciaPage({ searchParams }: { searchParams: Promise<ParamsTour> }) {
  return <PaginaTour360 proyecto={BARRIO_INDEPENDENCIA} params={await searchParams} rutaMapa="/barrio-independencia/3d" />
}
