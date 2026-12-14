import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { portalActivo } from '@/lib/mi-lote'

// Portal privado de compradores: fuera de buscadores y sin trackers (ver lib/privado.ts).
export const metadata: Metadata = {
  title: 'Mi lote | Desarrollos Payé',
  robots: { index: false, follow: false, nocache: true },
}

export default function MiLoteLayout({ children }: { children: React.ReactNode }) {
  // Apagado hasta que existan PORTAL_API_URL y PORTAL_SERVICE_KEY en Vercel.
  if (!portalActivo()) notFound()
  return (
    <div className="min-h-screen bg-paye-bone text-paye-graphite">
      <header className="bg-paye-graphite text-paye-bone">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <a href="/mi-lote" className="font-[family-name:var(--font-cinzel)] text-lg tracking-wide">
            Mi lote
          </a>
          <span className="text-xs uppercase tracking-[0.2em] text-paye-gray-light">Desarrollos Payé</span>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-6">{children}</main>
      <footer className="mx-auto max-w-3xl px-5 pb-10 text-xs text-paye-gray-mid">
        Los números salen de la administración de Desarrollos Payé. Si algo no coincide, avisanos desde Contacto.
      </footer>
    </div>
  )
}
