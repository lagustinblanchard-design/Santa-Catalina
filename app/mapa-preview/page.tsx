import GoogleMapsLotMapGeo from '@/components/GoogleMapsLotMapGeo'
import WhatsAppButton from '@/components/WhatsAppButton'
import { getLotes } from '@/lib/lots'
import { SANTA_CATALINA } from '@/lib/proyectos'

// VISTA PREVIA aislada — no enlazada desde la home. Replica el sistema del video
// (geolocalización en tiempo real) sin tocar la página de producción.
export const metadata = {
  title: 'Vista previa · Mapa con ubicación en tiempo real',
  robots: { index: false, follow: false },
}

export default async function MapaPreview() {
  const lots = await getLotes(SANTA_CATALINA)

  return (
    <>
      <main>
        <GoogleMapsLotMapGeo lots={lots} />
      </main>
      <WhatsAppButton />
    </>
  )
}
