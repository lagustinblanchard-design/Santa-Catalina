'use client'

/**
 * Portada de Payé Desarrollos: vuelo tipo dron que arranca en el Puente General Belgrano
 * mirando a la costanera de Corrientes, sube a una vista desde arriba de la ciudad y deja
 * resaltados los loteos. Tocar un loteo (su contorno, su marca o su tarjeta) lleva a su página.
 *
 * Satélite de Esri sobre deck.gl, igual que el recorrido 3D (sin API key de Google). La
 * cámara se mueve cambiando `initialViewState` con una transición: deck.gl interpola cada
 * cuadro por su cuenta, sin re-renderizar React (ver SHOWROOM-3D-NOTES.md).
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { DeckGL } from '@deck.gl/react'
import { MapView, FlyToInterpolator, LinearInterpolator, WebMercatorViewport, type MapViewState } from '@deck.gl/core'
import { BitmapLayer, PolygonLayer, ScatterplotLayer, TextLayer } from '@deck.gl/layers'
import { TileLayer } from '@deck.gl/geo-layers'
import { PROYECTOS, type Proyecto } from '@/lib/proyectos'
import { buildFeatures } from '@/components/lot-scene/geometry'
import { easeInOutCubic } from '@/components/lot-scene/camera'

const HELVETICA = "'Helvetica Neue', Helvetica, Arial, sans-serif"
const ROJO: [number, number, number] = [255, 18, 0]

// A dónde lleva cada loteo y cómo se presenta. Santa Catalina hoy es la home de este mismo
// sitio ('/'); cuando payedesarrollos.com sea el hub, pasa a '/santa-catalina'.
const DESTINO: Record<string, { href: string; estado: string }> = {
  'santa-catalina': { href: '/', estado: 'En venta' },
  'barrio-independencia': { href: '/barrio-independencia', estado: 'Próximamente' },
}

type Fase = 'vuelo' | 'mapa'

// Guion de cámara. Coordenadas de OpenStreetMap: el puente baja en Corrientes en
// (-27.4749, -58.8523) y la Av. Costanera General San Martín corre hacia el noreste.
// longitude/latitude es el punto que mira la cámara; con pitch alto la cámara queda
// detrás, sobre el puente y el río.
const DESDE_EL_PUENTE: MapViewState = { longitude: -58.8505, latitude: -27.4672, zoom: 16.3, pitch: 75, bearing: 70 }
const COSTANERA: MapViewState = { longitude: -58.8415, latitude: -27.4622, zoom: 15.7, pitch: 70, bearing: 52 }

function vistaDeArriba(ancho: number, alto: number): MapViewState {
  // Encuadra todos los loteos con margen; la ciudad y la costanera quedan arriba por la
  // inclinación. Abajo se deja lugar para las tarjetas (más altas en celular, apiladas).
  const lngs = PROYECTOS.map((p) => p.centro.lng), lats = PROYECTOS.map((p) => p.centro.lat)
  const m = 0.006
  const { longitude, latitude, zoom } = new WebMercatorViewport({ width: ancho, height: alto }).fitBounds(
    [[Math.min(...lngs) - m, Math.min(...lats) - m], [Math.max(...lngs) + m, Math.max(...lats) + m]],
    { padding: { top: 110, bottom: ancho < 640 ? 230 : 170, left: 40, right: 40 } },
  )
  return { longitude, latitude, zoom: Math.min(zoom, 15), pitch: 35, bearing: -12 }
}

function contorno(p: Proyecto) {
  return buildFeatures(p, p.lotesRespaldo).map((f) => ({ slug: p.slug, polygon: f.polygon }))
}

export default function MapaCorrientes() {
  const router = useRouter()
  const [montado, setMontado] = useState(false)
  const [fase, setFase] = useState<Fase>('vuelo')
  const [vista, setVista] = useState<MapViewState>(DESDE_EL_PUENTE)
  const [hover, setHover] = useState<string | null>(null)
  const timers = useRef<number[]>([])

  const lotes = useMemo(() => PROYECTOS.flatMap(contorno), [])

  const limpiar = () => {
    timers.current.forEach((t) => window.clearTimeout(t))
    timers.current = []
  }
  const despues = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms))

  const irArriba = (ms: number) => {
    limpiar()
    setVista({
      ...vistaDeArriba(window.innerWidth, window.innerHeight),
      transitionDuration: ms,
      transitionInterpolator: ms ? new FlyToInterpolator({ curve: 1.6, speed: 0.6 }) : undefined,
    })
    despues(ms, () => setFase('mapa'))
  }

  const volar = () => {
    limpiar()
    setFase('vuelo')
    setVista({ ...DESDE_EL_PUENTE })
    // Planeo lento por la costanera y después sube a la vista de la ciudad.
    despues(1200, () =>
      setVista({
        ...COSTANERA,
        transitionDuration: 9000,
        transitionInterpolator: new LinearInterpolator({ transitionProps: ['longitude', 'latitude', 'zoom', 'pitch', 'bearing'] }),
        transitionEasing: easeInOutCubic,
      }),
    )
    despues(10400, () => irArriba(6500))
  }

  useEffect(() => {
    setMontado(true)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) irArriba(0)
    else volar()
    return limpiar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const abrir = (slug: string) => {
    const p = PROYECTOS.find((x) => x.slug === slug)
    if (!p) return
    limpiar()
    setVista({
      longitude: p.centro.lng, latitude: p.centro.lat, zoom: 16, pitch: 50, bearing: -12,
      transitionDuration: 1400, transitionInterpolator: new FlyToInterpolator({ speed: 1.4 }),
    })
    despues(1300, () => router.push(DESTINO[slug]?.href ?? `/${slug}`))
  }

  const enMapa = fase === 'mapa'
  const layers = [
    new TileLayer({
      id: 'satelite',
      data: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      maxZoom: 17,
      tileSize: 256,
      renderSubLayers: (props) => {
        // @ts-expect-error tile.bbox existe en modo geoespacial
        const { west, south, east, north } = props.tile.bbox
        return new BitmapLayer(props, { data: undefined, image: props.data, bounds: [west, south, east, north], desaturate: 0.15 })
      },
    }),
    new PolygonLayer<{ slug: string; polygon: [number, number][] }>({
      id: 'loteos',
      data: lotes,
      getPolygon: (d) => d.polygon,
      getFillColor: (d) => [...ROJO, d.slug === hover ? 200 : 140],
      getLineColor: [255, 255, 255, 160],
      lineWidthMinPixels: 0.5,
      pickable: enMapa,
      updateTriggers: { getFillColor: hover },
      onHover: ({ object }) => setHover(object?.slug ?? null),
      onClick: ({ object }) => object && abrir(object.slug),
    }),
    new ScatterplotLayer<Proyecto>({
      id: 'marcas',
      data: PROYECTOS,
      getPosition: (p) => [p.centro.lng, p.centro.lat],
      getRadius: (p) => (p.slug === hover ? 15 : 11),
      radiusUnits: 'pixels',
      getFillColor: ROJO,
      getLineColor: [255, 255, 255],
      lineWidthMinPixels: 3,
      stroked: true,
      visible: enMapa,
      pickable: true,
      updateTriggers: { getRadius: hover },
      onHover: ({ object }) => setHover(object?.slug ?? null),
      onClick: ({ object }) => object && abrir(object.slug),
    }),
    new TextLayer<Proyecto>({
      id: 'nombres',
      data: PROYECTOS,
      getPosition: (p) => [p.centro.lng, p.centro.lat],
      getText: (p) => p.nombre,
      getPixelOffset: [0, -34],
      getSize: 15,
      fontFamily: HELVETICA,
      fontWeight: 700,
      getColor: [255, 255, 255],
      background: true,
      getBackgroundColor: [12, 12, 12, 210],
      backgroundPadding: [10, 6],
      visible: enMapa,
      pickable: true,
      onHover: ({ object }) => setHover(object?.slug ?? null),
      onClick: ({ object }) => object && abrir(object.slug),
    }),
  ]

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#2b2440]">
      {/* Cielo detrás del canvas: se ve en el horizonte del vuelo y mientras cargan los tiles. */}
      <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, #8fb3d9 0%, #cfdceb 40%, #e9e2d6 100%)' }} />
      {montado && (
        <DeckGL
          views={new MapView({ repeat: true })}
          initialViewState={vista}
          controller={enMapa ? { dragRotate: true, touchRotate: true, inertia: 300 } : false}
          layers={layers}
          getCursor={({ isHovering, isDragging }) => (isDragging ? 'grabbing' : isHovering ? 'pointer' : 'grab')}
          style={{ position: 'absolute', width: '100%', height: '100%' }}
        />
      )}
      {/* Bruma en el horizonte: da profundidad y tapa el borde donde terminan los tiles lejanos. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[22%]" style={{ background: 'linear-gradient(180deg, rgba(196,212,230,0.95) 0%, rgba(196,212,230,0.55) 45%, rgba(196,212,230,0) 100%)' }} />
      <div className="pointer-events-none absolute inset-0" style={{ boxShadow: 'inset 0 0 180px 40px rgba(0,0,0,0.35)' }} />

      {/* Marca y título */}
      <div className="pointer-events-none absolute left-4 top-4 sm:left-8 sm:top-8" style={{ fontFamily: HELVETICA }}>
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-paye-mark-bold.png" alt="" className="h-10 w-auto drop-shadow" />
          <div className="text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]">
            <p className="text-xl font-bold leading-none sm:text-2xl">Payé Desarrollos</p>
            <p className="mt-1 text-xs uppercase tracking-[0.18em] text-white/85">Loteos en Corrientes</p>
          </div>
        </div>
      </div>

      {/* Leyenda del vuelo */}
      {!enMapa && (
        <div className="absolute inset-x-0 bottom-10 flex flex-col items-center gap-4 px-4 text-center" style={{ fontFamily: HELVETICA }}>
          <p className="text-2xl font-bold text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)] sm:text-4xl">
            Corrientes, desde el Puente General Belgrano
          </p>
          <button
            onClick={() => irArriba(2500)}
            className="rounded-full px-5 py-2 text-xs font-bold uppercase tracking-[0.15em] text-white"
            style={{ background: 'rgba(12,12,12,0.55)', border: '1px solid rgba(255,255,255,0.3)', backdropFilter: 'blur(12px)' }}
          >
            Ver proyectos
          </button>
        </div>
      )}

      {/* Proyectos: tarjetas tocables (además del mapa) */}
      {enMapa && (
        <div className="absolute inset-x-0 bottom-0 px-4 pb-5 sm:px-8 sm:pb-8" style={{ fontFamily: HELVETICA }}>
          <p className="mb-3 text-center text-sm font-bold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]">
            Tocá un proyecto para conocerlo
          </p>
          <div className="mx-auto flex max-w-2xl flex-col gap-2 sm:flex-row">
            {PROYECTOS.map((p) => (
              <button
                key={p.slug}
                onClick={() => abrir(p.slug)}
                onMouseEnter={() => setHover(p.slug)}
                onMouseLeave={() => setHover(null)}
                className="flex flex-1 items-center justify-between gap-3 rounded-xl px-4 py-3 text-left text-white transition-colors"
                style={{
                  background: hover === p.slug ? 'rgba(255,18,0,0.85)' : 'rgba(12,12,12,0.6)',
                  border: '1px solid rgba(255,255,255,0.16)',
                  backdropFilter: 'blur(14px)',
                }}
              >
                <span>
                  <span className="block text-base font-bold">{p.nombre}</span>
                  <span className="block text-xs text-white/75">{p.disponibilidad.totalLotes} lotes · {p.ciudad}</span>
                </span>
                <span className="whitespace-nowrap text-[0.65rem] font-bold uppercase tracking-[0.12em]">
                  {DESTINO[p.slug]?.estado} →
                </span>
              </button>
            ))}
          </div>
          <div className="mt-3 text-center">
            <button onClick={volar} className="text-xs font-bold uppercase tracking-[0.15em] text-white/80 underline-offset-4 hover:underline">
              Ver el vuelo de nuevo
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
