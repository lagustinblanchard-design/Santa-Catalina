import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SANTA_CATALINA } from '@/lib/proyectos'
import { tieneTour, tourActivo } from '@/lib/tour360'
import PaginaTour360, { type ParamsTour } from '@/components/tour360/PaginaTour360'

// Tour 360 de Santa Catalina. Apagado por defecto (404) hasta NEXT_PUBLIC_TOUR_360=1.
// Con la bandera prendida y sin fotos dice "Pronto", no se enlaza y no se indexa.
export const metadata: Metadata = {
  title: 'Tour 360 del loteo Santa Catalina | Distrito Payé',
  description: 'Mirá Distrito Payé en 360° desde el aire, con cada lote marcado y su disponibilidad en vivo.',
  alternates: { canonical: '/tour-360' },
  robots: tieneTour(SANTA_CATALINA.slug) ? undefined : { index: false, follow: false },
}

// Disponibilidad de lotes: siempre en vivo, igual que /mapa-3d.
export const dynamic = 'force-dynamic'

export default async function Tour360Page({ searchParams }: { searchParams: Promise<ParamsTour> }) {
  // Apagado (bandera NEXT_PUBLIC_TOUR_360): la página no existe, ni con ?ejemplo=1.
  if (!tourActivo()) notFound()
  return <PaginaTour360 proyecto={SANTA_CATALINA} params={await searchParams} rutaMapa="/mapa-3d" />
}
