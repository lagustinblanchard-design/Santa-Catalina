// Bloques institucionales del inicio, debajo de la vista aérea.
import Link from 'next/link'
import { PROYECTOS } from '@/lib/proyectos'
import { PASOS, type Conteo } from '@/lib/empresa'
import { Kicker } from './HubChrome'
import ProyectoCard from './ProyectoCard'

export default function SeccionesInicio({ conteos }: { conteos: Record<string, Conteo> }) {
  return (
    <>
      <section className="bg-paye-bone px-4 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <Kicker>Quiénes somos</Kicker>
          <h2 className="mt-3 text-3xl font-bold leading-tight text-paye-graphite sm:text-4xl">
            Desarrollamos barrios en Corrientes, con obra a la vista y cuotas directas.
          </h2>
          <p className="mt-5 text-lg text-paye-gray-mid">
            Elegimos la tierra, diseñamos el loteo, gestionamos su aprobación y hacemos la infraestructura:
            agua, cloaca, cordón cuneta, ripio y luz. Vos elegís tu lote y lo pagás en cuotas, mientras ves avanzar la obra.
          </p>
          <Link href="/nosotros" className="mt-6 inline-block font-bold text-paye-red hover:underline">Conocé más sobre nosotros →</Link>
        </div>
      </section>

      <section className="bg-white px-4 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Kicker>Proyectos</Kicker>
              <h2 className="mt-3 text-3xl font-bold text-paye-graphite">Nuestros loteos</h2>
            </div>
            <Link href="/proyectos" className="font-bold text-paye-red hover:underline">Ver todos →</Link>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {PROYECTOS.map((p) => <ProyectoCard key={p.slug} proyecto={p} conteo={conteos[p.slug]} />)}
          </div>
        </div>
      </section>

      <section className="bg-paye-bone px-4 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <Kicker>Cómo trabajamos</Kicker>
          <h2 className="mt-3 text-3xl font-bold text-paye-graphite">De la tierra a tu lote</h2>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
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

      <section className="bg-paye-graphite px-4 py-16 text-center sm:px-8">
        <h2 className="text-2xl font-bold text-white sm:text-3xl">¿Querés saber más de algún proyecto?</h2>
        <p className="mt-3 text-white/75">Escribinos y te contamos disponibilidad, precios y financiación.</p>
        <Link href="/contacto" className="mt-6 inline-block rounded-lg bg-paye-red px-6 py-3 font-bold text-white hover:brightness-110">Contactanos</Link>
      </section>
    </>
  )
}
