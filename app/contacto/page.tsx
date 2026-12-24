import type { Metadata } from 'next'
import { hubMetadata } from '@/lib/hub-metadata'
import { Falta, HubFooter, HubHeader, HubHero } from '@/components/hub/HubChrome'
import ContactoHub from '@/components/hub/ContactoHub'
import { EMPRESA } from '@/lib/empresa'
import PiluChat from '@/components/pilu/PiluChat'

// Vista previa del hub de Payé Desarrollos: sin indexar hasta mudar el dominio.
export const metadata: Metadata = hubMetadata({
  titulo: 'Contacto — Payé Desarrollos',
  descripcion: 'Consultanos por nuestros barrios en Corrientes Capital.',
  ruta: '/contacto',
})

export default function Contacto() {
  const datos = [
    { k: 'Mail', v: EMPRESA.email && <a href={`mailto:${EMPRESA.email}`} className="hover:underline">{EMPRESA.email}</a> },
    { k: 'Teléfono y WhatsApp', v: EMPRESA.whatsapp && <a href={`https://wa.me/${EMPRESA.whatsapp.replace(/\D/g, '')}`} className="hover:underline">{EMPRESA.telefono}</a> },
    { k: 'Oficina', v: EMPRESA.direccion },
    { k: 'Horario', v: EMPRESA.horario },
    { k: 'Instagram', v: EMPRESA.instagram && <a href={`https://instagram.com/${EMPRESA.instagram}`} className="hover:underline">@{EMPRESA.instagram}</a> },
  ]
  return (
    <main className="bg-paye-bone">
      <HubHeader fijo />
      <HubHero kicker="Contacto" titulo="Hablemos" bajada="Consultanos por disponibilidad, precios y financiación de nuestros loteos, o proponenos una tierra para desarrollar." />
      <section className="px-4 py-16 sm:px-8">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1.3fr_1fr]">
          <ContactoHub />
          <div>
            <h2 className="text-xl font-bold text-paye-graphite">{EMPRESA.nombre}</h2>
            <dl className="mt-5 space-y-4">
              {datos.map((d) => (
                <div key={d.k}>
                  <dt className="text-xs font-bold uppercase tracking-wider text-paye-gray-mid">{d.k}</dt>
                  <dd className="mt-1 text-paye-graphite">{d.v || <Falta que={d.k} />}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
      <HubFooter />
      {/* Pilu (apagado sin NEXT_PUBLIC_PILU_API_URL): habla de la empresa y de sus proyectos. */}
      <PiluChat variante="empresa" />
    </main>
  )
}
