'use client'

/**
 * Portada de Payé Desarrollos: un video corto de sobrevuelo (costanera, ciudad, loteos) y,
 * al terminar, se funde con una vista aérea fija con los loteos resaltados. Tocar un loteo
 * (su contorno, su marca o su tarjeta) acerca la imagen y lleva a su página.
 *
 * Video e imagen (public/inicio/) salen de cuadros reales del satélite, pasados a foto con IA
 * sin mover el encuadre: la geografía es la real. Los loteos y las marcas no los dibuja la IA:
 * se proyectan desde sus coordenadas con el mismo encuadre (vista-inicio.json, de scripts/inicio/vista-final.ts, con la
 * cámara de vistaDeArriba para cada formato). Sin mapa en vivo: no hay tiles ni WebGL.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { PROYECTOS } from '@/lib/proyectos'
import { DESTINO, EMPRESA, NAV, type Conteo } from '@/lib/empresa'
import NombreProyecto from './NombreProyecto'
import VISTA from './vista-inicio.json'
// Rutas en auto desde cada loteo (OSRM, sin tránsito) a lugares de referencia, ya proyectadas
// a cada vista. Se regenera con scripts/inicio/cercanias.ts si cambia el encuadre o los lugares.
import CERCANIAS from './cercanias.json'

const HELVETICA = "'Helvetica Neue', Helvetica, Arial, sans-serif"

const ESTADOS = [
  { k: 'disponibles', color: '#22c55e' },
  { k: 'reservados', color: '#eab308' },
  { k: 'vendidos', color: '#ef4444' },
] as const

// Cuenta de 0 a n en poco más de un segundo cuando se activa.
function Numero({ n, activo }: { n: number; activo: boolean }) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!activo) return
    let raf = 0
    const t0 = performance.now()
    const paso = (t: number) => {
      const k = Math.min(1, (t - t0) / 1300)
      setV(Math.round(n * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf = requestAnimationFrame(paso)
    }
    raf = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(raf)
  }, [n, activo])
  return <>{v}</>
}

const minutos = (l: (typeof CERCANIAS)[number]) => {
  const ms = Object.values(l.desde).map((d) => d.min)
  const a = Math.min(...ms), b = Math.max(...ms)
  return a === b ? `${a} min` : `${a}–${b} min`
}
const km = (n: number) => n.toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

type Fase = 'vuelo' | 'mapa'
type NetworkInformation = { saveData?: boolean; effectiveType?: string }

// El <video> no baja nada solo (preload="none"): la fuente se agrega recién cuando se va a
// reproducir, vertical y liviana en celular.
function cargarVuelo(v: HTMLVideoElement) {
  if (v.querySelector('source')) return
  const s = document.createElement('source')
  s.src = window.matchMedia('(max-aspect-ratio: 1/1)').matches ? '/inicio/intro-mobile.mp4' : '/inicio/intro.mp4'
  s.type = 'video/mp4'
  v.appendChild(s)
  v.load()
}
type Formato = keyof typeof VISTA

// Punto más bajo de los loteos y las marcas en cada imagen (px): la vista se acomoda para que
// quede por encima de las tarjetas de abajo.
const masAbajo = (v: (typeof VISTA)[Formato]) =>
  Math.max(...v.proyectos.flatMap((p) => [p.marca[1], ...(p.lotes.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number).filter((_, i) => i % 2 === 1)]))
const ABAJO: Record<Formato, number> = { escritorio: masAbajo(VISTA.escritorio), celular: masAbajo(VISTA.celular) }
// Alto de lo que tapa la franja de abajo antes de poder medirlo (durante el video). En pantallas
// anchas las tarjetas van a los costados y en el medio quedan sólo dos líneas de texto.
const panelInicial = (formato: Formato, ancho: number) => (formato === 'celular' ? 280 : ancho >= 1024 ? 110 : 210)

export default function MapaCorrientes({ conteos }: { conteos: Record<string, Conteo> }) {
  const router = useRouter()
  const [formato, setFormato] = useState<Formato | null>(null)
  const [fase, setFase] = useState<Fase>('vuelo')
  const [hover, setHover] = useState<string | null>(null)
  const [abriendo, setAbriendo] = useState<string | null>(null)
  const [lugarId, setLugarId] = useState<string | null>(null)
  const video = useRef<HTMLVideoElement>(null)
  const raiz = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const pista = useRef<HTMLParagraphElement>(null)
  const [caja, setCaja] = useState({ w: 0, h: 0, panel: 0 })
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    // Mismo corte que el video: pantalla más alta que ancha usa la versión vertical.
    const alto = window.matchMedia('(max-aspect-ratio: 1/1)')
    const elegir = () => setFormato(alto.matches ? 'celular' : 'escritorio')
    elegir()
    alto.addEventListener('change', elegir)
    // Movimiento reducido, ahorro de datos o conexión lenta (mismo criterio que HeroV4): directo a
    // la vista, sin bajar el video. "Ver el vuelo de nuevo" lo carga si la persona lo pide.
    const conn = (navigator as Navigator & { connection?: NetworkInformation }).connection
    const lenta = conn?.saveData === true || ['slow-2g', '2g', '3g'].includes(conn?.effectiveType ?? '')
    if (lenta || window.matchMedia('(prefers-reduced-motion: reduce)').matches) setFase('mapa')
    else if (video.current) {
      cargarVuelo(video.current)
      video.current.play().catch(() => setFase('mapa')) // sin autoplay: directo a la vista
    }
    return () => { alto.removeEventListener('change', elegir); window.clearTimeout(timer.current) }
  }, [])

  // Tamaño de la pantalla y de las tarjetas, para ubicar la vista.
  useEffect(() => {
    // Lo que tapa la franja de abajo en el medio de la pantalla: desde la línea "Tocá un
    // proyecto" hasta el borde de abajo.
    const medir = () => setCaja((c) => {
      const r = raiz.current?.getBoundingClientRect()
      const t = pista.current?.getBoundingClientRect().top
      return { w: r?.width ?? 0, h: r?.height ?? 0, panel: r && t ? r.bottom - t : c.panel }
    })
    const ro = new ResizeObserver(medir)
    if (raiz.current) ro.observe(raiz.current)
    if (panel.current) ro.observe(panel.current)
    medir()
    return () => ro.disconnect()
  }, [fase, abriendo, formato])

  const volar = () => {
    setFase('vuelo')
    const v = video.current
    if (v) { cargarVuelo(v); v.currentTime = 0; v.play().catch(() => setFase('mapa')) }
  }

  const abrir = (slug: string) => {
    if (abriendo) return
    setAbriendo(slug)
    timer.current = window.setTimeout(() => router.push(DESTINO[slug]?.href ?? `/${slug}`), 1100)
  }

  const enMapa = fase === 'mapa'
  const v = formato ? VISTA[formato] : null
  const foco = v && abriendo ? v.proyectos.find((p) => p.slug === abriendo)?.marca : null
  const lugar = enMapa && !abriendo ? CERCANIAS.find((l) => l.id === lugarId) : undefined
  // El punto del lugar sólo se dibuja si cae dentro de la imagen y debajo de la franja de arriba
  // (marca y "Cerca de"); si no, la ruta sale del cuadro hacia él.
  const puntoLugar = v && formato && lugar ? lugar.punto[formato] : null
  const lugarVisible = !!(v && puntoLugar && puntoLugar[0] > 0.05 * v.ancho && puntoLugar[0] < 0.95 * v.ancho && puntoLugar[1] > 0.15 * v.alto && puntoLugar[1] < 0.95 * v.alto)
  // Píxeles de imagen por píxel de pantalla en una pantalla típica (imagen de 1920 a ~1422 px de
  // ancho en computadora, de 1080 a ~475 en celular): mantiene el grosor de las rutas parejo.
  const escala = formato === 'celular' ? 0.44 : 0.74

  // La vista cubre la pantalla (como object-cover) y, si hace falta, se agranda un poco y se
  // corre hacia arriba para que los loteos queden por encima de las tarjetas de abajo.
  let lienzo: CSSProperties | null = null
  if (v && formato && caja.w && caja.h) {
    const cubre = Math.max(caja.w / v.ancho, caja.h / v.alto)
    const libre = (caja.panel || panelInicial(formato, caja.w)) + 24
    const f = ABAJO[formato] / v.alto
    const k = Math.max(1, libre / ((1 - f) * v.alto * cubre))
    const ancho = v.ancho * cubre * k, alto = v.alto * cubre * k
    const arriba = Math.max(caja.h - alto, Math.min((caja.h - alto) / 2, caja.h - libre - f * alto))
    lienzo = { width: ancho, height: alto, left: (caja.w - ancho) / 2, top: arriba }
  }

  return (
    <div ref={raiz} className="relative h-full w-full overflow-hidden bg-[#2b2440]" style={{ containerType: 'size' }}>
      {/* Vista aérea fija: cubre la pantalla como object-cover; loteos y marcas van en el mismo
          lienzo, así quedan sobre su lugar con cualquier tamaño de pantalla. */}
      {v && (
        <div
          className={lienzo ? 'absolute' : 'absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2'}
          style={lienzo ?? { width: `max(100cqw, 100cqh * ${v.ancho / v.alto})`, height: `max(100cqh, 100cqw * ${v.alto / v.ancho})` }}
        >
          <div
            className="absolute inset-0 transition-transform duration-[1100ms] ease-in"
            style={{
              transform: foco ? 'scale(1.8)' : 'scale(1)',
              transformOrigin: foco ? `${(foco[0] / v.ancho) * 100}% ${(foco[1] / v.alto) * 100}%` : '50% 50%',
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/inicio/vista-${formato}.webp`} alt="Vista aérea de Corrientes con los loteos de Payé Desarrollos" className="absolute inset-0 h-full w-full" />
            <svg viewBox={`0 0 ${v.ancho} ${v.alto}`} className="absolute inset-0 h-full w-full">
              {v.proyectos.map((p) => (
                <path
                  key={p.slug}
                  d={p.lotes}
                  fill="#ff1200"
                  fillOpacity={p.slug === hover ? 0.8 : 0.55}
                  stroke="white"
                  strokeOpacity={0.6}
                  strokeWidth={0.6}
                  className={enMapa ? 'cursor-pointer transition-[fill-opacity]' : ''}
                  style={{ pointerEvents: enMapa ? 'auto' : 'none' }}
                  onMouseEnter={() => setHover(p.slug)}
                  onMouseLeave={() => setHover(null)}
                  onClick={() => abrir(p.slug)}
                />
              ))}
              {lugar && formato && Object.entries(lugar.trazos[formato]).map(([slug, d]) => (
                <g key={slug} fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: 'none' }}>
                  <path d={d} stroke="black" strokeOpacity={0.35} strokeWidth={8 / escala} />
                  <path d={d} stroke="white" strokeWidth={3 / escala} className="animate-[trazo_1.2s_ease-out_both]" pathLength={1} strokeDasharray={1} />
                </g>
              ))}
            </svg>
            {lugarVisible && puntoLugar && v && lugar && (
              <div
                className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-full flex-col items-center gap-1.5"
                style={{ left: `${(puntoLugar[0] / v.ancho) * 100}%`, top: `calc(${(puntoLugar[1] / v.alto) * 100}% + 7px)`, fontFamily: HELVETICA }}
              >
                <span className="whitespace-nowrap rounded bg-white px-2 py-1 text-xs font-bold leading-none text-[#111]">{lugar.nombre}</span>
                <span className="block h-3.5 w-3.5 rounded-full border-[3px] border-[#111] bg-white" />
              </div>
            )}
            {enMapa && !abriendo && v.proyectos.map((p) => {
              const proyecto = PROYECTOS.find((x) => x.slug === p.slug)
              return (
                <button
                  key={p.slug}
                  onClick={() => abrir(p.slug)}
                  onMouseEnter={() => setHover(p.slug)}
                  onMouseLeave={() => setHover(null)}
                  className="absolute flex -translate-x-1/2 -translate-y-full flex-col items-center gap-2 pb-0"
                  style={{ left: `${(p.marca[0] / v.ancho) * 100}%`, top: `calc(${(p.marca[1] / v.alto) * 100}% + 11px)`, fontFamily: HELVETICA }}
                >
                  <span className="whitespace-nowrap rounded px-2.5 py-1.5 text-[15px] font-bold leading-none text-white" style={{ background: 'rgba(12,12,12,0.82)' }}>
                    {proyecto && <NombreProyecto proyecto={proyecto} />}
                  </span>
                  <span
                    className="block rounded-full border-[3px] border-white bg-[#ff1200] shadow-[0_2px_8px_rgba(0,0,0,0.5)] transition-transform"
                    style={{ width: 22, height: 22, transform: hover === p.slug ? 'scale(1.3)' : 'scale(1)' }}
                  />
                </button>
              )
            })}
          </div>
        </div>
      )}
      <div className="pointer-events-none absolute inset-0" style={{ boxShadow: 'inset 0 0 180px 40px rgba(0,0,0,0.35)' }} />

      {/* Sobrevuelo: tapa la vista mientras corre y se funde al terminar. */}
      <video
        ref={video}
        muted
        playsInline
        preload="none"
        poster="/inicio/intro-poster.jpg"
        onEnded={() => setFase('mapa')}
        className="absolute inset-0 h-full w-full object-cover transition-opacity duration-1000"
        style={{ opacity: enMapa ? 0 : 1, pointerEvents: enMapa ? 'none' : 'auto' }}
      />

      {/* Marca y título */}
      <div className="pointer-events-none absolute left-4 top-4 sm:left-8 sm:top-8" style={{ fontFamily: HELVETICA }}>
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-paye-mark-bold.png" alt="" className="h-10 w-auto drop-shadow" />
          <div className="text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]">
            <p className="text-xl font-bold leading-none sm:text-2xl">{EMPRESA.marca}</p>
            <p className="mt-1 text-xs uppercase tracking-[0.18em] text-white/85">Loteos en Corrientes</p>
          </div>
        </div>
      </div>

      {/* Navegación institucional (en celular aparece al bajar, en la barra fija del inicio) */}
      <nav className="absolute right-8 top-9 hidden gap-6 sm:flex" style={{ fontFamily: HELVETICA }}>
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className="text-sm font-bold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)] underline-offset-4 hover:underline">
            {n.label}
          </Link>
        ))}
      </nav>

      {/* Cerca de: tiempos en auto desde los loteos; al tocar uno se dibujan las rutas. */}
      <style>{'@keyframes trazo{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}'}</style>
      {enMapa && !abriendo && (
        <div className="absolute inset-x-0 top-[72px] px-4 sm:top-[92px] sm:max-w-xl sm:px-8" style={{ fontFamily: HELVETICA }}>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible">
            <span className="shrink-0 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-white/80 drop-shadow">Cerca de</span>
            {CERCANIAS.map((l) => (
              <button
                key={l.id}
                onClick={() => setLugarId(lugarId === l.id ? null : l.id)}
                aria-pressed={lugarId === l.id}
                className="shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold text-white transition-colors"
                style={{
                  background: lugarId === l.id ? 'rgba(255,255,255,0.92)' : 'rgba(12,12,12,0.6)',
                  color: lugarId === l.id ? '#111' : 'white',
                  border: '1px solid rgba(255,255,255,0.2)',
                  backdropFilter: 'blur(12px)',
                }}
              >
                {l.nombre} <span className="font-normal opacity-75">{minutos(l)}</span>
              </button>
            ))}
          </div>
          {lugar && (
            <div className="mt-2 inline-block rounded-xl px-4 py-3 text-white" style={{ background: 'rgba(12,12,12,0.72)', backdropFilter: 'blur(14px)' }}>
              <p className="text-sm font-bold">{lugar.nombre} <span className="font-normal text-white/70">· {lugar.sub}</span></p>
              {PROYECTOS.map((p) => {
                const d = lugar.desde[p.slug as keyof typeof lugar.desde]
                return d && (
                  <p key={p.slug} className="mt-1 text-xs text-white/85">
                    <b className="text-white">≈ {d.min} min</b> ({km(d.km)} km) desde {p.nombre}
                  </p>
                )
              })}
              <p className="mt-1 text-[0.65rem] text-white/55">En auto, sin tránsito</p>
            </div>
          )}
        </div>
      )}

      {/* Leyenda del vuelo */}
      {!enMapa && (
        <div className="absolute inset-x-0 bottom-10 flex flex-col items-center gap-4 px-4 text-center" style={{ fontFamily: HELVETICA }}>
          <p className="text-2xl font-bold text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)] sm:text-4xl">
            Corrientes, frente al río Paraná
          </p>
          <button
            onClick={() => { video.current?.pause(); setFase('mapa') }}
            className="rounded-full px-5 py-2 text-xs font-bold uppercase tracking-[0.15em] text-white"
            style={{ background: 'rgba(12,12,12,0.55)', border: '1px solid rgba(255,255,255,0.3)', backdropFilter: 'blur(12px)' }}
          >
            Saltar y ver proyectos
          </button>
        </div>
      )}

      {/* Proyectos: tarjetas tocables (además de la imagen) */}
      {enMapa && !abriendo && (
        <div ref={panel} className="absolute inset-x-0 bottom-0 px-4 pb-5 sm:px-8 sm:pb-8" style={{ fontFamily: HELVETICA }}>
          {/* En pantallas anchas: tarjetas en las esquinas y el texto en el medio, así el centro
              (donde caen los loteos) queda a la vista. */}
          <div className="lg:grid lg:grid-cols-[minmax(0,340px)_1fr_minmax(0,340px)] lg:items-end lg:gap-x-6">
          <p ref={pista} className="mb-3 text-center text-sm font-bold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)] lg:col-start-2 lg:row-start-1 lg:mb-2">
            Tocá un proyecto para conocerlo
          </p>
          <div className="mx-auto flex max-w-2xl flex-col gap-2 sm:flex-row lg:contents">
            {PROYECTOS.map((p, i) => (
              <button
                key={p.slug}
                onClick={() => abrir(p.slug)}
                onMouseEnter={() => setHover(p.slug)}
                onMouseLeave={() => setHover(null)}
                className={`flex flex-1 flex-col justify-center rounded-xl px-4 py-3 text-left text-white transition-colors lg:row-span-2 lg:row-start-1 ${i === 0 ? 'lg:col-start-1' : 'lg:col-start-3'}`}
                style={{
                  background: hover === p.slug ? 'rgba(255,18,0,0.85)' : 'rgba(12,12,12,0.6)',
                  border: '1px solid rgba(255,255,255,0.16)',
                  backdropFilter: 'blur(14px)',
                }}
              >
                <span className="block text-base font-bold"><NombreProyecto proyecto={p} /></span>
                {/* El estado va en el renglón de abajo: así el nombre completo entra en una línea. */}
                <span className="mt-0.5 flex items-end justify-between gap-3">
                  {conteos[p.slug] ? (
                    <span className="flex flex-wrap gap-x-3 text-xs text-white/80">
                      {ESTADOS.map((e) => (
                        <span key={e.k} className="flex items-center gap-1">
                          <i className="inline-block h-2 w-2 rounded-full" style={{ background: e.color }} />
                          <b className="text-white tabular-nums"><Numero n={conteos[p.slug][e.k]} activo={enMapa} /></b> {e.k}
                        </span>
                      ))}
                    </span>
                  ) : (
                    <span className="block text-xs text-white/75">{p.disponibilidad.totalLotes} lotes · {p.ciudad}</span>
                  )}
                  <span className="whitespace-nowrap text-[0.65rem] font-bold uppercase tracking-[0.12em]">
                    {DESTINO[p.slug]?.estado} →
                  </span>
                </span>
              </button>
            ))}
          </div>
          <div className="mt-3 text-center lg:col-start-2 lg:row-start-2 lg:mt-0">
            <button onClick={volar} className="text-xs font-bold uppercase tracking-[0.15em] text-white/80 underline-offset-4 hover:underline">
              Ver el vuelo de nuevo
            </button>
          </div>
          </div>
        </div>
      )}
    </div>
  )
}
