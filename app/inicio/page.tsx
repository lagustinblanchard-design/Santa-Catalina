import type { Metadata } from 'next'
import MapaCorrientes from '@/components/hub/MapaCorrientes'

// Vista previa interna del inicio de Payé Desarrollos (hub de payedesarrollos.com): sin
// enlazar ni indexar hasta mudar el dominio. Cuando el hub esté listo, esto pasa a ser '/'.
export const metadata: Metadata = {
  title: 'Payé Desarrollos — vista previa',
  robots: { index: false, follow: false },
}

export default function InicioPreview() {
  return (
    <main className="fixed inset-0 h-dvh w-dvw">
      <h1 className="sr-only">Payé Desarrollos: loteos en Corrientes</h1>
      <MapaCorrientes />
    </main>
  )
}
