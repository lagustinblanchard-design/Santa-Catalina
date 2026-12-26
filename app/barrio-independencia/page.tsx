import type { Metadata } from 'next'
import { hubMetadata } from '@/lib/hub-metadata'
import Link from 'next/link'
import { getLotes, countByStatus } from '@/lib/lots'
import { BARRIO_INDEPENDENCIA } from '@/lib/proyectos'
import { ProyectoProvider } from '@/lib/proyectos/contexto'
import { CERCA_A_PIE, DESPUES_DE_ANOTARTE, SERVICIOS_BI, preguntas } from '@/lib/proyectos/barrio-independencia/contenido'
import PlanoLoteo from '@/components/PlanoLoteo'
import Showroom from '@/components/showroom/Showroom'
import ContactoHub from '@/components/hub/ContactoHub'
import { HubFooter, HubHeader, Kicker } from '@/components/hub/HubChrome'
import CERCANIAS from '@/components/hub/cercanias.json'
import PiluChat from '@/components/pilu/PiluChat'
import BotonAgente from '@/components/pilu/BotonAgente'
import BotonAnotate from '@/components/hub/BotonAnotate'

// Página de Barrio Independencia: sin enlazar desde el sitio público ni indexar hasta el
// lanzamiento. La disponibilidad sale en vivo del CRM. La vista 3D está en ./3d.
export const metadata: Metadata = hubMetadata({
  titulo: 'Barrio Independencia — Payé Desarrollos',
  descripcion: 'Próximo lanzamiento en Corrientes Capital. Anotate y enterate primero.',
  ruta: '/barrio-independencia',
  imagen: '/barrio-independencia/dron-2.jpg',
})

export const dynamic = 'force-dynamic'

const EN_AUTO = ['terminal', 'hospital', 'costanera', 'centro']
  .map((id) => CERCANIAS.find((c) => c.id === id)!)
  .map((c) => ({ nombre: c.nombre, min: (c.desde as Record<string, { min: number }>)['barrio-independencia'].min }))

const img = 'h-full w-full object-cover'

export default async function BarrioIndependenciaPage() {
  const p = BARRIO_INDEPENDENCIA
  const lots = await getLotes(p)
  const conteo = countByStatus(lots)
  const minutos = (n: string) => EN_AUTO.find((e) => e.nombre.startsWith(n))?.min

  return (
    <main className="bg-paye-bone">
      <HubHeader fijo />

      {/* eslint-disable @next/next/no-img-element */}
      <section className="relative isolate overflow-hidden bg-paye-graphite">
        <picture>
          <source media="(max-width: 639px)" srcSet="/barrio-independencia/dron-2-960.webp" />
          <img src="/barrio-independencia/dron-2.webp" alt="Vista aérea de Barrio Independencia y sus alrededores" fetchPriority="high" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-60" />
        </picture>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-paye-graphite via-paye-graphite/40 to-transparent" />
        <div className="px-4 pb-14 pt-40 sm:px-8 sm:pb-20 sm:pt-56">
          <div className="mx-auto max-w-6xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/80">Próximo lanzamiento · {p.ciudad}</p>
            <h1 className="mt-3 text-4xl font-bold text-white sm:text-6xl">{p.nombre}</h1>
            <p className="mt-4 max-w-2xl text-lg text-white/85 sm:text-xl">
              {p.disponibilidad.totalLotes} lotes en un barrio que ya tiene vecinos, comercios y accesos rápidos.
              Con los mismos servicios que Santa Catalina.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#contacto" className="rounded-lg bg-paye-red px-6 py-3 font-bold text-white hover:bg-paye-red/90">Anotate y enterate primero</a>
              <BotonAgente proyecto={p.nombre} className="rounded-lg bg-white px-6 py-3 font-bold text-paye-graphite hover:bg-white/90" />
              <a href="#plano" className="rounded-lg bg-white/15 px-6 py-3 font-bold text-white ring-1 ring-white/40 backdrop-blur hover:bg-white/25">Ver el plano</a>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <Kicker>El barrio</Kicker>
          <h2 className="mt-3 max-w-3xl text-3xl font-bold text-paye-graphite sm:text-4xl">Un barrio que ya está vivo</h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {[
              { t: 'Ya tiene vecinos', d: 'No es un loteo en medio del campo: está rodeado de casas habitadas, calles abiertas y vida de barrio desde el primer día.' },
              { t: 'Accesos rápidos', d: `A 300 m de Av. Alta Gracia y a 350 m de Av. Paysandú. En auto, la terminal está a ${minutos('Terminal')} min, el Hospital Escuela a ${minutos('Hospital')} min y el centro a ${minutos('Centro')} min.` },
              { t: 'Los servicios de Santa Catalina', d: `${SERVICIOS_BI.slice(0, -1).map((s, i) => (i ? s.toLowerCase() : s)).join(", ")} y ${SERVICIOS_BI.at(-1)!.toLowerCase()}: la misma infraestructura que hacemos en nuestro primer barrio.` },
            ].map((v) => (
              <div key={v.t} className="border-t-4 border-paye-red pt-5">
                <h3 className="text-xl font-bold text-paye-graphite">{v.t}</h3>
                <p className="mt-2 text-paye-gray-mid">{v.d}</p>
              </div>
            ))}
          </div>
          <div className="mt-12 grid gap-3 sm:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="aspect-[16/10] overflow-hidden rounded-xl">
                <img src={`/barrio-independencia/dron-${n}-960.webp`} alt="Vista de dron del barrio" loading="lazy" className={img} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white px-4 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <Kicker>Alrededores</Kicker>
          <h2 className="mt-3 text-3xl font-bold text-paye-graphite sm:text-4xl">Todo a pocas cuadras</h2>
          <div className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {CERCA_A_PIE.map((g) => (
              <div key={g.grupo}>
                <h3 className="text-sm font-bold uppercase tracking-wider text-paye-red">{g.grupo}</h3>
                <ul className="mt-3 divide-y divide-paye-gray-light/70">
                  {g.lugares.map((l) => (
                    <li key={l.nombre} className="flex items-baseline justify-between gap-4 py-2.5">
                      <span className="text-paye-graphite">{l.nombre}</span>
                      <span className="shrink-0 text-sm font-semibold text-paye-gray-mid">{l.m} m</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-paye-red">En auto</h3>
              <ul className="mt-3 divide-y divide-paye-gray-light/70">
                {EN_AUTO.map((l) => (
                  <li key={l.nombre} className="flex items-baseline justify-between gap-4 py-2.5">
                    <span className="text-paye-graphite">{l.nombre}</span>
                    <span className="shrink-0 text-sm font-semibold text-paye-gray-mid">{l.min} min</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="mt-8 text-xs text-paye-gray-mid">Distancias en línea recta desde el loteo. Tiempos en auto sin tránsito.</p>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <Kicker>La maqueta</Kicker>
          <h2 className="mt-3 text-3xl font-bold text-paye-graphite sm:text-4xl">Así se ubica entre las casas del barrio</h2>
          <p className="mt-4 max-w-2xl text-lg text-paye-gray-mid">En blanco, las dos manzanas de lotes; alrededor, el barrio que ya está construido.</p>
          <div className="mt-10 grid gap-3 sm:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="aspect-[4/3] overflow-hidden rounded-xl sm:aspect-[3/4]">
                <img src={`/barrio-independencia/maqueta-${n}.webp`} alt="Maqueta de Barrio Independencia" loading="lazy" className={img} />
              </div>
            ))}
          </div>
        </div>
      </section>
      {/* eslint-enable @next/next/no-img-element */}

      <section id="plano" className="scroll-mt-16 bg-white px-4 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Kicker>Plano</Kicker>
              <h2 className="mt-3 text-3xl font-bold text-paye-graphite sm:text-4xl">Elegí tu lote</h2>
              <p className="mt-3 text-paye-gray-mid">
                <b className="text-paye-graphite">{conteo.DISPONIBLE ?? 0}</b> disponibles de {lots.length}
                {conteo.RESERVADO > 0 && <> · {conteo.RESERVADO} reservados</>}
                {conteo.VENDIDO > 0 && <> · {conteo.VENDIDO} vendidos</>}
              </p>
            </div>
            <Link href="/barrio-independencia/3d" className="font-bold text-paye-red hover:underline">Explorar en 3D →</Link>
          </div>
          <div className="mt-8">
            <Showroom slug={p.slug} nombre={p.nombre} lots={lots} manzanas={p.plano.letraManzana} />
          </div>
          <details className="group mt-6 rounded-2xl bg-paye-bone p-3 sm:p-6">
            <summary className="cursor-pointer list-none font-bold text-paye-graphite">
              Ver el plano con la numeración <span className="text-paye-red group-open:hidden">+</span>
            </summary>
            <div className="mt-4">
              <ProyectoProvider slug={p.slug}>
                <PlanoLoteo lots={lots} />
              </ProyectoProvider>
            </div>
          </details>
        </div>
      </section>

      <section className="px-4 pt-16 sm:px-8 sm:pt-24">
        <div className="mx-auto max-w-6xl">
          <Kicker>Cómo sigue</Kicker>
          <h2 className="mt-3 text-3xl font-bold text-paye-graphite sm:text-4xl">Qué pasa después de anotarte</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {DESPUES_DE_ANOTARTE.map((paso, i) => (
              <li key={paso.titulo} className="flex gap-4 md:block">
                <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-paye-graphite text-lg font-bold text-white">{i + 1}</span>
                <div className="md:mt-4">
                  <h3 className="text-xl font-bold text-paye-graphite">{paso.titulo}</h3>
                  <p className="mt-1.5 text-paye-gray-mid">{paso.texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="contacto" className="scroll-mt-16 px-4 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <Kicker>Lanzamiento</Kicker>
            <h2 className="mt-3 text-3xl font-bold text-paye-graphite sm:text-4xl">Anotate y enterate primero</h2>
            <p className="mt-4 text-lg text-paye-gray-mid">
              Dejanos tu nombre y tu WhatsApp. Antes del lanzamiento te contactamos con los precios y los planes de cuotas.
            </p>
            <p className="mt-6 text-paye-gray-mid">¿Tenés una pregunta ahora?</p>
            <BotonAgente proyecto={p.nombre} className="mt-3 inline-block rounded-lg px-6 py-3 font-bold text-paye-red ring-1 ring-paye-red hover:bg-white" />
          </div>
          <ContactoHub lista={p.nombre} />
        </div>
      </section>

      {/* Mismo patrón que components/FAQ.tsx: <details>, sin JS. */}
      <section id="preguntas" className="scroll-mt-16 bg-white px-4 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-3xl">
          <Kicker>Preguntas frecuentes</Kicker>
          <h2 className="mt-3 text-3xl font-bold text-paye-graphite sm:text-4xl">Lo que conviene saber antes</h2>
          <div className="mt-8 divide-y divide-paye-gray-light/70 border-y border-paye-gray-light/70">
            {preguntas(p.disponibilidad.totalLotes, { terminal: minutos('Terminal'), centro: minutos('Centro') }).map(({ q, a }) => (
              <details key={q} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-bold text-paye-graphite [&::-webkit-details-marker]:hidden">
                  <h3 className="text-lg">{q}</h3>
                  <span aria-hidden className="text-2xl leading-none text-paye-red transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="pb-5 pr-8 text-paye-gray-mid">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <HubFooter />
      <BotonAnotate />
      {/* Pilu (apagado sin NEXT_PUBLIC_PILU_API_URL): habla de la empresa y de sus proyectos. */}
      <PiluChat variante="independencia" />
    </main>
  )
}
