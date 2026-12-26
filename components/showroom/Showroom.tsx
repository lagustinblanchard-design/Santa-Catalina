'use client'

// Showroom del loteo dentro de la página: un marco tipo ventana con portada e "Ingresar",
// y adentro renders fotorrealistas (Higgsfield) desde 3 ángulos, de día y de noche, con
// cada lote dibujado encima en su posición real y coloreado por disponibilidad.
// Los renders salen de capturas satelitales con la misma cámara que proyecta los lotes
// (scripts/showroom/vistas.ts), por eso los trazados coinciden con la imagen.
// Los .jpg de public/showroom son los originales; la página usa los .webp, del mismo tamaño en px.
import { useEffect, useRef, useState } from 'react'
import { STATUS_LABELS, type LotStatus } from '@/lib/data'
import type { Lot } from '@/lib/proyectos/tipos'
import { EMPRESA } from '@/lib/empresa'
import VISTAS from './vistas.json'

// Mismos colores que el mapa 3D (components/lot-scene/constants.ts), sin cargar deck.gl.
const COLOR: Record<LotStatus, string> = {
  DISPONIBLE: '#16a34a',
  RESERVADO: '#ca8a04',
  VENDIDO: '#dc2626',
  FIDEICOMISO: '#9333ea',
  NO_COMERCIALIZABLE: '#9ca3af',
}

type Datos = { ancho: number; alto: number; vistas: { id: string; lotes: Record<string, string>; reservas: string[] }[] }

export default function Showroom({ slug, nombre, lots, noche = true, manzanas }: { slug: string; nombre: string; lots: Lot[]; noche?: boolean; /** Cómo se nombra cada manzana en la ficha (ej. 2 → "Este"); si falta, el número. */ manzanas?: Record<number, string> }) {
  const datos = (VISTAS as Record<string, Datos>)[slug]
  const marco = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [adentro, setAdentro] = useState(false)
  const [i, setI] = useState(0)
  const [deNoche, setDeNoche] = useState(false)
  const [soloDisp, setSoloDisp] = useState(false)
  const [sel, setSel] = useState<Lot | null>(null)
  const [sobre, setSobre] = useState<string | null>(null)

  // Como Urbania: las imágenes se piden recién cuando el showroom está por entrar en pantalla.
  useEffect(() => {
    const el = marco.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); io.disconnect() } }, { rootMargin: '400px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  if (!datos) return null
  const porId = new Map(lots.map((l) => [l.id, l]))
  const vista = datos.vistas[i]
  const src = (n: number, noc: boolean) => `/showroom/${slug}/${datos.vistas[n].id}-${noc ? 'noche' : 'dia'}.webp`
  const disponibles = lots.filter((l) => l.status === 'DISPONIBLE').length
  const pasar = (d: number) => { setSel(null); setI((i + d + datos.vistas.length) % datos.vistas.length) }
  const pantallaCompleta = () => {
    const el = marco.current
    if (!el) return
    if (document.fullscreenElement) document.exitFullscreen()
    else el.requestFullscreen?.()
  }
  const wa = sel && EMPRESA.whatsapp
    ? `https://wa.me/${EMPRESA.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`Hola, me interesa el lote ${sel.etiqueta ?? sel.lot} (manzana ${manzanas?.[sel.block] ?? sel.block}) de ${nombre}.`)}`
    : null
  const ar = datos.ancho / datos.alto

  return (
    <div ref={marco} className="overflow-hidden rounded-2xl bg-paye-graphite shadow-2xl ring-1 ring-black/10 [&:fullscreen]:rounded-none">
      <div className="flex items-center gap-3 border-b border-white/10 px-4 py-2.5">
        <span className="flex gap-1.5">{[0, 1, 2].map((n) => <i key={n} className="h-2.5 w-2.5 rounded-full bg-white/20" />)}</span>
        <span className="truncate font-mono text-xs text-white/60">payedesarrollos.com/{slug}</span>
        <span className="ml-auto flex shrink-0 items-center gap-1.5 font-mono text-[11px] tracking-widest text-white/70">
          <i className="h-2 w-2 animate-pulse rounded-full bg-green-500" />DISPONIBILIDAD EN VIVO
        </span>
      </div>

      <div className="relative aspect-[4/5] overflow-hidden bg-black sm:aspect-[16/9] [:fullscreen_&]:aspect-auto [:fullscreen_&]:h-[calc(100dvh-70px)]" style={{ containerType: 'size' }}>
        {/* Lienzo con la proporción del render, cubriendo el marco (como object-cover) para que los lotes sigan a la imagen. */}
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{ width: `max(100cqw, calc(100cqh * ${ar}))`, aspectRatio: `${ar}` }}
        >
          {/* Antes de ingresar sólo se baja la portada; adentro, los otros ángulos. */}
          {visible && datos.vistas.map((v, n) => (adentro || n === 0) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={v.id} src={src(n, deNoche && adentro)} alt={`${nombre}, vista ${n + 1}`} draggable={false}
              className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${n === i ? 'opacity-100' : 'opacity-0'}`} />
          ))}
          {adentro && (
            <svg viewBox={`0 0 ${datos.ancho} ${datos.alto}`} className="absolute inset-0 h-full w-full">
              {vista.reservas.map((d, n) => <path key={n} d={d} fill="#22c55e" fillOpacity={0.18} stroke="#bbf7d0" strokeOpacity={0.7} strokeWidth={2} />)}
              {Object.entries(vista.lotes).map(([id, d]) => {
                const l = porId.get(id)
                const est = l?.status ?? 'NO_COMERCIALIZABLE'
                const apagado = soloDisp && est !== 'DISPONIBLE'
                const activo = sel?.id === id || sobre === id
                return (
                  <path key={id} d={d}
                    fill={COLOR[est]} fillOpacity={apagado ? 0.05 : activo ? 0.7 : 0.3}
                    stroke="#fff" strokeOpacity={apagado ? 0.15 : activo ? 1 : 0.55} strokeWidth={activo ? 3 : 1.4}
                    className="cursor-pointer transition-[fill-opacity]"
                    onMouseEnter={() => setSobre(id)} onMouseLeave={() => setSobre(null)}
                    onClick={() => l && setSel(l)} />
                )
              })}
            </svg>
          )}
        </div>

        {!adentro && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 text-center backdrop-blur-[2px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-paye-mark-bold.png" alt="" className="h-14 w-auto brightness-0 invert" />
            <p className="mt-4 text-3xl font-bold text-white sm:text-5xl">{nombre}</p>
            <p className="mt-2 text-sm text-white/80 sm:text-base">{disponibles} lotes disponibles · elegí el tuyo sobre la imagen</p>
            <button onClick={() => setAdentro(true)} className="mt-8 rounded-full bg-white px-14 py-3.5 text-lg font-semibold text-paye-graphite shadow-lg transition hover:scale-105">
              Ingresar
            </button>
          </div>
        )}

        {adentro && (
          <>
            <div className="absolute left-3 top-3 flex flex-wrap gap-2">
              <button onClick={() => setSoloDisp(!soloDisp)} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold shadow ${soloDisp ? 'bg-green-600 text-white' : 'bg-white/90 text-paye-graphite'}`}>
                Solo disponibles
              </button>
              {noche && (
                <div className="flex overflow-hidden rounded-full bg-white/90 text-xs font-semibold shadow">
                  {[false, true].map((n) => (
                    <button key={String(n)} onClick={() => setDeNoche(n)} className={`px-3 py-1.5 ${deNoche === n ? 'bg-paye-graphite text-white' : 'text-paye-graphite'}`}>
                      {n ? 'Noche' : 'Día'}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button onClick={pantallaCompleta} aria-label="Pantalla completa" className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-paye-graphite shadow">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
            </button>
            {[-1, 1].map((d) => (
              <button key={d} onClick={() => pasar(d)} aria-label={d < 0 ? 'Vista anterior' : 'Vista siguiente'}
                className={`absolute top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-paye-graphite/80 text-white shadow-lg hover:bg-paye-graphite ${d < 0 ? 'left-3' : 'right-3'}`}>
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5"><path d={d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} /></svg>
              </button>
            ))}
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
              {datos.vistas.map((v, n) => <i key={v.id} className={`h-1.5 rounded-full transition-all ${n === i ? 'w-6 bg-white' : 'w-1.5 bg-white/50'}`} />)}
            </div>
            <div className="absolute bottom-3 right-3 hidden gap-3 rounded-full bg-black/55 px-3.5 py-1.5 text-[11px] text-white sm:flex">
              {(['DISPONIBLE', 'RESERVADO', 'VENDIDO'] as LotStatus[]).map((s) => (
                <span key={s} className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: COLOR[s] }} />{STATUS_LABELS[s]}</span>
              ))}
            </div>
            {sel && (
              <div className="absolute bottom-10 left-3 w-64 rounded-xl bg-white p-4 shadow-xl sm:bottom-3">
                <button onClick={() => setSel(null)} aria-label="Cerrar" className="float-right text-paye-gray-mid">✕</button>
                <p className="text-lg font-bold text-paye-graphite">Lote {sel.etiqueta ?? sel.lot}</p>
                <p className="text-sm text-paye-gray-mid">Manzana {manzanas?.[sel.block] ?? sel.block} · {sel.sqm} m² · {sel.dims} m</p>
                <p className="mt-1 text-sm font-semibold" style={{ color: COLOR[sel.status] }}>{STATUS_LABELS[sel.status]}</p>
                {wa && sel.status === 'DISPONIBLE' && (
                  <a href={wa} target="_blank" rel="noopener" className="mt-3 block rounded-lg bg-green-600 py-2 text-center text-sm font-bold text-white hover:bg-green-700">
                    Consultar por WhatsApp
                  </a>
                )}
              </div>
            )}
          </>
        )}
      </div>
      {/* Siempre a la vista: en la portada, adentro y en pantalla completa. */}
      <p className="flex h-[29px] items-center justify-center border-t border-white/10 px-4 text-xs text-white/80">Render ilustrativo, no contractual</p>
    </div>
  )
}
