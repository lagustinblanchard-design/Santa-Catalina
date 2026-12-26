// Encabezado, pie y piezas comunes de las páginas institucionales de Payé Desarrollos.
import Link from 'next/link'
import { EMPRESA, NAV } from '@/lib/empresa'

export function HubHeader({ fijo = false }: { fijo?: boolean }) {
  return (
    <header className={`${fijo ? 'sticky top-0' : 'relative'} z-30 border-b border-paye-gray-light/60 bg-paye-bone/95 backdrop-blur`}>
      <div className="px-4 sm:px-8"><div className="mx-auto flex max-w-6xl items-center justify-between gap-4 py-3">
        <Link href="/inicio" className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-paye-mark-bold.png" alt="" className="h-7 w-auto" />
          <span className="hidden text-base font-bold text-paye-graphite sm:inline">{EMPRESA.marca}</span>
        </Link>
        <nav className="flex gap-5 text-sm font-semibold text-paye-graphite sm:gap-7">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="underline-offset-4 hover:text-paye-red hover:underline">{n.label}</Link>
          ))}
        </nav>
      </div></div>
    </header>
  )
}

/** Dato institucional que todavía no está: se ve en la vista previa en vez de inventarlo. */
export function Falta({ que }: { que: string }) {
  return (
    <span className="inline-block rounded border border-dashed border-paye-red/60 bg-white px-1.5 py-0.5 text-xs font-semibold text-paye-red">
      {que}: a confirmar
    </span>
  )
}

export function HubFooter() {
  return (
    <footer className="bg-paye-graphite text-white/80">
      <div className="px-4 sm:px-8"><div className="mx-auto grid max-w-6xl gap-8 py-12 sm:grid-cols-3">
        <div>
          <p className="text-lg font-bold text-white">{EMPRESA.nombre}</p>
          <p className="mt-1 text-sm">Loteos en {EMPRESA.ciudad}</p>
        </div>
        <nav className="flex flex-col gap-2 text-sm">
          <Link href="/inicio" className="hover:text-white">Inicio</Link>
          {NAV.map((n) => <Link key={n.href} href={n.href} className="hover:text-white">{n.label}</Link>)}
        </nav>
        <div className="space-y-1.5 text-sm">
          <p>{EMPRESA.email ? <a href={`mailto:${EMPRESA.email}`} className="hover:text-white">{EMPRESA.email}</a> : <Falta que="Mail" />}</p>
          <p>{EMPRESA.whatsapp ? <a href={`https://wa.me/${EMPRESA.whatsapp.replace(/\D/g, '')}`} className="hover:text-white">{EMPRESA.telefono} (WhatsApp)</a> : <Falta que="Teléfono" />}</p>
          <p>{EMPRESA.direccion ?? <Falta que="Dirección" />}</p>
          {EMPRESA.instagram && <p><a href={`https://instagram.com/${EMPRESA.instagram}`} className="hover:text-white">@{EMPRESA.instagram}</a></p>}
        </div>
      </div></div>
      <p className="border-t border-white/10 py-4 text-center text-xs text-white/50">© {new Date().getFullYear()} {EMPRESA.nombre} · Corrientes, Argentina</p>
    </footer>
  )
}

/** Cabecera de las páginas internas: la vista aérea del inicio, oscurecida, con el título. */
export function HubHero({ kicker, titulo, bajada }: { kicker: string; titulo: string; bajada: string }) {
  return (
    <section className="relative overflow-hidden bg-paye-graphite px-4 py-20 sm:px-8 sm:py-28">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/inicio/vista-escritorio.webp" alt="" className="absolute inset-0 h-full w-full object-cover opacity-45" />
      <div className="absolute inset-0 bg-gradient-to-t from-paye-graphite via-paye-graphite/50 to-transparent" />
      <div className="relative mx-auto max-w-6xl">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/80">{kicker}</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-tight text-white sm:text-5xl">{titulo}</h1>
        <p className="mt-4 max-w-2xl text-lg text-white/80">{bajada}</p>
      </div>
    </section>
  )
}

export function Kicker({ children }: { children: React.ReactNode }) {
  return <p className="text-xs font-bold uppercase tracking-[0.2em] text-paye-red">{children}</p>
}
