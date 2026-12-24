import type { Metadata } from 'next'
import { hubMetadata } from '@/lib/hub-metadata'
import Link from 'next/link'
import { Falta, HubFooter, HubHeader, HubHero, Kicker } from '@/components/hub/HubChrome'
import { EMPRESA, PASOS } from '@/lib/empresa'
import { SERVICES, SITE } from '@/lib/data'
import { PROYECTOS } from '@/lib/proyectos'
import PiluChat from '@/components/pilu/PiluChat'

// Vista previa del hub de Payé Desarrollos: sin indexar hasta mudar el dominio.
// Textos en borrador: lo marcado "a confirmar" falta que lo complete la empresa.
export const metadata: Metadata = hubMetadata({
  titulo: 'Nosotros — Payé Desarrollos',
  descripcion: 'Quiénes somos y cómo trabajamos en Payé Desarrollos, Corrientes.',
  ruta: '/nosotros',
})

const santaCatalina = PROYECTOS.find((p) => p.slug === 'santa-catalina')
const independencia = PROYECTOS.find((p) => p.slug === 'barrio-independencia')

export default function Nosotros() {
  const obra = SERVICES.filter((s) => s.detail && /\d+%/.test(s.detail))
  return (
    <main className="bg-paye-bone">
      <HubHeader fijo />
      <HubHero
        kicker="Nosotros"
        titulo="Hacemos barrios donde crece Corrientes"
        bajada="Somos una desarrolladora correntina. Urbanizamos la tierra, hacemos la obra y vendemos los lotes con financiación directa."
      />

      <section className="px-4 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <Kicker>Nuestra historia</Kicker>
            <h2 className="mt-3 text-3xl font-bold text-paye-graphite">Empezamos por Santa Catalina</h2>
            <div className="mt-5 space-y-4 text-lg text-paye-gray-mid">
              <p>
                {EMPRESA.nombre} nació en {EMPRESA.fundacion} en Corrientes, fundada por {EMPRESA.fundador}, con la idea de
                desarrollar barrios propios: elegir la tierra, hacer la obra y vender los lotes en forma directa.
              </p>
              <p>
                Santa Catalina es nuestro primer desarrollo: {santaCatalina?.disponibilidad.totalLotes} lotes en {SITE.totalBlocks} manzanas,
                {' '}{SITE.location.charAt(0).toLowerCase() + SITE.location.slice(1)}. Hoy avanza la {SITE.stage.toLowerCase()}.
              </p>
              <p>
                El segundo es {independencia?.nombre}, con {independencia?.disponibilidad.totalLotes} lotes, que sale a la venta próximamente.
              </p>
            </div>
          </div>
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-paye-gray-light/70 sm:p-8">
            <p className="text-sm font-bold uppercase tracking-wider text-paye-gray-mid">Santa Catalina en números</p>
            <dl className="mt-5 grid grid-cols-2 gap-6">
              <div><dt className="text-sm text-paye-gray-mid">Lotes</dt><dd className="text-3xl font-bold text-paye-graphite">{santaCatalina?.disponibilidad.totalLotes}</dd></div>
              <div><dt className="text-sm text-paye-gray-mid">Manzanas</dt><dd className="text-3xl font-bold text-paye-graphite">{SITE.totalBlocks}</dd></div>
              {obra.map((s) => (
                <div key={s.label}><dt className="text-sm text-paye-gray-mid">{s.label}</dt><dd className="text-3xl font-bold text-paye-graphite">{s.detail?.match(/\d+%/)?.[0]}</dd></div>
              ))}
            </dl>
            <p className="mt-5 text-xs text-paye-gray-mid">Avance de obra según el último informe. Aprobado por {SITE.ordinance}.</p>
          </div>
        </div>
      </section>

      <section className="bg-white px-4 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <Kicker>Lo que nos importa</Kicker>
          <div className="mt-8 grid gap-8 sm:grid-cols-3">
            {[
              { t: 'Información a la vista', d: 'La disponibilidad de cada lote se actualiza en vivo y publicamos el avance de obra con fotos y videos de dron.' },
              { t: 'Cuotas a tu alcance', d: 'Financiación directa con la desarrolladora, en pesos o en dólares, sin pasar por un banco.' },
              { t: 'Obra, no promesas', d: 'La infraestructura se ejecuta y se puede recorrer: en Santa Catalina la cloaca y el cordón cuneta ya están terminados.' },
            ].map((v) => (
              <div key={v.t} className="border-t-4 border-paye-red pt-5">
                <h3 className="text-xl font-bold text-paye-graphite">{v.t}</h3>
                <p className="mt-2 text-paye-gray-mid">{v.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <Kicker>Cómo trabajamos</Kicker>
          <ol className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {PASOS.map((p, i) => (
              <li key={p.titulo}>
                <span className="text-4xl font-bold text-paye-red/80">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-2 text-lg font-bold text-paye-graphite">{p.titulo}</h3>
                <p className="mt-2 text-paye-gray-mid">{p.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-white px-4 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <Kicker>Equipo</Kicker>
          <h2 className="mt-3 text-3xl font-bold text-paye-graphite">Quiénes están detrás</h2>
          <p className="mt-4"><Falta que="Equipo (nombres, roles y fotos)" /></p>
        </div>
      </section>

      <section className="bg-paye-graphite px-4 py-16 text-center sm:px-8">
        <h2 className="text-2xl font-bold text-white sm:text-3xl">¿Tenés una consulta o una tierra para proponernos?</h2>
        <Link href="/contacto" className="mt-6 inline-block rounded-lg bg-paye-red px-6 py-3 font-bold text-white hover:brightness-110">Contactanos</Link>
      </section>
      <HubFooter />
      {/* Pilu (apagado sin NEXT_PUBLIC_PILU_API_URL): habla de la empresa y de sus proyectos. */}
      <PiluChat variante="empresa" />
    </main>
  )
}
