'use client'

/**
 * Showpiece 3D del loteo Santa Catalina.
 * El canvas (deck.gl + cámara imperativa) vive en components/lot-scene/LotScene.tsx —
 * este archivo es sólo el "chrome": portada, tour guiado, filtros, ficha de lote,
 * atribución. Ver components/lot-scene/ para capas/geometría/constantes compartidas
 * con el driver de scroll de /v4 (mismos datos, misma calibración, un solo lugar).
 *
 * Terreno fotorrealista (malla de dron): hook dormido hasta tener una captura real.
 * Ver plan `para-el-terreno-fotorrealista-tranquil-newell.md`. Cuando exista el asset en
 * Cesium ion, cargar NEXT_PUBLIC_CESIUM_ION_ASSET_ID / NEXT_PUBLIC_CESIUM_ION_TOKEN en
 * .env.local (ver .env.example) — sin esas vars este bloque no hace nada (HAS_TERRAIN_MESH
 * = false) y el showroom se comporta exactamente igual que antes.
 *
 * Aislado del componente 2D de producción (GoogleMapsLotMap). Se renderiza en /mapa-3d.
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'motion/react'
import type { MapViewState } from '@deck.gl/core'
import { type Lot } from '@/lib/lots'
import { STATUS_LABELS, SITE, PROJECT_PHASES, SURROUNDINGS, type LotStatus } from '@/lib/data'
import { EASE_OUT, DURATION } from '@/lib/motion'
import LotScene, { type LotSceneHandle, type LotFeature } from '@/components/lot-scene/LotScene'
import { STATUS_HEX, HAS_TERRAIN_MESH } from '@/components/lot-scene/constants'
import { ROTATE_DEG_PER_SEC, HOLD_MS } from '@/components/lot-scene/camera'
import { buildFeatures } from '@/components/lot-scene/geometry'
import { useProyecto } from '@/lib/proyectos/contexto'
import { getStoredRef } from '@/lib/agents'

// ---------- Estilos ----------
// Tipografía del recorrido 3D: Helvetica Bold en todo el chrome de overlay (títulos,
// microetiquetas, botones) — reemplaza el par Cinzel/Josefin heredado de /v2 a pedido
// del owner. Es system font (sin @next/font de por medio), así que no hay costo de carga.
const HELVETICA = "'Helvetica Neue', Helvetica, Arial, sans-serif"

// Material de vidrio de todo el chrome — misma mecánica que components/v3/SectionCard.tsx
// (blur 18px + saturate, radius, sombra de elevación), con la paleta propia del mapa
// (#FF1200 / negro) en vez del #FF4230 de v3. Los paneles de título y del recorrido
// también usan estos mismos valores (antes eran un rgba(12,12,12,0.72)+blur-md aparte) —
// todo el chrome se lee como una sola superficie.
const GLASS_BLUR = 'blur(18px) saturate(140%)'
// lib/motion.ts exporta EASE_OUT como array (para Motion); acá hace falta la misma curva
// como string de CSS puro, para el `transition` inline de chipStyle().
const EASE_OUT_CSS = `cubic-bezier(${EASE_OUT.join(',')})`
const glassSurface: React.CSSProperties = {
  backdropFilter: GLASS_BLUR,
  WebkitBackdropFilter: GLASS_BLUR, // sin esto, iOS Safari no renderiza el blur — se pierde en silencio
  borderRadius: 12,
  background: 'linear-gradient(160deg, rgba(12,12,12,0.62), rgba(12,12,12,0.42))',
  border: '1px solid rgba(255,255,255,0.14)',
  boxShadow: '0 8px 24px rgba(0,0,0,0.28)',
}

// Chip de filtro/toggle — vidrio en vez de los bordes rectos/hairline heredados de v2:
// glass ya estaba a medias en el chrome (panel de título, caption del tour), esto lo
// extiende a los botones para que todo el overlay sea un mismo material.
function chipStyle(active: boolean): React.CSSProperties {
  return {
    fontFamily: HELVETICA,
    fontWeight: 700,
    fontSize: '0.65rem',
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    display: 'inline-flex',
    alignItems: 'center',
    // Un flex container no respeta un espacio de texto suelto entre hijos (acá: la
    // etiqueta y el contador, o el ícono y el label) — sin este gap, "Todos" y "306"
    // quedaban pegados ("TODOS306") pese a que el espacio SÍ está en el JSX.
    gap: '0.35em',
    minHeight: 40,
    padding: '0 0.9rem',
    backdropFilter: GLASS_BLUR,
    WebkitBackdropFilter: GLASS_BLUR,
    cursor: 'pointer',
    borderRadius: 12,
    background: active
      ? 'linear-gradient(160deg, rgba(255,18,0,0.85), rgba(255,18,0,0.62))'
      : 'linear-gradient(160deg, rgba(12,12,12,0.55), rgba(12,12,12,0.36))',
    color: active ? '#fff' : '#ccc',
    border: active ? '1px solid rgba(255,90,70,0.55)' : '1px solid rgba(255,255,255,0.16)',
    boxShadow: active ? '0 8px 24px rgba(255,18,0,0.22)' : '0 8px 24px rgba(0,0,0,0.28)',
    transition: `background-color ${DURATION.hover}s ${EASE_OUT_CSS}, border-color ${DURATION.hover}s ${EASE_OUT_CSS}, color ${DURATION.hover}s ${EASE_OUT_CSS}`,
  }
}

const STATUSES = Object.keys(STATUS_LABELS) as LotStatus[]

// ---------- Vista ----------
// zoom/pitch recalibrados contra la huella real del ortomosaico (788 x 492 m): a mayor
// pitch, más pantalla ocupa el satélite de fondo, así que la regla es vista amplia = pitch
// bajo, y pitch alto sólo cuando la cámara ya está encima de la imagen de dron. minZoom
// 15.3 (~4.9 km de ancho) corta el alejamiento al vacío plano pero conserva el centro de
// Corrientes; maxZoom 19.5 empareja el tope de zoom con la resolución real del ortomosaico
// (19.2 cm/px) para no acercarse más allá de lo que el dato entrega nítido.
const INITIAL_VIEW_STATE = {
  longitude: -58.805462,
  latitude: -27.5302,
  zoom: 17.1,
  pitch: 40,
  bearing: -18,
  minZoom: 15.3,
  maxZoom: 19.5,
}

// Arranque del vuelo cinemático: mismo centro, en picada desde arriba. Cenital a propósito
// — sin horizonte no hay plano lejano feo que fugue, aunque el ortomosaico sea chico en cuadro.
const START_VIEW_STATE = {
  ...INITIAL_VIEW_STATE,
  zoom: 15.8,
  pitch: 0,
  bearing: 40,
}

// Sin interacción → retoma la rotación automática. Era 3200: en el celular, a los 3 s de
// soltar (o con el dedo quieto en medio de un pellizco) la cámara volvía a girar sola y le
// peleaba el gesto a la persona; con 12 s alcanza para leer una ficha o pensar el próximo
// movimiento sin que el mapa se mueva solo.
const IDLE_MS = 12000

type Waypoint = {
  view: MapViewState
  title?: string
  sub?: string
  spotlight?: LotStatus
  duration: number
}

// Guion del reel de 10s para redes/WhatsApp (?reel=1) — mismo patrón que WAYPOINTS pero
// centrado en avance de obra, no en venta. El texto no se redacta a mano: sale de SITE.stage
// y de PROJECT_PHASES (misma fuente que la sección #proyecto de la home), así que si el
// avance se actualiza el mes que viene, el próximo reel sale con el dato nuevo solo.
const PROGRESS_CAPTION_OBRA = (
  PROJECT_PHASES.find((p) => p.label === 'Infraestructura de servicios')?.detail ?? ''
)
  .split(';')[0]
  .trim()

const PROGRESS_WAYPOINTS: Waypoint[] = (() => {
  const base = { minZoom: INITIAL_VIEW_STATE.minZoom, maxZoom: INITIAL_VIEW_STATE.maxZoom }
  const { longitude, latitude } = INITIAL_VIEW_STATE
  // Duraciones más largas que el diseño original (3000/3000/3200): en la práctica, varios
  // segundos del reel transcurren "invisibles" mientras cargan las texturas (satélite Esri +
  // ortomosaico), así que la ventana con contenido limpio (ya cargado, antes de que termine
  // el reel) queda más corta que la duración interna. Medido con capturas: quedaba en ~8,2s
  // limpios sobre 10,4s internos — se estira acá para asegurar 10s limpios reales.
  return [
    { view: { ...base, longitude, latitude, zoom: 16.8, pitch: 42, bearing: -10 }, duration: 4200 },
    { view: { ...base, longitude, latitude, zoom: 18.0, pitch: 55, bearing: -25 }, title: SITE.stage, duration: 4000 },
    // Duración larga a propósito: para cuando se llega acá todo ya está cargado hace rato,
    // así que estirar este último paso da margen de sobra sin arriesgar el arranque (medido:
    // con 4200 el modo libre ya aparecía a los ~15s, muy pegado a la ventana de 10s limpios).
    { view: { ...base, longitude, latitude, zoom: 17.6, pitch: 48, bearing: 35 }, title: PROGRESS_CAPTION_OBRA, duration: 7500 },
  ]
})()

export default function LotMap3D({ lots }: { lots: Lot[] }) {
  const proyecto = useProyecto()
  const [mounted, setMounted] = useState(false)
  const [mode, setMode] = useState<'portada' | 'tour' | 'free' | 'reel'>('portada')
  const [tourStep, setTourStep] = useState(0)
  const [filter, setFilter] = useState<LotStatus | 'ALL'>('ALL')
  const [selected, setSelected] = useState<LotFeature | null>(null)
  // Toggle entre el mapa de disponibilidad (satélite Esri) y la malla real del dron.
  // Sin malla cargada (HAS_TERRAIN_MESH=false) queda fijo en 'disponibilidad'.
  const [photoMode, setPhotoMode] = useState<'disponibilidad' | 'fotorrealista'>('disponibilidad')
  const sceneRef = useRef<LotSceneHandle>(null)

  // Estado de la cámara cinemática vive en refs (no re-render) para que el loop de
  // rAF pueda leerlo cada frame sin reiniciarse cuando cambian filter/selected/mode.
  const lastInteractionRef = useRef(Date.now())
  // true mientras hay un gesto en curso (dedo/mouse apoyado) o su inercia todavía corre:
  // la rotación automática no toca la cámara en ese lapso, porque cada setViewState de
  // afuera le cambia el punto de anclaje al controlador y el zoom/arrastre pega saltos.
  const interactingRef = useRef(false)
  const selectedRef = useRef<LotFeature | null>(null)
  const modeRef = useRef(mode)
  useEffect(() => {
    selectedRef.current = selected
  }, [selected])
  useEffect(() => {
    modeRef.current = mode
  }, [mode])

  // prefers-reduced-motion: sólo gatea el loop de rotación automática de acá abajo — el
  // vuelo cinemático (flyTo) y el drift entre paradas (startHoldDrift) ya lo respetan
  // adentro de LotScene, sin que este componente tenga que saberlo.
  const reducedMotionRef = useRef(false)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedMotionRef.current = mq.matches
    const handler = () => { reducedMotionRef.current = mq.matches }
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  useEffect(() => setMounted(true), [])

  // iPhone/iPad: si un dedo del pellizco cae sobre un botón, la barra o la ficha (no sobre el
  // canvas), Safari hace zoom de TODA la página en vez del mapa; después la página queda
  // agrandada y el mapa se siente trabado hasta que uno la achica. Pasaba "a veces" porque
  // depende de dónde apoyás los dedos. Safari no respeta user-scalable=no, pero sí cancelar
  // sus eventos gesture*: así el pellizco de página no existe en /mapa-3d y el zoom es sólo
  // el del mapa (deck.gl usa touch/pointer, no estos eventos).
  useEffect(() => {
    const block = (e: Event) => e.preventDefault()
    const opts = { passive: false } as AddEventListenerOptions
    document.addEventListener('gesturestart', block, opts)
    document.addEventListener('gesturechange', block, opts)
    document.addEventListener('gestureend', block, opts)
    return () => {
      document.removeEventListener('gesturestart', block, opts)
      document.removeEventListener('gesturechange', block, opts)
      document.removeEventListener('gestureend', block, opts)
    }
  }, [])

  // Disparador del reel de 10s (?reel=1) para el script de captura con Playwright — salta
  // la portada y arranca directo. Usa window.location.search en vez de useSearchParams
  // para no forzar un Suspense boundary en /mapa-3d (hoy es una ruta estática con ISR).
  // ?reel=1 no se linkea desde ningún lado de la UI, es sólo para la captura.
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (new URLSearchParams(window.location.search).get('reel') !== '1') return
    setSelected(null)
    setTourStep(0)
    setMode('reel')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Link directo a un lote (?lote=M7-L12): salta la portada y vuela al lote con su ficha
  // abierta. Mismo criterio que ?reel=1: window.location en vez de useSearchParams.
  useEffect(() => {
    if (!mounted) return
    const id = new URLSearchParams(window.location.search).get('lote')?.toUpperCase()
    const f = id && buildFeatures(proyecto, lots).find((x) => x.id === id)
    if (!f) return
    setMode('free')
    setSelected(f)
    sceneRef.current?.flyTo({ ...INITIAL_VIEW_STATE, longitude: f.position[0], latitude: f.position[1], zoom: 18.8, pitch: 50 }, 2400)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted])

  // La barra de direcciones refleja el lote abierto, así copiarla ya comparte ese lote.
  useEffect(() => {
    if (!mounted) return
    const url = new URL(window.location.href)
    if (selected) url.searchParams.set('lote', selected.id)
    else url.searchParams.delete('lote')
    window.history.replaceState(null, '', url)
  }, [mounted, selected])

  // "Lotes similares": 3 disponibles, primero los de la misma medida y después los más
  // cercanos. Retiene al que abrió un lote vendido y le da alternativas al que compara.
  const features = useMemo(() => buildFeatures(proyecto, lots), [proyecto, lots])
  const similar = useMemo(() => {
    if (!selected) return []
    const [x0, y0] = selected.position
    const dist = (f: LotFeature) => Math.hypot(f.position[0] - x0, f.position[1] - y0)
    return features
      .filter((f) => f.status === 'DISPONIBLE' && f.id !== selected.id)
      .sort((a, b) => Number(b.dims === selected.dims) - Number(a.dims === selected.dims) || dist(a) - dist(b))
      .slice(0, 3)
  }, [features, selected])
  const goToLot = (f: LotFeature) => {
    setSelected(f)
    sceneRef.current?.flyTo({ ...INITIAL_VIEW_STATE, longitude: f.position[0], latitude: f.position[1], zoom: 18.8, pitch: 50 }, 1600)
  }

  const [copied, setCopied] = useState(false)
  const shareLot = async (f: LotFeature) => {
    const url = new URL('/mapa-3d', window.location.origin)
    url.searchParams.set('lote', f.id)
    // Si el visitante vino por un agente, el link compartido sigue siendo de ese agente.
    const ref = getStoredRef()
    if (ref) url.searchParams.set('ref', ref)
    const title = `Manzana ${f.block} · Lote ${f.lot} — ${SITE.name}`
    try {
      if (navigator.share) {
        await navigator.share({ title, url: url.toString() })
        return
      }
      await navigator.clipboard.writeText(url.toString())
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // share cancelado por el usuario o clipboard bloqueado — no hay nada que hacer
    }
  }

  const counts = useMemo(
    () =>
      Object.fromEntries(STATUSES.map((s) => [s, lots.filter((l) => l.status === s).length])) as Record<
        LotStatus,
        number
      >,
    [lots],
  )

  // Sólo para apuntar el waypoint de "disponibles" — LotScene calcula sus propios
  // features para dibujar; acá alcanza con el centroide de los disponibles.
  const dispCenter = useMemo<[number, number]>(() => {
    const d = buildFeatures(proyecto, lots).filter((f) => f.status === 'DISPONIBLE')
    if (!d.length) return [INITIAL_VIEW_STATE.longitude, INITIAL_VIEW_STATE.latitude]
    return [
      d.reduce((a, f) => a + f.position[0], 0) / d.length,
      d.reduce((a, f) => a + f.position[1], 0) / d.length,
    ]
  }, [proyecto, lots])

  // Guion del recorrido guiado: cada parada = encuadre + texto + (opcional) spotlight de estado.
  const WAYPOINTS = useMemo<Waypoint[]>(() => {
    const base = { minZoom: INITIAL_VIEW_STATE.minZoom, maxZoom: INITIAL_VIEW_STATE.maxZoom }
    return [
      {
        view: { ...base, longitude: INITIAL_VIEW_STATE.longitude, latitude: INITIAL_VIEW_STATE.latitude, zoom: 16.4, pitch: 20, bearing: 28 },
        title: SITE.name, sub: 'Corrientes Capital · Ord. N.º 7403', duration: 4200,
      },
      {
        // Encuadre calculado para que los 306 lotes (693 m de ancho) entren completos:
        // a zoom 17.3 la vista mide ~1240 m de ancho, el loteo ocupa ~56% del cuadro.
        view: { ...base, ...INITIAL_VIEW_STATE, zoom: 17.3, pitch: 35 },
        title: `${SITE.totalBlocks} manzanas · 306 lotes`, sub: SITE.stage, duration: 4200,
      },
      {
        view: { ...base, longitude: dispCenter[0], latitude: dispCenter[1], zoom: 17.9, pitch: 50, bearing: 8 },
        title: `${counts.DISPONIBLE} lotes disponibles`, sub: 'Desde USD 16.450 · financiación en cuotas',
        spotlight: 'DISPONIBLE' as LotStatus, duration: 4800,
      },
      {
        // El mensaje acá es el contexto urbano, así que el pitch se mantiene bajo a
        // propósito (antes 63°, el más alto de todos) para no exponer el satélite plano
        // justo en la parada que más depende de él.
        view: { ...base, longitude: INITIAL_VIEW_STATE.longitude, latitude: INITIAL_VIEW_STATE.latitude, zoom: 16.2, pitch: 30, bearing: -55 },
        title: `A ${SURROUNDINGS.travelTimes.find(t => t.label === 'Centro de Corrientes')?.time.split(' ')[0]} minutos del centro`, sub: 'Escuelas, salud y transporte cerca', duration: 4800,
      },
    // Sin ningún disponible confirmado (planilla caída) esa parada se saltea.
    ].filter((w) => w.spotlight !== 'DISPONIBLE' || counts.DISPONIBLE > 0)
  }, [dispCenter, counts])

  // 'reel' usa el guion de avance de obra (PROGRESS_WAYPOINTS); 'tour' usa el de venta.
  const activeWaypoints = mode === 'reel' ? PROGRESS_WAYPOINTS : WAYPOINTS

  // Driver del tour/reel: al entrar en modo tour o reel, secuencia TODAS las paradas con un
  // único timer encadenado (no un efecto por paso — eso se re-ejecutaba y adelantaba el tiempo).
  // La cámara (sceneRef.flyTo) y el drift del hold corren fuera de React — sólo setTourStep()
  // re-renderiza, y sólo para cambiar el caption/los dots, no la posición de la cámara.
  useEffect(() => {
    if (mode !== 'tour' && mode !== 'reel') return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout>
    let stopDrift: (() => void) | null = null
    const run = (step: number) => {
      if (cancelled) return
      if (step >= activeWaypoints.length) {
        setMode('free')
        lastInteractionRef.current = Date.now()
        return
      }
      const wp = activeWaypoints[step]
      setTourStep(step)
      sceneRef.current?.flyTo(wp.view, wp.duration)
      timer = setTimeout(() => {
        if (cancelled) return
        // Hold: la cámara ya llegó, pero no se congela en seco — deriva suave hasta que
        // arranca la próxima parada. Ninguna duración del guion cambia por esto.
        stopDrift = sceneRef.current?.startHoldDrift(HOLD_MS) ?? null
        timer = setTimeout(() => {
          stopDrift?.()
          stopDrift = null
          run(step + 1)
        }, HOLD_MS)
      }, wp.duration)
    }
    run(0)
    return () => {
      cancelled = true
      clearTimeout(timer)
      stopDrift?.()
    }
  }, [mode, activeWaypoints])

  // Rotación automática: lenta en modo libre (tras inactividad, sin lote abierto) y en la
  // portada. Corre fuera de React (sceneRef.setViewState directo) — antes esto renderizaba
  // el árbol completo de overlays hasta 60 veces por segundo mientras rotaba.
  useEffect(() => {
    let raf = 0
    let lastT = performance.now()
    const tick = (t: number) => {
      const dt = (t - lastT) / 1000
      lastT = t
      const m = modeRef.current
      const idle = Date.now() - lastInteractionRef.current > IDLE_MS
      // Por si el último evento del gesto no llegó (soltar sin mover): no queda trabado.
      if (idle) interactingRef.current = false
      const rotate =
        !reducedMotionRef.current &&
        !interactingRef.current &&
        (m === 'portada' || (m === 'free' && idle && !selectedRef.current))
      if (rotate) {
        const speed = m === 'portada' ? 1.1 : ROTATE_DEG_PER_SEC
        const current = sceneRef.current?.getViewState()
        if (current) {
          sceneRef.current?.setViewState({
            ...current,
            bearing: ((current.bearing ?? 0) + speed * dt) % 360,
          })
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const startTour = () => {
    setSelected(null)
    setTourStep(0)
    setMode('tour')
  }
  const skipToFree = () => {
    setMode('free')
    setTourStep(0)
    lastInteractionRef.current = Date.now()
    sceneRef.current?.flyTo(INITIAL_VIEW_STATE, 1600)
  }

  // Durante el tour/reel el "spotlight" del waypoint manda; fuera manda el filtro del usuario.
  const spotlight: LotStatus | null =
    mode === 'tour' || mode === 'reel' ? activeWaypoints[tourStep]?.spotlight ?? null : null

  const showMesh = HAS_TERRAIN_MESH && photoMode === 'fotorrealista'

  if (!mounted) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-gray-900">
        <p className="text-sm text-gray-400">Cargando mapa 3D…</p>
      </div>
    )
  }

  return (
    // touch-action none en todo el recorrido: el doble toque o el pellizco sobre los
    // controles no tienen que agrandar la página (sólo la fila de filtros se desliza de costado).
    <div className="relative h-full w-full overflow-hidden" style={{ touchAction: 'none' }}>
      <LotScene
        ref={sceneRef}
        lots={lots}
        initialViewState={START_VIEW_STATE}
        controller={{ dragRotate: true, touchRotate: true, inertia: 300 }}
        filter={filter}
        spotlight={spotlight}
        showMesh={showMesh}
        onLotClick={(f) => {
          if (modeRef.current !== 'free') return
          setSelected(f)
        }}
        onViewStateChange={({ interactionState }) => {
          const { isDragging, isPanning, isRotating, isZooming, inTransition } = interactionState
          const userGesture = Boolean(isDragging || isPanning || isRotating || isZooming)
          // inTransition sólo cuenta si viene de un gesto (inercia); los vuelos del tour
          // también son transiciones y ésos no tienen que frenar nada.
          interactingRef.current = userGesture || (interactingRef.current && Boolean(inTransition))
          if (userGesture || interactingRef.current) {
            lastInteractionRef.current = Date.now()
            // Si el usuario toma el control durante el tour, lo cortamos a modo libre.
            if (modeRef.current === 'tour') {
              setMode('free')
              setTourStep(0)
            }
          }
        }}
      />

      {/* Barra superior única: Volver a la izq., acciones de modo a la der., ambas en el
          mismo flex — antes eran dos absolutos independientes (left-4/right-4) que en
          390px se pisaban literalmente (el bug reportado). Al ser hermanos de un mismo
          contenedor no pueden encimarse, sea cual sea el ancho de pantalla. Montada en
          todos los modos salvo 'reel' (esa vista es sólo para la captura automática con
          Playwright — ver el useEffect de ?reel=1 más arriba — y debe quedar limpia de UI). */}
      {mode !== 'reel' && (
        <div className="pointer-events-none absolute inset-x-3 top-3 z-40 flex items-start justify-between gap-2">
          <Link href="/" className="pointer-events-auto shrink-0" style={chipStyle(false)}>
            ← Volver <span className="hidden sm:inline">al sitio</span>
          </Link>

          <div className="pointer-events-auto flex shrink-0 gap-2">
            {mode === 'free' && (
              <>
                {HAS_TERRAIN_MESH && (
                  <button
                    onClick={() => setPhotoMode((p) => (p === 'disponibilidad' ? 'fotorrealista' : 'disponibilidad'))}
                    style={chipStyle(photoMode === 'fotorrealista')}
                    aria-label="Vista real (dron)"
                  >
                    🛰 <span className="hidden sm:inline">Vista real (dron)</span>
                  </button>
                )}
                <button onClick={startTour} style={chipStyle(false)}>▶ Recorrido</button>
                <button
                  onClick={() => {
                    lastInteractionRef.current = Date.now()
                    sceneRef.current?.flyTo(INITIAL_VIEW_STATE, 1800)
                  }}
                  style={chipStyle(false)}
                  aria-label="Reencuadrar"
                >
                  🎯 <span className="hidden sm:inline">Reencuadrar</span>
                </button>
              </>
            )}
            {mode === 'tour' && (
              <button onClick={skipToFree} style={chipStyle(false)}>Saltar ⏭</button>
            )}
          </div>
        </div>
      )}

      {/* Título + filtros — debajo de la barra superior, sólo en modo libre. */}
      {mode === 'free' && (
        <div className="pointer-events-none absolute left-3 top-16 z-30 flex max-w-[calc(100%-1.5rem)] flex-col gap-3 sm:top-20">
          <div className="pointer-events-auto px-4 py-3 text-white" style={glassSurface}>
            <p style={{ fontFamily: HELVETICA, fontWeight: 700, fontSize: '0.6rem', letterSpacing: '0.3em', color: '#FF1200', textTransform: 'uppercase' }}>
              Loteo en 3D
            </p>
            <p style={{ fontFamily: HELVETICA, fontSize: '1.15rem', fontWeight: 700, lineHeight: 1.15, marginTop: '0.2rem' }}>
              Barrio Santa Catalina
            </p>
          </div>

          {/* Fila de filtros: una sola línea deslizable en celular (antes flex-wrap partía
              los 6 chips en 3 filas desparejas que se comían medio mapa) — de sm: para
              arriba vuelve a envolver como siempre. El degradado de la derecha insinúa que
              hay más chips para deslizar (un overflow sin barra visible, si no, es invisible). */}
          <div className="relative">
            <div className="no-scrollbar pointer-events-auto flex gap-2 overflow-x-auto sm:flex-wrap sm:overflow-visible" style={{ touchAction: 'pan-x' }}>
              <button onClick={() => setFilter('ALL')} style={{ ...chipStyle(filter === 'ALL'), flexShrink: 0 }}>
                Todos <span style={{ opacity: 0.7 }} className="tabular-nums">{lots.length}</span>
              </button>
              {STATUSES.filter((s) => counts[s] > 0).map((s) => (
                <button
                  key={s}
                  onClick={() => setFilter((p) => (p === s ? 'ALL' : s))}
                  style={{ ...chipStyle(filter === s), flexShrink: 0 }}
                  className="flex items-center gap-1.5"
                >
                  <span className="inline-block h-2 w-2 flex-shrink-0" style={{ backgroundColor: STATUS_HEX[s] }} />
                  {STATUS_LABELS[s]} <span style={{ opacity: 0.7 }} className="tabular-nums">{counts[s]}</span>
                </button>
              ))}
            </div>
            <div
              className="pointer-events-none absolute inset-y-0 right-0 w-8 sm:hidden"
              style={{ background: 'linear-gradient(to right, transparent, rgba(12,12,12,0.55))' }}
            />
          </div>
        </div>
      )}

      {/* Caption del tour/reel + progreso (abajo centro). El contenedor queda montado todo
          el tour/reel (no sólo cuando hay título) para que AnimatePresence pueda animar la
          SALIDA del caption — si el contenedor entero se desmonta con él, no hay salida que
          animar. Efecto secundario menor y deliberado: los dots ya se ven desde la primera
          parada del reel, aunque esa parada no tenga título (antes no se veía nada ahí). */}
      {(mode === 'tour' || mode === 'reel') && (
        <div className="pointer-events-none absolute inset-x-0 bottom-14 z-20 flex flex-col items-center gap-3 px-6">
          <AnimatePresence mode="wait">
            {activeWaypoints[tourStep]?.title && (
              <motion.div
                key={tourStep}
                className="px-6 py-4 text-center"
                style={glassSurface}
                initial={{ opacity: 0, transform: 'translateY(12px)' }}
                animate={{ opacity: 1, transform: 'translateY(0px)' }}
                exit={{ opacity: 0, transform: 'translateY(-12px)' }}
                transition={{ duration: DURATION.panel, ease: EASE_OUT }}
              >
                <p style={{ fontFamily: HELVETICA, fontSize: '1.35rem', fontWeight: 700, color: '#fff' }}>
                  {activeWaypoints[tourStep].title}
                </p>
                {activeWaypoints[tourStep].sub && (
                  <p style={{ fontFamily: HELVETICA, fontWeight: 700, fontSize: '0.8rem', color: 'rgba(255,255,255,0.75)', marginTop: '0.25rem' }}>
                    {activeWaypoints[tourStep].sub}
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
          <div className="flex gap-1.5">
            {activeWaypoints.map((_, i) => (
              // scaleX en vez de width: la pastilla activa/inactiva es la misma caja de 20px,
              // sólo se achica desde la izquierda — no anima una propiedad de layout.
              <span
                key={i}
                className="h-1.5 rounded-full"
                style={{
                  width: 20,
                  transform: `scaleX(${i === tourStep ? 1 : 0.3})`,
                  transformOrigin: 'left',
                  transition: 'transform 200ms ease-out, background-color 200ms ease-out',
                  background: i === tourStep ? '#fff' : 'rgba(255,255,255,0.4)',
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Portada (cover) */}
      {mode === 'portada' && (
        <motion.div
          className="absolute inset-0 z-30 flex flex-col items-center justify-center px-6 text-center"
          style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.15) 0%, rgba(0,0,0,0.65) 100%)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, ease: EASE_OUT }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-paye.png" alt="Payé" className="mb-6 h-16 w-auto drop-shadow-2xl" />
          <p style={{ fontFamily: HELVETICA, fontWeight: 700, fontSize: '0.7rem', letterSpacing: '0.3em', color: '#FF1200', textTransform: 'uppercase' }}>
            Recorrido virtual
          </p>
          {/* <p> y no <h1>: el H1 de la página vive en app/mapa-3d/page.tsx (para que esté
              en el HTML que lee Google, antes de que cargue el mapa). Dos H1 a la vez
              ensucian la jerarquía; el aspecto visual no cambia (el tamaño va por clase). */}
          <p
            className="mt-2 text-4xl drop-shadow-lg md:text-5xl"
            style={{ fontFamily: HELVETICA, fontWeight: 700, color: '#F5F0EB', textTransform: 'uppercase' }}
          >
            {SITE.name}
          </p>
          <p style={{ fontFamily: HELVETICA, fontWeight: 700, fontSize: '0.85rem', color: 'rgba(255,255,255,0.8)', marginTop: '0.75rem', maxWidth: 420 }}>
            Corrientes Capital · 306 lotes · {SITE.stage}
          </p>
          <motion.button
            onClick={startTour}
            className="mt-8 flex items-center gap-2 px-7 py-3 text-white"
            style={{ fontFamily: HELVETICA, fontWeight: 700, fontSize: '0.75rem', letterSpacing: '0.15em', textTransform: 'uppercase', background: '#FF1200' }}
            whileHover={{ opacity: 0.85, transition: { duration: DURATION.hover, ease: EASE_OUT } }}
            whileTap={{ scale: 0.97, transition: { duration: DURATION.press, ease: EASE_OUT } }}
          >
            ▶ Ver presentación
          </motion.button>
          <button
            onClick={skipToFree}
            className="mt-4 underline underline-offset-2 hover:text-white/90"
            style={{ fontFamily: HELVETICA, fontWeight: 700, fontSize: '0.7rem', letterSpacing: '0.1em', color: 'rgba(255,255,255,0.6)' }}
          >
            Explorar el mapa directo
          </button>
        </motion.div>
      )}

      {/* Ficha del lote seleccionado (abajo izq.) */}
      {selected && (
        <div
          className="absolute bottom-3 left-3 right-3 z-10 w-auto overflow-hidden sm:left-4 sm:right-auto sm:w-64"
          style={{ background: '#111', border: '1px solid #1a1a1a', borderRadius: 12 }}
        >
          <div className="flex items-center justify-between px-4 py-3" style={{ background: STATUS_HEX[selected.status] }}>
            <div>
              <p style={{ fontFamily: HELVETICA, fontWeight: 700, fontSize: '0.6rem', letterSpacing: '0.15em', color: 'rgba(255,255,255,0.8)', textTransform: 'uppercase' }}>
                Manzana {selected.block} · Lote {selected.lot}
              </p>
              <p style={{ fontFamily: HELVETICA, fontSize: '0.9rem', fontWeight: 700, color: '#fff' }}>{STATUS_LABELS[selected.status]}</p>
            </div>
            <button onClick={() => setSelected(null)} style={{ color: 'rgba(255,255,255,0.8)' }} aria-label="Cerrar">
              ✕
            </button>
          </div>
          <div className="flex flex-col gap-2 px-4 py-3">
            <div className="flex gap-2">
              <div className="flex-1 px-3 py-2" style={{ background: '#0C0C0C' }}>
                <p style={{ fontFamily: HELVETICA, fontWeight: 700, fontSize: '0.55rem', letterSpacing: '0.1em', color: '#888', textTransform: 'uppercase' }}>Medidas</p>
                <p style={{ fontFamily: HELVETICA, fontSize: '0.85rem', fontWeight: 700, color: '#F5F0EB' }}>{selected.dims} m</p>
              </div>
              <div className="flex-1 px-3 py-2" style={{ background: '#0C0C0C' }}>
                <p style={{ fontFamily: HELVETICA, fontWeight: 700, fontSize: '0.55rem', letterSpacing: '0.1em', color: '#888', textTransform: 'uppercase' }}>Superficie</p>
                <p style={{ fontFamily: HELVETICA, fontSize: '0.85rem', fontWeight: 700, color: '#F5F0EB' }}>{selected.sqm} m²</p>
              </div>
            </div>
            {selected.status === 'DISPONIBLE' && selected.price && (
              <div className="px-3 py-2" style={{ border: '1px solid rgba(255,18,0,0.3)', background: 'rgba(255,18,0,0.08)' }}>
                <p style={{ fontFamily: HELVETICA, fontWeight: 700, fontSize: '0.55rem', letterSpacing: '0.1em', color: '#888', textTransform: 'uppercase' }}>Precio de lista</p>
                <p style={{ fontFamily: HELVETICA, fontSize: '1.3rem', fontWeight: 700, color: '#FF1200' }}>
                  USD {selected.price.toLocaleString('es-AR')}
                </p>
              </div>
            )}
            {(selected.status === 'DISPONIBLE' || selected.status === 'CONSULTAR') && (
              <a
                href={`https://wa.me/${SITE.WA_NUMBER.replace(/\D/g, '')}?text=${encodeURIComponent(
                  `Hola, me interesa el Lote ${selected.lot} de la Manzana ${selected.block} — Santa Catalina.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block py-2 text-center"
                style={{ fontFamily: HELVETICA, fontWeight: 700, fontSize: '0.7rem', letterSpacing: '0.1em', textTransform: 'uppercase', background: '#FF1200', color: '#fff' }}
              >
                Consultar por WhatsApp →
              </a>
            )}
            <div className="flex gap-2">
              <button
                onClick={() => shareLot(selected)}
                className="flex-1 py-2 text-center"
                style={{ fontFamily: HELVETICA, fontWeight: 700, fontSize: '0.65rem', letterSpacing: '0.1em', textTransform: 'uppercase', border: '1px solid #333', color: '#F5F0EB' }}
              >
                {copied ? 'Link copiado ✓' : 'Compartir'}
              </button>
              <a
                href={`/lote/${selected.id}${getStoredRef() ? `?ref=${getStoredRef()}` : ''}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2 text-center"
                style={{ fontFamily: HELVETICA, fontWeight: 700, fontSize: '0.65rem', letterSpacing: '0.1em', textTransform: 'uppercase', border: '1px solid #333', color: '#F5F0EB' }}
              >
                Ficha PDF
              </a>
            </div>
            {similar.length > 0 && (
              <div className="mt-1 border-t pt-2" style={{ borderColor: '#222' }}>
                <p style={{ fontFamily: HELVETICA, fontWeight: 700, fontSize: '0.55rem', letterSpacing: '0.1em', color: '#888', textTransform: 'uppercase' }}>
                  {selected.status === 'DISPONIBLE' || selected.status === 'CONSULTAR' ? 'Lotes similares disponibles' : 'Este lote no está disponible — mirá estos'}
                </p>
                <div className="mt-1.5 flex flex-col gap-1">
                  {similar.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => goToLot(f)}
                      className="flex items-center justify-between px-2.5 py-1.5 text-left transition-colors hover:bg-white/5"
                      style={{ background: '#0C0C0C', fontFamily: HELVETICA }}
                    >
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#F5F0EB' }}>
                        Mz {f.block} · L {f.lot}
                        <span style={{ fontWeight: 400, color: '#888' }}> · {f.dims} m</span>
                      </span>
                      {f.price && <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#FF1200' }}>USD {f.price.toLocaleString('es-AR')}</span>}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Atribución imagery (requerido por Esri) */}
      <div className="absolute bottom-1 right-2 z-10 text-[9px] text-white/60" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.8)' }}>
        Imagery © Esri, Maxar, Earthstar Geographics
      </div>
    </div>
  )
}
